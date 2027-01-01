import type { PeriodMetrics, Tone } from './metrics';

/** Rounds half away from zero, as Dart's `round` does. */
function roundHalfAway(value: number): number {
  return value < 0 ? -Math.round(-value) : Math.round(value);
}

function clamp999(value: number): number {
  if (value >= 999) {
    return 999;
  }
  if (value <= -999) {
    return -999;
  }
  return value;
}

/** K, M, B display (W2 step 5). */
export function formatKpi(value: number): string {
  if (Number.isNaN(value) || Math.abs(value) < 0.0001) {
    return '0';
  }
  const size = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (size >= 1000000000) {
    return `${sign}${(size / 1000000000).toFixed(1)}B`;
  }
  if (size >= 1000000) {
    return `${sign}${(size / 1000000).toFixed(1)}M`;
  }
  if (size >= 1000) {
    return `${sign}${(size / 1000).toFixed(1)}K`;
  }
  return `${sign}${size.toFixed(0)}`;
}

/** Percentage change of a series: delta over value, as a whole number from -999 to 999 (W2 step 7). */
export function percentChange(value: number, delta: number): number {
  if (
    Math.abs(delta - 0.00001) < 0.0001 &&
    Math.abs(value - 0.00001) < 0.0001
  ) {
    return 0;
  }
  if (value === 0 || Math.abs(value) < 0.0001) {
    return 0;
  }
  return clamp999(roundHalfAway((delta / value) * 100));
}

/** Incurred loss over earned premium as a whole percent from -999 to 999 (W2 step 6). */
export function lossRatio(incurredLoss: number, earnedPremium: number): number {
  if (earnedPremium === 0 || Math.abs(earnedPremium) < 0.0001) {
    return 0;
  }
  if (Math.abs(incurredLoss - 0.00001) < 0.0001) {
    return 0;
  }
  return clamp999(roundHalfAway((incurredLoss / earnedPremium) * 100));
}

/** Tone of a series from its percentage change: 5 or more green, 0 yellow, -5 orange, else red. */
export function toneForChange(change: number): Tone {
  if (change >= 5) {
    return 'green';
  }
  if (change >= 0) {
    return 'yellow';
  }
  if (change >= -5) {
    return 'orange';
  }
  return 'red';
}

/** Tone of the loss ratio: 50 or less green, up to 70 yellow, up to 90 orange, above red. */
export function toneForLossRatio(ratio: number): Tone {
  if (ratio <= 50) {
    return 'green';
  }
  if (ratio <= 70) {
    return 'yellow';
  }
  if (ratio <= 90) {
    return 'orange';
  }
  return 'red';
}

/** Words that say the tone, so colour is never the only cue. */
export function toneWord(tone: Tone): string {
  switch (tone) {
    case 'green':
      return 'good';
    case 'yellow':
      return 'fair';
    case 'orange':
      return 'watch';
    case 'red':
      return 'poor';
    default:
      return '';
  }
}

/** One tile that shows 0, toned the same way a real zero from the server is. */
function zeroTile(tone: Tone): { value: number; display: string; tone: Tone } {
  return { value: 0, display: '0', tone };
}

/** All six tiles at zero, for an agent the server has no statistics for. */
export function zeroPeriodMetrics(): PeriodMetrics {
  const flat = toneForChange(percentChange(0, 0));
  return {
    newBusinessApps: zeroTile(flat),
    lossRatio: { value: 0, display: '0%', tone: toneForLossRatio(0) },
    writtenPremium: zeroTile(flat),
    inforcePolicyCount: zeroTile(flat),
    requotes: zeroTile(flat),
    penetration: { value: 0, display: '0%', tone: 'none' },
  };
}

/* ---- Agent production (Summary): port of Flutter summary_view_model.dart ---- */

/** Flutter seeds every running total with this, so empty sums are not exactly 0. */
export const PRODUCTION_SEED = 0.00001;

function trunc(value: number): number {
  return Math.trunc(value);
}

/** Truncated percent of delta over value, clamped to -999..999 (Flutter _calculate*Color). */
function productionChange(value: number, delta: number): number {
  if (delta === PRODUCTION_SEED && value === PRODUCTION_SEED) {
    return 0;
  }
  return clamp999(trunc((delta / value) * 100));
}

function toneByThresholds(
  change: number,
  green: number,
  yellow: number,
  orange: number,
): Tone {
  if (change >= green) {
    return 'green';
  }
  if (change >= yellow) {
    return 'yellow';
  }
  if (change >= orange) {
    return 'orange';
  }
  return 'red';
}

/** New business and requotes: green 10, yellow 0, orange -10. */
export function productionToneTen(value: number, delta: number): Tone {
  return toneByThresholds(productionChange(value, delta), 10, 0, -10);
}

/** Written premium and policies in force: green 5, yellow 0, orange -5. */
export function productionToneFive(value: number, delta: number): Tone {
  return toneByThresholds(productionChange(value, delta), 5, 0, -5);
}

/** Counts: above 1000 is value/1000 with one decimal (no K, as Flutter), else truncated. */
export function formatProductionCount(value: number): string {
  return value > 1000 ? (value / 1000).toFixed(1) : String(trunc(value));
}

/** Written premium, Monthly and YTD: K and M with one decimal. */
export function formatProductionPremium(value: number): string {
  if (Number.isNaN(value) || Math.abs(value) < 0.0001) {
    return '0';
  }
  const size = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (size >= 1000000) {
    return `${sign}${(size / 1000000).toFixed(1)}M`;
  }
  if (size >= 1000) {
    return `${sign}${(size / 1000).toFixed(1)}K`;
  }
  return `${sign}${size.toFixed(0)}`;
}

/** Written premium, ITD: 2 decimals for M, whole K from 10K, one decimal K from 1K. */
export function formatProductionPremiumItd(value: number): string {
  if (Number.isNaN(value) || Math.abs(value) < 0.0001) {
    return '0';
  }
  const size = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (size >= 1000000) {
    return `${sign}${(size / 1000000).toFixed(2)}M`;
  }
  if (size >= 10000) {
    return `${sign}${trunc(size / 1000)}K`;
  }
  if (size >= 1000) {
    return `${sign}${(size / 1000).toFixed(1)}K`;
  }
  return `${sign}${trunc(size)}`;
}

/** Loss ratio percent: truncated, clamped, and 0 when there is no incurred loss. */
export function productionLossPercent(
  incurred: number,
  earned: number,
): number {
  let percent = trunc((incurred / earned) * 100);
  if (percent >= 999) {
    percent = 999;
  }
  if (percent <= -999) {
    percent = -999;
  }
  return incurred === PRODUCTION_SEED ? 0 : percent;
}

/** The Loss Ratio tile colour in the Flutter grid: under 60 green, 61 to 69 orange, 70 up red. */
export function productionLossTone(percent: number): Tone {
  if (percent < 60) {
    return 'green';
  }
  if (percent >= 70) {
    return 'red';
  }
  return percent >= 61 ? 'orange' : 'yellow';
}

/**
 * Penetration: monthly new business over the agent's premium volume (the
 * agent record's AGENT_PREM_VOLUME), the same figure for all three periods.
 * "?" when the volume is unknown or not above 0.
 */
export function productionPenetration(
  newBusinessMonthly: number,
  premiumVolume: string | null,
): { value: number; display: string; tone: Tone } {
  const volume =
    premiumVolume !== null && /^[+-]?\d+$/.test(premiumVolume)
      ? Number(premiumVolume)
      : 0;
  if (!(volume > 0)) {
    return { value: 0, display: '?', tone: 'none' };
  }
  let percent = trunc((newBusinessMonthly / volume) * 100);
  if (percent > -1 && percent < 1) {
    percent = 0;
  }
  if (newBusinessMonthly === PRODUCTION_SEED) {
    percent = 0;
  }
  const tone: Tone =
    percent >= 10
      ? 'green'
      : percent >= 5
      ? 'yellow'
      : percent >= 0
      ? 'orange'
      : 'red';
  return { value: percent, display: String(percent) + '%', tone };
}
