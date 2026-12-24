import React from 'react';
import { Text, View } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import type { Tone } from '../../domain/metrics';
import { toneWord } from '../../domain/statsFormat';
import type { ThemeTokens } from '../../domain/theme';
import { useTheme } from '../providers/ThemeProvider';
import { useThemedStyles } from '../providers/useThemedStyles';

/** The tint and text colour of one tile (design-system-mapping, Tile Color Use). */
export type TilePalette = 'sky' | 'mint' | 'violet' | 'teal' | 'amber' | 'rose';

export function tileColors(
  t: ThemeTokens,
  palette: TilePalette,
): { tint: string; text: string } {
  const colors: Record<TilePalette, { tint: string; text: string }> = {
    sky: { tint: t.tintBlue, text: t.textLink },
    mint: { tint: t.tintGreen, text: t.textSuccess },
    violet: { tint: t.tintPurple, text: t.textLink },
    teal: { tint: t.tintTeal, text: t.textLink },
    amber: { tint: t.tintAmber, text: t.textWarning },
    rose: { tint: t.tintRed, text: t.textDanger },
  };
  return colors[palette];
}

const makeStyles = (t: ThemeTokens) => ({
  tile: {
    flexGrow: 1,
    flexBasis: 220,
    margin: 6,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: t.bgBorder,
  },
  top: {
    flexDirection: 'row' as const,
    alignItems: 'flex-start' as const,
    justifyContent: 'space-between' as const,
  },
  label: { flex: 1, fontSize: 14, color: t.textSecondary },
  iconWrap: {
    width: 32,
    height: 32,
    borderRadius: 16,
    marginLeft: 8,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    backgroundColor: t.bgSurface,
  },
  value: { fontSize: 26, fontWeight: '600' as const, marginTop: 4 },
});

interface Props {
  testID: string;
  label: string;
  display: string;
  /** Kept for screen readers; the tile no longer draws a tone dot. */
  tone: Tone;
  palette: TilePalette;
  icon: LucideIcon;
}

/** One metric: the label, its icon and the number on the tile's own tint. */
export function MetricTile({
  testID,
  label,
  display,
  tone,
  palette,
  icon: Icon,
}: Props) {
  const styles = useThemedStyles(makeStyles);
  const { tokens } = useTheme();
  const word = toneWord(tone);
  const colors = tileColors(tokens, palette);
  return (
    <View
      testID={testID}
      accessibilityLabel={`${label}: ${display}${word ? `, ${word}` : ''}`}
      style={[styles.tile, { backgroundColor: colors.tint }]}
    >
      <View style={styles.top}>
        <Text style={styles.label}>{label}</Text>
        <View style={styles.iconWrap}>
          <Icon size={16} color={colors.text} strokeWidth={2} />
        </View>
      </View>
      <Text style={[styles.value, { color: colors.text }]}>{display}</Text>
    </View>
  );
}
