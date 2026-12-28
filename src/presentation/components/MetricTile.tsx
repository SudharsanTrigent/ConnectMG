import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Info } from 'lucide-react-native';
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
  info: {
    minWidth: 44,
    minHeight: 44,
    margin: -6,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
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
  // Summary layout (U6 Figma 5. Summary): two tiles a row, the icon at the bottom right.
  tileSummary: { flexBasis: '40%' as const, minHeight: 112 },
  infoSummary: {
    minWidth: 44,
    minHeight: 44,
    marginTop: -12,
    marginRight: -12,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  bottom: {
    flexDirection: 'row' as const,
    alignItems: 'flex-end' as const,
    justifyContent: 'space-between' as const,
    marginTop: 'auto' as const,
  },
  valueSummary: { fontSize: 32, fontWeight: '500' as const },
});

interface Props {
  testID: string;
  label: string;
  display: string;
  /** Kept for screen readers; the tile no longer draws a tone dot. */
  tone: Tone;
  palette: TilePalette;
  icon: LucideIcon;
  /** When set, a small info button shows next to the label (Summary, U6). */
  onInfo?: () => void;
  /**
   * `summary` draws the U6 Figma tile: label and info at the top, the large
   * value at the bottom left and the icon at the bottom right, two tiles a row.
   * Home (U2) keeps the default `stacked` tile.
   */
  layout?: 'stacked' | 'summary';
}

/** One metric: the label, its icon and the number on the tile's own tint. */
export function MetricTile({
  testID,
  label,
  display,
  tone,
  palette,
  icon: Icon,
  onInfo,
  layout = 'stacked',
}: Props) {
  const styles = useThemedStyles(makeStyles);
  const { tokens } = useTheme();
  const word = toneWord(tone);
  const colors = tileColors(tokens, palette);
  if (layout === 'summary') {
    return (
      <View
        testID={testID}
        accessibilityLabel={`${label}: ${display}${word ? `, ${word}` : ''}`}
        style={[
          styles.tile,
          styles.tileSummary,
          { backgroundColor: colors.tint },
        ]}
      >
        <View style={styles.top}>
          <Text style={styles.label}>{label}</Text>
          {onInfo ? (
            <Pressable
              testID={`${testID}-info`}
              accessibilityRole="button"
              accessibilityLabel={`About ${label}`}
              onPress={onInfo}
              style={styles.infoSummary}
            >
              <Info size={18} color={tokens.iconSecondary} />
            </Pressable>
          ) : null}
        </View>
        <View style={styles.bottom}>
          <Text style={[styles.valueSummary, { color: colors.text }]}>
            {display}
          </Text>
          <Icon size={28} color={colors.text} strokeWidth={1.75} />
        </View>
      </View>
    );
  }
  return (
    <View
      testID={testID}
      accessibilityLabel={`${label}: ${display}${word ? `, ${word}` : ''}`}
      style={[styles.tile, { backgroundColor: colors.tint }]}
    >
      <View style={styles.top}>
        <Text style={styles.label}>{label}</Text>
        {onInfo ? (
          <Pressable
            testID={`${testID}-info`}
            accessibilityRole="button"
            accessibilityLabel={`About ${label}`}
            onPress={onInfo}
            style={styles.info}
          >
            <Info size={16} color={colors.text} />
          </Pressable>
        ) : null}
        <View style={styles.iconWrap}>
          <Icon size={16} color={colors.text} strokeWidth={2} />
        </View>
      </View>
      <Text style={[styles.value, { color: colors.text }]}>{display}</Text>
    </View>
  );
}
