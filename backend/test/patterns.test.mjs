// The site's `pattern` attributes and the server's checks must agree: what the
// browser lets through and the server refuses costs the visitor the whole form.
import { test } from "node:test";
import assert from "node:assert/strict";

import { EMAIL_PATTERN, PHONE_PATTERN, TEXT_PATTERN } from "../../site/src/lib/patterns.ts";
import { looksLikeEmail, looksLikePhone, sameSignup } from "../supabase/functions/_shared/specs.ts";

// As the browser compiles a `pattern`.
const browser = (p) => new RegExp(`^(?:${p})$`, "v");

test("email: browser and server agree", () => {
  for (const s of ["mario@gmail.com", " mario@gmail.com ", "a.b+c@x.co.uk", "mario@gmail", "mario@gmail.", "mario", "@x.it", "a b@x.it", "a@b@c.it"]) {
    assert.equal(browser(EMAIL_PATTERN).test(s), looksLikeEmail(s.trim()), s);
  }
});

test("phone: browser and server agree", () => {
  for (const s of ["3451234567", " +39 345 123 4567 ", "(0464) 12-34-56", "0464/123456", "345.123.4567", "12345", "1234567890123456", "chiamami", "345 1234567 (sera)", "+", "++39345123456"]) {
    assert.equal(browser(PHONE_PATTERN).test(s), looksLikePhone(s.trim()), s);
  }
});

test("a name made of spaces is stopped in the browser", () => {
  assert.equal(browser(TEXT_PATTERN).test("   "), false);
  assert.equal(browser(TEXT_PATTERN).test(" Anna Maria "), true);
});

test("the same person twice on a course is one sign-up; a child or a cancelled one is not", () => {
  const a = { event_id: "x", email: "Anna@example.com", nome: "Anna", cognome: "Rossi", status: "iscritta" };
  assert.equal(sameSignup(a, { ...a, email: "anna@example.com", nome: "anna" }), true);
  assert.equal(sameSignup(a, { ...a, nome: "Luca" }), false);
  assert.equal(sameSignup({ ...a, status: "annullata" }, a), false);
});
