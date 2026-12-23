/**
 * Cell text rules (functional-spec, Data Shapes): how a spreadsheet cell
 * becomes the text of a Prospect field. Pure; takes the value the parser read.
 */

function pad(value: number, width = 2): string {
  return String(value).padStart(width, '0');
}

/** A number in plain decimal form: no exponent, no separator, no trailing `.0`. */
export function numberText(value: number): string {
  if (!Number.isFinite(value)) {
    return '';
  }
  const text = String(value);
  const match = /^(-?)(\d+)(?:\.(\d+))?e([+-]\d+)$/.exec(text);
  if (!match) {
    return text;
  }
  const [, sign, whole, fraction = '', exponentText] = match;
  const exponent = Number(exponentText);
  const digits = whole + fraction;
  const pointAt = whole.length + exponent;
  if (pointAt >= digits.length) {
    return sign + digits + '0'.repeat(pointAt - digits.length);
  }
  if (pointAt <= 0) {
    return `${sign}0.${'0'.repeat(-pointAt)}${digits}`;
  }
  return `${sign}${digits.slice(0, pointAt)}.${digits.slice(pointAt)}`;
}

/** `YYYY-MM-DD`, or `YYYY-MM-DD HH:MM` when the date carries a time (UTC, as the file stores it). */
export function dateText(value: Date): string {
  if (Number.isNaN(value.getTime())) {
    return '';
  }
  const day = `${pad(value.getUTCFullYear(), 4)}-${pad(
    value.getUTCMonth() + 1,
  )}-${pad(value.getUTCDate())}`;
  const hours = value.getUTCHours();
  const minutes = value.getUTCMinutes();
  return hours === 0 && minutes === 0
    ? day
    : `${day} ${pad(hours)}:${pad(minutes)}`;
}

/**
 * Text of one `.xlsx` cell value. A formula cell uses its saved result by the
 * same rules; an error cell, an empty cell and anything unknown are blank.
 */
export function xlsxCellText(value: unknown): string {
  if (value === null || value === undefined) {
    return '';
  }
  if (typeof value === 'string') {
    return value;
  }
  if (typeof value === 'number') {
    return numberText(value);
  }
  if (typeof value === 'boolean') {
    return value ? 'TRUE' : 'FALSE';
  }
  if (value instanceof Date) {
    return dateText(value);
  }
  if (typeof value === 'object') {
    const cell = value as Record<string, unknown>;
    if ('error' in cell) {
      return '';
    }
    if ('result' in cell) {
      return xlsxCellText(cell.result);
    }
    if (Array.isArray(cell.richText)) {
      return cell.richText
        .map(part => (part && typeof part.text === 'string' ? part.text : ''))
        .join('');
    }
    if ('text' in cell) {
      return xlsxCellText(cell.text);
    }
  }
  return '';
}

/** Text of one `.csv` cell: exactly as written. */
export function csvCellText(value: unknown): string {
  return typeof value === 'string' ? value : '';
}
