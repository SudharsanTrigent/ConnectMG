import { ok } from '../../core/result';
import type { Result } from '../../core/result';
import type { PlannedVisit } from '../../domain/callPlan';
import { fridayOf, mondayIso, monthRange, toIso } from '../../domain/weeks';
import type { ReadRange } from '../../domain/weeks';
import { useCallPlan } from '../providers/CallPlanProvider';
import { useRemoteData } from './useRemoteData';
import type { RemoteData } from './useRemoteData';

export type GoalsPeriod = 'week' | 'month';

/** The dates the Goals overlay lists: this week Monday to Friday, or this month. */
export function periodRange(period: GoalsPeriod, today: Date): ReadRange {
  if (period === 'week') {
    const monday = mondayIso(today);
    return { start: monday, end: fridayOf(monday) };
  }
  return monthRange(today);
}

/**
 * The planned visits of one period (W8). They come from the call plan copy when
 * it was loaded today and covers the period; otherwise getCallPlan is read for
 * the period.
 */
export function useGoalsVisits(
  period: GoalsPeriod,
): RemoteData<PlannedVisit[]> {
  const { lookup, reads, now } = useCallPlan();
  return useRemoteData<PlannedVisit[]>(
    async (): Promise<Result<PlannedVisit[]>> => {
      const today = now();
      const range = periodRange(period, today);
      const copy = await lookup.copy();
      const covers = reads.range();
      const fresh =
        (copy.status === 'loaded' || copy.status === 'empty') &&
        copy.loadedAt !== null &&
        toIso(new Date(copy.loadedAt)) === toIso(today);
      if (fresh && range.start >= covers.start && range.end <= covers.end) {
        const visits = Object.keys(copy.visitsByDate)
          .filter(date => date >= range.start && date <= range.end)
          .sort()
          .flatMap(date => copy.visitsByDate[date]);
        return ok(visits);
      }
      const read = await reads.read(range);
      if (!read.ok) {
        return read;
      }
      return ok(
        read.value
          .filter(v => v.date >= range.start && v.date <= range.end)
          .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0)),
      );
    },
    { isEmpty: visits => visits.length === 0 },
  );
}
