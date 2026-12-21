import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import type { ThemeTokens } from '../../../domain/theme';
import { FiltersCard } from '../../components/FiltersCard';
import { PillButton } from '../../components/PillButton';
import { PlaceSearchField } from '../../components/PlaceSearchField';
import { ErrorState } from '../../components/StateBlocks';
import { useSetRegion } from '../../hooks/useSetRegion';
import { MapView } from '../../map/MapView';
import { useThemedStyles } from '../../providers/useThemedStyles';

const makeStyles = (t: ThemeTokens) => ({
  screen: { flex: 1, backgroundColor: t.bgPage },
  content: { padding: 16 },
  top: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    marginBottom: 12,
  },
  grow: { flex: 1, marginLeft: 12 },
  mapRow: { height: 320, marginVertical: 12 },
  centre: { fontSize: 14, color: t.textLight },
  failure: { fontSize: 14, color: t.textDanger, marginBottom: 8 },
  locate: { marginTop: 8, alignSelf: 'flex-start' as const },
});

interface Props {
  /** The Monday of the week, kept for the route. */
  weekStart: string;
  onBack: () => void;
  onResults: () => void;
}

/** Set Region: centre by position, locate button or place; filters; Show Results (W2, W3). */
export function SetRegionScreen({ onBack, onResults }: Props) {
  const styles = useThemedStyles(makeStyles);
  const region = useSetRegion(onResults);
  return (
    <ScrollView
      testID="set-region"
      style={styles.screen}
      contentContainerStyle={styles.content}
    >
      <View style={styles.top}>
        <PillButton
          testID="back-call-plan"
          label="‹ Call Plan"
          variant="secondary"
          accessibilityLabel="Back to Call Plan"
          onPress={onBack}
        />
        <View style={styles.grow}>
          <PlaceSearchField
            looking={region.looking}
            address={region.centreName}
            message={region.placeMessage}
            onSearch={region.searchPlace}
            onClear={region.clearPlace}
          />
        </View>
      </View>
      <View style={styles.mapRow}>
        <MapView testID="region-map" centre={region.centre} zoom={11} />
      </View>
      {region.centre === null ? (
        <Text testID="centre-missing" style={styles.centre}>
          Search a place or use the locate button to set the centre.
        </Text>
      ) : null}
      <View style={styles.locate}>
        <PillButton
          testID="locate"
          label="Use my location"
          variant="secondary"
          accessibilityLabel="Locate me"
          onPress={region.locate}
        />
      </View>
      {region.message ? (
        <ErrorState message={region.message} onRetry={region.showResults} />
      ) : null}
      <FiltersCard
        options={region.options}
        radiusText={region.radiusText}
        radiusError={region.radiusError}
        searching={region.searching}
        canShowResults={region.canShowResults}
        onToggle={region.toggle}
        onAssignedToMe={region.setAssignedToMe}
        onRadiusText={region.setRadiusText}
        onReset={region.reset}
        onShowResults={region.showResults}
      />
    </ScrollView>
  );
}
