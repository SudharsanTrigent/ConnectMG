/** Types for rep statistics, visit counts and goals (functional-spec W2, W3). */
import type { Result } from '../core/result';

export type Tone = 'green' | 'yellow' | 'orange' | 'red' | 'none';

export type Period = 'monthly' | 'ytd' | 'itd';

/** One tile: the number, its display text and its colour cue. */
export interface Tile {
  value: number;
  display: string;
  tone: Tone;
}

export interface PeriodMetrics {
  newBusinessApps: Tile;
  lossRatio: Tile;
  writtenPremium: Tile;
  inforcePolicyCount: Tile;
  requotes: Tile;
  penetration: Tile;
}

export interface RepStats {
  /** The report month as YYYYMM. */
  reportMonth: string;
  agencyCount: string;
  officeCount: string;
  /** The year-to-date written premium in the K, M, B display. */
  premiumVolume: string;
  monthly: PeriodMetrics;
  ytd: PeriodMetrics;
  itd: PeriodMetrics;
}

/** One agent's production: the same tiles and periods as the rep's (C6 `agentProduction`). */
export interface AgentProduction {
  /** The report month as YYYYMM. */
  reportMonth: string;
  /** The Monthly new business total as summed (seed included); Penetration is worked out from it. */
  newBusinessMonthlyRaw: number;
  monthly: PeriodMetrics;
  ytd: PeriodMetrics;
  itd: PeriodMetrics;
}

export interface VisitCounts {
  week: Result<number>;
  month: Result<number>;
}

export interface Goal {
  id: 'week' | 'month';
  title: string;
  badge: string;
  current: number;
  target: number;
  tone: Tone;
}
