import React from 'react';
import { FlatList, Pressable, ScrollView, Text, View } from 'react-native';
import { FIELD_LABELS, isSortColumn } from '../../../domain/prospects/types';
import type {
  Field,
  PageSize,
  Prospect,
  SortColumn,
  SortState,
} from '../../../domain/prospects/types';
import type { ThemeTokens } from '../../../domain/theme';
import { useThemedStyles } from '../../providers/useThemedStyles';
import { RankBadge } from './RankBadge';

const makeStyles = (t: ThemeTokens) => ({
  headerRow: {
    flexDirection: 'row' as const,
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: t.tintNeutral,
    borderBottomWidth: 1,
    borderBottomColor: t.bgBorder,
  },
  headerCell: { paddingRight: 8, justifyContent: 'center' as const },
  headerText: { fontSize: 14, fontWeight: '700' as const, color: t.textDark },
  sortButton: {
    minHeight: 44,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
  },
  sortButtonOff: { opacity: 0.5 },
  sortGlyph: { fontSize: 14, marginLeft: 4, color: t.iconSecondary },
  row: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    minHeight: 56,
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: t.bgSurface,
    borderBottomWidth: 1,
    borderBottomColor: t.bgBorder,
  },
  cell: { paddingRight: 8 },
  cellText: { fontSize: 15, color: t.textPrimary },
  list: { flex: 1 },
});

/** Relative widths of the columns. */
const FLEX: Record<Field, number> = {
  agency: 2,
  contact: 1.5,
  rank: 0.8,
  address: 2,
  city: 1.3,
  state: 0.7,
  county: 1.3,
  zip: 0.9,
  country: 1,
  phone: 1.4,
  email: 2,
  note: 2,
};

const GLYPH = { none: '↕', asc: '▲', desc: '▼' } as const;

export function SortControl({
  column,
  sort,
  active,
  onSort,
}: {
  column: SortColumn;
  sort: SortState;
  active: boolean;
  onSort: (column: SortColumn) => void;
}) {
  const styles = useThemedStyles(makeStyles);
  const direction = sort && sort.column === column ? sort.direction : 'none';
  const label = FIELD_LABELS[column];
  const state =
    direction === 'none'
      ? 'not sorted'
      : direction === 'asc'
      ? 'ascending'
      : 'descending';
  return (
    <Pressable
      testID={`sort-${column}`}
      accessibilityRole="button"
      accessibilityLabel={`Sort by ${label}, ${state}`}
      accessibilityState={{ disabled: !active }}
      disabled={!active}
      onPress={() => onSort(column)}
      style={[styles.sortButton, !active && styles.sortButtonOff]}
    >
      <Text style={styles.headerText}>{label}</Text>
      <Text style={styles.sortGlyph}>{GLYPH[direction]}</Text>
    </Pressable>
  );
}

export function ProspectHeaderRow({
  columns,
  sort,
  sortActive,
  onSort,
}: {
  columns: Field[];
  sort: SortState;
  sortActive: boolean;
  onSort: (column: SortColumn) => void;
}) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View testID="prospect-header-row" style={styles.headerRow}>
      {columns.map(column => (
        <View
          key={column}
          testID={`header-${column}`}
          style={[styles.headerCell, { flex: FLEX[column] }]}
        >
          {isSortColumn(column) ? (
            <SortControl
              column={column}
              sort={sort}
              active={sortActive}
              onSort={onSort}
            />
          ) : (
            <Text style={styles.headerText}>{FIELD_LABELS[column]}</Text>
          )}
        </View>
      ))}
    </View>
  );
}

export function ProspectRow({
  prospect,
  columns,
  index,
  onPress,
}: {
  prospect: Prospect;
  columns: Field[];
  index: number;
  onPress: (prospect: Prospect) => void;
}) {
  const styles = useThemedStyles(makeStyles);
  return (
    <Pressable
      testID={`prospect-row-${index}`}
      accessibilityRole="button"
      accessibilityLabel={`Open details for ${prospect.agency || 'prospect'}`}
      onPress={() => onPress(prospect)}
      style={styles.row}
    >
      {columns.map(column => (
        <View
          key={column}
          testID={`cell-${index}-${column}`}
          style={[styles.cell, { flex: FLEX[column] }]}
        >
          {column === 'rank' ? (
            <RankBadge rank={prospect.rank} />
          ) : (
            <Text numberOfLines={3} style={styles.cellText}>
              {prospect[column]}
            </Text>
          )}
        </View>
      ))}
    </Pressable>
  );
}

/**
 * The header and the rows of the current page. Pages of up to 100 rows are drawn
 * in full; All uses a virtualised list so only the rows on screen are drawn.
 */
export function ProspectTable({
  rows,
  columns,
  sort,
  sortActive,
  pageSize,
  onSort,
  onOpenRow,
}: {
  rows: Prospect[];
  columns: Field[];
  sort: SortState;
  sortActive: boolean;
  pageSize: PageSize;
  onSort: (column: SortColumn) => void;
  onOpenRow: (prospect: Prospect) => void;
}) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View testID="prospect-table" style={styles.list}>
      <ProspectHeaderRow
        columns={columns}
        sort={sort}
        sortActive={sortActive}
        onSort={onSort}
      />
      {pageSize === 'all' ? (
        <FlatList
          testID="prospect-list-virtual"
          data={rows}
          keyExtractor={(_, index) => String(index)}
          initialNumToRender={20}
          windowSize={7}
          renderItem={({ item, index }) => (
            <ProspectRow
              prospect={item}
              columns={columns}
              index={index}
              onPress={onOpenRow}
            />
          )}
        />
      ) : (
        <ScrollView testID="prospect-list">
          {rows.map((row, index) => (
            <ProspectRow
              key={index}
              prospect={row}
              columns={columns}
              index={index}
              onPress={onOpenRow}
            />
          ))}
        </ScrollView>
      )}
    </View>
  );
}
