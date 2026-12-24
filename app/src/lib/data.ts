/**
 * The one door to the data. Pages call these methods, never `supabase.from()`
 * directly, so the queries live in one file (data-supabase.ts) and match the
 * tables in backend/supabase/schema.sql.
 *
 * There is no mock implementation any more (plan/DECISIONS.md, 2026-11-27): the
 * app always talks to Supabase; an unconfigured build is stopped by
 * `requireStaff()` with a message before any of these is called.
 */
import type { ConsiglioRow, CorsoRow, InboxRow, PersonaRow, ListinoInput, ListinoRow, RoomRequestRow, RoomRequestState, SignupRow, SignupStatus, SlotRow } from "./types";
import { supabaseData } from "./data-supabase";

export interface Data {
  listInbox(): Promise<InboxRow[]>;
  countOpenInbox(): Promise<number>;
  markInboxHandled(id: string): Promise<void>;
  /** Every sign-up, newest first. */
  listSignups(): Promise<SignupRow[]>;
  /** Sign-ups still `iscritta` (not yet looked at): the Corsi tab badge. */
  countNewSignups(): Promise<number>;
  setSignupStatus(id: string, status: SignupStatus): Promise<void>;
  /** Per-course settings (SumUp link), every course that has any. */
  listCorsi(): Promise<CorsoRow[]>;
  /** Set (or clear, with null) the SumUp link of one course. */
  setCorsoSumup(eventId: string, link: string | null): Promise<void>;
  setCorsoTags(eventId: string, tags: string[]): Promise<void>;
  listPersone(): Promise<PersonaRow[]>;
  /** Interests and note of one person (email lower-cased by the caller). */
  savePersona(email: string, patch: { interessi?: string[]; note?: string | null }): Promise<void>;
  /** "Basta consigli": records the revocation and deletes the interests (privacy text, art. 7.3). */
  revokeConsigli(email: string): Promise<void>;
  listConsigli(): Promise<ConsiglioRow[]>;
  markConsiglio(email: string, eventId: string): Promise<void>;
  /** The shop price list, in display order. */
  listListino(): Promise<ListinoRow[]>;
  addListino(item: ListinoInput): Promise<void>;
  updateListino(id: string, item: ListinoInput): Promise<void>;
  deleteListino(id: string): Promise<void>;
  /** Room slots from `fromDay` (YYYY-MM-DD) on, in date order. */
  listSlots(fromDay: string): Promise<SlotRow[]>;
  /** Open slots; an existing (day, start) is left as it is. Returns how many were new. */
  addSlots(slots: { giorno: string; inizio: string; fine: string }[]): Promise<number>;
  /** Only a FREE slot can be deleted (a requested one has a person waiting). */
  deleteSlot(id: string): Promise<void>;
  listRoomRequests(): Promise<RoomRequestRow[]>;
  countNewRoomRequests(): Promise<number>;
  /** Moves the request and its slot together: confermata → slot confermato, annullata → slot libero again. */
  setRoomRequestState(row: RoomRequestRow, stato: RoomRequestState): Promise<void>;
  /** Removes one request for good; an active one gives its slot back. */
  deleteRoomRequest(row: RoomRequestRow): Promise<void>;
  /** Everything held about one person (privacy text: "cancellarli", art. 17): sign-ups, card, suggestions, room requests, messages. */
  deletePerson(email: string): Promise<void>;
}

export const data: Data = supabaseData;
