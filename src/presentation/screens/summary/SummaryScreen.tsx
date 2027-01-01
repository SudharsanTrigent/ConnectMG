import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  RefreshControl,
  ScrollView,
  View,
  useWindowDimensions,
} from 'react-native';
import type {
  LayoutChangeEvent,
  NativeScrollEvent,
  StyleProp,
  ViewStyle,
} from 'react-native';
import type { AgentRecord, AgentSummary } from '../../../domain/agents';
import { nextFreeSlot } from '../../../domain/agentChange';
import { toSummaryView } from '../../../domain/summaryView';
import type { ThemeTokens } from '../../../domain/theme';
import { BlockBody } from '../../components/BlockBody';
import { EmptyState, Skeleton } from '../../components/StateBlocks';
import { AgentCard } from '../../components/summary/AgentCard';
import { AgentMetricsCard } from '../../components/summary/AgentMetricsCard';
import { CodesCard } from '../../components/summary/CodesCard';
import { CompetitorsCard } from '../../components/summary/CompetitorsCard';
import { ContactsCard } from '../../components/summary/ContactsCard';
import { DevBuildNotice } from '../../components/summary/DevBuildNotice';
import { LicenseCard } from '../../components/summary/LicenseCard';
import { PhysicalAddressCard } from '../../components/summary/PhysicalAddressCard';
import { RaterCard } from '../../components/summary/RaterCard';
import { useAgentEdit } from '../../hooks/useAgentEdit';
import { useAgentProduction } from '../../hooks/useAgentProduction';
import { useAgentSummary } from '../../hooks/useAgentSummary';
import { useTheme } from '../../providers/ThemeProvider';
import { useThemedStyles } from '../../providers/useThemedStyles';
import { SummaryDialogs } from './SummaryDialogs';
import type { SummaryDialog } from './SummaryDialogs';

/**
 * Every card has an 8-point margin, so cards sit 16 points apart and 16 points
 * from the page edge with the content's 8-point padding.
 */
const makeStyles = (t: ThemeTokens) => ({
  screen: { flex: 1, backgroundColor: t.bgPage },
  content: { padding: 8 },
  notice: { marginHorizontal: 8 },
  /** Two cards side by side, equal width and height (portrait). */
  pair: { flexDirection: 'row' as const, alignItems: 'stretch' as const },
  half: { flex: 1, flexBasis: 0 },
  /** One card in a column at its own height. */
  stacked: { flexGrow: 0, flexBasis: 'auto' as const },
  /** The three landscape columns: the centre one is the widest. */
  columns: {
    flexDirection: 'row' as const,
    alignItems: 'flex-start' as const,
  },
  side: { flex: 1, flexBasis: 0 },
  centre: { flex: 1.7, flexBasis: 0 },
});

/** Landscape when the window is wider than it is tall (the 2560 x 1600 tablet). */
function isLandscape(width: number, height: number): boolean {
  return width > height;
}

/** How far below the screen's bottom edge the map card may be before the map is built. */
const MAP_LEAD = 200;

export const MSG_NO_AGENT = 'No agents near by';

interface Props {
  /** The agent the tab was opened with; without it the last viewed agent is read. */
  agentNumber?: string;
  onOpenNotes: (agentNumber: string) => void;
}

function summaryOf(record: AgentRecord): AgentSummary {
  return {
    agentNumber: record.agentNumber,
    name: record.name,
    address: record.address1,
    city: record.city,
    state: record.state,
    zip: record.zip,
    status: record.status,
    latitude: record.latitude,
    longitude: record.longitude,
  };
}

/**
 * The Summary tab (S1 to S9): the agent card and its blocks. The record and the
 * production start together and fail and retry on their own. No agent shows the
 * empty state and makes no call. Edits go through `useAgentEdit` only.
 */
export function SummaryScreen({ agentNumber: hint, onOpenNotes }: Props) {
  const styles = useThemedStyles(makeStyles);
  const { tokens } = useTheme();
  const dims = useWindowDimensions();
  const landscape = isLandscape(dims.width, dims.height);
  const summary = useAgentSummary(hint);
  const production = useAgentProduction(summary.agentNumber);
  const edit = useAgentEdit(summary.agentNumber, summary.reread);
  const [refreshing, setRefreshing] = useState(false);
  const [dialog, setDialog] = useState<SummaryDialog | null>(null);
  const [mapSeen, setMapSeen] = useState(false);
  // Layout numbers are kept in a ref so two events in one frame both count.
  const metrics = useRef({ viewport: 0, scroll: 0, card: -1 });

  const reloadAll = summary.reload;
  const reloadProduction = production.reload;
  const onRefresh = useCallback(() => {
    setRefreshing(true);
    reloadAll();
    reloadProduction();
    setRefreshing(false);
  }, [reloadAll, reloadProduction]);

  // The map is built once, when its card first comes within reach of the screen (NFR7.2).
  const consider = (change: Partial<typeof metrics.current>) => {
    metrics.current = { ...metrics.current, ...change };
    const { card, scroll, viewport } = metrics.current;
    if (card >= 0 && card < scroll + viewport + MAP_LEAD) {
      setMapSeen(true);
    }
  };
  const onScrollViewLayout = (event: LayoutChangeEvent) =>
    consider({ viewport: event.nativeEvent.layout.height });
  const onScroll = (event: { nativeEvent: NativeScrollEvent }) =>
    consider({ scroll: event.nativeEvent.contentOffset.y });
  const onCardLayout = (y: number) => consider({ card: y });

  const record = summary.record.value;
  const view = useMemo(
    () => (record === null ? null : toSummaryView(record)),
    [record],
  );
  const pin = useMemo(
    () => (record === null ? null : summaryOf(record)),
    [record],
  );

  if (summary.resolved && summary.agentNumber === null) {
    return (
      <View testID="summary-screen" style={styles.screen}>
        <EmptyState message={MSG_NO_AGENT} />
      </View>
    );
  }
  if (!summary.resolved) {
    return (
      <View testID="summary-screen" style={styles.screen}>
        <Skeleton lines={6} />
      </View>
    );
  }

  return (
    <>
      <ScrollView
        testID="summary-screen"
        style={styles.screen}
        contentContainerStyle={styles.content}
        onLayout={onScrollViewLayout}
        onScroll={onScroll}
        scrollEventThrottle={100}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={tokens.iconPrimary}
          />
        }
      >
        <View style={styles.notice}>
          <DevBuildNotice
            message={edit.notice}
            onDismiss={edit.dismissNotice}
          />
        </View>
        <BlockBody
          state={summary.record}
          emptyMessage={MSG_NO_AGENT}
          partName="agent"
          onRetry={summary.reload}
          render={held => {
            if (!view || !pin) {
              return null;
            }
            // Paired cards share a row in portrait and stack at their own height in landscape.
            const cards = (fill: StyleProp<ViewStyle>) => ({
              agent: (
                <AgentCard
                  view={view}
                  status={held.status}
                  refreshing={summary.record.status === 'loading'}
                  onRefresh={onRefreshButton(summary.reload, production.reload)}
                  onEdit={() => setDialog({ kind: 'edit' })}
                  style={styles.stacked}
                />
              ),
              metrics: (
                <AgentMetricsCard
                  state={production.state}
                  onRetry={production.reload}
                  onOpenNotes={() => onOpenNotes(held.agentNumber)}
                  premiumVolume={record?.premiumVolume ?? null}
                  style={styles.stacked}
                />
              ),
              codes: (
                <CodesCard
                  agentNumber={view.agentNumber}
                  group={view.group}
                  style={fill}
                />
              ),
              license: (
                <LicenseCard
                  eAndO={view.eAndO}
                  limitText={view.limitText}
                  style={fill}
                />
              ),
              rater: (
                <RaterCard
                  rater={view.rater}
                  onEdit={() => setDialog({ kind: 'rater' })}
                  style={fill}
                />
              ),
              competitors: (
                <CompetitorsCard
                  competitors={view.competitors}
                  onEdit={() => setDialog({ kind: 'competitors' })}
                  style={fill}
                />
              ),
              contacts: (
                <ContactsCard
                  contacts={view.contacts}
                  addSlot={nextFreeSlot(held)}
                  onEdit={slot => setDialog({ kind: 'contact', slot })}
                  onAdd={slot => setDialog({ kind: 'contact', slot })}
                  style={styles.stacked}
                />
              ),
              address: (
                <PhysicalAddressCard
                  address={view.address}
                  position={view.position}
                  agent={pin}
                  mapVisible={mapSeen}
                  onLayout={onCardLayout}
                />
              ),
            });
            if (landscape) {
              const c = cards(styles.stacked);
              return (
                <View testID="summary-landscape" style={styles.columns}>
                  <View testID="summary-column-left" style={styles.side}>
                    {c.codes}
                    {c.license}
                    {c.address}
                  </View>
                  <View testID="summary-column-centre" style={styles.centre}>
                    {c.agent}
                    {c.metrics}
                  </View>
                  <View testID="summary-column-right" style={styles.side}>
                    {c.rater}
                    {c.competitors}
                    {c.contacts}
                  </View>
                </View>
              );
            }
            const c = cards(styles.half);
            return (
              <View testID="summary-portrait">
                {c.agent}
                {c.metrics}
                <View style={styles.pair}>
                  {c.codes}
                  {c.license}
                </View>
                <View style={styles.pair}>
                  {c.rater}
                  {c.competitors}
                </View>
                {c.contacts}
                {c.address}
              </View>
            );
          }}
        />
      </ScrollView>
      <SummaryDialogs
        dialog={dialog}
        record={record}
        edit={edit}
        onClose={() => setDialog(null)}
      />
    </>
  );
}

/** Refresh button: the record and the production read again (S2). */
function onRefreshButton(record: () => void, production: () => void) {
  return () => {
    record();
    production();
  };
}
