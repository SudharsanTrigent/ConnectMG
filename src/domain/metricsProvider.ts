import { GOAL_MONTH_TARGET, GOAL_WEEK_TARGET } from '../config/settings';
import { fail } from '../core/result';
import type { Result } from '../core/result';
import { gateway as appGateway } from '../data/gateway';
import type { ServerGateway } from '../data/gateway';
import {
  buildAgentProductionCall,
  buildRepStatsCall,
  buildVisitStatsCall,
  parseAgentProduction,
  parseRepStats,
  parseVisitCount,
} from '../data/metricsSource';
import { previousMonth, startOfMonth, startOfWeek, today } from './dates';
import type { AgentProduction, Goal, RepStats, VisitCounts } from './metrics';
import { session as appSession } from './session';
import type { Session } from './session';

/**
 * Contract C6 as changed by U2 (functional-spec Contract Changes) and completed
 * by U6 (`agentProduction`). `repStats` resolves with null for the
 * empty answer `{"success": []}`, which is the empty state and not zeros.
 */
export interface MetricsProvider {
  repStats(): Promise<Result<RepStats | null>>;
  /**
   * Built by U6 (contract C6, R8, NFR7.1). One agent's production for the
   * previous month on the selected server. Null is the empty answer.
   */
  agentProduction(agentNumber: string): Promise<Result<AgentProduction | null>>;
  /** Two results side by side; never rejects. */
  visitCounts(): Promise<VisitCounts>;
  /** Fixed targets, no call; `current` is filled in by the screen. */
  goals(): Goal[];
}

export interface MetricsDeps {
  gateway: Pick<ServerGateway, 'send'>;
  session: Pick<Session, 'serverCode' | 'currentUser'>;
  now: () => Date;
}

const MSG_SIGN_IN_AGAIN = 'Sign in again';

export function createMetricsProvider(
  overrides: Partial<MetricsDeps> = {},
): MetricsProvider {
  const deps: MetricsDeps = {
    gateway: appGateway,
    session: appSession,
    now: () => new Date(),
    ...overrides,
  };

  const signInAgain = <T>(): Result<T> =>
    fail({ kind: 'notAllowed', reason: MSG_SIGN_IN_AGAIN });

  return {
    async repStats() {
      const user = deps.session.currentUser();
      if (!user) {
        return signInAgain();
      }
      const reportMonth = previousMonth(deps.now());
      return deps.gateway.send(
        buildRepStatsCall(
          deps.session.serverCode(),
          user.username,
          reportMonth,
        ),
        body => parseRepStats(body, reportMonth),
      );
    },

    async agentProduction(agentNumber) {
      const reportMonth = previousMonth(deps.now());
      return deps.gateway.send(
        buildAgentProductionCall(
          deps.session.serverCode(),
          agentNumber,
          reportMonth,
        ),
        body => parseAgentProduction(body, reportMonth),
      );
    },

    async visitCounts() {
      const user = deps.session.currentUser();
      if (!user) {
        return { week: signInAgain<number>(), month: signInAgain<number>() };
      }
      const now = deps.now();
      const server = deps.session.serverCode();
      const run = async (start: string): Promise<Result<number>> => {
        try {
          return await deps.gateway.send(
            buildVisitStatsCall(server, user.username, start, today(now)),
            parseVisitCount,
          );
        } catch {
          return fail({ kind: 'network' });
        }
      };
      const [week, month] = await Promise.all([
        run(startOfWeek(now)),
        run(startOfMonth(now)),
      ]);
      return { week, month };
    },

    goals() {
      return [
        {
          id: 'week',
          title: 'Visits this Week',
          badge: 'This Week',
          current: 0,
          target: GOAL_WEEK_TARGET,
          tone: 'green',
        },
        {
          id: 'month',
          title: 'Visits this Month',
          badge: 'This Month',
          current: 0,
          target: GOAL_MONTH_TARGET,
          tone: 'none',
        },
      ];
    },
  };
}

export const metricsProvider: MetricsProvider = createMetricsProvider();
