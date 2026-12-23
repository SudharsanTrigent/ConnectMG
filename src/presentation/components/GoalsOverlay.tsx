import React from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { DAY_NAMES } from '../../domain/callPlan';
import type { ThemeTokens } from '../../domain/theme';
import { useGoalsVisits } from '../hooks/useGoalsVisits';
import type { GoalsPeriod } from '../hooks/useGoalsVisits';
import { useThemedStyles } from '../providers/useThemedStyles';
import { EmptyState, ErrorState, Skeleton } from './StateBlocks';

const makeStyles = (t: ThemeTokens) => ({
  scrim: {
    flex: 1,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    backgroundColor: t.overlayScrim,
  },
  panel: {
    width: '70%' as const,
    maxWidth: 560,
    maxHeight: '80%' as const,
    padding: 16,
    borderRadius: 16,
    backgroundColor: t.bgSurface,
  },
  header: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    marginBottom: 12,
  },
  title: { fontSize: 20, fontWeight: '700' as const, color: t.textDark },
  close: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  closeText: { fontSize: 18, color: t.iconSecondary },
  row: {
    minHeight: 52,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    borderBottomWidth: 1,
    borderBottomColor: t.bgBorder,
  },
  day: {
    width: 110,
    fontSize: 14,
    fontWeight: '600' as const,
    color: t.textPrimary,
  },
  body: { flex: 1 },
  name: { fontSize: 15, color: t.textDark },
  number: { fontSize: 13, color: t.textLight },
});

interface Props {
  period: GoalsPeriod;
  onClose: () => void;
}

function Body({ period }: { period: GoalsPeriod }) {
  const styles = useThemedStyles(makeStyles);
  const data = useGoalsVisits(period);
  if (data.status === 'error' && data.data === null) {
    return <ErrorState message={data.message ?? ''} onRetry={data.retry} />;
  }
  if (data.status === 'loading' && data.data === null) {
    return <Skeleton lines={4} />;
  }
  if (data.status === 'empty' || data.data === null || data.data.length === 0) {
    return <EmptyState message="No visits planned for this period" />;
  }
  return (
    <ScrollView testID="goals-overlay-list">
      {data.data.map(visit => (
        <View key={visit.visitId + visit.date} style={styles.row}>
          <Text style={styles.day}>{`${DAY_NAMES[visit.day]} ${visit.date.slice(
            5,
          )}`}</Text>
          <View style={styles.body}>
            <Text style={styles.name} numberOfLines={1}>
              {visit.agentName}
            </Text>
            <Text style={styles.number}>{visit.agentNumber}</Text>
          </View>
        </View>
      ))}
    </ScrollView>
  );
}

/** The planned visits of This Week or This Month, over Home (W8). */
export function GoalsOverlay({ period, onClose }: Props) {
  const styles = useThemedStyles(makeStyles);
  return (
    <Modal transparent animationType="fade" visible onRequestClose={onClose}>
      <View testID="goals-overlay" style={styles.scrim}>
        <View style={styles.panel}>
          <View style={styles.header}>
            <Text accessibilityRole="header" style={styles.title}>
              {period === 'week' ? 'This Week' : 'This Month'}
            </Text>
            <Pressable
              testID="goals-overlay-close"
              accessibilityRole="button"
              accessibilityLabel="Close"
              onPress={onClose}
              style={styles.close}
            >
              <Text style={styles.closeText}>✕</Text>
            </Pressable>
          </View>
          <Body period={period} />
        </View>
      </View>
    </Modal>
  );
}
