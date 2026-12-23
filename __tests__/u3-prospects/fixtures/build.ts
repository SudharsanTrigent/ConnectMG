/**
 * Fixture builders for the Prospects tests. Invented data only, every name
 * starts with TEST. The .xlsx files are written in memory with exceljs and
 * handed to the tests as base64, the way the file reader hands them to the app.
 */
import ExcelJS from 'exceljs';

export const FULL_HEADER = [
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

export type RawRow = Array<
  string | number | boolean | Date | ExcelJS.CellValue | null
>;

export async function xlsxBytes(
  rows: RawRow[],
  sheets: RawRow[][] = [],
): Promise<Uint8Array> {
  const book = new ExcelJS.Workbook();
  const first = book.addWorksheet('Sheet1');
  rows.forEach(row => first.addRow(row));
  sheets.forEach((extra, index) => {
    const sheet = book.addWorksheet(`Extra${index + 2}`);
    extra.forEach(row => sheet.addRow(row));
  });
  const buffer = await book.xlsx.writeBuffer();
  return new Uint8Array(buffer as ArrayBuffer);
}

export async function xlsxBase64(rows: RawRow[]): Promise<string> {
  return bytesToBase64(await xlsxBytes(rows));
}

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

export function bytesToBase64(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i];
    const b = bytes[i + 1];
    const c = bytes[i + 2];
    const packed = a * 65536 + (b ?? 0) * 256 + (c ?? 0);
    out += B64[Math.floor(packed / 262144) % 64];
    out += B64[Math.floor(packed / 4096) % 64];
    out += b === undefined ? '=' : B64[Math.floor(packed / 64) % 64];
    out += c === undefined ? '=' : B64[packed % 64];
  }
  return out;
}

export const VALID_ROWS: RawRow[] = [
  FULL_HEADER,
  [
    'TEST Alpha Agency',
    'TEST Contact One',
    'A',
    '1 Test Street',
    'Testville',
    'TX',
    'Test County',
    '75001',
    'USA',
    '555 010 0001',
    'test.one@example.test',
    'first note',
  ],
  [
    'TEST Beta Agency',
    'TEST Contact Two',
    'b',
    '2 Test Avenue',
    'Sampleton',
    'FL',
    'Sample County',
    '33001',
    'USA',
    '+1 (555) 010-0002',
    'test.two@example.test',
    '',
  ],
  [
    'TEST Gamma Agency',
    '',
    'High',
    '3 Test Road',
    'Demoburg',
    'TX',
    'Demo County',
    '75003',
    '',
    '',
    '',
    '',
  ],
];

export const MISSING_COUNTY_ROWS: RawRow[] = [
  ['Agency', 'Address', 'City', 'State', 'Zip'],
  ['TEST Alpha Agency', '1 Test Street', 'Testville', 'TX', '75001'],
];

export const BLANK_HEADER_NO_COUNTY_ROWS: RawRow[] = [
  ['Agency', 'Address', 'City', 'State', '', 'Zip'],
  ['TEST Alpha Agency', '1 Test Street', 'Testville', 'TX', 'x', '75001'],
];

export const BLANK_ROWS: RawRow[] = [
  ['Agency', 'Address', 'City', 'State', 'County'],
  ['TEST Alpha Agency', '1 Test Street', 'Testville', 'TX', 'Test County'],
  ['', '', '', '', ''],
  ['   ', null, '', '', ''],
  ['TEST Beta Agency', '2 Test Avenue', 'Sampleton', 'FL', 'Sample County'],
];

export const NO_HEADER_ROWS: RawRow[] = [
  ['TEST Alpha', '1 Test Street', 'Testville', 'TX', 'Test County'],
  ['TEST Beta', '2 Test Avenue', 'Sampleton', 'FL', 'Sample County'],
];

export const HEADER_ONLY_ROWS: RawRow[] = [
  ['Agency', 'Address', 'City', 'State', 'County'],
];

/** Number, date, text, true or false, formula and error cells. */
export function cellKindRows(): RawRow[] {
  return [
    ['Agency', 'Address', 'City', 'State', 'County', 'Zip', 'Note'],
    [
      'TEST Number Zip',
      '1 Test Street',
      'Testville',
      'TX',
      'Test County',
      2134,
      12.5,
    ],
    [
      'TEST Text Zip',
      '2 Test Avenue',
      'Sampleton',
      'FL',
      'Sample County',
      '02134',
      new Date(Date.UTC(2024, 0, 15)),
    ],
    [
      'TEST Date Time',
      '3 Test Road',
      'Demoburg',
      'TX',
      'Demo County',
      '75003',
      new Date(Date.UTC(2024, 0, 15, 9, 5)),
    ],
    [
      'TEST Flags',
      '4 Test Lane',
      'Flagtown',
      'TX',
      'Flag County',
      '75004',
      true,
    ],
    [
      'TEST Formula',
      '5 Test Lane',
      'Formulaville',
      'TX',
      'Formula County',
      { formula: '1+1', result: 2 },
      { formula: 'A1&"x"', result: 'Agencyx' },
    ],
    [
      'TEST Error',
      '6 Test Lane',
      'Errorton',
      'TX',
      'Error County',
      { error: '#N/A' } as ExcelJS.CellErrorValue,
      false,
    ],
    [
      'TEST Big Number',
      '7 Test Lane',
      'Bigville',
      'TX',
      'Big County',
      1234567,
      1e21,
    ],
  ];
}

export const VALID_CSV = [
  FULL_HEADER.join(','),
  'TEST Alpha Agency,TEST Contact One,A,1 Test Street,Testville,TX,Test County,02134,USA,555 010 0001,test.one@example.test,first note',
  'TEST Beta Agency,TEST Contact Two,b,2 Test Avenue,Sampleton,FL,Sample County,33001,USA,+1 (555) 010-0002,test.two@example.test,',
].join('\r\n');

export const BOM_CSV = `\uFEFF${VALID_CSV}`;

export const QUOTED_CSV = [
  'Agency,Address,City,State,County,Note',
  '"TEST Comma, Inc","1 Test Street, Suite 2",Testville,TX,Test County,"said ""hi"""',
  'TEST Plain,2 Test Avenue,Sampleton,FL,Sample County,',
].join('\n');

export const BLANK_ROWS_CSV = [
  'Agency,Address,City,State,County',
  'TEST Alpha Agency,1 Test Street,Testville,TX,Test County',
  ',,,,',
  '   ,,,,',
  '',
  'TEST Beta Agency,2 Test Avenue,Sampleton,FL,Sample County',
].join('\n');

export const MISSING_COUNTY_CSV = [
  'Agency,Address,City,State,Zip',
  'TEST Alpha Agency,1 Test Street,Testville,TX,75001',
].join('\n');

export function bigRows(count = 1000): RawRow[] {
  const rows: RawRow[] = [FULL_HEADER];
  for (let i = 1; i <= count; i++) {
    const n = String(i).padStart(4, '0');
    rows.push([
      `TEST Agency ${n}`,
      `TEST Contact ${n}`,
      ['A', 'B', 'C', 'D'][i % 4],
      `${i} Test Street`,
      `Testville ${i % 50}`,
      i % 2 === 0 ? 'TX' : 'FL',
      `Test County ${i % 20}`,
      String(70000 + i),
      'USA',
      `555 010 ${n}`,
      `test.${n}@example.test`,
      `note ${n}`,
    ]);
  }
  return rows;
}
