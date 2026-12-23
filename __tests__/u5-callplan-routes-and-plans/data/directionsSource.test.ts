import {
  createDirectionsSource,
  DIRECTIONS_URL,
  MSG_NO_ROUTE,
  MSG_ROUTE_UNREADABLE,
} from '../../../src/data/directionsSource';
import type { DirectionsRequest } from '../../../src/data/directionsSource';
import { createRoutePlanner } from '../../../src/domain/routePlanner';
import {
  AGENT_A,
  AGENT_B,
  AGENT_C,
  DIRECTIONS_DENIED,
  DIRECTIONS_LIMIT,
  DIRECTIONS_MALFORMED,
  DIRECTIONS_ZERO,
  directionsOk,
  fetchOf,
  KNOWN_POINTS,
  neverFetch,
  stop,
  TEST_MAP_KEY,
} from '../fixtures';
import type { FetchImpl } from '../fixtures';

const REQUEST: DirectionsRequest = {
  origin: { latitude: 10.5, longitude: 20.5 },
  destination: { latitude: 10.54, longitude: 20.5 },
  waypoints: [{ latitude: 10.52, longitude: 20.5 }],
  optimize: false,
};

const sourceOf = (fetchImpl: FetchImpl, key: string | null = TEST_MAP_KEY) =>
  createDirectionsSource({ readKey: () => key, fetchImpl });

const allLogs = (): string =>
  [console.warn, console.error, console.log]
    .flatMap(spy => (spy as jest.Mock).mock.calls)
    .map(call => call.join(' '))
    .join('\n');

describe('directions source', () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  it('sends one GET with coordinates only, never a name, number or address', async () => {
    const { fetchImpl, calls } = fetchOf(() => directionsOk());
    const planner = createRoutePlanner(sourceOf(fetchImpl));
    const agents = [
      stop('900001', 10.5, 20.5, {
        name: 'TEST O"Brien',
        address: '9 Test St',
      }),
      AGENT_B,
      AGENT_C,
      stop('900009', 10.56, 20.5),
    ];
    const result = await planner.routeForDay(agents, null);
    expect(result.ok).toBe(true);
    expect(calls).toHaveLength(1);
    expect(calls[0].method).toBe('GET');
    const url = decodeURIComponent(calls[0].url);
    expect(calls[0].url.startsWith(DIRECTIONS_URL)).toBe(true);
    expect(url).toContain('origin=10.500000,20.500000');
    expect(url).toContain('waypoints=optimize:true|10.520000,20.500000');
    expect(url).not.toMatch(/TEST|Brien|Test St|90000/);
  });

  it('returns the decoded line, the order and the legs of an OK answer', async () => {
    const { fetchImpl } = fetchOf(() => directionsOk({ order: [0] }));
    const result = await sourceOf(fetchImpl).route(REQUEST);
    expect(result.ok && result.value.path).toEqual(KNOWN_POINTS);
    expect(result.ok && result.value.waypointOrder).toEqual([0]);
  });

  it('maps each status to its failure and names only the status word', async () => {
    const answerFor = async (body: unknown) =>
      sourceOf(fetchOf(() => body).fetchImpl).route(REQUEST);

    const zero = await answerFor(DIRECTIONS_ZERO);
    expect(!zero.ok && zero.failure).toEqual({
      kind: 'invalid',
      field: 'noRoute',
      message: MSG_NO_ROUTE,
    });

    const denied = await answerFor(DIRECTIONS_DENIED);
    expect(!denied.ok && denied.failure.kind).toBe('server');
    expect(JSON.stringify(denied)).toContain('REQUEST_DENIED');
    expect(JSON.stringify(denied)).not.toContain('TEST denied');

    const limit = await answerFor(DIRECTIONS_LIMIT);
    expect(JSON.stringify(limit)).toContain('OVER_QUERY_LIMIT');

    const odd = await answerFor(DIRECTIONS_MALFORMED);
    expect(!odd.ok && odd.failure).toMatchObject({
      kind: 'server',
      message: MSG_ROUTE_UNREADABLE,
    });

    const badLine = await answerFor(directionsOk({ line: 'abc def' }));
    expect(!badLine.ok && badLine.failure).toMatchObject({
      message: MSG_ROUTE_UNREADABLE,
    });
    const noLine = await answerFor(directionsOk({ line: 12 }));
    expect(noLine.ok).toBe(false);
  });

  it('fails on an HTTP error or a thrown fetch without keeping the thrown text', async () => {
    const http: FetchImpl = async () => ({
      ok: false,
      status: 503,
      json: async () => ({}),
    });
    const down = await sourceOf(http).route(REQUEST);
    expect(!down.ok && down.failure).toMatchObject({
      kind: 'server',
      status: 503,
    });
    const throwing: FetchImpl = async url => {
      throw new Error(`boom ${url}`);
    };
    const lost = await sourceOf(throwing).route(REQUEST);
    expect(!lost.ok && lost.failure).toEqual({ kind: 'network' });
    expect(JSON.stringify(lost)).not.toContain(TEST_MAP_KEY);
  });

  it('gives up after 20 seconds even when the fetch ignores the abort', async () => {
    jest.useFakeTimers();
    const { fetchImpl, calls } = neverFetch();
    const pending = sourceOf(fetchImpl).route(REQUEST);
    await jest.advanceTimersByTimeAsync(19999);
    let settled = false;
    pending.then(() => {
      settled = true;
    });
    await Promise.resolve();
    expect(settled).toBe(false);
    await jest.advanceTimersByTimeAsync(1);
    const result = await pending;
    expect(!result.ok && result.failure).toEqual({ kind: 'network' });
    expect(calls[0].signal.aborted).toBe(true);
  });

  it('ends at once on the caller abort, with no warning line', async () => {
    const { fetchImpl, calls } = neverFetch();
    const outside = new AbortController();
    const pending = sourceOf(fetchImpl).route(REQUEST, outside.signal);
    await Promise.resolve();
    outside.abort();
    const result = await pending;
    expect(!result.ok && result.failure).toEqual({ kind: 'network' });
    expect(calls[0].signal.aborted).toBe(true);
    expect(allLogs()).toBe('');

    const already = new AbortController();
    already.abort();
    const before = calls.length;
    await sourceOf(fetchImpl).route(REQUEST, already.signal);
    expect(calls).toHaveLength(before);
  });

  it('with no key returns the config failure naming the setting and makes no call', async () => {
    const { fetchImpl, calls } = fetchOf(() => directionsOk());
    const result = await sourceOf(fetchImpl, null).route(REQUEST);
    expect(!result.ok && result.failure).toEqual({
      kind: 'config',
      missing: ['GOOGLE_MAPS_KEY'],
    });
    expect(calls).toHaveLength(0);
  });

  it('writes no key, coordinate, line or name to any log', async () => {
    const throwing: FetchImpl = async url => {
      throw new Error(`boom ${url}`);
    };
    await sourceOf(throwing).route(REQUEST);
    await sourceOf(fetchOf(() => DIRECTIONS_DENIED).fetchImpl).route(REQUEST);
    await sourceOf(
      fetchOf(() => directionsOk({ line: '~~~' })).fetchImpl,
    ).route(REQUEST);
    await createRoutePlanner(
      sourceOf(fetchOf(() => directionsOk()).fetchImpl),
    ).routeForDay([AGENT_A, AGENT_B], null);
    const logs = allLogs();
    expect(logs).toContain('route.failure');
    expect(logs).not.toMatch(
      /map-key|10\.5|20\.5|origin=|TEST|900001|~~~|googleapis/,
    );
  });
});
