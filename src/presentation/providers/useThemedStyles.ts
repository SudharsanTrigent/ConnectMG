import { useMemo } from 'react';
import { StyleSheet } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';
import type { ThemeTokens } from '../../domain/theme';
import { useTheme } from './ThemeProvider';

/**
 * Builds a style sheet from the theme tokens. Screens write no color value;
 * every color comes through the `tokens` argument of the factory.
 * The factory must be a module-level function so the sheet is built once per theme.
 */
export function useThemedStyles<
  T extends Record<string, ViewStyle | TextStyle>,
>(factory: (tokens: ThemeTokens) => T): T {
  const { tokens } = useTheme();
  return useMemo(() => StyleSheet.create(factory(tokens)), [factory, tokens]);
}
