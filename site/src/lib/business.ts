import {
  localBusinessLd as commonLocalBusinessLd,
  withLocalBusiness as withBusiness,
  type JsonLdNode,
} from "@factory/common";
import { site } from "../site.config.ts";

/**
 * Her shop as a `LocalBusiness`, retyped over the Organization `@id` that
 * every page's base graph already carries — one node, not two publishers.
 *
 * Only what is known and shown on the page: name, address, Instagram. Hours,
 * phone, `geo` (Google wants ≥ 5 decimals; nobody has measured the door) and
 * `priceRange` are left out until Martina gives them — an empty or guessed
 * property is worse than none. Plain `LocalBusiness`: she runs workshops *and*
 * a concept store, and no single subtype says both (plan/DECISIONS.md).
 * The builder lives in `@factory/common` since letizia needed it too (2026-12-01).
 */
export const address = {
  streetAddress: "Piazza Malfatti 10",
  postalCode: "38068",
  addressLocality: "Rovereto",
  addressRegion: "TN",
  addressCountry: "IT",
} as const;

export function localBusinessLd(locale: string): JsonLdNode {
  return commonLocalBusinessLd(site, {
    locale,
    address,
    hasMap: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      `aMarticeramics Lab, ${address.streetAddress}, ${address.addressLocality}`,
    )}`,
  });
}

/** The base graph with the Organization swapped for the LocalBusiness above. */
export function withLocalBusiness(nodes: JsonLdNode[], locale: string): JsonLdNode[] {
  return withBusiness(nodes, localBusinessLd(locale));
}
