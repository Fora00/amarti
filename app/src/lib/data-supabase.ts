import type { PostgrestError } from "@supabase/supabase-js";
import { supabase } from "./supabase";
import { dbError } from "./errors";
import type { Data } from "./data";
import type { ConsiglioRow, CorsoRow, InboxRow, PersonaRow, ListinoRow, RoomRequestRow, SignupRow, SlotRow, SlotState } from "./types";

/** Supabase returns `{ error }` instead of throwing; pages expect a rejection. */
function ok<T>(result: { data: T; error: PostgrestError | null }): T {
  if (result.error) throw dbError(result.error);
  return result.data;
}

export const supabaseData: Data = {
  async listInbox() {
    return (ok(await supabase.from("inbox").select("*").order("handled").order("created_at", { ascending: false }).limit(100)) ??
      []) as InboxRow[];
  },

  async countOpenInbox() {
    const { count, error } = await supabase.from("inbox").select("id", { count: "exact", head: true }).eq("handled", false);
    if (error) throw dbError(error);
    return count ?? 0;
  },

  async markInboxHandled(id) {
    ok(await supabase.from("inbox").update({ handled: true }).eq("id", id));
  },

  async listSignups() {
    return (ok(await supabase.from("signups").select("*").order("created_at", { ascending: false })) ?? []) as SignupRow[];
  },

  async countNewSignups() {
    const { count, error } = await supabase.from("signups").select("id", { count: "exact", head: true }).eq("status", "iscritta");
    if (error) throw dbError(error);
    return count ?? 0;
  },

  async setSignupStatus(id, status) {
    ok(await supabase.from("signups").update({ status }).eq("id", id));
  },

  async listCorsi() {
    return (ok(await supabase.from("corsi").select("*")) ?? []) as CorsoRow[];
  },

  async setCorsoSumup(eventId, link) {
    ok(await supabase.from("corsi").upsert({ event_id: eventId, sumup_link: link, updated_at: new Date().toISOString() }));
  },

  async setCorsoTags(eventId, tags) {
    ok(await supabase.from("corsi").upsert({ event_id: eventId, tags, updated_at: new Date().toISOString() }));
  },

  async listPersone() {
    return (ok(await supabase.from("persone").select("*")) ?? []) as PersonaRow[];
  },

  async savePersona(email, patch) {
    ok(await supabase.from("persone").upsert({ email, ...patch, updated_at: new Date().toISOString() }));
  },

  async revokeConsigli(email) {
    const now = new Date().toISOString();
    ok(await supabase.from("persone").upsert({ email, interessi: [], consigli_revocati_at: now, updated_at: now }));
  },

  async listConsigli() {
    return (ok(await supabase.from("consigli_inviati").select("*")) ?? []) as ConsiglioRow[];
  },

  async markConsiglio(email, eventId) {
    ok(await supabase.from("consigli_inviati").upsert({ email, event_id: eventId, sent_at: new Date().toISOString() }));
  },

  async listListino() {
    return (ok(await supabase.from("listino").select("*").order("ordine").order("nome")) ?? []) as ListinoRow[];
  },

  async addListino(item) {
    ok(await supabase.from("listino").insert(item));
  },

  async updateListino(id, item) {
    ok(await supabase.from("listino").update({ ...item, updated_at: new Date().toISOString() }).eq("id", id));
  },

  async deleteListino(id) {
    ok(await supabase.from("listino").delete().eq("id", id));
  },

  async listSlots(fromDay) {
    return (ok(await supabase.from("disponibilita").select("*").gte("giorno", fromDay).order("giorno").order("inizio")) ?? []) as SlotRow[];
  },

  async addSlots(slots) {
    if (slots.length === 0) return 0;
    const rows = ok(await supabase.from("disponibilita")
      .upsert(slots, { onConflict: "giorno,inizio", ignoreDuplicates: true })
      .select("id")) ?? [];
    return rows.length;
  },

  async deleteSlot(id) {
    const rows = ok(await supabase.from("disponibilita").delete().eq("id", id).eq("stato", "libero").select("id")) ?? [];
    if (rows.length === 0) throw new Error("Questo orario non è più libero: c'è una richiesta. Annulla prima la richiesta.");
  },

  async listRoomRequests() {
    return (ok(await supabase.from("richieste_sala").select("*").order("created_at", { ascending: false })) ?? []) as RoomRequestRow[];
  },

  async countNewRoomRequests() {
    const { count, error } = await supabase.from("richieste_sala").select("id", { count: "exact", head: true }).eq("stato", "nuova");
    if (error) throw dbError(error);
    return count ?? 0;
  },

  // Request and slot are two rows without a transaction, and she may have the page
  // open on two devices. So every write is conditional on the state this page
  // showed, and a second step that fails undoes the first.
  async setRoomRequestState(row, stato) {
    const moveRequest = async () => {
      const moved = ok(await supabase.from("richieste_sala").update({ stato }).eq("id", row.id).eq("stato", row.stato).select("id")) ?? [];
      if (moved.length === 0) throw new Error("Questa richiesta è cambiata nel frattempo (forse da un altro dispositivo): ricarica la pagina.");
    };
    const slot = (to: SlotState) => supabase.from("disponibilita").update({ stato: to }).eq("id", row.slot_id ?? "");
    const target: SlotState = stato === "confermata" ? "confermato" : stato === "annullata" ? "libero" : "richiesto";
    if (!row.slot_id) return moveRequest();

    if (row.stato === "annullata") {
      // Taking a cancelled request back: only if nobody else has the slot meanwhile.
      const taken = ok(await slot(target).eq("stato", "libero").select("id")) ?? [];
      if (taken.length === 0) throw new Error("L'orario di questa richiesta è già stato preso da un'altra persona.");
      try { await moveRequest(); } catch (e) { await slot("libero"); throw e; }
      return;
    }
    await moveRequest();
    const { error } = await slot(target);
    if (error) {
      await supabase.from("richieste_sala").update({ stato: row.stato }).eq("id", row.id);
      throw dbError(error);
    }
  },

  async deleteRoomRequest(row) {
    const gone = ok(await supabase.from("richieste_sala").delete().eq("id", row.id).eq("stato", row.stato).select("id")) ?? [];
    if (gone.length === 0) throw new Error("Questa richiesta è cambiata nel frattempo (forse da un altro dispositivo): ricarica la pagina.");
    if (row.slot_id && row.stato !== "annullata") ok(await supabase.from("disponibilita").update({ stato: "libero" }).eq("id", row.slot_id));
  },

  async deletePerson(email) {
    // ilike only narrows the search (% _ and * are wildcards, and "*@gmail.com" is a
    // thing a stranger can type in the form): what is deleted is compared exactly, by id.
    const loose = email.replace(/[\\%_]/g, "\\$&");
    const mine = <T extends { email: unknown }>(rows: T[] | null) => (rows ?? []).filter((r) => String(r.email).trim().toLowerCase() === email);

    const rooms = mine(ok(await supabase.from("richieste_sala").select("*").ilike("email", loose)) as RoomRequestRow[] | null);
    for (const room of rooms) await supabaseData.deleteRoomRequest(room);
    const messages = mine(ok(await supabase.from("inbox").select("id, email:payload->>email").ilike("payload->>email", loose)));
    if (messages.length > 0) ok(await supabase.from("inbox").delete().in("id", messages.map((r) => r.id)));
    ok(await supabase.from("consigli_inviati").delete().eq("email", email));
    ok(await supabase.from("persone").delete().eq("email", email));
    // Last: until this succeeds the person is still in the list, so she can try again.
    const signups = mine(ok(await supabase.from("signups").select("id, email").ilike("email", loose)));
    if (signups.length > 0) ok(await supabase.from("signups").delete().in("id", signups.map((r) => r.id)));
  },
};
