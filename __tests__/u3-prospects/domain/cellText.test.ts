import {
  csvCellText,
  dateText,
  numberText,
  xlsxCellText,
} from '../../../src/domain/prospects/cellText';

describe('xlsx cell text', () => {
  it('keeps text as it is, so a zip stored as text keeps its leading zero', () => {
    expect(xlsxCellText('02134')).toBe('02134');
    expect(xlsxCellText('  spaced ')).toBe('  spaced ');
  });

  it('writes numbers in plain decimal form', () => {
    expect(xlsxCellText(2134)).toBe('2134');
    expect(xlsxCellText(12.5)).toBe('12.5');
    expect(xlsxCellText(2134.0)).toBe('2134');
    expect(numberText(1e21)).toBe('1000000000000000000000');
    expect(numberText(1.5e-7)).toBe('0.00000015');
    expect(numberText(-1.25e21)).toBe('-1250000000000000000000');
    expect(numberText(Number.NaN)).toBe('');
  });

  it('writes dates as YYYY-MM-DD and adds the time only when there is one', () => {
    expect(xlsxCellText(new Date(Date.UTC(2024, 0, 15)))).toBe('2024-01-15');
    expect(xlsxCellText(new Date(Date.UTC(2024, 11, 3, 9, 5)))).toBe(
      '2024-12-03 09:05',
    );
    expect(dateText(new Date('not a date'))).toBe('');
  });

  it('writes TRUE or FALSE for true or false cells', () => {
    expect(xlsxCellText(true)).toBe('TRUE');
    expect(xlsxCellText(false)).toBe('FALSE');
  });

  it('uses the saved result of a formula by the same rules', () => {
    expect(xlsxCellText({ formula: '1+1', result: 2 })).toBe('2');
    expect(xlsxCellText({ formula: 'A1', result: 'text' })).toBe('text');
    expect(
      xlsxCellText({ formula: 'A1', result: new Date(Date.UTC(2024, 0, 2)) }),
    ).toBe('2024-01-02');
    expect(xlsxCellText({ formula: 'A1' })).toBe('');
  });

  it('treats error cells, empty cells and unknown values as blank', () => {
    expect(xlsxCellText({ error: '#N/A' })).toBe('');
    expect(xlsxCellText({ formula: 'x', result: { error: '#REF!' } })).toBe('');
    expect(xlsxCellText(null)).toBe('');
    expect(xlsxCellText(undefined)).toBe('');
    expect(xlsxCellText(Symbol('x'))).toBe('');
    expect(xlsxCellText({ other: 1 })).toBe('');
  });

  it('joins rich text and reads hyperlink text', () => {
    expect(
      xlsxCellText({ richText: [{ text: 'TEST ' }, { text: 'Agency' }, {}] }),
    ).toBe('TEST Agency');
    expect(xlsxCellText({ text: 'link', hyperlink: 'https://x.test' })).toBe(
      'link',
    );
  });
});

describe('csv cell text', () => {
  it('is the cell exactly as written', () => {
    expect(csvCellText('02134')).toBe('02134');
    expect(csvCellText(5)).toBe('');
  });
});
