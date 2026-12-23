/**
 * Turns the rows of cell text from a spreadsheet into Prospects (functional-spec
 * W1 steps 3 to 7). Pure: failures come back as values (C0).
 */
import { fail, ok } from '../../core/result';
import type { Result } from '../../core/result';
import { FIELDS } from './types';
import type { Field, HeaderMatch, Prospect } from './types';

export const HEADER_NOT_FOUND_MESSAGE =
  "This file's columns don't match the required format. The first row must name the columns.";

const HEADER_HINTS = ['agency', 'contact', 'address', 'phone', 'email'];

const REQUIRED: Array<{ field: Field; label: string }> = [
  { field: 'agency', label: 'Agency' },
  { field: 'address', label: 'Address' },
  { field: 'city', label: 'City' },
  { field: 'state', label: 'State' },
  { field: 'county', label: 'County' },
];

const OPTIONAL_NAMES: Array<{ field: Field; names: string[] }> = [
  { field: 'contact', names: ['contact', 'contact name', 'contact person'] },
  { field: 'rank', names: ['rank', 'ranking', 'priority'] },
  {
    field: 'zip',
    names: ['zip', 'zip code', 'postal code', 'postcode'],
  },
  { field: 'country', names: ['country'] },
  { field: 'phone', names: ['phone', 'phone number', 'telephone'] },
  { field: 'email', names: ['email', 'e-mail', 'email address'] },
  { field: 'note', names: ['note', 'notes', 'comment', 'comments'] },
];

function normal(cell: string | undefined): string {
  return (cell ?? '').trim().toLowerCase();
}

/** The first row must look like a header: one cell holds a known column word. */
export function looksLikeHeader(row: string[] | undefined): boolean {
  if (!row) {
    return false;
  }
  return row.some(cell => {
    const text = normal(cell);
    return HEADER_HINTS.some(hint => text.includes(hint));
  });
}

function missingMessage(labels: string[]): string {
  const noun = labels.length === 1 ? 'column' : 'columns';
  return `Missing required ${noun}: ${labels.join(
    ', ',
  )}. Required columns are Agency, Address, City, State and County.`;
}

/** Matches the 12 fields to columns of the header row (W1 steps 4 to 6). */
export function matchHeader(header: string[]): Result<HeaderMatch> {
  const heads = header.map(normal);
  const taken = new Set<number>();
  const match = {} as HeaderMatch;
  FIELDS.forEach(field => {
    match[field] = null;
  });

  const take = (field: Field, index: number): void => {
    match[field] = index;
    taken.add(index);
  };

  // Required, pass 1: the header equals the name exactly.
  REQUIRED.forEach(({ field }) => {
    const index = heads.findIndex(
      (h, i) => h !== '' && !taken.has(i) && h === field,
    );
    if (index >= 0) {
      take(field, index);
    }
  });
  // Required, pass 2: the header contains the name, or is contained in it.
  REQUIRED.forEach(({ field }) => {
    if (match[field] !== null) {
      return;
    }
    const index = heads.findIndex(
      (h, i) =>
        h !== '' && !taken.has(i) && (h.includes(field) || field.includes(h)),
    );
    if (index >= 0) {
      take(field, index);
    }
  });

  const missing = REQUIRED.filter(({ field }) => match[field] === null).map(
    ({ label }) => label,
  );
  if (missing.length > 0) {
    return fail({ kind: 'invalid', message: missingMessage(missing) });
  }

  OPTIONAL_NAMES.forEach(({ field, names }) => {
    let index = heads.findIndex(
      (h, i) => h !== '' && !taken.has(i) && names.includes(h),
    );
    if (index < 0) {
      index = heads.findIndex(
        (h, i) =>
          h !== '' && !taken.has(i) && names.some(name => h.includes(name)),
      );
    }
    if (index >= 0) {
      take(field, index);
    }
  });

  return ok(match);
}

function hasText(row: string[]): boolean {
  return row.some(cell => (cell ?? '').trim() !== '');
}

/** Header check, column matching and the Prospect list; blank rows are skipped. */
export function mapRows(rows: string[][]): Result<Prospect[]> {
  if (!looksLikeHeader(rows[0])) {
    return fail({ kind: 'invalid', message: HEADER_NOT_FOUND_MESSAGE });
  }
  const matched = matchHeader(rows[0]);
  if (!matched.ok) {
    return matched;
  }
  const match = matched.value;
  const prospects: Prospect[] = [];
  for (let r = 1; r < rows.length; r++) {
    const row = rows[r];
    if (!hasText(row)) {
      continue;
    }
    const prospect = {} as Prospect;
    FIELDS.forEach(field => {
      const index = match[field];
      prospect[field] = index === null ? '' : row[index] ?? '';
    });
    prospects.push(prospect);
  }
  return ok(prospects);
}
