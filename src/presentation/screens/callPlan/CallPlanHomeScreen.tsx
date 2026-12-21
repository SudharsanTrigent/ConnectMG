import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import type { ThemeTokens } from '../../../domain/theme';
import { StepsCard } from '../../components/StepsCard';
import { ErrorState, Skeleton } from '../../components/StateBlocks';
import { UpcomingCallPlansCard } from '../../components/UpcomingCallPlansCard';
import { WeekHero } from '../../components/WeekHero';
import { useCallPlanHome } from '../../hooks/useCallPlanHome';
import { useThemedStyles } from '../../providers/useThemedStyles';

const makeStyles = (t: ThemeTokens) => ({
  screen: { flex: 1, backgroundColor: t.bgPage },
  content: { padding: 8 },
  row: { flexDirection: 'row' as const, flexWrap: 'wrap' as const },
  warning: { fontSize: 14, color: t.textWarning, marginHorizontal: 16 },
});

interface Props {
  /** Opens Set Region for the week (create mode). */
  onCreate: (weekStart: string) => void;
  /** Opens Search Results for the week (edit mode). */
  onEdit: (weekStart: string) => void;
  /** Hands the week to the Work view (U5). */
  onWork?: (weekStart: string) => void;
}

/** The Call Plan tab home: week picker, steps and Upcoming Call Plans (W1). */
export function CallPlanHomeScreen({ onCreate, onEdit, onWork }: Props) {
  const styles = useThemedStyles(makeStyles);
  const home = useCallPlanHome();
  const unread = home.status === null;
  return (
    <ScrollView
      testID="callplan-home"
      style={styles.screen}
      contentContainerStyle={styles.content}
    >
      {home.message && !home.loading ? (
        <ErrorState message={home.message} onRetry={home.retry} />
      ) : null}
      {home.loading && !home.loaded && unread ? (
        <View testID="callplan-loading">
          <Skeleton lines={4} />
        </View>
      ) : null}
      <WeekHero
        weekStart={home.weekStart}
        status={home.status}
        actions={home.actions}
        loading={home.loading}
        onPrevWeek={home.goPrevious}
        onNextWeek={home.goNext}
        onCreate={() => onCreate(home.weekStart)}
        onEdit={() => onEdit(home.weekStart)}
        onWork={() => onWork?.(home.weekStart)}
      />
      {unread && !home.loading && !home.message ? (
        <Text testID="week-unread" style={styles.warning}>
          This week has not been checked yet.
        </Text>
      ) : null}
      <View style={styles.row}>
        <StepsCard />
        <UpcomingCallPlansCard
          weeks={home.upcoming}
          onSelectWeek={home.selectWeek}
        />
      </View>
    </ScrollView>
  );
}
