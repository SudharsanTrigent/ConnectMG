import type { ServerCode } from '../core/result';
import type {
  AgentProduction,
  PeriodMetrics,
  RepStats,
  Tile,
} from '../domain/metrics';
import {
  PRODUCTION_SEED,
  formatKpi,
  formatProductionCount,
  formatProductionPremium,
  formatProductionPremiumItd,
  productionLossPercent,
  productionLossTone,
  productionToneFive,
  productionToneTen,
  lossRatio,
  percentChange,
  toneForChange,
  toneForLossRatio,
} from '../domain/statsFormat';
import type { ServerCall } from './gateway';

/**
 * Builds the reports call (R8) and the visit stats calls (R4) and maps their
 * answers (functional-spec W2, W3). Parsers throw on an unreadable answer; the
 * gateway turns that into the "could not be read" failure.
 */
type Obj = Record<string, unknown>;

function isObject(value: unknown): value is Obj {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function buildRepStatsCall(
  serverCode: ServerCode,
  username: string,
  reportMonth: string,
): ServerCall {
  return {
    serverCode,
    path: '/reports/',
    table: 'mobile_mktg_rep',
    form: {
      Report: 'Marketing',
      Table: 'mobile_mktg_rep',
      RptDate: reportMonth,
      State: serverCode,
      Rep: username.toLowerCase(),
    },
  };
}

/** The reports call for one agent's production (C6 `agentProduction`, R8 `mobile_mktg_store`). */
export function buildAgentProductionCall(
  serverCode: ServerCode,
  agentNumber: string,
  reportMonth: string,
): ServerCall {
  return {
    serverCode,
    path: '/reports/',
    table: 'mobile_mktg_store',
    form: {
      Report: 'Marketing',
      Table: 'mobile_mktg_store',
      RptDate: reportMonth,
      State: serverCode,
      Office: agentNumber,
    },
  };
}

export function buildVisitStatsCall(
  serverCode: ServerCode,
  username: string,
  startDate: string,
  endDate: string,
): ServerCall {
  return {
    serverCode,
    path: '/callPlan/',
    action: 'visitStats',
    form: {
      action: 'visitStats',
      username: username.toLowerCase(),
      start_date: startDate,
      end_date: endDate,
    },
  };
}

function number(value: unknown): number {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === 'string' && value.trim().length > 0) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
}

function text(value: unknown): string {
  if (typeof value === 'string' && value.trim().length > 0) {
    return value.trim();
  }
  if (typeof value === 'number' && Number.isFinite(value)) {
    return String(value);
  }
  return '0';
}

function tile(value: number, delta: number): Tile {
  return {
    value,
    display: formatKpi(value),
    tone: toneForChange(percentChange(value, delta)),
  };
}

function lossTile(incurred: number, earned: number): Tile {
  const ratio = lossRatio(incurred, earned);
  return { value: ratio, display: `${ratio}%`, tone: toneForLossRatio(ratio) };
}

const NO_PENETRATION: Tile = { value: 0, display: '0', tone: 'none' };

/** The answer has one PIF series; every period reads it. */
function period(
  row: Obj,
  suffix: 'MTD' | 'YTD' | 'ITD',
  writtenPremium: Tile,
): PeriodMetrics {
  return {
    newBusinessApps: tile(
      number(row[`NBC_${suffix}`]),
      number(row[`NBC_${suffix}_DELTA_D`]),
    ),
    lossRatio: lossTile(
      number(row[`IL_${suffix}`]),
      number(row[`EP_${suffix}`]),
    ),
    writtenPremium,
    inforcePolicyCount: tile(number(row.PIF_MTD), number(row.PIF_MTD_DELTA_D)),
    requotes: tile(
      number(row[`RQC_${suffix}`]),
      number(row[`RQC_${suffix}_DELTA_D`]),
    ),
    penetration: NO_PENETRATION,
  };
}

/**
 * Maps the reports answer. `{"success": []}` is the empty answer and returns
 * null; the caller shows the empty state, not zeros.
 */
export function parseRepStats(
  body: unknown,
  reportMonth: string,
): RepStats | null {
  if (!isObject(body) || !Array.isArray(body.success)) {
    throw new Error('unreadable');
  }
  if (body.success.length === 0) {
    return null;
  }
  const row = body.success[0];
  if (!isObject(row)) {
    throw new Error('unreadable');
  }
  const wp = (suffix: 'MTD' | 'YTD' | 'ITD'): Tile =>
    tile(number(row[`WP_${suffix}`]), number(row[`WP_${suffix}_DELTA_D`]));
  return {
    reportMonth,
    agencyCount: text(row.AgencyCount),
    officeCount: text(row.OfficeCount),
    premiumVolume: formatKpi(number(row.WP_YTD)),
    monthly: period(row, 'MTD', wp('MTD')),
    ytd: period(row, 'YTD', wp('YTD')),
    itd: period(row, 'ITD', wp('ITD')),
  };
}

/**
 * Maps the production answer the way the Flutter app does
 * (summary_view_model `_processAgentProductionData`): every row of `success`
 * is added into one total per series, each total starting at 0.00001, and the
 * tiles are worked out from the totals. `{"success": []}` returns null.
 * Penetration is filled in by the screen, which holds the agent's premium volume.
 */
export function parseAgentProduction(
  body: unknown,
  reportMonth: string,
): AgentProduction | null {
  if (!isObject(body) || !Array.isArray(body.success)) {
    throw new Error('unreadable');
  }
  const rows: Obj[] = [];
  for (const row of body.success as unknown[]) {
    if (!isObject(row)) {
      throw new Error('unreadable');
    }
    rows.push(row);
  }
  if (rows.length === 0) {
    return null;
  }
  const total = (key: string): number =>
    rows.reduce((sum, row) => sum + number(row[key]), PRODUCTION_SEED);
  type Suffix = 'MTD' | 'YTD' | 'ITD';
  const count = (prefix: 'NBC' | 'RQC', suffix: Suffix): Tile => {
    const value = total(`${prefix}_${suffix}`);
    return {
      value,
      display: formatProductionCount(value),
      tone: productionToneTen(value, total(`${prefix}_${suffix}_DELTA_D`)),
    };
  };
  const loss = (suffix: Suffix): Tile => {
    const percent = productionLossPercent(
      total(`IL_${suffix}`),
      total(`EP_${suffix}`),
    );
    return {
      value: percent,
      display: `${percent}%`,
      tone: productionLossTone(percent),
    };
  };
  const premium = (suffix: Suffix, format: (value: number) => string): Tile => {
    const value = total(`WP_${suffix}`);
    return {
      value,
      display: format(value),
      tone: productionToneFive(value, total(`WP_${suffix}_DELTA_D`)),
    };
  };
  // The answer has one PIF series; every period shows it.
  const pif = total('PIF_MTD');
  const inforce: Tile = {
    value: pif,
    display: formatProductionCount(pif),
    tone: productionToneFive(pif, total('PIF_MTD_DELTA_D')),
  };
  const periodOf = (
    suffix: Suffix,
    format: (value: number) => string,
  ): PeriodMetrics => ({
    newBusinessApps: count('NBC', suffix),
    lossRatio: loss(suffix),
    writtenPremium: premium(suffix, format),
    inforcePolicyCount: inforce,
    requotes: count('RQC', suffix),
    penetration: NO_PENETRATION,
  });
  return {
    reportMonth,
    newBusinessMonthlyRaw: total('NBC_MTD'),
    monthly: periodOf('MTD', formatProductionPremium),
    ytd: periodOf('YTD', formatProductionPremium),
    itd: periodOf('ITD', formatProductionPremiumItd),
  };
}

/** `visits_completed` is a number or text; text is read as a whole number. */
export function parseVisitCount(body: unknown): number {
  if (!isObject(body)) {
    throw new Error('unreadable');
  }
  const value = body.visits_completed;
  if (typeof value === 'number' && Number.isInteger(value) && value >= 0) {
    return value;
  }
  if (typeof value === 'string' && /^\d+$/.test(value.trim())) {
    return Number(value.trim());
  }
  throw new Error('unreadable');
}
