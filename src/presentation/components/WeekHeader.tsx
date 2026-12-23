import React from 'react';
import { Pressable, Text, View } from 'react-native';
import type { ThemeTokens } from '../../domain/theme';
import { weekLabel } from '../../domain/weeks';
import { useThemedStyles } from '../providers/useThemedStyles';

const makeStyles = (t: ThemeTokens) => ({
  row: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    marginVertical: 8,
  },
  arrow: {
    minWidth: 44,
    minHeight: 44,
    borderRadius: 22,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    backgroundColor: t.tintBlue,
  },
  arrowText: { fontSize: 22, color: t.iconPrimary },
  week: { fontSize: 16, fontWeight: '600' as const, color: t.textPrimary },
});

interface Props {
  testIDPrefix: string;
  weekStart: string;
  /** Arrows show only when both handlers are given. */
  onPrev?: () => void;
  onNext?: () => void;
  /** Extra text after the date range, for example the mode. */
  suffix?: string;
}

/** The date range of a week, with previous and next arrows when they are given. */
export function WeekHeader({
  testIDPrefix,
  weekStart,
  onPrev,
  onNext,
  suffix,
}: Props) {
  const styles = useThemedStyles(makeStyles);
  const arrows = onPrev !== undefined && onNext !== undefined;
  return (
    <View style={styles.row}>
      {arrows ? (
        <Pressable
          testID={`${testIDPrefix}-prev`}
          accessibilityRole="button"
          accessibilityLabel="Previous week"
          onPress={onPrev}
          style={styles.arrow}
        >
          <Text style={styles.arrowText}>‹</Text>
        </Pressable>
      ) : null}
      <Text testID={`${testIDPrefix}-week`} style={styles.week}>
        {suffix ? `${weekLabel(weekStart)} · ${suffix}` : weekLabel(weekStart)}
      </Text>
      {arrows ? (
        <Pressable
          testID={`${testIDPrefix}-next`}
          accessibilityRole="button"
          accessibilityLabel="Next week"
          onPress={onNext}
          style={styles.arrow}
        >
          <Text style={styles.arrowText}>›</Text>
        </Pressable>
      ) : null}
    </View>
  );
}
