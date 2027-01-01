import React from 'react';
import { Text, View } from 'react-native';
import type { ThemeTokens } from '../../../domain/theme';
import { useThemedStyles } from '../../providers/useThemedStyles';

const makeStyles = (t: ThemeTokens) => ({
  row: { flexDirection: 'row' as const, alignItems: 'center' as const },
  label: {
    marginRight: 12,
    fontSize: 17,
    fontWeight: '500' as const,
    color: t.textDark,
  },
  track: {
    width: 60,
    height: 34,
    paddingHorizontal: 4,
    borderRadius: 17,
    borderWidth: 2,
    borderColor: t.iconPrimary,
    justifyContent: 'center' as const,
    alignItems: 'flex-start' as const,
    backgroundColor: t.tintNeutral,
  },
  knob: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: t.iconPrimary,
  },
});

/**
 * The Check In label and an off switch, drawn as in Figma 5. Summary.
 * It is a placeholder: it has no press handler and calls nothing. U7 passes
 * its working switch into the agent card's Check In slot in place of this one.
 */
export function CheckInPlaceholder() {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.row}>
      <Text testID="check-in-label" style={styles.label}>
        Check In
      </Text>
      <View
        testID="check-in-switch"
        accessible
        accessibilityRole="switch"
        accessibilityLabel="Check In, not available yet"
        accessibilityState={{ disabled: true, checked: false }}
        style={styles.track}
      >
        <View style={styles.knob} />
      </View>
    </View>
  );
}
