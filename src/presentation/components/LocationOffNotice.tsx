import React from 'react';
import { Pressable, Text, View } from 'react-native';
import type { ThemeTokens } from '../../domain/theme';
import { useThemedStyles } from '../providers/useThemedStyles';

const makeStyles = (t: ThemeTokens) => ({
  box: {
    alignItems: 'center' as const,
    padding: 16,
    borderRadius: 12,
    backgroundColor: t.tintAmber,
  },
  title: { fontSize: 18, fontWeight: '700' as const, color: t.textWarning },
  text: {
    fontSize: 14,
    color: t.textWarning,
    marginVertical: 8,
    textAlign: 'center' as const,
  },
  button: {
    minHeight: 44,
    paddingHorizontal: 20,
    borderRadius: 22,
    justifyContent: 'center' as const,
    backgroundColor: t.brandPrimaryHi,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: t.textOnPrimary,
  },
});

interface Props {
  onOpenSettings: () => void;
}

/** Shown when permission is refused or the position cannot be read (W4 step 5). */
export function LocationOffNotice({ onOpenSettings }: Props) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View testID="location-off" style={styles.box}>
      <Text style={styles.title}>Location is off</Text>
      <Text style={styles.text}>Turn on location to see agents near you.</Text>
      <Pressable
        testID="location-open-settings"
        accessibilityRole="button"
        accessibilityLabel="Open settings"
        onPress={onOpenSettings}
        style={styles.button}
      >
        <Text style={styles.buttonText}>Open settings</Text>
      </Pressable>
    </View>
  );
}
