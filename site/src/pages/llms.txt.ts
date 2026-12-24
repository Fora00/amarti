import type { APIRoute } from "astro";
import { getCollection } from "astro:content";
import { llmsTxt } from "@factory/common";
import { site } from "../site.config.ts";
import { faq } from "../faq.ts";
import { eventSummary } from "../lib/when.ts";
import { isUpcoming } from "@factory/common/calendar";
import { i18n } from "../i18n/dictionaries.ts";

const t = i18n.useTranslations("it");

export const GET: APIRoute = async () => {
  const eventi = (await getCollection("eventi")).filter((event) => !event.data.noindex && isUpcoming(event.data));
  const prodotti = (await getCollection("prodotti")).filter((product) => !product.data.noindex);

  return new Response(
    llmsTxt({
      config: site,
      sections: [
        {
          title: "Home",
          links: [{ title: site.name, path: "/", summary: site.description }],
        },
        {
          title: "Pagine",
          links: [
            { title: t("events.title"), path: "/eventi/", summary: t("events.lead") },
            { title: t("services.title"), path: "/servizi/", summary: t("services.lead") },
            { title: t("room.title"), path: "/servizi/prenota/", summary: t("room.lead") },
            { title: t("shop.title"), path: "/negozio/", summary: t("shop.lead") },
            { title: t("about.title"), path: "/chi-sono/", summary: t("about.lead") },
          ],
        },
        {
          title: "Domande frequenti",
          links: faq.map((item) => ({ title: item.question, path: "/#faq", summary: item.answer })),
        },
        {
          title: "Prossimi laboratori",
          links: eventi.map((event) => ({
            title: event.data.title,
            path: `/eventi/${event.id}/`,
            summary: eventSummary(event.data),
          })),
        },
        {
          title: "Negozio",
          links: prodotti.map((product) => ({
            title: product.data.title,
            path: `/negozio/${product.id}/`,
            summary: product.data.summary,
          })),
        },
      ],
    }),
    { headers: { "Content-Type": "text/plain; charset=utf-8" } },
  );
};
