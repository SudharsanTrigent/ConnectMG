import React from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import type { ThemeTokens } from '../../../domain/theme';
import { useTheme } from '../../providers/ThemeProvider';
import { useThemedStyles } from '../../providers/useThemedStyles';

const makeStyles = (t: ThemeTokens) => ({
  toolbar: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    padding: 16,
  },
  field: {
    flex: 1,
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
  columns: {
    minHeight: 48,
    minWidth: 112,
    marginLeft: 12,
    paddingHorizontal: 18,
    borderRadius: 24,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    backgroundColor: t.tintBlue,
  },
  columnsText: { fontSize: 16, fontWeight: '600' as const, color: t.textLink },
});

export function SearchField({
  value,
  onChange,
}: {
  value: string;
  onChange: (text: string) => void;
}) {
  const styles = useThemedStyles(makeStyles);
  const { tokens } = useTheme();
  return (
    <View style={styles.field}>
      <Text style={styles.icon}>⌕</Text>
      <TextInput
        testID="prospects-search-input"
        accessibilityLabel="Search by agency, address, city or county"
        placeholder="Agency or Address or City or County"
        placeholderTextColor={tokens.iconNeutral}
        autoCapitalize="none"
        autoCorrect={false}
        value={value}
        onChangeText={onChange}
        style={styles.input}
      />
      {value.length > 0 ? (
        <Pressable
          testID="prospects-search-clear"
          accessibilityRole="button"
          accessibilityLabel="Clear search"
          onPress={() => onChange('')}
          style={styles.clear}
        >
          <Text style={styles.clearText}>✕</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function ColumnsButton({ onPress }: { onPress: () => void }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <Pressable
      testID="columns-button"
      accessibilityRole="button"
      accessibilityLabel="Columns"
      onPress={onPress}
      style={styles.columns}
    >
      <Text style={styles.columnsText}>Columns</Text>
    </Pressable>
  );
}

export function TableToolbar({
  searchText,
  onSearch,
  onOpenColumns,
}: {
  searchText: string;
  onSearch: (text: string) => void;
  onOpenColumns: () => void;
}) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View testID="table-toolbar" style={styles.toolbar}>
      <SearchField value={searchText} onChange={onSearch} />
      <ColumnsButton onPress={onOpenColumns} />
    </View>
  );
}
