import {
  HEADER_NOT_FOUND_MESSAGE,
  looksLikeHeader,
  mapRows,
  matchHeader,
} from '../../../src/domain/prospects/prospectMapper';

const FULL = [
  'Agency',
  'Contact',
  'Rank',
  'Address',
  'City',
  'State',
  'County',
  'Zip',
  'Country',
  'Phone',
  'Email',
  'Note',
];

function failureMessage(result: ReturnType<typeof mapRows>): string {
  if (result.ok || result.failure.kind !== 'invalid') {
    throw new Error('expected an invalid failure');
  }
  return result.failure.message;
}

describe('header check', () => {
  it('accepts a first row that names a known column', () => {
    expect(looksLikeHeader(['  TEST ', 'Phone Number'])).toBe(true);
  });

  it('rejects a first row with no known column word', () => {
    expect(looksLikeHeader(['TEST Alpha', '1 Test Street'])).toBe(false);
    expect(looksLikeHeader(undefined)).toBe(false);
    const result = mapRows([['TEST Alpha', '1 Test Street']]);
    expect(failureMessage(result)).toBe(HEADER_NOT_FOUND_MESSAGE);
    expect(failureMessage(mapRows([]))).toBe(HEADER_NOT_FOUND_MESSAGE);
  });
});

describe('required column matching', () => {
  it('matches exact names ignoring case and edge spaces', () => {
    const result = matchHeader([
      ' AGENCY ',
      'address',
      'City',
      'STATE',
      'County',
    ]);
    expect(result.ok && result.value).toMatchObject({
      agency: 0,
      address: 1,
      city: 2,
      state: 3,
      county: 4,
    });
  });

  it('matches a partial name, but not an abbreviation', () => {
    const partial = matchHeader([
      'Agency Name',
      'Street Address',
      'City',
      'State',
      'County Name',
    ]);
    expect(partial.ok).toBe(true);
    const abbreviated = matchHeader([
      'Agency',
      'Address',
      'City',
      'State',
      'Cnty',
    ]);
    expect(abbreviated.ok).toBe(false);
  });

  it('prefers an exact header over an earlier partial one', () => {
    const result = matchHeader([
      'Agency Code',
      'Agency',
      'Address',
      'City',
      'State',
      'County',
    ]);
    expect(result.ok && result.value.agency).toBe(1);
  });

  it('rejects a blank header cell when County is missing', () => {
    const result = mapRows([
      ['Agency', 'Address', 'City', 'State', '', 'Zip'],
      ['TEST Alpha', '1 Test Street', 'Testville', 'TX', 'x', '75001'],
    ]);
    expect(failureMessage(result)).toBe(
      'Missing required column: County. Required columns are Agency, Address, City, State and County.',
    );
  });

  it('never lets one column serve two fields', () => {
    const result = mapRows([
      ['Agency', 'Address', 'City State', 'County'],
      ['TEST Alpha', '1 Test Street', 'Testville TX', 'Test County'],
    ]);
    expect(failureMessage(result)).toMatch(/^Missing required column: State\./);
  });

  it('names every missing column in the message', () => {
    const result = mapRows([['Agency', 'Address', 'Phone']]);
    expect(failureMessage(result)).toBe(
      'Missing required columns: City, State, County. Required columns are Agency, Address, City, State and County.',
    );
  });
});

describe('optional column matching and rows', () => {
  it('matches optional columns by their names', () => {
    const result = matchHeader([
      ...FULL.slice(0, 7),
      'Postal Code',
      'Country',
      'Telephone',
      'E-mail',
      'Comments',
    ]);
    expect(result.ok && result.value).toMatchObject({
      contact: 1,
      rank: 2,
      zip: 7,
      country: 8,
      phone: 9,
      email: 10,
      note: 11,
    });
  });

  it('leaves an optional field blank for every row when its column is missing', () => {
    const result = mapRows([
      ['Agency', 'Address', 'City', 'State', 'County'],
      ['TEST Alpha', '1 Test Street', 'Testville', 'TX', 'Test County'],
    ]);
    expect(result.ok && result.value[0]).toEqual({
      agency: 'TEST Alpha',
      contact: '',
      rank: '',
      address: '1 Test Street',
      city: 'Testville',
      state: 'TX',
      county: 'Test County',
      zip: '',
      country: '',
      phone: '',
      email: '',
      note: '',
    });
  });

  it('skips blank rows, keeps edge spaces of values and tolerates short rows', () => {
    const result = mapRows([
      ['Agency', 'Address', 'City', 'State', 'County'],
      ['TEST Alpha', ' 1 Test Street ', 'Testville'],
      ['', '   ', ''],
      [],
      ['TEST Beta', '2 Test Avenue', 'Sampleton', 'FL', 'Sample County'],
    ]);
    expect(result.ok && result.value.map(p => p.agency)).toEqual([
      'TEST Alpha',
      'TEST Beta',
    ]);
    expect(result.ok && result.value[0].address).toBe(' 1 Test Street ');
    expect(result.ok && result.value[0].state).toBe('');
  });

  it('imports a header-only file as an empty list', () => {
    const result = mapRows([['Agency', 'Address', 'City', 'State', 'County']]);
    expect(result.ok && result.value).toEqual([]);
  });
});
