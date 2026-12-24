import { ORIGIN_LIMIT_KM, WAYPOINT_LIMIT } from '../config/settings';
import { centreOf, distanceMetres, isValidPosition } from '../core/geo';
import type { LatLng } from '../core/geo';
import { fail, ok } from '../core/result';
import type { Result } from '../core/result';
import { directionsSource } from '../data/directionsSource';
import type {
  DirectionsAnswer,
  DirectionsRequest,
  DirectionsSource,
} from '../data/directionsSource';
import type { ScheduledAgent } from './callPlan';

export const MSG_NO_POSITION = "None of this day's agents has a position";
export const MSG_TOO_MANY = 'Too many stops for one route';

/** What goes to Google, plus how to map its answer back to agents. */
export interface RouteRequest extends DirectionsRequest {
  usesOrigin: boolean;
  /** The first agent when it is the start of the route (no origin used). */
  lead: ScheduledAgent | null;
  waypointAgents: ScheduledAgent[];
  /** The last routed agent. */
  end: ScheduledAgent;
  /** Agents with no valid position, kept after the routed ones. */
  unrouted: ScheduledAgent[];
}

/** The route of one day (functional-spec Contract Changes). */
export interface DayRoute {
  /** The day's agents in route order. */
  orderedStops: ScheduledAgent[];
  /** The decoded line for the map. */
  path: LatLng[];
  /** For example "42.3 km", or null when Google gave no totals. */
  distanceText: string | null;
  /** For example "1h 12m", or null. */
  durationText: string | null;
  /** The origin when it was used. */
  origin: LatLng | null;
}

/** Owned by U5 and used by no other Unit. */
export interface RoutePlanner {
  routeForDay(
    stops: ScheduledAgent[],
    origin: LatLng | null,
    signal?: AbortSignal,
  ): Promise<Result<DayRoute>>;
}

/** The day's agent numbers in order: a result is current only while this key is unchanged. */
export const stopsKeyOf = (stops: { agentNumber: string }[]): string =>
  stops.map(a => a.agentNumber).join(',');

const positionOf = (agent: ScheduledAgent): LatLng => ({
  latitude: agent.latitude as number,
  longitude: agent.longitude as number,
});

/** Failures with this field are not errors of the call: the day has no route. */
export const NO_ROUTE_FIELD = 'noRoute';

/**
 * W3 steps 1 to 5: keeps the agents with a valid position, decides whether the
 * tablet's position starts the route (under 100 km from the agents' centre),
 * and lays out start, waypoints and end.
 */
export function buildRouteRequest(
  stops: ScheduledAgent[],
  origin: LatLng | null,
): Result<RouteRequest> {
  const valid = stops.filter(a => isValidPosition(a.latitude, a.longitude));
  const unrouted = stops.filter(a => !valid.includes(a));
  if (valid.length === 0) {
    return fail({
      kind: 'invalid',
      field: NO_ROUTE_FIELD,
      message: MSG_NO_POSITION,
    });
  }
  const centre = centreOf(valid.map(positionOf));
  const usesOrigin =
    origin !== null &&
    isValidPosition(origin.latitude, origin.longitude) &&
    distanceMetres(origin, centre) < ORIGIN_LIMIT_KM * 1000;
  const end = valid[valid.length - 1];
  let lead: ScheduledAgent | null = null;
  let waypointAgents: ScheduledAgent[] = [];
  let start: LatLng;
  if (valid.length === 1) {
    // One stop: the road from the origin, or a round trip that shows the stop alone.
    start = usesOrigin && origin ? origin : positionOf(end);
  } else if (usesOrigin && origin) {
    start = origin;
    waypointAgents = valid.slice(0, -1);
  } else {
    lead = valid[0];
    start = positionOf(lead);
    waypointAgents = valid.slice(1, -1);
  }
  if (waypointAgents.length > WAYPOINT_LIMIT) {
    return fail({ kind: 'invalid', message: MSG_TOO_MANY });
  }
  return ok({
    origin: start,
    destination: positionOf(end),
    waypoints: waypointAgents.map(positionOf),
    optimize: waypointAgents.length >= 2,
    usesOrigin,
    lead,
    waypointAgents,
    end,
    unrouted,
  });
}

/** The order from Google when it is a full, repeat-free list of waypoint positions. */
function validOrder(order: unknown, count: number): number[] | null {
  if (!Array.isArray(order) || order.length !== count) {
    return null;
  }
  const seen = new Set<number>();
  for (const value of order) {
    if (
      typeof value !== 'number' ||
      !Number.isInteger(value) ||
      value < 0 ||
      value >= count ||
      seen.has(value)
    ) {
      return null;
    }
    seen.add(value);
  }
  return order as number[];
}

/** Total distance and drive time when every leg holds numbers; otherwise null. */
function totalsOf(legs: unknown): { metres: number; seconds: number } | null {
  if (!Array.isArray(legs) || legs.length === 0) {
    return null;
  }
  let metres = 0;
  let seconds = 0;
  for (const leg of legs as unknown[]) {
    const item = leg as {
      distance?: { value?: unknown };
      duration?: { value?: unknown };
    } | null;
    const distance = item?.distance?.value;
    const duration = item?.duration?.value;
    if (
      typeof distance !== 'number' ||
      typeof duration !== 'number' ||
      !Number.isFinite(distance) ||
      !Number.isFinite(duration) ||
      distance < 0 ||
      duration < 0
    ) {
      return null;
    }
    metres += distance;
    seconds += duration;
  }
  return { metres, seconds };
}

export function formatDistance(metres: number): string {
  return `${(metres / 1000).toFixed(1)} km`;
}

export function formatDuration(seconds: number): string {
  const minutes = Math.max(1, Math.round(seconds / 60));
  const hours = Math.floor(minutes / 60);
  return hours > 0 ? `${hours}h ${minutes % 60}m` : `${minutes}m`;
}

/**
 * W3 steps 6 and 7: the three tiers. The line was checked when it was decoded.
 * A bad or wrong-length order keeps the rep's order with the line; bad totals
 * drop the totals line only.
 */
export function applyRouteAnswer(
  request: RouteRequest,
  answer: DirectionsAnswer,
): Result<DayRoute> {
  const order = request.optimize
    ? validOrder(answer.waypointOrder, request.waypointAgents.length)
    : null;
  const waypointAgents = order
    ? order.map(index => request.waypointAgents[index])
    : request.waypointAgents;
  const totals = totalsOf(answer.legs);
  return ok({
    orderedStops: [
      ...(request.lead ? [request.lead] : []),
      ...waypointAgents,
      request.end,
      ...request.unrouted,
    ],
    path: answer.path,
    distanceText: totals ? formatDistance(totals.metres) : null,
    durationText: totals ? formatDuration(totals.seconds) : null,
    origin: request.usesOrigin ? request.origin : null,
  });
}

export function createRoutePlanner(
  directions: Pick<DirectionsSource, 'route'> = directionsSource,
): RoutePlanner {
  return {
    async routeForDay(stops, origin, signal) {
      const built = buildRouteRequest(stops, origin);
      if (!built.ok) {
        return fail(built.failure);
      }
      // Only the coordinates leave this module (NFR1.9).
      const { origin: from, destination, waypoints, optimize } = built.value;
      const answer = await directions.route(
        { origin: from, destination, waypoints, optimize },
        signal,
      );
      if (!answer.ok) {
        return fail(answer.failure);
      }
      return applyRouteAnswer(built.value, answer.value);
    },
  };
}
