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
