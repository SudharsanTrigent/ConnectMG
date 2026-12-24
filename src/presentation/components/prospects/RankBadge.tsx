import React from 'react';
import { Text, View } from 'react-native';
import { rankDisplay } from '../../../domain/prospects/rank';
import type { ThemeTokens } from '../../../domain/theme';
import { useThemedStyles } from '../../providers/useThemedStyles';

const makeStyles = (t: ThemeTokens) => ({
  badge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  badgeA: { backgroundColor: t.tintGreen },
  badgeB: { backgroundColor: t.tintBlueStrong },
  badgeC: { backgroundColor: t.tintAmber },
  letter: { fontSize: 14, fontWeight: '700' as const },
  letterA: { color: t.textSuccess },
  letterB: { color: t.textLink },
  letterC: { color: t.textWarning },
  text: { fontSize: 15, color: t.textPrimary },
});

/** A, B or C as a small round badge; any other value as plain text; blank shows nothing. */
export function RankBadge({ rank }: { rank: string }) {
  const styles = useThemedStyles(makeStyles);
  const display = rankDisplay(rank);
  if (display.kind === 'none') {
    return null;
  }
  if (display.kind === 'text') {
    return (
      <Text testID="rank-text" numberOfLines={3} style={styles.text}>
        {display.text}
      </Text>
    );
  }
  const { letter } = display;
  const badgeStyle =
    letter === 'A'
      ? styles.badgeA
      : letter === 'B'
      ? styles.badgeB
      : styles.badgeC;
  const letterStyle =
    letter === 'A'
      ? styles.letterA
      : letter === 'B'
      ? styles.letterB
      : styles.letterC;
  return (
    <View
      testID={`rank-badge-${letter}`}
      accessibilityLabel={`Rank ${letter}`}
      style={[styles.badge, badgeStyle]}
    >
      <Text style={[styles.letter, letterStyle]}>{letter}</Text>
    </View>
  );
}
