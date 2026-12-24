import { MAX_ENCODED_LINE, MAX_ROUTE_POINTS } from '../config/settings';
import { fail, ok } from './result';
import type { Result } from './result';
import type { LatLng } from './geo';

const MSG_BAD_LINE = 'The route could not be read';

const bad = <T = never>(): Result<T> =>
  fail({ kind: 'invalid', message: MSG_BAD_LINE });

/**
 * Decodes Google's encoded line (5 decimal places) into points (NFR1.10).
 * Malformed text gives a failure and never partial points. An empty text is an
 * empty line.
 */
export function decodePolyline(text: string): Result<LatLng[]> {
  if (text.length > MAX_ENCODED_LINE) {
    return bad();
  }
  const points: LatLng[] = [];
  let index = 0;
  let latitude = 0;
  let longitude = 0;

  // Reads one signed value; null when the text ends inside it or holds a bad character.
  const next = (): number | null => {
    let result = 0;
    let scale = 1;
    for (let chunks = 0; chunks < 7; chunks += 1) {
      if (index >= text.length) {
        return null;
      }
      const code = text.charCodeAt(index) - 63;
      index += 1;
      if (code < 0 || code > 63) {
        return null;
      }
      result += (code % 32) * scale;
      scale *= 32;
      if (code < 0x20) {
        const half = Math.floor(result / 2);
        return result % 2 === 1 ? -(half + 1) : half;
      }
    }
    return null;
  };

  while (index < text.length) {
    const dLat = next();
    const dLng = next();
    if (dLat === null || dLng === null) {
      return bad();
    }
    latitude += dLat;
    longitude += dLng;
    const point = { latitude: latitude / 1e5, longitude: longitude / 1e5 };
    if (Math.abs(point.latitude) > 90 || Math.abs(point.longitude) > 180) {
      return bad();
    }
    points.push(point);
    if (points.length > MAX_ROUTE_POINTS) {
      return bad();
    }
  }
  return ok(points);
}
