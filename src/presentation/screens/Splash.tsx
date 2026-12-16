import React from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import type { ThemeTokens } from '../../domain/theme';
import { useTheme } from '../providers/ThemeProvider';
import { useThemedStyles } from '../providers/useThemedStyles';

const makeStyles = (t: ThemeTokens) => ({
  screen: {
    flex: 1,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    backgroundColor: t.brandPrimaryDeep,
  },
  wordmark: {
    fontSize: 48,
    fontWeight: '800' as const,
    color: t.textOnPrimary,
    marginBottom: 24,
  },
});

export function Splash() {
  const styles = useThemedStyles(makeStyles);
  const { tokens } = useTheme();
  return (
    <View
      testID="splash"
      accessibilityLabel="Loading ConnectMGA"
      style={styles.screen}
    >
      <Text style={styles.wordmark}>ConnectMGA</Text>
      <ActivityIndicator testID="splash-spinner" color={tokens.textOnPrimary} />
    </View>
  );
}
