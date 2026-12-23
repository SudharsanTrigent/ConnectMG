/**
 * Step 1 feasibility check for exceljs (Infrastructure Design Q1), run under
 * Jest because no device run is available from the build shell. Jest maps
 * 'exceljs' to the browser bundle (exceljs/dist/exceljs.min.js), the file Metro
 * resolves for the app, so this loads and parses with the same code.
 */
import ExcelJS from 'exceljs';
import { bigRows, xlsxBytes } from '../fixtures/build';

describe('exceljs feasibility on the 1,000-row file', () => {
  it('loads the library entry the app uses', () => {
    expect(typeof ExcelJS.Workbook).toBe('function');
  });

  it('parses the 1,000-row file in 1.5 s or less', async () => {
    const bytes = await xlsxBytes(bigRows(1000));
    const started = Date.now();
    const book = new ExcelJS.Workbook();
    await book.xlsx.load(bytes as unknown as ExcelJS.Buffer);
    const elapsed = Date.now() - started;
    expect(book.worksheets[0].rowCount).toBe(1001);
    expect(elapsed).toBeLessThan(1500);
  });
});
