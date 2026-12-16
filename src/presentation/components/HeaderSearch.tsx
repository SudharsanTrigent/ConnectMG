import React from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { SEARCH_MAX_CHARS } from '../../config/settings';
import type { ThemeTokens } from '../../domain/theme';
import { useAgentSearch } from '../hooks/useAgentSearch';
import { useOpenAgent } from '../hooks/useOpenAgent';
import { useTheme } from '../providers/ThemeProvider';
import { useThemedStyles } from '../providers/useThemedStyles';
import { SearchResultsDropdown } from './SearchResultsDropdown';

const makeStyles = (t: ThemeTokens) => ({
  wrap: {
    paddingHorizontal: 16,
    paddingBottom: 12,
    backgroundColor: t.bgSurface,
    borderBottomWidth: 1,
    borderBottomColor: t.bgBorder,
  },
  field: {
    minHeight: 48,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    borderRadius: 24,
    paddingHorizontal: 14,
    backgroundColor: t.tintNeutral,
  },
  icon: { fontSize: 18, color: t.iconSecondary, marginRight: 8 },
  input: { flex: 1, minHeight: 44, fontSize: 16, color: t.textPrimary },
  clear: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  clearText: { fontSize: 18, color: t.iconSecondary },
});

/** The header search field and its result dropdown (W6). */
export function HeaderSearch() {
  const styles = useThemedStyles(makeStyles);
  const { tokens } = useTheme();
  const search = useAgentSearch();
  const openAgent = useOpenAgent();
  return (
    <View testID="header-search-bar" style={styles.wrap}>
      <View style={styles.field}>
        <Text style={styles.icon}>⌕</Text>
        <TextInput
          testID="header-search-input"
          accessibilityLabel="Search producers by number or name"
          placeholder="Producer # or Name"
          placeholderTextColor={tokens.iconNeutral}
          autoCapitalize="none"
          autoCorrect={false}
          maxLength={SEARCH_MAX_CHARS}
          value={search.text}
          onChangeText={search.setText}
          style={styles.input}
        />
        {search.text.length > 0 ? (
          <Pressable
            testID="header-search-clear"
            accessibilityRole="button"
            accessibilityLabel="Clear search"
            onPress={search.clear}
            style={styles.clear}
          >
            <Text style={styles.clearText}>✕</Text>
          </Pressable>
        ) : null}
      </View>
      <SearchResultsDropdown
        status={search.status}
        results={search.results}
        total={search.total}
        message={search.message}
        onChoose={agent => {
          const chosen = search.choose(agent);
          if (chosen) {
            openAgent(chosen);
          }
        }}
      />
    </View>
  );
}
