import type { Tone } from './metrics';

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
