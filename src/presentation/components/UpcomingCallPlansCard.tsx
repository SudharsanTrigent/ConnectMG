import React from 'react';
import { Pressable, Text, View } from 'react-native';
import type { WeekPlanStatus } from '../../domain/callPlan';
import type { ThemeTokens } from '../../domain/theme';
import { weekLabel } from '../../domain/weeks';
import { useThemedStyles } from '../providers/useThemedStyles';
import { Card } from './Card';
import { EmptyState } from './StateBlocks';

const makeStyles = (t: ThemeTokens) => ({
  row: {
    minHeight: 48,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    borderBottomWidth: 1,
    borderBottomColor: t.bgBorder,
  },
  label: { fontSize: 16, fontWeight: '600' as const, color: t.textDark },
  days: { fontSize: 14, color: t.textLight },
});

interface Props {
  weeks: WeekPlanStatus[];
  onSelectWeek: (weekStart: string) => void;
}

/** Each week from the current week onward that has a plan, or the empty state. */
export function UpcomingCallPlansCard({ weeks, onSelectWeek }: Props) {
  const styles = useThemedStyles(makeStyles);
  return (
    <Card testID="upcoming-card" title="Upcoming Call Plans">
      {weeks.length === 0 ? (
        <EmptyState message="No call plan created" />
      ) : (
        <View>
          {weeks.map(week => (
            <Pressable
              key={week.weekStart}
              testID={`upcoming-${week.weekStart}`}
              accessibilityRole="button"
              accessibilityLabel={`${weekLabel(week.weekStart)}, ${
                week.plannedDays.length
              } of 5 days planned`}
              onPress={() => onSelectWeek(week.weekStart)}
              style={styles.row}
            >
              <Text style={styles.label}>{weekLabel(week.weekStart)}</Text>
              <Text
                style={styles.days}
              >{`${week.plannedDays.length} of 5 days`}</Text>
            </Pressable>
          ))}
        </View>
      )}
    </Card>
  );
}
