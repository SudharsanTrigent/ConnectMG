/** Date helpers for the statistics and visit calls (W2, W3). Built-in `Date` only. */

const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const two = (n: number): string => String(n).padStart(2, '0');

/** YYYYMMDD of a date in local time. */
export function toYyyymmdd(date: Date): string {
  return `${date.getFullYear()}${two(date.getMonth() + 1)}${two(
    date.getDate(),
  )}`;
}

/** The previous calendar month as YYYYMM; January rolls back to December of the year before. */
export function previousMonth(now: Date): string {
  const month = now.getMonth();
  const year = month === 0 ? now.getFullYear() - 1 : now.getFullYear();
  const previous = month === 0 ? 12 : month;
  return `${year}${two(previous)}`;
}

/** Start of the current week, a Sunday, as YYYYMMDD. */
export function startOfWeek(now: Date): string {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  start.setDate(start.getDate() - start.getDay());
  return toYyyymmdd(start);
}

/** First day of the current month as YYYYMMDD. */
export function startOfMonth(now: Date): string {
  return toYyyymmdd(new Date(now.getFullYear(), now.getMonth(), 1));
}

/** Today as YYYYMMDD. */
export function today(now: Date): string {
  return toYyyymmdd(now);
}

/** "As of <year> <month>" for a YYYYMM report month, for example "As of 2026 Nov". */
export function asOfText(reportMonth: string): string {
  const year = reportMonth.slice(0, 4);
  const index = Number(reportMonth.slice(4, 6)) - 1;
  const name = MONTH_NAMES[index];
  return name ? `As of ${year} ${name}` : '';
}
