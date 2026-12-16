import type { Tone } from '../../domain/metrics';
import type { ThemeTokens } from '../../domain/theme';

/** The theme colour for a tone. No component writes a colour value (C3). */
export function toneColor(tokens: ThemeTokens, tone: Tone): string {
  const colors: Record<Tone, string> = {
    green: tokens.statusSuccess,
    yellow: tokens.statusWarning,
    orange: tokens.textWarning,
    red: tokens.statusDanger,
    none: tokens.bgBorderStrong,
  };
  return colors[tone];
}
