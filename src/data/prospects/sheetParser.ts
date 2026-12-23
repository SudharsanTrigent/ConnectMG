/**
 * Turns .xlsx bytes (exceljs, first sheet, saved formula results) or .csv text
 * (papaparse, comma delimiter, byte-order mark dropped) into rows of cell text.
 * Only cell values are read: no formula is calculated, no macro or link followed.
 */
import ExcelJS from 'exceljs';
import Papa from 'papaparse';
import { fail, ok } from '../../core/result';
import type { Result } from '../../core/result';
import { csvCellText, xlsxCellText } from '../../domain/prospects/cellText';
import { READ_FAILED_MESSAGE } from './filePickerPort';
import type { FileContent } from './fileReader';

const unreadable = () =>
  fail<string[][]>({ kind: 'invalid', message: READ_FAILED_MESSAGE });

export async function parseXlsx(
  bytes: Uint8Array,
): Promise<Result<string[][]>> {
  try {
    const book = new ExcelJS.Workbook();
    await book.xlsx.load(bytes as unknown as ExcelJS.Buffer);
    const sheet = book.worksheets[0];
    if (!sheet) {
      return unreadable();
    }
    const rows: string[][] = [];
    sheet.eachRow({ includeEmpty: true }, row => {
      const values = row.values as unknown[];
      const cells: string[] = [];
      for (let column = 1; column < values.length; column++) {
        cells.push(xlsxCellText(values[column]));
      }
      rows.push(cells);
    });
    return ok(rows);
  } catch {
    return unreadable();
  }
}

export function parseCsv(text: string): Result<string[][]> {
  try {
    const clean = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
    const parsed = Papa.parse<string[]>(clean, {
      delimiter: ',',
      skipEmptyLines: false,
    });
    // An unterminated quote swallows the rows after it, so the file is refused.
    if (parsed.errors.some(error => error.code === 'MissingQuotes')) {
      return unreadable();
    }
    return ok(parsed.data.map(row => row.map(csvCellText)));
  } catch {
    return unreadable();
  }
}

export async function parseSheet(
  content: FileContent,
): Promise<Result<string[][]>> {
  return content.kind === 'xlsx'
    ? parseXlsx(content.bytes)
    : parseCsv(content.text);
}
