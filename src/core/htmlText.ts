/**
 * Server text can arrive HTML-encoded (for example `MOUTRAY &amp; ASSOCIATES`).
 * The app shows text as plain text, never as markup, so it is decoded once here
 * at the data boundary. Decoding runs a single pass: `&amp;lt;` becomes `&lt;`,
 * not `<`, so text is never decoded twice.
 */
const NAMED: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
};

const ENTITY = /&(#[0-9]{1,7}|#[xX][0-9a-fA-F]{1,6}|[a-zA-Z]+);/g;

function codePoint(value: number): string | null {
  // Out of range, surrogate halves and the null character are left as written.
  if (
    !Number.isInteger(value) ||
    value <= 0 ||
    value > 0x10ffff ||
    (value >= 0xd800 && value <= 0xdfff)
  ) {
    return null;
  }
  return String.fromCodePoint(value);
}

/** Decodes HTML character references; anything it does not know stays as written. */
export function decodeHtmlEntities(text: string): string {
  if (!text.includes('&')) {
    return text;
  }
  return text.replace(ENTITY, (whole, body: string) => {
    if (body.startsWith('#x') || body.startsWith('#X')) {
      return codePoint(parseInt(body.slice(2), 16)) ?? whole;
    }
    if (body.startsWith('#')) {
      return codePoint(parseInt(body.slice(1), 10)) ?? whole;
    }
    return NAMED[body.toLowerCase()] ?? whole;
  });
}
