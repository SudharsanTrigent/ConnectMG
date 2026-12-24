import {
  centreOf,
  distanceMetres,
  isValidPosition,
} from '../../../src/core/geo';
import { decodePolyline } from '../../../src/core/polyline';
import { KNOWN_LINE, KNOWN_POINTS } from '../fixtures';

/** Encodes one signed value the way Google does, to build test lines. */
function encode(value: number): string {
  let rest = value < 0 ? -2 * value - 1 : 2 * value;
  let text = '';
  while (rest >= 32) {
    text += String.fromCharCode(32 + (rest % 32) + 63);
    rest = Math.floor(rest / 32);
  }
  return text + String.fromCharCode(rest + 63);
}

describe('polyline decoder', () => {
  it('decodes a known line into its points', () => {
    const result = decodePolyline(KNOWN_LINE);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value).toEqual(KNOWN_POINTS);
    }
  });

  it('reads an empty line as no points', () => {
    expect(decodePolyline('')).toEqual({ ok: true, value: [] });
  });

  it('fails on malformed text and never returns partial points', () => {
    // A character outside the encoding, text that ends inside a value, and a half pair.
    ['abc def', KNOWN_LINE.slice(0, 7), '_p~iF'].forEach(text => {
      const result = decodePolyline(text);
      expect(result.ok).toBe(false);
    });
  });

  it('fails on a point outside the latitude range and on an over-long line', () => {
    expect(decodePolyline(`${encode(91 * 1e5)}${encode(0)}`).ok).toBe(false);
    expect(decodePolyline(`${encode(10 * 1e5)}${encode(181 * 1e5)}`).ok).toBe(
      false,
    );
    expect(decodePolyline('?'.repeat(100001)).ok).toBe(false);
  });
});

describe('geo helpers', () => {
  it('measures a degree of longitude on the equator at about 111 km', () => {
    const metres = distanceMetres(
      { latitude: 0, longitude: 0 },
      { latitude: 0, longitude: 1 },
    );
    expect(metres).toBeGreaterThan(111000);
    expect(metres).toBeLessThan(111400);
    expect(
      distanceMetres(
        { latitude: 5, longitude: 5 },
        { latitude: 5, longitude: 5 },
      ),
    ).toBe(0);
  });

  it('accepts only finite in-range positions that are not 0 and 0', () => {
    expect(isValidPosition(10.5, 20.5)).toBe(true);
    expect(isValidPosition(null, 20.5)).toBe(false);
    expect(isValidPosition(10.5, undefined)).toBe(false);
    expect(isValidPosition(NaN, 1)).toBe(false);
    expect(isValidPosition(91, 1)).toBe(false);
    expect(isValidPosition(1, -181)).toBe(false);
    expect(isValidPosition(0, 0)).toBe(false);
  });

  it('finds the centre as the average position', () => {
    expect(
      centreOf([
        { latitude: 10, longitude: 20 },
        { latitude: 12, longitude: 24 },
      ]),
    ).toEqual({ latitude: 11, longitude: 22 });
  });
});
