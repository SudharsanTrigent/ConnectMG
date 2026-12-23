import type { WeekPlanStatus } from './callPlan';

/** What a rep can do with the selected week (W1 step 3). */
export interface WeekActions {
  create: boolean;
  edit: boolean;
  work: boolean;
  /** A line to show when no action is offered, or null. */
  note: string | null;
}

export const MSG_NOTHING_PLANNED = 'Nothing was planned that week';

/** `null` is a week that was not read: no action is offered for it. */
export function weekActions(status: WeekPlanStatus | null): WeekActions {
  if (status === null) {
    return { create: false, edit: false, work: false, note: null };
  }
  if (status.isPast) {
    return status.hasPlan
      ? { create: false, edit: false, work: true, note: null }
      : { create: false, edit: false, work: false, note: MSG_NOTHING_PLANNED };
  }
  return status.hasPlan
    ? { create: false, edit: true, work: true, note: null }
    : { create: true, edit: false, work: false, note: null };
}
