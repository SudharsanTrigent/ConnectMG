import { DAYS } from './callPlan';
import type { Day, ScheduledAgent } from './callPlan';
import { stopsKeyOf } from './routePlanner';
import { addDays, parseIso, toCompact } from './weeks';

/** One visit of the create payload: a saved visit by id, any other agent by number. */
export type PlanVisit = { id: number | string } | { number: string };

/** One day of the create payload (functional-spec Data Shapes). */
export interface PlanDay {
  /** The day as a `YYYYMMDD` number. */
  checkin_date: number;
  visits: PlanVisit[];
}

/** Only these two fields of an agent can reach the form (NFR1.5). */
export interface StopInput {
  agentNumber: string;
  savedVisitId?: string;
}

/** A day's route result, as far as the payload needs it. */
export interface DayOrder {
  stopsKey: string;
  orderedStops: ScheduledAgent[];
}

function visitOf(stop: StopInput): PlanVisit | null {
  const id = stop.savedVisitId;
  if (id !== undefined && id.length > 0) {
    return { id: /^\d+$/.test(id) ? Number(id) : id };
  }
  return stop.agentNumber.length > 0 ? { number: stop.agentNumber } : null;
}

/**
 * W4 step 4: the days with at least one agent, Monday to Friday. A day whose
 * route result still matches its stops uses the route order; any other day
 * uses the rep's order.
 */
export function buildCreatePayload(
  weekStart: string,
  days: Record<Day, ScheduledAgent[]>,
  routes: Partial<Record<Day, DayOrder | undefined>> = {},
): PlanDay[] {
  const monday = parseIso(weekStart);
  if (!monday) {
    return [];
  }
  const payload: PlanDay[] = [];
  DAYS.forEach((day, index) => {
    const own = days[day];
    const route = routes[day];
    const stops =
      route && route.stopsKey === stopsKeyOf(own) ? route.orderedStops : own;
    const visits = stops
      .map(visitOf)
      .filter((visit): visit is PlanVisit => visit !== null);
    if (visits.length > 0) {
      payload.push({
        checkin_date: Number(toCompact(addDays(monday, index))),
        visits,
      });
    }
  });
  return payload;
}
