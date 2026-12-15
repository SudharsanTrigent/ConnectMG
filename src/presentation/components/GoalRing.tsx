import React from 'react';
import { Text, View } from 'react-native';
import type { Goal } from '../../domain/metrics';
import type { ThemeTokens } from '../../domain/theme';
import { useTheme } from '../providers/ThemeProvider';
import { useThemedStyles } from '../providers/useThemedStyles';

const SEGMENTS = 40;
const SIZE = 120;
const BAR_WIDTH = 6;
const BAR_HEIGHT = 14;

const makeStyles = (t: ThemeTokens) => ({
  wrap: { alignItems: 'center' as const, padding: 8 },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 8,
    backgroundColor: t.tintBlue,
  },
  badgeText: { fontSize: 13, fontWeight: '600' as const, color: t.textLink },
  ring: { width: SIZE, height: SIZE },
  spoke: {
    position: 'absolute' as const,
    left: 0,
    top: 0,
    width: SIZE,
    height: SIZE,
    alignItems: 'center' as const,
  },
  bar: { width: BAR_WIDTH, height: BAR_HEIGHT, borderRadius: 3 },
  center: {
    position: 'absolute' as const,
    left: 0,
    top: 0,
    width: SIZE,
    height: SIZE,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  count: { fontSize: 32, fontWeight: '800' as const, color: t.textDark },
  of: { fontSize: 13, color: t.textLight },
  title: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: t.textPrimary,
    marginTop: 8,
  },
});

interface Props {
  testID: string;
  goal: Goal;
  /** The real count, which may be above the target. */
  current: number;
}

/**
 * A progress ring drawn with plain views: 40 short bars around a circle, filled
 * up to `current / target` and capped at full. Display only (Q2).
 */
export function GoalRing({ testID, goal, current }: Props) {
  const styles = useThemedStyles(makeStyles);
  const { tokens } = useTheme();
  const fraction = goal.target > 0 ? Math.min(current / goal.target, 1) : 0;
  const filled = current > 0 ? Math.max(1, Math.round(fraction * SEGMENTS)) : 0;
  const fill = goal.id === 'week' ? tokens.statusSuccess : tokens.brandPrimary;
  return (
    <View
      testID={testID}
      accessibilityLabel={`${goal.title}: ${current} of ${goal.target}`}
      style={styles.wrap}
    >
      <View style={styles.badge}>
        <Text style={styles.badgeText}>{goal.badge}</Text>
      </View>
      <View style={styles.ring}>
        {Array.from({ length: SEGMENTS }, (_, i) => (
          <View
            key={i}
            style={[
              styles.spoke,
              { transform: [{ rotate: `${(360 / SEGMENTS) * i}deg` }] },
            ]}
          >
            <View
              testID={i < filled ? `${testID}-on` : `${testID}-off`}
              style={[
                styles.bar,
                { backgroundColor: i < filled ? fill : tokens.bgBorder },
              ]}
            />
          </View>
        ))}
        <View style={styles.center}>
          <Text testID={`${testID}-count`} style={styles.count}>
            {String(current)}
          </Text>
          <Text style={styles.of}>{`of ${goal.target}`}</Text>
        </View>
      </View>
      <Text style={styles.title}>{goal.title}</Text>
    </View>
  );
}
