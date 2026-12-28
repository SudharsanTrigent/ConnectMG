import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import {
  ArrowUpRight,
  ChartColumn,
  ChartLine,
  PanelLeft,
  PencilLine,
  List,
  Zap,
} from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import { asOfText } from '../../domain/dates';
import type { Period, PeriodMetrics, RepStats } from '../../domain/metrics';
import type { ThemeTokens } from '../../domain/theme';
import type { BlockState } from '../hooks/blockState';
import { useTheme } from '../providers/ThemeProvider';
import { useThemedStyles } from '../providers/useThemedStyles';
import { BlockBody } from './BlockBody';
import { Card } from './Card';
import { MetricTile } from './MetricTile';
import type { TilePalette } from './MetricTile';
import { PeriodSwitch } from './PeriodSwitch';

const makeStyles = (t: ThemeTokens) => ({
  card: { flexGrow: 2, flexBasis: 480 },
  grid: {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    marginHorizontal: -6,
  },
  footer: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    marginTop: 12,
  },
  asOfWrap: { flex: 1, alignItems: 'center' as const },
  asOf: { fontSize: 14, color: t.textLight },
  button: {
    flex: 1,
    minHeight: 44,
    marginLeft: 12,
    paddingHorizontal: 18,
    borderRadius: 12,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    backgroundColor: t.brandPrimaryHi,
  },
  buttonText: {
    marginLeft: 8,
    fontSize: 16,
    fontWeight: '600' as const,
    color: t.textOnPrimary,
  },
});

interface Props {
  state: BlockState<RepStats>;
  onRetry: () => void;
  onViewCallPlan: () => void;
}

export const TILES: Array<{
  id: string;
  label: string;
  key: keyof PeriodMetrics;
  palette: TilePalette;
  icon: LucideIcon;
}> = [
  {
    id: 'new-business',
    label: 'New Business Apps',
    key: 'newBusinessApps',
    palette: 'sky',
    icon: PencilLine,
  },
  {
    id: 'loss-ratio',
    label: 'Loss Ratio',
    key: 'lossRatio',
    palette: 'mint',
    icon: ChartLine,
  },
  {
    id: 'written-premium',
    label: 'Written Premium',
    key: 'writtenPremium',
    palette: 'violet',
    icon: ChartColumn,
  },
  {
    id: 'inforce',
    label: 'Inforce Policy Count',
    key: 'inforcePolicyCount',
    palette: 'teal',
    icon: PanelLeft,
  },
  {
    id: 'requotes',
    label: 'Requotes',
    key: 'requotes',
    palette: 'amber',
    icon: Zap,
  },
  {
    id: 'penetration',
    label: 'Penetration',
    key: 'penetration',
    palette: 'rose',
    icon: ArrowUpRight,
  },
];

/** The six metric tiles for the selected period, the As of footer and View Call Plan (W2). */
export function PerformanceMetricsCard({
  state,
  onRetry,
  onViewCallPlan,
}: Props) {
  const styles = useThemedStyles(makeStyles);
  const { tokens } = useTheme();
  // The switch is local state and starts on Monthly (W2 step 9).
  const [period, setPeriod] = useState<Period>('monthly');
  return (
    <Card
      testID="metrics-card"
      title="Performance Metrics"
      style={styles.card}
      action={<PeriodSwitch selected={period} onSelect={setPeriod} />}
    >
      <BlockBody
        state={state}
        emptyMessage="No statistics for last month"
        partName="statistics"
        onRetry={onRetry}
        render={stats => (
          <View style={styles.grid}>
            {TILES.map(({ id, label, key, palette, icon }) => {
              const tile = stats[period][key];
              return (
                <MetricTile
                  key={id}
                  testID={`metric-${id}`}
                  label={label}
                  display={tile.display}
                  tone={tile.tone}
                  palette={palette}
                  icon={icon}
                />
              );
            })}
          </View>
        )}
      />
      <View style={styles.footer}>
        <View style={styles.asOfWrap}>
          {state.value && state.status !== 'empty' ? (
            <Text testID="metrics-as-of" style={styles.asOf}>
              {asOfText(state.value.reportMonth)}
            </Text>
          ) : null}
        </View>
        <Pressable
          testID="view-call-plan"
          accessibilityRole="button"
          accessibilityLabel="View Call Plan"
          onPress={onViewCallPlan}
          style={styles.button}
        >
          <List size={18} color={tokens.textOnPrimary} />
          <Text style={styles.buttonText}>View Call Plan</Text>
        </Pressable>
      </View>
    </Card>
  );
}
