import React from 'react';
import { Text, View } from 'react-native';
import type { ThemeTokens } from '../../domain/theme';
import { useThemedStyles } from '../providers/useThemedStyles';

const makeStyles = (t: ThemeTokens) => ({
  screen: {
    flex: 1,
    justifyContent: 'center' as const,
    padding: 32,
    backgroundColor: t.bgPage,
  },
  title: {
    fontSize: 24,
    fontWeight: '700' as const,
    color: t.textDanger,
    marginBottom: 12,
  },
  text: { fontSize: 16, color: t.textPrimary, marginBottom: 12 },
  name: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: t.textDark,
    marginBottom: 4,
  },
});

/** Shown when a build-time setting is missing. Names the setting, never its value. */
export function ConfigProblemScreen({ missing }: { missing: string[] }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View testID="config-problem" style={styles.screen}>
      <Text accessibilityRole="header" style={styles.title}>
        Configuration problem
      </Text>
      <Text style={styles.text}>
        This build is missing these settings. Ask the project owner for the
        settings file.
      </Text>
      {missing.map(name => (
        <Text key={name} testID={`config-missing-${name}`} style={styles.name}>
          {name}
        </Text>
      ))}
    </View>
  );
}
