import { readConfig } from '../config/config';
import { GEOCODE_TIMEOUT_MS } from '../config/settings';
import { log } from '../core/logger';
import { fail, ok } from '../core/result';
import type { Result } from '../core/result';
import type { Centre } from '../domain/callPlan';

/**
 * The only caller of Google Geocoding (E2; NFR1.13, NFR1.16, NFR2.1, NFR7.6).
 * One `fetch` per search with an abort timer. The request address holds the
 * key: it is built here and never passed to the logger or put into an error.
 */
export interface GeocodeHit {
  centre: Centre;
  /** The full address Google returned. */
  address: string;
}

export const GEOCODE_URL = 'https://maps.googleapis.com/maps/api/geocode/json';
export const MSG_GEOCODE_FAILED = 'The place search is not available.';

export interface GeocodingDeps {
  fetchImpl: (
    url: string,
    init: { signal: AbortSignal },
  ) => Promise<{ ok: boolean; status: number; json: () => Promise<unknown> }>;
  /** The map key from the config module, or null when it is not set. */
  readKey: () => string | null;
  timeoutMs: number;
}

const defaultDeps = (): GeocodingDeps => ({
  fetchImpl: (url, init) => fetch(url, init),
  readKey: () => {
    const config = readConfig();
    return config.ok ? config.value.mapsKey : null;
  },
  timeoutMs: GEOCODE_TIMEOUT_MS,
});

export interface GeocodingSource {
  /** `ok(null)` means no place was found. */
  search(address: string): Promise<Result<GeocodeHit | null>>;
}

type Obj = Record<string, unknown>;

function isObject(value: unknown): value is Obj {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function hitOf(body: unknown): Result<GeocodeHit | null> {
  if (!isObject(body) || typeof body.status !== 'string') {
    return unreadable();
  }
  if (body.status === 'ZERO_RESULTS') {
    return ok(null);
  }
  if (body.status !== 'OK' || !Array.isArray(body.results)) {
    return unreadable();
  }
  const first: unknown = body.results[0];
  if (first === undefined) {
    return ok(null);
  }
  if (!isObject(first) || !isObject(first.geometry)) {
    return unreadable();
  }
  const location = first.geometry.location;
  if (
    !isObject(location) ||
    typeof location.lat !== 'number' ||
    typeof location.lng !== 'number' ||
    !Number.isFinite(location.lat) ||
    !Number.isFinite(location.lng)
  ) {
    return unreadable();
  }
  return ok({
    centre: { latitude: location.lat, longitude: location.lng },
    address:
      typeof first.formatted_address === 'string'
        ? first.formatted_address
        : '',
  });
}

function unreadable<T = never>(): Result<T> {
  log('warn', 'gateway.failure', 'server');
  return fail({ kind: 'server', status: 200, message: MSG_GEOCODE_FAILED });
}

export function createGeocodingSource(
  overrides: Partial<GeocodingDeps> = {},
): GeocodingSource {
  const deps: GeocodingDeps = { ...defaultDeps(), ...overrides };
  return {
    async search(address) {
      const key = deps.readKey();
      if (key === null) {
        return fail({ kind: 'config', missing: ['GOOGLE_MAPS_KEY'] });
      }
      const controller = new AbortController();
      let timer: ReturnType<typeof setTimeout> | undefined;
      const timedOut = new Promise<'timeout'>(resolve => {
        timer = setTimeout(() => {
          controller.abort();
          resolve('timeout');
        }, deps.timeoutMs);
      });
      try {
        const url = `${GEOCODE_URL}?address=${encodeURIComponent(
          address,
        )}&key=${encodeURIComponent(key)}`;
        const work = (async () => {
          const response = await deps.fetchImpl(url, {
            signal: controller.signal,
          });
          if (!response.ok) {
            return unreadable<GeocodeHit | null>();
          }
          return hitOf(await response.json());
        })();
        const first = await Promise.race([work, timedOut]);
        if (first === 'timeout') {
          // Let the abandoned call finish quietly.
          work.catch(() => undefined);
          log('warn', 'gateway.failure', 'network');
          return fail({ kind: 'network' });
        }
        return first;
      } catch {
        // The original error can carry the address with the key: it is dropped here.
        log('warn', 'gateway.failure', 'network');
        return fail({ kind: 'network' });
      } finally {
        clearTimeout(timer);
      }
    },
  };
}

export const geocodingSource: GeocodingSource = createGeocodingSource();
