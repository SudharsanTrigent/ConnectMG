import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { asOfText } from '../../domain/dates';
import type { Period, PeriodMetrics, RepStats } from '../../domain/metrics';
import type { ThemeTokens } from '../../domain/theme';
import type { BlockState } from '../hooks/blockState';
import { useThemedStyles } from '../providers/useThemedStyles';
import { BlockBody } from './BlockBody';
import { Card } from './Card';
import { MetricTile } from './MetricTile';
import { PeriodSwitch } from './PeriodSwitch';

const makeStyles = (t: ThemeTokens) => ({
  grid: { flexDirection: 'row' as const, flexWrap: 'wrap' as const },
  footer: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    marginTop: 8,
  },
  asOf: { fontSize: 14, color: t.textLight },
  button: {
    minHeight: 44,
    paddingHorizontal: 18,
    borderRadius: 22,
    justifyContent: 'center' as const,
    backgroundColor: t.brandPrimaryHi,
  },
  buttonText: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: t.textOnPrimary,
  },
});

interface Props {
  state: BlockState<RepStats>;
  onRetry: () => void;
  onViewCallPlan: () => void;
}

const TILES: Array<{ id: string; label: string; key: keyof PeriodMetrics }> = [
  { id: 'new-business', label: 'New Business Apps', key: 'newBusinessApps' },
  { id: 'loss-ratio', label: 'Loss Ratio', key: 'lossRatio' },
  { id: 'written-premium', label: 'Written Premium', key: 'writtenPremium' },
  { id: 'inforce', label: 'Inforce Policy Count', key: 'inforcePolicyCount' },
  { id: 'requotes', label: 'Requotes', key: 'requotes' },
  { id: 'penetration', label: 'Penetration', key: 'penetration' },
];

/** The six metric tiles for the selected period, the As of footer and View Call Plan (W2). */
export function PerformanceMetricsCard({
  state,
  onRetry,
  onViewCallPlan,
}: Props) {
  const styles = useThemedStyles(makeStyles);
  // The switch is local state and starts on Monthly (W2 step 9).
  const [period, setPeriod] = useState<Period>('monthly');
  return (
    <Card testID="metrics-card" title="Performance Metrics">
      <PeriodSwitch selected={period} onSelect={setPeriod} />
      <BlockBody
        state={state}
        emptyMessage="No statistics for last month"
        partName="statistics"
        onRetry={onRetry}
        render={stats => (
          <View>
            <View style={styles.grid}>
              {TILES.map(({ id, label, key }) => {
                const tile = stats[period][key];
                return (
                  <MetricTile
                    key={id}
                    testID={`metric-${id}`}
                    label={label}
                    display={tile.display}
                    tone={tile.tone}
                  />
                );
              })}
            </View>
            <Text testID="metrics-as-of" style={styles.asOf}>
              {asOfText(stats.reportMonth)}
            </Text>
          </View>
        )}
      />
      <View style={styles.footer}>
        <View />
        <Pressable
          testID="view-call-plan"
          accessibilityRole="button"
          accessibilityLabel="View Call Plan"
          onPress={onViewCallPlan}
          style={styles.button}
        >
          <Text style={styles.buttonText}>View Call Plan</Text>
        </Pressable>
      </View>
    </Card>
  );
}
