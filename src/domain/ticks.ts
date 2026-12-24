import type { PlannedVisit } from './callPlan';
import { isPastWeek, parseIso } from './weeks';

/**
 * The tick key of a visit: its date as `MM/dd/yyyy` followed by the visit id
 * (functional-spec Data Shapes).
 */
export function tickKeyOf(
  visit: Pick<PlannedVisit, 'date' | 'visitId'>,
): string {
  const date = parseIso(visit.date);
  if (!date) {
    return `${visit.date}${visit.visitId}`;
  }
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${mm}/${dd}/${date.getFullYear()}${visit.visitId}`;
}

/** Ticks can be set only in the current week or a later one (AC4.8.2). */
export function canTickWeek(weekStart: string, today: Date): boolean {
  return !isPastWeek(weekStart, today);
}

export { isPastWeek };

/** "N of M visited" for one day's visits. */
export function visitedLine(
  visits: Pick<PlannedVisit, 'date' | 'visitId'>[],
  ticks: ReadonlySet<string>,
): string {
  const done = visits.filter(visit => ticks.has(tickKeyOf(visit))).length;
  return `${done} of ${visits.length} visited`;
}
