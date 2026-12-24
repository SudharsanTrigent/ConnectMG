import {
  applyRouteAnswer,
  buildRouteRequest,
  createRoutePlanner,
  MSG_NO_POSITION,
  MSG_TOO_MANY,
} from '../../../src/domain/routePlanner';
import type { RouteRequest } from '../../../src/domain/routePlanner';
import type { DirectionsRequest } from '../../../src/data/directionsSource';
import {
  AGENT_A,
  AGENT_B,
  AGENT_C,
  AGENT_D,
  AGENT_NO_POSITION,
  KNOWN_POINTS,
  ORIGIN_FAR,
  ORIGIN_NEAR,
  stop,
} from '../fixtures';

function built(
  stops: Parameters<typeof buildRouteRequest>[0],
  origin: Parameters<typeof buildRouteRequest>[1],
): RouteRequest {
  const result = buildRouteRequest(stops, origin);
  if (!result.ok) {
    throw new Error('expected a request');
  }
  return result.value;
}

const numbers = (list: { agentNumber: string }[]): string[] =>
  list.map(a => a.agentNumber);

const many = (count: number) =>
  Array.from({ length: count }, (_, i) =>
    stop(String(800000 + i), 10 + i * 0.001, 20),
  );

describe('buildRouteRequest', () => {
  it('asks for one agent from the origin, or as a round trip without it', () => {
    const withOrigin = built([AGENT_A], ORIGIN_NEAR);
    expect(withOrigin.usesOrigin).toBe(true);
    expect(withOrigin.origin).toEqual(ORIGIN_NEAR);
    expect(withOrigin.destination).toEqual({ latitude: 10.5, longitude: 20.5 });
    expect(withOrigin.waypoints).toEqual([]);
    expect(withOrigin.optimize).toBe(false);

    const alone = built([AGENT_A], null);
    expect(alone.usesOrigin).toBe(false);
    expect(alone.origin).toEqual(alone.destination);
  });

  it('lays out two agents with and without the origin and never reorders them', () => {
    const withOrigin = built([AGENT_A, AGENT_B], ORIGIN_NEAR);
    expect(withOrigin.origin).toEqual(ORIGIN_NEAR);
    expect(withOrigin.waypoints).toHaveLength(1);
    expect(withOrigin.optimize).toBe(false);
    expect(withOrigin.end).toBe(AGENT_B);

    const without = built([AGENT_A, AGENT_B], null);
    expect(without.lead).toBe(AGENT_A);
    expect(without.origin).toEqual({ latitude: 10.5, longitude: 20.5 });
    expect(without.waypoints).toEqual([]);
    expect(without.optimize).toBe(false);
  });

  it('uses the origin for three or more agents only when it is under 100 km away', () => {
    const near = built([AGENT_A, AGENT_B, AGENT_C], ORIGIN_NEAR);
    expect(near.usesOrigin).toBe(true);
    expect(numbers(near.waypointAgents)).toEqual(['900001', '900002']);
    expect(near.optimize).toBe(true);

    const far = built([AGENT_A, AGENT_B, AGENT_C], ORIGIN_FAR);
    expect(far.usesOrigin).toBe(false);
    expect(far.lead).toBe(AGENT_A);
    expect(numbers(far.waypointAgents)).toEqual(['900002']);
    expect(far.optimize).toBe(false);

    const four = built([AGENT_A, AGENT_B, AGENT_C, AGENT_D], null);
    expect(numbers(four.waypointAgents)).toEqual(['900002', '900003']);
    expect(four.optimize).toBe(true);
  });

  it('keeps agents without a position after the routed ones and never sends them', () => {
    const request = built([AGENT_NO_POSITION, AGENT_A, AGENT_B], null);
    expect(numbers(request.unrouted)).toEqual(['900005']);
    expect(JSON.stringify(request.waypoints)).not.toContain('null');
    const outcome = applyRouteAnswer(request, {
      path: KNOWN_POINTS,
      waypointOrder: [],
      legs: [],
    });
    expect(outcome.ok && numbers(outcome.value.orderedStops)).toEqual([
      '900001',
      '900002',
      '900005',
    ]);
  });

  it('fails a day with no valid position without a call', () => {
    const none = buildRouteRequest(
      [AGENT_NO_POSITION, stop('900006', 0, 0)],
      ORIGIN_NEAR,
    );
    expect(none.ok).toBe(false);
    if (!none.ok) {
      expect(none.failure).toEqual({
        kind: 'invalid',
        field: 'noRoute',
        message: MSG_NO_POSITION,
      });
    }
  });

  it('allows 23 waypoints and refuses 24, with and without the origin', () => {
    expect(buildRouteRequest(many(24), ORIGIN_NEAR).ok).toBe(true);
    const tooManyWith = buildRouteRequest(many(25), ORIGIN_NEAR);
    expect(!tooManyWith.ok && tooManyWith.failure).toEqual({
      kind: 'invalid',
      message: MSG_TOO_MANY,
    });
    expect(buildRouteRequest(many(25), null).ok).toBe(true);
    expect(buildRouteRequest(many(26), null).ok).toBe(false);
  });
});

describe('applyRouteAnswer', () => {
  const request = () =>
    built([AGENT_A, AGENT_B, AGENT_C, AGENT_D], ORIGIN_NEAR);
  const answer = (waypointOrder: unknown, legs: unknown = []) => ({
    path: KNOWN_POINTS,
    waypointOrder,
    legs,
  });
  const orderOf = (waypointOrder: unknown) => {
    const result = applyRouteAnswer(request(), answer(waypointOrder));
    return result.ok ? numbers(result.value.orderedStops) : null;
  };

  it('applies a valid waypoint order and keeps the end agent last', () => {
    expect(orderOf([2, 0, 1])).toEqual([
      '900003',
      '900001',
      '900002',
      '900004',
    ]);
  });

  it('keeps the rep order, with the line, for a wrong-length, repeated or odd order', () => {
    const rep = ['900001', '900002', '900003', '900004'];
    expect(orderOf([1, 0])).toEqual(rep);
    expect(orderOf([0, 0, 1])).toEqual(rep);
    expect(orderOf([0, 1, 7])).toEqual(rep);
    expect(orderOf(['0', '1', '2'])).toEqual(rep);
    expect(orderOf(undefined)).toEqual(rep);
    const result = applyRouteAnswer(request(), answer([1, 0]));
    expect(result.ok && result.value.path).toEqual(KNOWN_POINTS);
  });

  it('sums the leg totals and drops the totals line when a leg is odd', () => {
    const good = applyRouteAnswer(
      request(),
      answer(
        [0, 1, 2],
        [
          { distance: { value: 30000 }, duration: { value: 1800 } },
          { distance: { value: 12300 }, duration: { value: 2520 } },
        ],
      ),
    );
    expect(
      good.ok && [good.value.distanceText, good.value.durationText],
    ).toEqual(['42.3 km', '1h 12m']);
    const odd = applyRouteAnswer(
      request(),
      answer([0, 1, 2], [{ distance: { value: 'far' }, duration: {} }]),
    );
    expect(odd.ok && [odd.value.distanceText, odd.value.durationText]).toEqual([
      null,
      null,
    ]);
    expect(odd.ok && odd.value.path).toEqual(KNOWN_POINTS);
  });
});

describe('route planner', () => {
  it('sends coordinates only to the directions source', async () => {
    const seen: DirectionsRequest[] = [];
    const planner = createRoutePlanner({
      route: async directions => {
        seen.push(directions);
        return {
          ok: true,
          value: { path: KNOWN_POINTS, waypointOrder: [], legs: [] },
        };
      },
    });
    const result = await planner.routeForDay(
      [stop('900001', 10.5, 20.5, { name: 'TEST O"Brien' }), AGENT_B],
      null,
    );
    expect(result.ok).toBe(true);
    expect(Object.keys(seen[0]).sort()).toEqual([
      'destination',
      'optimize',
      'origin',
      'waypoints',
    ]);
    expect(JSON.stringify(seen[0])).not.toContain('TEST');
  });
});
