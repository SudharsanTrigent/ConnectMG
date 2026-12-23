/** Data shapes of the Prospects tab (functional-spec, Data Shapes). */

export const FIELDS = [
  'agency',
  'contact',
  'rank',
  'address',
  'city',
  'state',
  'county',
  'zip',
  'country',
  'phone',
  'email',
  'note',
] as const;

export type Field = (typeof FIELDS)[number];

/** 12 text fields; an empty string when the file has no such column or the cell is blank. */
export type Prospect = Record<Field, string>;

export type ProspectFile = { name: string; prospects: Prospect[] };

export const SORTABLE_COLUMNS = ['agency', 'city', 'zip', 'county'] as const;
export type SortColumn = (typeof SORTABLE_COLUMNS)[number];
export type SortDirection = 'asc' | 'desc';
export type SortState = { column: SortColumn; direction: SortDirection } | null;

export const PAGE_SIZES = [10, 25, 50, 100, 'all'] as const;
export type PageSize = (typeof PAGE_SIZES)[number];

export type TableView = {
  searchText: string;
  sort: SortState;
  pageSize: PageSize;
  page: number;
};

/** For each field, the index of its column in the header row, or null. */
export type HeaderMatch = Record<Field, number | null>;

export const FIELD_LABELS: Record<Field, string> = {
  agency: 'Agency',
  contact: 'Contact',
  rank: 'Rank',
  address: 'Address',
  city: 'City',
  state: 'State',
  county: 'County',
  zip: 'Zip',
  country: 'Country',
  phone: 'Phone',
  email: 'Email',
  note: 'Note',
};

export const DEFAULT_TABLE_VIEW: TableView = {
  searchText: '',
  sort: null,
  pageSize: 10,
  page: 1,
};

/** The Columns choice before the rep changes anything (W6 step 3). */
export const DEFAULT_COLUMNS: Field[] = [
  'agency',
  'rank',
  'city',
  'state',
  'county',
];

export function isField(value: unknown): value is Field {
  return (
    typeof value === 'string' && (FIELDS as readonly string[]).includes(value)
  );
}

export function isSortColumn(value: Field): value is SortColumn {
  return (SORTABLE_COLUMNS as readonly string[]).includes(value);
}
