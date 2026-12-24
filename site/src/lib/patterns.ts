/**
 * `pattern` attributes for the public forms. The browser's own check for
 * type="email" accepts `mario@gmail` and type="tel" accepts anything; the edge
 * functions refuse both and answer with a redirect, so the visitor would find
 * the whole form empty. These say the same as `looksLikeEmail` /
 * `looksLikePhone` in backend/supabase/functions/_shared/specs.ts
 * (backend/test/patterns.test.mjs compares the two). Compiled by the browser
 * with the `v` flag: ( ) / - are escaped inside a class.
 */
export const EMAIL_PATTERN = String.raw`\s*[^\s@]+@[^\s@]+\.[^\s@.]+\s*`;
export const PHONE_PATTERN = String.raw`\s*\+?(?:[\s.\/\(\)\-]*\d){6,15}[\s.\/\(\)\-]*`;
/** A required text field: not only spaces (the server trims). */
export const TEXT_PATTERN = String.raw`.*\S.*`;
