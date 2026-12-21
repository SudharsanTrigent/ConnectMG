import React, { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import type { ThemeTokens } from '../../domain/theme';
import { useTheme } from '../providers/ThemeProvider';
import { useThemedStyles } from '../providers/useThemedStyles';
import { PillButton } from './PillButton';

const makeStyles = (t: ThemeTokens) => ({
  row: { flexDirection: 'row' as const, alignItems: 'center' as const },
  input: {
    flex: 1,
    minHeight: 44,
    paddingHorizontal: 12,
    marginRight: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: t.bgBorderStrong,
    color: t.textDark,
    backgroundColor: t.bgSurface,
  },
  clear: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  clearText: { fontSize: 18, color: t.iconSecondary },
  address: { fontSize: 14, color: t.textLight, marginTop: 6 },
  message: { fontSize: 14, color: t.textDanger, marginTop: 6 },
});

interface Props {
  looking: boolean;
  address: string | null;
  message: string | null;
  onSearch: (text: string) => void;
  onClear: () => void;
}

/**
 * The place field. Typing sends nothing: only the search button or the
 * keyboard key does, one call each (NFR7.6).
 */
export function PlaceSearchField({
  looking,
  address,
  message,
  onSearch,
  onClear,
}: Props) {
  const styles = useThemedStyles(makeStyles);
  const { tokens } = useTheme();
  const [text, setText] = useState('');
  const blank = text.trim().length === 0;
  return (
    <View testID="place-search">
      <View style={styles.row}>
        <TextInput
          testID="place-input"
          accessibilityLabel="Search a place"
          placeholder="Search a place"
          placeholderTextColor={tokens.iconNeutral}
          value={text}
          onChangeText={setText}
          onSubmitEditing={() => onSearch(text)}
          returnKeyType="search"
          autoCorrect={false}
          style={styles.input}
        />
        {text.length > 0 ? (
          <Pressable
            testID="place-clear"
            accessibilityRole="button"
            accessibilityLabel="Clear the place"
            onPress={() => {
              setText('');
              onClear();
            }}
            style={styles.clear}
          >
            <Text style={styles.clearText}>✕</Text>
          </Pressable>
        ) : null}
        <PillButton
          testID="place-search-button"
          label="Search"
          disabled={blank}
          busy={looking}
          onPress={() => onSearch(text)}
        />
      </View>
      {address ? (
        <Text testID="place-address" style={styles.address}>
          {address}
        </Text>
      ) : null}
      {message ? (
        <Text testID="place-message" style={styles.message}>
          {message}
        </Text>
      ) : null}
    </View>
  );
}
