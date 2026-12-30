import { log } from '../core/logger';
import { failureMessage } from '../core/result';
import type { Failure } from '../core/result';
import { buildCreateCallPlanCall } from '../data/callPlanSource';
import type { ServerGateway } from '../data/gateway';
import type { PlanningStore } from '../data/planningStore';
import type { CallPlanLookup } from './callPlanLookup';
import type { CallPlanReads } from './callPlanReads';
import { DAYS } from './callPlan';
import type { Day, ScheduledAgent, SchedulerDays } from './callPlan';
import { buildCreatePayload } from './createPlan';
import type { DayOrder } from './createPlan';
import { totalAgents } from './scheduleRules';
import type { Scheduler, SchedulerMode } from './scheduler';
import { isCurrent, originOf } from './serverGuard';
import type { Session } from './session';

export const MSG_DEV_PLAN_NOTICE =
  'This plan was not sent to the server because this is a development build.';
export const MSG_PLAN_EXISTS = 'Call plan already exists for this week';
export const MSG_NO_AGENT = 'Please add at least one agent';
export const MSG_CREATED = 'Call plan created';
export const MSG_UPDATED = 'Call plan updated';

export type PlanOutcome =
  /** Release build success: the scheduler and search results were cleared. */
  | { kind: 'done'; message: string }
  /** Development build: nothing was sent and nothing was cleared. */
  | { kind: 'blocked'; message: string }
  | { kind: 'exists'; message: string }
  | { kind: 'empty'; message: string }
  | { kind: 'failed'; message: string; failure: Failure }
  /** Another send is running. */
  | { kind: 'busy' }
  /** The server changed or the rep signed out while the call ran. */
  | { kind: 'dropped' };

export type PlanRoutes = Partial<Record<Day, DayOrder | undefined>>;

/** Create Call Plan and Update Call Plan (W4). One instance serves every screen. */
export interface PlanService {
  send(
    mode: SchedulerMode,
    weekStart: string,
    days: SchedulerDays,
    routes?: PlanRoutes,
  ): Promise<PlanOutcome>;
  isSending(): boolean;
  subscribe(listener: () => void): () => void;
}

export interface PlanServiceDeps {
  gateway: Pick<ServerGateway, 'send'>;
  session: Pick<Session, 'serverCode' | 'epoch' | 'currentUser'>;
  reads: Pick<CallPlanReads, 'readWeek'>;
  scheduler: Pick<Scheduler, 'clear'>;
  lookup: Pick<CallPlanLookup, 'refresh'>;
  store: Pick<PlanningStore, 'clearResults'>;
}

export function createPlanService(deps: PlanServiceDeps): PlanService {
  let sending = false;
  const listeners = new Set<() => void>();
  const setSending = (value: boolean): void => {
    sending = value;
    Array.from(listeners).forEach(listener => listener());
  };

  async function run(
    mode: SchedulerMode,
    weekStart: string,
    days: SchedulerDays,
    routes: PlanRoutes,
  ): Promise<PlanOutcome> {
    const user = deps.session.currentUser();
    if (!user) {
      return {
        kind: 'failed',
        message: 'Sign in again',
        failure: { kind: 'notAllowed', reason: 'Sign in again' },
      };
    }
    if (totalAgents(days) === 0) {
      return { kind: 'empty', message: MSG_NO_AGENT };
    }
    const origin = originOf(deps.session);
    const dropped = (): PlanOutcome => {
      log('info', 'plan.dropped');
      return { kind: 'dropped' };
    };
    if (mode === 'create') {
      // A plan is never created over an unknown or planned week (NFR1.4).
      const read = await deps.reads.readWeek(weekStart);
      if (!isCurrent(origin, deps.session)) {
        return dropped();
      }
      if (!read.ok) {
        return {
          kind: 'failed',
          message: failureMessage(read.failure),
          failure: read.failure,
        };
      }
      if (read.value.length > 0) {
        return { kind: 'exists', message: MSG_PLAN_EXISTS };
      }
    }
    const plain = {} as Record<Day, ScheduledAgent[]>;
    DAYS.forEach(day => {
      plain[day] = days[day];
    });
    const sent = await deps.gateway.send(
      buildCreateCallPlanCall(
        origin.serverCode,
        user.username,
        buildCreatePayload(weekStart, plain, routes),
      ),
      () => undefined,
    );
    if (!isCurrent(origin, deps.session)) {
      return dropped();
    }
    if (sent.ok) {
      try {
        await deps.lookup.refresh({ force: true });
        await deps.scheduler.clear(weekStart);
        await deps.store.clearResults(origin.serverCode, user.username);
      } catch {
        // The plan is saved; a failed local clear is retried by the next search.
      }
      return {
        kind: 'done',
        message: mode === 'create' ? MSG_CREATED : MSG_UPDATED,
      };
    }
    if (
      sent.failure.kind === 'blockedByGuard' &&
      sent.failure.actionKey === 'createCallPlan'
    ) {
      return { kind: 'blocked', message: MSG_DEV_PLAN_NOTICE };
    }
    return {
      kind: 'failed',
      message: failureMessage(sent.failure),
      failure: sent.failure,
    };
  }

  return {
    async send(mode, weekStart, days, routes = {}) {
      // Single flight across every screen (NFR1.3).
      if (sending) {
        return { kind: 'busy' };
      }
      setSending(true);
      try {
        return await run(mode, weekStart, days, routes);
      } finally {
        setSending(false);
      }
    },
    isSending: () => sending,
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
