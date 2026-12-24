import { readConfig } from '../config/config';
import { DIRECTIONS_TIMEOUT_MS, MAX_ENCODED_LINE } from '../config/settings';
import type { LatLng } from '../core/geo';
import { log } from '../core/logger';
import { decodePolyline } from '../core/polyline';
import { fail, ok } from '../core/result';
import type { Result } from '../core/result';

/**
 * The only caller of Google Directions (E2; NFR1.6, NFR1.7, NFR1.9, NFR1.10,
 * NFR2.1). One GET per day with an abort timer. The request address holds the
 * key: it is built here and never logged, returned or put into a failure. The
 * request type holds coordinates only, so no name, number or address can be sent.
 */
export interface DirectionsRequest {
  origin: LatLng;
  destination: LatLng;
  waypoints: LatLng[];
  /** Ask Google to reorder the waypoints. */
  optimize: boolean;
}

/** The route line is decoded and checked; the order and the totals are checked by the planner. */
export interface DirectionsAnswer {
  path: LatLng[];
  waypointOrder: unknown;
  legs: unknown;
}

export const DIRECTIONS_URL =
  'https://maps.googleapis.com/maps/api/directions/json';
export const MSG_ROUTE_UNREADABLE = 'The route could not be read';
export const MSG_NO_ROUTE = 'No route found for this day';

export interface DirectionsDeps {
  fetchImpl: (
    url: string,
    init: { method: 'GET'; signal: AbortSignal },
  ) => Promise<{ ok: boolean; status: number; json: () => Promise<unknown> }>;
  /** The map key from the config module, or null when it is not set. */
  readKey: () => string | null;
  timeoutMs: number;
}

const defaultDeps = (): DirectionsDeps => ({
  fetchImpl: (url, init) => fetch(url, init),
  readKey: () => {
    const config = readConfig();
    return config.ok ? config.value.mapsKey : null;
  },
  timeoutMs: DIRECTIONS_TIMEOUT_MS,
});

export interface DirectionsSource {
  /** `signal` is the caller's own abort; an abort ends the call as a network failure. */
  route(
    request: DirectionsRequest,
    signal?: AbortSignal,
  ): Promise<Result<DirectionsAnswer>>;
}

type Obj = Record<string, unknown>;

function isObject(value: unknown): value is Obj {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

const point = (p: LatLng): string =>
  `${p.latitude.toFixed(6)},${p.longitude.toFixed(6)}`;

/** Builds the request address. Only this module sees it. */
function addressOf(request: DirectionsRequest, key: string): string {
  const parts = [
    `origin=${point(request.origin)}`,
    `destination=${point(request.destination)}`,
    'mode=driving',
  ];
  if (request.waypoints.length > 0) {
    const list = request.waypoints.map(point);
    const text = request.optimize ? ['optimize:true', ...list] : list;
    parts.push(`waypoints=${encodeURIComponent(text.join('|'))}`);
  }
  parts.push(`key=${encodeURIComponent(key)}`);
  return `${DIRECTIONS_URL}?${parts.join('&')}`;
}

function unreadable<T = never>(): Result<T> {
  log('warn', 'route.failure', 'server');
  return fail({ kind: 'server', status: 200, message: MSG_ROUTE_UNREADABLE });
}

/** Keeps the status word only, never any other text from the answer. */
function statusWord(status: string): string {
  return /^[A-Z_]{3,30}$/.test(status) ? status : 'UNKNOWN';
}

function answerOf(body: unknown): Result<DirectionsAnswer> {
  if (!isObject(body) || typeof body.status !== 'string') {
    return unreadable();
  }
  if (body.status === 'ZERO_RESULTS') {
    return fail({ kind: 'invalid', field: 'noRoute', message: MSG_NO_ROUTE });
  }
  if (body.status !== 'OK') {
    log('warn', 'route.failure', 'server');
    return fail({
      kind: 'server',
      status: 200,
      message: `The route service answered ${statusWord(body.status)}`,
    });
  }
  const first: unknown = Array.isArray(body.routes) ? body.routes[0] : null;
  if (!isObject(first) || !isObject(first.overview_polyline)) {
    return unreadable();
  }
  const line = first.overview_polyline.points;
  if (typeof line !== 'string' || line.length > MAX_ENCODED_LINE) {
    return unreadable();
  }
  const decoded = decodePolyline(line);
  if (!decoded.ok || decoded.value.length === 0) {
    return unreadable();
  }
  return ok({
    path: decoded.value,
    waypointOrder: first.waypoint_order,
    legs: first.legs,
  });
}

export function createDirectionsSource(
  overrides: Partial<DirectionsDeps> = {},
): DirectionsSource {
  const deps: DirectionsDeps = { ...defaultDeps(), ...overrides };
  return {
    async route(request, outside) {
      const key = deps.readKey();
      if (key === null) {
        return fail({ kind: 'config', missing: ['GOOGLE_MAPS_KEY'] });
      }
      if (outside?.aborted) {
        return fail({ kind: 'network' });
      }
      const controller = new AbortController();
      let timer: ReturnType<typeof setTimeout> | undefined;
      let onOutside: (() => void) | undefined;
      const stopped = new Promise<'stopped'>(resolve => {
        timer = setTimeout(() => {
          controller.abort();
          resolve('stopped');
        }, deps.timeoutMs);
        onOutside = () => {
          controller.abort();
          resolve('stopped');
        };
        outside?.addEventListener('abort', onOutside);
      });
      try {
        const work = (async (): Promise<Result<DirectionsAnswer>> => {
          const response = await deps.fetchImpl(addressOf(request, key), {
            method: 'GET',
            signal: controller.signal,
          });
          if (!response.ok) {
            log('warn', 'route.failure', 'server');
            return fail({
              kind: 'server',
              status: response.status,
              message: `The route service answered HTTP ${response.status}`,
            });
          }
          return answerOf(await response.json());
        })();
        const first = await Promise.race([work, stopped]);
        if (first === 'stopped') {
          // Let the abandoned call finish quietly.
          work.catch(() => undefined);
          if (!outside?.aborted) {
            log('warn', 'route.failure', 'network');
          }
          return fail({ kind: 'network' });
        }
        return first;
      } catch {
        // The original error can carry the address with the key: it is dropped here.
        if (!outside?.aborted) {
          log('warn', 'route.failure', 'network');
        }
        return fail({ kind: 'network' });
      } finally {
        clearTimeout(timer);
        if (onOutside) {
          outside?.removeEventListener('abort', onOutside);
        }
      }
    },
  };
}

export const directionsSource: DirectionsSource = createDirectionsSource();
