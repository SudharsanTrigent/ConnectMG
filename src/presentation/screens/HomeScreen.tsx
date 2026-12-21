import React, { useCallback, useContext, useState } from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';
import { NavigationContext } from '@react-navigation/native';
import type { ThemeTokens } from '../../domain/theme';
import { GoalsCard } from '../components/GoalsCard';
import { GoalsOverlay } from '../components/GoalsOverlay';
import { HeroBanner } from '../components/HeroBanner';
import { NearbyAgentsCard } from '../components/NearbyAgentsCard';
import { PerformanceMetricsCard } from '../components/PerformanceMetricsCard';
import { RecentlyViewedCard } from '../components/RecentlyViewedCard';
import { ErrorState } from '../components/StateBlocks';
import type { GoalsPeriod } from '../hooks/useGoalsVisits';
import { useNearbyAgents } from '../hooks/useNearbyAgents';
import { useOpenAgent } from '../hooks/useOpenAgent';
import { useRecentAgents } from '../hooks/useRecentAgents';
import { useRepStats } from '../hooks/useRepStats';
import { useReturnToView } from '../hooks/useReturnToView';
import { useVisitCounts } from '../hooks/useVisitCounts';
import { useServices } from '../providers/ServicesProvider';
import { useSession } from '../providers/SessionProvider';
import { useTheme } from '../providers/ThemeProvider';
import { useThemedStyles } from '../providers/useThemedStyles';

const makeStyles = (t: ThemeTokens) => ({
  screen: { flex: 1, backgroundColor: t.bgPage },
  content: { padding: 8 },
  row: { flexDirection: 'row' as const, flexWrap: 'wrap' as const },
});

/** The Home tab: hero, Performance Metrics, Goals, nearby and recently viewed agents (W1). */
export function HomeScreen() {
  const styles = useThemedStyles(makeStyles);
  const { tokens } = useTheme();
  const { state, session } = useSession();
  const { metrics } = useServices();
  const navigation = useContext(NavigationContext);
  const openAgent = useOpenAgent();
  const stats = useRepStats();
  const visits = useVisitCounts();
  const nearby = useNearbyAgents();
  const recent = useRecentAgents();
  const [refreshing, setRefreshing] = useState(false);
  const [overlay, setOverlay] = useState<GoalsPeriod | null>(null);

  // Home reloads every time it comes back into view; a block already loading is not started twice.
  const reloadAll = useCallback(() => {
    stats.reload();
    visits.reload();
    nearby.reload();
    recent.reload();
  }, [stats, visits, nearby, recent]);
  useReturnToView(reloadAll);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    reloadAll();
    setRefreshing(false);
  }, [reloadAll]);

  const goals = metrics.goals();

  return (
    <>
      <ScrollView
        testID="home-screen"
        style={styles.screen}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={tokens.iconPrimary}
          />
        }
      >
        {state.retryMessage ? (
          <ErrorState
            message={state.retryMessage}
            onRetry={() => {
              session.restore();
            }}
          />
        ) : null}
        <HeroBanner state={stats.state} onRetry={stats.retry} />
        <View style={styles.row}>
          <PerformanceMetricsCard
            state={stats.state}
            onRetry={stats.retry}
            onViewCallPlan={() => navigation?.navigate('CallPlan')}
          />
          <GoalsCard
            goals={goals}
            counts={visits.state}
            onRetry={visits.retry}
            onRingPress={setOverlay}
          />
        </View>
        <View style={styles.row}>
          <NearbyAgentsCard nearby={nearby} onOpenAgent={openAgent} />
          <RecentlyViewedCard agents={recent.agents} onOpenAgent={openAgent} />
        </View>
      </ScrollView>
      {overlay ? (
        <GoalsOverlay period={overlay} onClose={() => setOverlay(null)} />
      ) : null}
    </>
  );
}
