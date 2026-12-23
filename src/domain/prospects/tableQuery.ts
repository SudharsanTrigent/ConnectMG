/**
 * Search, sort and paging over the rows in memory (functional-spec W3 to W5).
 * Pure; never reads the tablet store. Derivation order: rows, sort, search, page.
 */
import { PAGE_SIZES } from './types';
import type {
  PageSize,
  Prospect,
  SortColumn,
  SortState,
  TableView,
} from './types';

export const SEARCH_MIN_LENGTH = 3;

/** Rows plus the lower-case search text of each, computed once per file load. */
export type PreparedRows = { rows: Prospect[]; keys: string[] };

export type PageResult = {
  items: Prospect[];
  /** Rows after search. */
  total: number;
  pages: number;
  /** The page shown, 1 to `pages`. */
  page: number;
};

export function prepareRows(rows: Prospect[]): PreparedRows {
  return {
    rows,
    keys: rows.map(row =>
      [row.agency, row.address, row.city, row.county].join('\n').toLowerCase(),
    ),
  };
}

/** The search text that counts: trimmed, lower-case, or '' under 3 characters. */
export function activeSearch(searchText: string): string {
  const text = searchText.trim().toLowerCase();
  return text.length >= SEARCH_MIN_LENGTH ? text : '';
}

/** A sort tap does nothing when there is nothing to reorder (W4 step 7). */
export function sortAvailable(rowCount: number): boolean {
  return rowCount >= 2;
}

/** Ascending, descending, then file order; another column starts at ascending (W4 step 2). */
export function nextSort(current: SortState, column: SortColumn): SortState {
  if (!current || current.column !== column) {
    return { column, direction: 'asc' };
  }
  return current.direction === 'asc' ? { column, direction: 'desc' } : null;
}

/** File order, or the row indexes sorted by lower-case text with file order for equals. */
export function sortOrder(rows: Prospect[], sort: SortState): number[] {
  const order = rows.map((_, index) => index);
  if (!sort) {
    return order;
  }
  const { column, direction } = sort;
  const sign = direction === 'asc' ? 1 : -1;
  const text = rows.map(row => row[column].toLowerCase());
  return order.sort((a, b) => {
    if (text[a] < text[b]) {
      return -sign;
    }
    if (text[a] > text[b]) {
      return sign;
    }
    return a - b;
  });
}

export function pageCount(total: number, pageSize: PageSize): number {
  if (pageSize === 'all') {
    return 1;
  }
  return Math.max(1, Math.ceil(total / pageSize));
}

export function clampPage(page: number, pages: number): number {
  return Math.min(Math.max(1, Math.floor(page) || 1), pages);
}

/** The rows of the current page for the view, given the sorted index order. */
export function queryPage(
  data: PreparedRows,
  order: number[],
  view: TableView,
): PageResult {
  const needle = activeSearch(view.searchText);
  const matching = needle
    ? order.filter(index => data.keys[index].includes(needle))
    : order;
  const total = matching.length;
  const pages = pageCount(total, view.pageSize);
  const page = clampPage(view.page, pages);
  const slice =
    view.pageSize === 'all'
      ? matching
      : matching.slice(
          (page - 1) * view.pageSize,
          (page - 1) * view.pageSize + view.pageSize,
        );
  return { items: slice.map(index => data.rows[index]), total, pages, page };
}

/** "Showing N results out of T", or "Showing all T results" for All (W5 step 4). */
export function resultCountText(
  shown: number,
  total: number,
  pageSize: PageSize,
): string {
  return pageSize === 'all'
    ? `Showing all ${total} results`
    : `Showing ${shown} results out of ${total}`;
}

export function isPageSize(value: unknown): value is PageSize {
  return (PAGE_SIZES as readonly unknown[]).includes(value);
}
