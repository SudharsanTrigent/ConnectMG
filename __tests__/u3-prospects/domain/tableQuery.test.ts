import {
  activeSearch,
  clampPage,
  isPageSize,
  nextSort,
  pageCount,
  prepareRows,
  queryPage,
  resultCountText,
  sortAvailable,
  sortOrder,
} from '../../../src/domain/prospects/tableQuery';
import { DEFAULT_TABLE_VIEW } from '../../../src/domain/prospects/types';
import type { TableView } from '../../../src/domain/prospects/types';
import { makeProspect, makeProspects } from '../fixtures/prospects';

const view = (patch: Partial<TableView> = {}): TableView => ({
  ...DEFAULT_TABLE_VIEW,
  ...patch,
});

function run(rows = makeProspects(30), patch: Partial<TableView> = {}) {
  const data = prepareRows(rows);
  const v = view(patch);
  return queryPage(data, sortOrder(rows, v.sort), v);
}

describe('search', () => {
  it('shows every row under 3 characters, counting the trimmed text', () => {
    expect(activeSearch('ab')).toBe('');
    expect(activeSearch('  ab ')).toBe('');
    expect(run(undefined, { searchText: 'te', pageSize: 'all' }).total).toBe(
      30,
    );
  });

  it('filters from 3 characters in Agency, Address, City and County, ignoring case', () => {
    const rows = [
      makeProspect({ agency: 'TEST Alpha' }),
      makeProspect({ address: '9 Gamma Road' }),
      makeProspect({ city: 'Gammaton' }),
      makeProspect({ county: 'Gamma County' }),
      makeProspect({ contact: 'Gamma Person', note: 'gamma' }),
    ];
    const result = run(rows, { searchText: 'GAMMA' });
    expect(result.total).toBe(3);
    expect(run(rows, { searchText: 'alp' }).items[0].agency).toBe('TEST Alpha');
  });

  it('does not match across two fields', () => {
    const rows = [makeProspect({ agency: 'abc', address: 'def' })];
    expect(run(rows, { searchText: 'cde' }).total).toBe(0);
  });
});

describe('sort', () => {
  const rows = [
    makeProspect({ agency: 'b', city: 'X' }),
    makeProspect({ agency: 'A', city: 'x' }),
    makeProspect({ agency: 'c', city: 'X' }),
  ];

  it('cycles ascending, descending, then file order', () => {
    const asc = nextSort(null, 'agency');
    expect(asc).toEqual({ column: 'agency', direction: 'asc' });
    const desc = nextSort(asc, 'agency');
    expect(desc).toEqual({ column: 'agency', direction: 'desc' });
    expect(nextSort(desc, 'agency')).toBeNull();
    expect(nextSort(desc, 'city')).toEqual({
      column: 'city',
      direction: 'asc',
    });
  });

  it('compares lower-case text and keeps file order for equal values', () => {
    expect(sortOrder(rows, { column: 'agency', direction: 'asc' })).toEqual([
      1, 0, 2,
    ]);
    expect(sortOrder(rows, { column: 'agency', direction: 'desc' })).toEqual([
      2, 0, 1,
    ]);
    expect(sortOrder(rows, { column: 'city', direction: 'desc' })).toEqual([
      0, 1, 2,
    ]);
    expect(sortOrder(rows, null)).toEqual([0, 1, 2]);
  });

  it('applies search on top of the sort and is inactive under 2 rows', () => {
    const result = run(rows, {
      sort: { column: 'agency', direction: 'asc' },
      searchText: 'x',
      pageSize: 'all',
    });
    expect(result.total).toBe(3);
    const named = [
      makeProspect({ agency: 'beta' }),
      makeProspect({ agency: 'alpha' }),
      makeProspect({ agency: 'gamma beta' }),
    ];
    const filtered = run(named, {
      sort: { column: 'agency', direction: 'desc' },
      searchText: 'BET',
    });
    expect(filtered.items.map(p => p.agency)).toEqual(['gamma beta', 'beta']);
    expect(sortAvailable(1)).toBe(false);
    expect(sortAvailable(2)).toBe(true);
  });
});

describe('paging', () => {
  it('counts pages for 0, 1 and 1,000 rows', () => {
    expect(pageCount(0, 10)).toBe(1);
    expect(pageCount(1, 10)).toBe(1);
    expect(pageCount(1000, 10)).toBe(100);
    expect(pageCount(1000, 'all')).toBe(1);
    expect(pageCount(101, 100)).toBe(2);
  });

  it('slices the page and clamps a page outside the range', () => {
    const second = run(makeProspects(30), { page: 2 });
    expect(second.items).toHaveLength(10);
    expect(second.items[0].agency).toBe('TEST Agency 011');
    expect(second.pages).toBe(3);
    expect(run(makeProspects(30), { page: 99 }).page).toBe(3);
    expect(run(makeProspects(30), { page: 0 }).page).toBe(1);
    expect(clampPage(Number.NaN, 5)).toBe(1);
  });

  it('shows every row on one page for All', () => {
    const all = run(makeProspects(120), { pageSize: 'all' });
    expect(all.items).toHaveLength(120);
    expect(all.pages).toBe(1);
  });

  it('words the result count', () => {
    expect(resultCountText(10, 30, 10)).toBe('Showing 10 results out of 30');
    expect(resultCountText(30, 30, 'all')).toBe('Showing all 30 results');
    expect(isPageSize(25)).toBe(true);
    expect(isPageSize('all')).toBe(true);
    expect(isPageSize(30)).toBe(false);
  });
});
