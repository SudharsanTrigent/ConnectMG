const ALPHABET =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

function utf8Bytes(text: string): number[] {
  const bytes: number[] = [];
  const encoded = encodeURIComponent(text);
  for (let i = 0; i < encoded.length; i++) {
    if (encoded[i] === '%') {
      bytes.push(parseInt(encoded.slice(i + 1, i + 3), 16));
      i += 2;
    } else {
      bytes.push(encoded.charCodeAt(i));
    }
  }
  return bytes;
}

/**
 * Bytes of a base64 text. Whitespace and padding are ignored; a character outside
 * the base64 alphabet makes the whole text invalid (null). Used to read picked
 * spreadsheet files (U3).
 */
export function fromBase64(text: string): Uint8Array | null {
  const clean = text.replace(/\s+/g, '').replace(/[=]+$/, '');
  if (clean.length % 4 === 1) {
    return null;
  }
  const out = new Uint8Array(Math.floor((clean.length * 3) / 4));
  let outIndex = 0;
  for (let i = 0; i < clean.length; i += 4) {
    let packed = 0;
    let count = 0;
    for (let j = 0; j < 4; j++) {
      const char = clean[i + j];
      const value = char === undefined ? 0 : ALPHABET.indexOf(char);
      if (value < 0) {
        return null;
      }
      if (char !== undefined) {
        count += 1;
      }
      packed = packed * 64 + value;
    }
    // Four 6-bit groups hold up to three bytes; `count` characters hold count - 1 of them.
    for (let b = 0; b < count - 1; b++) {
      out[outIndex++] = Math.floor(packed / 256 ** (2 - b)) % 256;
    }
  }
  return out;
}

/** Base64 of the UTF-8 bytes of the text. Used for the Basic Authorization header. */
export function toBase64(text: string): string {
  const bytes = utf8Bytes(text);
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i];
    const b = bytes[i + 1];
    const c = bytes[i + 2];
    // Pack up to three bytes into one number, then read it as four 6-bit groups.
    const packed = a * 65536 + (b ?? 0) * 256 + (c ?? 0);
    out += ALPHABET[Math.floor(packed / 262144) % 64];
    out += ALPHABET[Math.floor(packed / 4096) % 64];
    out += b === undefined ? '=' : ALPHABET[Math.floor(packed / 64) % 64];
    out += c === undefined ? '=' : ALPHABET[packed % 64];
  }
  return out;
}
