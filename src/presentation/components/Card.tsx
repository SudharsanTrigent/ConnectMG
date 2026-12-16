import React from 'react';
import { Text, View } from 'react-native';
import type { ThemeTokens } from '../../domain/theme';
import { useThemedStyles } from '../providers/useThemedStyles';

const makeStyles = (t: ThemeTokens) => ({
  card: {
    flexGrow: 1,
    flexBasis: 320,
    margin: 8,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: t.bgBorder,
    backgroundColor: t.bgSurface,
  },
  header: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    marginBottom: 12,
  },
  title: { fontSize: 18, fontWeight: '700' as const, color: t.textDark },
});

interface Props {
  testID: string;
  title: string;
  /** Shown at the right of the title, for example a refresh button. */
  action?: React.ReactNode;
  children: React.ReactNode;
}

/** A titled surface used by the Home cards. */
export function Card({ testID, title, action, children }: Props) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View testID={testID} style={styles.card}>
      <View style={styles.header}>
        <Text accessibilityRole="header" style={styles.title}>
          {title}
        </Text>
        {action}
      </View>
      {children}
    </View>
  );
}
