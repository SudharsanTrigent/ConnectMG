import { fail, ok } from '../core/result';
import type { Result } from '../core/result';
import type { AgentSummary } from './agents';
import { DAYS, DAY_NAMES } from './callPlan';
import type {
  Day,
  PlannedVisit,
  ScheduledAgent,
  SchedulerDays,
} from './callPlan';
import { statusOfText } from './callPlan';

/** Pure scheduling rules (W5, W6). */
export function emptyDays(): SchedulerDays {
  return { MON: [], TUE: [], WED: [], THU: [], FRI: [] };
}

export function cloneDays(days: SchedulerDays): SchedulerDays {
  return {
    MON: [...days.MON],
    TUE: [...days.TUE],
    WED: [...days.WED],
    THU: [...days.THU],
    FRI: [...days.FRI],
  };
}

/** The day an agent is on, or null. */
export function dayOfAgent(
  days: SchedulerDays,
  agentNumber: string,
): Day | null {
  return (
    DAYS.find(day => days[day].some(a => a.agentNumber === agentNumber)) ?? null
  );
}

export function totalAgents(days: SchedulerDays): number {
  return DAYS.reduce((sum, day) => sum + days[day].length, 0);
}

export function scheduledNumbers(days: SchedulerDays): string[] {
  return DAYS.flatMap(day => days[day].map(a => a.agentNumber));
}

/** An agent is on one day of the week only; a second day is refused naming the day. */
export function addAgent(
  days: SchedulerDays,
  day: Day,
  agent: AgentSummary,
): Result<SchedulerDays> {
  const on = dayOfAgent(days, agent.agentNumber);
  if (on !== null) {
    return fail({
      kind: 'notAllowed',
      reason: `${agent.name} is already scheduled on ${DAY_NAMES[on]}`,
    });
  }
  const next = cloneDays(days);
  next[day].push({ ...agent });
  return ok(next);
}

export function removeAgent(
  days: SchedulerDays,
  day: Day,
  agentNumber: string,
): SchedulerDays {
  const next = cloneDays(days);
  next[day] = next[day].filter(a => a.agentNumber !== agentNumber);
  return next;
}

/** Moves one agent within a day. A move past either end changes nothing. */
export function reorderDay(
  days: SchedulerDays,
  day: Day,
  from: number,
  to: number,
): SchedulerDays {
  const list = days[day];
  if (
    from === to ||
    from < 0 ||
    to < 0 ||
    from >= list.length ||
    to >= list.length
  ) {
    return days;
  }
  const next = cloneDays(days);
  const [moved] = next[day].splice(from, 1);
  next[day].splice(to, 0, moved);
  return next;
}

export const moveUp = (days: SchedulerDays, day: Day, index: number) =>
  reorderDay(days, day, index, index - 1);

export const moveDown = (days: SchedulerDays, day: Day, index: number) =>
  reorderDay(days, day, index, index + 1);

/** A saved visit as a scheduled agent that carries its visit id. */
export function visitToAgent(visit: PlannedVisit): ScheduledAgent {
  return {
    agentNumber: visit.agentNumber,
    name: visit.agentName,
    address: visit.address,
    city: visit.city,
    state: visit.state,
    zip: visit.zip,
    status: statusOfText(visit.status),
    latitude: visit.latitude,
    longitude: visit.longitude,
    savedVisitId: visit.visitId,
  };
}

/** The saved visits of one week as day lists, in the order the server gave them. */
export function daysFromVisits(visits: PlannedVisit[]): SchedulerDays {
  const days = emptyDays();
  visits.forEach(visit => {
    // An agent is never on two days, even if the server says so.
    if (dayOfAgent(days, visit.agentNumber) === null) {
      days[visit.day].push(visitToAgent(visit));
    }
  });
  return days;
}

/**
 * The Edit-mode merge (W6 step 2). The server replaces every saved entry; a
 * tablet-only entry stays on its day, in its order, after that day's saved
 * visits, unless its agent is now saved on any day of the week.
 */
export function mergeRead(
  held: SchedulerDays,
  read: SchedulerDays,
): SchedulerDays {
  const saved = new Set(scheduledNumbers(read));
  const merged = cloneDays(read);
  DAYS.forEach(day => {
    held[day]
      .filter(a => a.savedVisitId === undefined && !saved.has(a.agentNumber))
      .forEach(a => merged[day].push(a));
  });
  return merged;
}
