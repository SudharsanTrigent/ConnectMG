import { useCallback, useEffect, useState } from 'react';
import type { PlanOutcome, PlanRoutes } from '../../domain/planService';
import { useCallPlan } from '../providers/CallPlanProvider';

/** The send flag of the one plan service, shared by every screen, and a send of the open week. */
export function usePlanSend(): {
  sending: boolean;
  send: (routes?: PlanRoutes) => Promise<PlanOutcome>;
} {
  const { plan, scheduler } = useCallPlan();
  const [sending, setSending] = useState(plan.isSending());
  useEffect(() => {
    setSending(plan.isSending());
    return plan.subscribe(() => setSending(plan.isSending()));
  }, [plan]);
  const send = useCallback(
    (routes?: PlanRoutes) => {
      const week = scheduler.week();
      return plan.send(scheduler.mode(), week.weekStart, week.days, routes);
    },
    [plan, scheduler],
  );
  return { sending, send };
}
