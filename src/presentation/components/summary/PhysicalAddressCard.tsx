import React, { useEffect, useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import { LocateFixed, NotepadText } from 'lucide-react-native';
import type { AgentSummary } from '../../../domain/agents';
import type { Centre } from '../../../domain/callPlan';
import type { MapPosition } from '../../../domain/summaryView';
import type { ThemeTokens } from '../../../domain/theme';
import { MapView } from '../../map/MapView';
import { useThemedStyles } from '../../providers/useThemedStyles';
import { RoundButton } from './RoundButton';
import { SummaryCard } from './SummaryCard';

export const MSG_NO_MAP_POSITION = 'No map position for this agent';

/** The map runs to the card's edges: the card's 16-point padding is taken back. */
const EDGE = -16;

const makeStyles = (t: ThemeTokens) => ({
  card: { paddingBottom: 0, overflow: 'hidden' as const },
  address: { fontSize: 15, color: t.textSecondary, marginBottom: 12 },
  mapBox: {
    height: 320,
    marginHorizontal: EDGE,
    borderTopWidth: 1,
    borderTopColor: t.bgBorder,
  },
  centre: { position: 'absolute' as const, right: 12, bottom: 12 },
  noMap: {
    minHeight: 120,
    marginBottom: 16,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    borderRadius: 12,
    backgroundColor: t.tintNeutral,
  },
  noMapText: { fontSize: 16, color: t.textSecondary },
  waiting: {
    height: 320,
    marginHorizontal: EDGE,
    backgroundColor: t.tintNeutral,
  },
});

interface Props {
  address: string;
  position: MapPosition | null;
  /** The agent drawn as the one pin. */
  agent: AgentSummary;
  /** False until the card has scrolled into view (NFR7.2): the map is not built before. */
  mapVisible: boolean;
  onLayout?: (y: number) => void;
  style?: StyleProp<ViewStyle>;
}

/** The agent's address and one pin on U4's map page, the map filling the card (S9). */
export function PhysicalAddressCard({
  address,
  position,
  agent,
  mapVisible,
  onLayout,
  style,
}: Props) {
  const styles = useThemedStyles(makeStyles);
  const [centre, setCentre] = useState<Centre | null>(position);
  useEffect(() => {
    setCentre(position);
  }, [position]);
  const pins = useMemo(() => [agent], [agent]);
  return (
    <View
      testID="address-card-wrap"
      style={style}
      onLayout={event => onLayout?.(event.nativeEvent.layout.y)}
    >
      <SummaryCard
        testID="address-card"
        title="Physical Address"
        icon={NotepadText}
        style={styles.card}
      >
        <Text testID="address-text" style={styles.address}>
          {address || 'No address on file'}
        </Text>
        {position === null ? (
          <View testID="map-none" style={styles.noMap}>
            <Text style={styles.noMapText}>{MSG_NO_MAP_POSITION}</Text>
          </View>
        ) : mapVisible ? (
          <View style={styles.mapBox}>
            <MapView
              testID="agent-map"
              centre={centre}
              zoom={15}
              agents={pins}
            />
            <View style={styles.centre}>
              <RoundButton
                testID="map-centre"
                label="Centre the map on the agent"
                icon={LocateFixed}
                onPress={() => setCentre({ ...position })}
              />
            </View>
          </View>
        ) : (
          <View testID="map-waiting" style={styles.waiting} />
        )}
      </SummaryCard>
    </View>
  );
}
