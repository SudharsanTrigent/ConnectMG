import React from 'react';
import { Pressable, Text, View } from 'react-native';
import type { FilterOptions, StatusChoice } from '../../domain/callPlan';
import type { ThemeTokens } from '../../domain/theme';
import { useThemedStyles } from '../providers/useThemedStyles';
import { Card } from './Card';
import { PillButton } from './PillButton';
import { RadiusSlider } from './RadiusSlider';

const makeStyles = (t: ThemeTokens) => ({
  row: {
    minHeight: 44,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
  },
  box: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: t.brandPrimaryHi,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    marginRight: 10,
  },
  boxOn: { backgroundColor: t.brandPrimaryHi },
  tick: { fontSize: 14, color: t.textOnPrimary },
  text: { fontSize: 16, color: t.textPrimary },
  heading: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: t.textPrimary,
    marginTop: 8,
  },
  buttons: {
    flexDirection: 'row' as const,
    justifyContent: 'flex-end' as const,
    marginTop: 12,
    gap: 12,
  },
});

interface Props {
  options: FilterOptions;
  radiusText: string;
  radiusError: string | null;
  searching: boolean;
  canShowResults: boolean;
  onToggle: (key: keyof StatusChoice) => void;
  onAssignedToMe: (value: boolean) => void;
  onRadiusText: (text: string) => void;
  onReset: () => void;
  onShowResults: () => void;
}

const STATUS_ROWS: { key: keyof StatusChoice; label: string }[] = [
  { key: 'active', label: 'Active' },
  { key: 'suspended', label: 'Suspended' },
  { key: 'cancelled', label: 'Canceled' },
];

function Check({
  testID,
  label,
  on,
  onPress,
}: {
  testID: string;
  label: string;
  on: boolean;
  onPress: () => void;
}) {
  const styles = useThemedStyles(makeStyles);
  return (
    <Pressable
      testID={testID}
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      accessibilityState={{ checked: on }}
      onPress={onPress}
      style={styles.row}
    >
      <View style={[styles.box, on ? styles.boxOn : null]}>
        {on ? <Text style={styles.tick}>✓</Text> : null}
      </View>
      <Text style={styles.text}>{label}</Text>
    </Pressable>
  );
}

/** Status checkboxes, assigned-to choice, radius, Reset and Show Results (W2, W3). */
export function FiltersCard({
  options,
  radiusText,
  radiusError,
  searching,
  canShowResults,
  onToggle,
  onAssignedToMe,
  onRadiusText,
  onReset,
  onShowResults,
}: Props) {
  const styles = useThemedStyles(makeStyles);
  return (
    <Card testID="filters-card" title="Filters">
      <Text style={styles.heading}>Agent status</Text>
      {STATUS_ROWS.map(row => (
        <Check
          key={row.key}
          testID={`filter-${row.key}`}
          label={row.label}
          on={options.statuses[row.key]}
          onPress={() => onToggle(row.key)}
        />
      ))}
      <Text style={styles.heading}>Assigned to</Text>
      <Check
        testID="filter-assigned-me"
        label="Me"
        on={options.assignedToMe}
        onPress={() => onAssignedToMe(true)}
      />
      <Check
        testID="filter-assigned-any"
        label="Any Rep"
        on={!options.assignedToMe}
        onPress={() => onAssignedToMe(false)}
      />
      <RadiusSlider
        text={radiusText}
        error={radiusError}
        onChangeText={onRadiusText}
      />
      <View style={styles.buttons}>
        <PillButton
          testID="filters-reset"
          label="Reset"
          variant="secondary"
          onPress={onReset}
        />
        <PillButton
          testID="show-results"
          label="Show Results"
          disabled={!canShowResults}
          busy={searching}
          onPress={onShowResults}
        />
      </View>
    </Card>
  );
}
