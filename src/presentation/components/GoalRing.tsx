import React from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import type { Goal } from '../../domain/metrics';
import type { ThemeTokens } from '../../domain/theme';
import { useTheme } from '../providers/ThemeProvider';
import { useThemedStyles } from '../providers/useThemedStyles';

const SIZE = 96;
const STROKE = 10;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const DOT = 6;

/** Progress shown by the ring: `current / target`, capped at full. */
export function goalFraction(current: number, target: number): number {
  if (target <= 0 || current <= 0) {
    return 0;
  }
  return Math.min(current / target, 1);
}

const makeStyles = (t: ThemeTokens) => ({
  tile: {
    flexGrow: 1,
    marginVertical: 6,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: t.bgBorder,
    alignItems: 'center' as const,
  },
  badge: {
    paddingHorizontal: 12,
    paddingVertical: 3,
    borderRadius: 10,
    marginBottom: 10,
    backgroundColor: t.bgSurface,
  },
  badgeText: { fontSize: 14, fontWeight: '500' as const },
  ring: { width: SIZE, height: SIZE },
  center: {
    position: 'absolute' as const,
    left: 0,
    top: 0,
    width: SIZE,
    height: SIZE,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  count: { fontSize: 26, fontWeight: '500' as const },
  footer: {
    alignSelf: 'stretch' as const,
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    marginTop: 12,
  },
  title: { fontSize: 14, color: t.textSecondary },
  total: { fontSize: 14, fontWeight: '600' as const, color: t.textDark },
});

interface Props {
  testID: string;
  goal: Goal;
  /** The real count, which may be above the target. */
  current: number;
}

/** One visit goal on its own tint: badge, progress ring and the count of the target. Display only (Q2). */
export function GoalRing({ testID, goal, current }: Props) {
  const styles = useThemedStyles(makeStyles);
  const { tokens } = useTheme();
  const week = goal.id === 'week';
  const tint = week ? tokens.tintGreen : tokens.tintPurple;
  const fill = week ? tokens.statusSuccess : tokens.brandPrimary;
  const text = week ? tokens.textSuccess : tokens.textLink;
  const fraction = goalFraction(current, goal.target);
  // The dot marks the end of the arc; at 0 it sits at the top.
  const angle = fraction * 2 * Math.PI - Math.PI / 2;
  const dotX = SIZE / 2 + RADIUS * Math.cos(angle);
  const dotY = SIZE / 2 + RADIUS * Math.sin(angle);
  return (
    <View
      testID={testID}
      accessibilityLabel={`${goal.title}: ${current} of ${goal.target}`}
      style={[styles.tile, { backgroundColor: tint }]}
    >
      <View style={styles.badge}>
        <Text style={[styles.badgeText, { color: text }]}>{goal.badge}</Text>
      </View>
      <View style={styles.ring}>
        <Svg width={SIZE} height={SIZE}>
          <Circle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={RADIUS}
            stroke={tokens.bgSurface}
            strokeWidth={STROKE}
            fill="none"
          />
          {fraction > 0 ? (
            <Circle
              testID={`${testID}-arc`}
              cx={SIZE / 2}
              cy={SIZE / 2}
              r={RADIUS}
              stroke={fill}
              strokeWidth={STROKE}
              strokeLinecap="round"
              fill="none"
              strokeDasharray={`${CIRCUMFERENCE} ${CIRCUMFERENCE}`}
              strokeDashoffset={CIRCUMFERENCE * (1 - fraction)}
              transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
            />
          ) : null}
          <Circle cx={dotX} cy={dotY} r={DOT / 2} fill={fill} />
        </Svg>
        <View style={styles.center}>
          <Text
            testID={`${testID}-count`}
            style={[styles.count, { color: text }]}
          >
            {String(current)}
          </Text>
        </View>
      </View>
      <View style={styles.footer}>
        <Text style={styles.title}>{goal.title}</Text>
        <Text testID={`${testID}-total`} style={styles.total}>
          {`${current}/${goal.target}`}
        </Text>
      </View>
    </View>
  );
}
