import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { resultCountText } from '../../../domain/prospects/tableQuery';
import { PAGE_SIZES } from '../../../domain/prospects/types';
import type { PageSize } from '../../../domain/prospects/types';
import type { ThemeTokens } from '../../../domain/theme';
import { useThemedStyles } from '../../providers/useThemedStyles';

const makeStyles = (t: ThemeTokens) => ({
  footer: {
    padding: 16,
    backgroundColor: t.bgSurface,
    borderTopWidth: 1,
    borderTopColor: t.bgBorder,
  },
  line: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    flexWrap: 'wrap' as const,
  },
  sizes: { flexDirection: 'row' as const, alignItems: 'center' as const },
  sizesLabel: { fontSize: 14, color: t.textLight, marginRight: 8 },
  chip: {
    minWidth: 44,
    minHeight: 44,
    paddingHorizontal: 10,
    marginRight: 6,
    borderRadius: 22,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    backgroundColor: t.tintNeutral,
  },
  chipOn: { backgroundColor: t.brandPrimaryHi },
  chipText: { fontSize: 15, color: t.textPrimary },
  chipTextOn: { color: t.textOnPrimary, fontWeight: '600' as const },
  count: { fontSize: 14, color: t.textLight },
  pages: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    marginTop: 8,
  },
  pageButton: {
    minWidth: 96,
    minHeight: 44,
    borderRadius: 22,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    backgroundColor: t.tintBlue,
  },
  pageButtonOff: { opacity: 0.4 },
  pageButtonText: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: t.textLink,
  },
  pageLabel: { fontSize: 15, color: t.textPrimary, marginHorizontal: 16 },
});

export function PageSizeSelector({
  value,
  onChange,
}: {
  value: PageSize;
  onChange: (size: PageSize) => void;
}) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.sizes}>
      <Text style={styles.sizesLabel}>Rows</Text>
      {PAGE_SIZES.map(size => {
        const label = size === 'all' ? 'All' : String(size);
        const on = size === value;
        return (
          <Pressable
            key={label}
            testID={`page-size-${size}`}
            accessibilityRole="button"
            accessibilityLabel={`Show ${label} rows per page`}
            accessibilityState={{ selected: on }}
            onPress={() => onChange(size)}
            style={[styles.chip, on && styles.chipOn]}
          >
            <Text style={[styles.chipText, on && styles.chipTextOn]}>
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function ResultCount({
  shown,
  total,
  pageSize,
}: {
  shown: number;
  total: number;
  pageSize: PageSize;
}) {
  const styles = useThemedStyles(makeStyles);
  return (
    <Text testID="result-count" style={styles.count}>
      {resultCountText(shown, total, pageSize)}
    </Text>
  );
}

export function PageControls({
  page,
  pages,
  onPage,
}: {
  page: number;
  pages: number;
  onPage: (page: number) => void;
}) {
  const styles = useThemedStyles(makeStyles);
  if (pages <= 1) {
    return null;
  }
  return (
    <View testID="page-controls" style={styles.pages}>
      <Pressable
        testID="page-prev"
        accessibilityRole="button"
        accessibilityLabel="Previous page"
        accessibilityState={{ disabled: page <= 1 }}
        disabled={page <= 1}
        onPress={() => onPage(page - 1)}
        style={[styles.pageButton, page <= 1 && styles.pageButtonOff]}
      >
        <Text style={styles.pageButtonText}>Previous</Text>
      </Pressable>
      <Text testID="page-label" style={styles.pageLabel}>
        {`Page ${page} of ${pages}`}
      </Text>
      <Pressable
        testID="page-next"
        accessibilityRole="button"
        accessibilityLabel="Next page"
        accessibilityState={{ disabled: page >= pages }}
        disabled={page >= pages}
        onPress={() => onPage(page + 1)}
        style={[styles.pageButton, page >= pages && styles.pageButtonOff]}
      >
        <Text style={styles.pageButtonText}>Next</Text>
      </Pressable>
    </View>
  );
}

export function TableFooter({
  pageSize,
  shown,
  total,
  page,
  pages,
  onPageSize,
  onPage,
}: {
  pageSize: PageSize;
  shown: number;
  total: number;
  page: number;
  pages: number;
  onPageSize: (size: PageSize) => void;
  onPage: (page: number) => void;
}) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View testID="table-footer" style={styles.footer}>
      <View style={styles.line}>
        <PageSizeSelector value={pageSize} onChange={onPageSize} />
        <ResultCount shown={shown} total={total} pageSize={pageSize} />
      </View>
      <PageControls page={page} pages={pages} onPage={onPage} />
    </View>
  );
}
