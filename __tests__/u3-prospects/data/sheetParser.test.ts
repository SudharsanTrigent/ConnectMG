import {
  parseCsv,
  parseSheet,
  parseXlsx,
} from '../../../src/data/prospects/sheetParser';
import {
  BOM_CSV,
  FULL_HEADER,
  QUOTED_CSV,
  VALID_CSV,
  VALID_ROWS,
  bigRows,
  cellKindRows,
  xlsxBytes,
} from '../fixtures/build';

describe('SheetParser xlsx', () => {
  it('reads the first sheet into rows of cell text', async () => {
    const bytes = await xlsxBytes(VALID_ROWS, [[['Other sheet']]]);
    const result = await parseXlsx(bytes);
    expect(result.ok && result.value).toHaveLength(4);
    expect(result.ok && result.value[0]).toEqual(FULL_HEADER);
    expect(result.ok && result.value[1][0]).toBe('TEST Alpha Agency');
    expect(result.ok && result.value[2][9]).toBe('+1 (555) 010-0002');
  });

  it('applies the cell text rules to number, date, text, flag, formula and error cells', async () => {
    const result = await parseXlsx(await xlsxBytes(cellKindRows()));
    const rows = result.ok ? result.value : [];
    expect(rows[1].slice(5)).toEqual(['2134', '12.5']);
    expect(rows[2].slice(5)).toEqual(['02134', '2024-01-15']);
    expect(rows[3][6]).toBe('2024-01-15 09:05');
    expect(rows[4][6]).toBe('TRUE');
    expect(rows[5].slice(5)).toEqual(['2', 'Agencyx']);
    expect(rows[6].slice(5)).toEqual(['', 'FALSE']);
    expect(rows[7].slice(5)).toEqual(['1234567', '1000000000000000000000']);
  });

  it('fails with a plain message for bytes that are not a workbook', async () => {
    const result = await parseXlsx(new Uint8Array([1, 2, 3, 4]));
    expect(!result.ok && result.failure.kind).toBe('invalid');
  });

  it('parses 1,000 rows within the 1.5 s parse budget', async () => {
    const bytes = await xlsxBytes(bigRows(1000));
    const started = Date.now();
    const result = await parseXlsx(bytes);
    expect(Date.now() - started).toBeLessThan(1500);
    expect(result.ok && result.value).toHaveLength(1001);
  });
});

describe('SheetParser csv', () => {
  it('keeps every cell exactly as written, so 02134 stays 02134', () => {
    const result = parseCsv(VALID_CSV);
    expect(result.ok && result.value[1][7]).toBe('02134');
    expect(result.ok && result.value).toHaveLength(3);
  });

  it('drops a byte-order mark', () => {
    const result = parseCsv(BOM_CSV);
    expect(result.ok && result.value[0][0]).toBe('Agency');
  });

  it('reads quoted commas, doubled quotes and line breaks inside quotes', () => {
    const result = parseCsv(QUOTED_CSV);
    expect(result.ok && result.value[1]).toEqual([
      'TEST Comma, Inc',
      '1 Test Street, Suite 2',
      'Testville',
      'TX',
      'Test County',
      'said "hi"',
    ]);
    const multi = parseCsv('Agency\n"line one\nline two"');
    expect(multi.ok && multi.value[1][0]).toBe('line one\nline two');
  });

  it('refuses a file with an unterminated quote', () => {
    const result = parseCsv('Agency,Note\nTEST,"never closed\nTEST2,x');
    expect(!result.ok && result.failure.kind).toBe('invalid');
  });

  it('routes a file by its kind', async () => {
    const csv = await parseSheet({ kind: 'csv', text: VALID_CSV });
    expect(csv.ok && csv.value[0][0]).toBe('Agency');
    const xlsx = await parseSheet({
      kind: 'xlsx',
      bytes: await xlsxBytes(VALID_ROWS),
    });
    expect(xlsx.ok && xlsx.value[0][0]).toBe('Agency');
  });
});
