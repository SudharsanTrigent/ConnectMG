/**
 * Mock answers and invented data for the U5 tests: Google Directions (E2) and
 * getCallPlan weeks for Work and Create. Every name and number starts with TEST;
 * nothing here is copied from a real server and no value is a key or a password.
 */
import type { TransportResponse } from '../../src/data/transport';
import type { LatLng } from '../../src/core/geo';
import type { PlannedVisit, ScheduledAgent } from '../../src/domain/callPlan';
import { dayOfDate } from '../../src/domain/weeks';
import {
  NOW,
  planBody,
  plannedVisit,
  R3_EMPTY,
  summary,
  TEST_USERNAME,
  visitRow,
} from '../u4-callplan-search-and-schedule/fixtures';

export {
  NOW,
  planBody,
  plannedVisit,
  R3_EMPTY,
  summary,
  TEST_USERNAME,
  visitRow,
};

/** Monday of the test week (the tablet clock is Wednesday 16 December 2026). */
export const WEEK = '2026-12-14';
export const NEXT_WEEK = '2026-12-21';
export const PAST_WEEK = '2026-12-07';
export const TEST_MAP_KEY = 'test-map-key-0123456789abcdef';

/** A scheduled agent with a position near (10.5, 20.5), which is open water. */
export function stop(
  number: string,
  latitude: number | null,
  longitude: number | null,
  overrides: Partial<ScheduledAgent> = {},
): ScheduledAgent {
  return { ...summary(number, { latitude, longitude }), ...overrides };
}

export const AGENT_A = stop('900001', 10.5, 20.5);
export const AGENT_B = stop('900002', 10.52, 20.5);
export const AGENT_C = stop('900003', 10.54, 20.5);
export const AGENT_D = stop('900004', 10.56, 20.5);
export const AGENT_NO_POSITION = stop('900005', null, null);

/** About 11 km from the agents above. */
export const ORIGIN_NEAR: LatLng = { latitude: 10.4, longitude: 20.5 };
/** More than 100 km from them. */
export const ORIGIN_FAR: LatLng = { latitude: 12.5, longitude: 20.5 };

/** Google's own documentation example: three points. */
export const KNOWN_LINE = '_p~iF~ps|U_ulLnnqC_mqNvxq`@';
export const KNOWN_POINTS: LatLng[] = [
  { latitude: 38.5, longitude: -120.2 },
  { latitude: 40.7, longitude: -120.95 },
  { latitude: 43.252, longitude: -126.453 },
];

const GOOD_LEGS = [
  { distance: { value: 30000, text: '30 km' }, duration: { value: 1800 } },
  { distance: { value: 12300, text: '12.3 km' }, duration: { value: 2520 } },
];

/** A Directions answer with status OK. */
export function directionsOk(
  options: { order?: unknown; legs?: unknown; line?: unknown } = {},
): Record<string, unknown> {
  return {
    status: 'OK',
    routes: [
      {
        overview_polyline: { points: options.line ?? KNOWN_LINE },
        waypoint_order: options.order ?? [],
        legs: options.legs ?? GOOD_LEGS,
      },
    ],
  };
}

export const DIRECTIONS_ZERO = { status: 'ZERO_RESULTS', routes: [] };
export const DIRECTIONS_DENIED = {
  status: 'REQUEST_DENIED',
  routes: [],
  error_message: 'TEST denied',
};
export const DIRECTIONS_LIMIT = { status: 'OVER_QUERY_LIMIT', routes: [] };
export const DIRECTIONS_MALFORMED = { nothing: 'here' };

export interface FetchCall {
  url: string;
  method?: string;
  signal: AbortSignal;
}

export type FetchImpl = (
  url: string,
  init: { method: 'GET'; signal: AbortSignal },
) => Promise<{ ok: boolean; status: number; json: () => Promise<unknown> }>;

/** A fetch double answering each call with `decide(url)`; it records every call. */
export function fetchOf(decide: (url: string, call: number) => unknown): {
  fetchImpl: FetchImpl;
  calls: FetchCall[];
} {
  const calls: FetchCall[] = [];
  const fetchImpl: FetchImpl = async (url, init) => {
    calls.push({ url, method: init.method, signal: init.signal });
    const answer = await decide(url, calls.length);
    return { ok: true, status: 200, json: async () => answer };
  };
  return { fetchImpl, calls };
}

/** A fetch that never answers (the signal is ignored on purpose). */
export function neverFetch(): { fetchImpl: FetchImpl; calls: FetchCall[] } {
  const calls: FetchCall[] = [];
  const fetchImpl: FetchImpl = (url, init) => {
    calls.push({ url, method: init.method, signal: init.signal });
    return new Promise(() => undefined);
  };
  return { fetchImpl, calls };
}

/** getCallPlan answers. */
export const R3_WEEK_WORK = planBody([
  ['2026-12-14', visitRow('TEST-0001', '900101', { AgentName: 'TEST One' })],
  ['2026-12-14', visitRow('TEST-0002', '900102', { AgentName: 'TEST Two' })],
  ['2026-12-16', visitRow('TEST-0003', '900103', { AgentLatitude: '' })],
]);
export const R3_WEEK_NEXT = planBody([
  ['2026-12-22', visitRow('TEST-0010', '900110')],
]);
export const R3_WEEK_PAST = planBody([
  ['2026-12-08', visitRow('TEST-0020', '900120')],
]);
export const R3_WEEK_EMPTY: unknown[] = [];
export const R3_FAILURE: TransportResponse = {
  status: 500,
  body: { message: 'AppException: TEST call plan is down (Code: 500)' },
};

/** Visits as the reads would return them, for tests below the gateway. */
export function visitsOfWeek(): PlannedVisit[] {
  return [
    plannedVisit('TEST-0001', '900101', '2026-12-14'),
    plannedVisit('TEST-0002', '900102', '2026-12-14'),
    plannedVisit('TEST-0003', '900103', '2026-12-16', {
      latitude: null,
      longitude: null,
    }),
  ];
}

export { dayOfDate };
