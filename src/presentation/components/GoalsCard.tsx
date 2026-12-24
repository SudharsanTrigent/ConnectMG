import React from 'react';
import { Pressable, View } from 'react-native';
import type { Goal } from '../../domain/metrics';
import type { ThemeTokens } from '../../domain/theme';
import type { BlockState } from '../hooks/blockState';
import type { VisitBlocks } from '../hooks/useVisitCounts';
import { useThemedStyles } from '../providers/useThemedStyles';
import { BlockBody } from './BlockBody';
import { Card } from './Card';
import { GoalRing } from './GoalRing';

const makeStyles = (_t: ThemeTokens) => ({
  card: { flexGrow: 1, flexBasis: 240 },
});

interface Props {
  goals: Goal[];
  counts: VisitBlocks;
  onRetry: () => void;
  /** Opens the planned visits of the period. Without it the rings are display only. */
  onRingPress?: (period: 'week' | 'month') => void;
}

/** The two visit goals, stacked. Each count loads, fails and retries on its own (W3). */
export function GoalsCard({ goals, counts, onRetry, onRingPress }: Props) {
  const styles = useThemedStyles(makeStyles);
  return (
    <Card testID="goals-card" title="Goals" style={styles.card}>
      {goals.map(goal => {
        const state: BlockState<number> = counts[goal.id];
        const body = (
          <BlockBody
            state={state}
            emptyMessage="No visits yet"
            partName={goal.title}
            onRetry={onRetry}
            render={current => (
              <GoalRing
                testID={`goal-ring-${goal.id}`}
                goal={goal}
                current={current}
              />
            )}
          />
        );
        return onRingPress ? (
          <Pressable
            key={goal.id}
            testID={`goal-${goal.id}`}
            accessibilityRole="button"
            accessibilityLabel={`${goal.title}, planned visits`}
            onPress={() => onRingPress(goal.id)}
          >
            {body}
          </Pressable>
        ) : (
          <View key={goal.id} testID={`goal-${goal.id}`}>
            {body}
          </View>
        );
      })}
    </Card>
  );
}
