import {
  dayOfDate,
  fridayOf,
  isPastWeek,
  mondayIso,
  monthRange,
  parseDayKey,
  readRange,
  shiftWeek,
  toCompact,
  weekInRange,
  weekLabel,
  weeksOf,
} from '../../../src/domain/weeks';

const at = (y: number, m: number, d: number) => new Date(y, m - 1, d, 9);

describe('weeks', () => {
  it('finds the Monday across a month end and a year end', () => {
    expect(mondayIso(at(2026, 12, 16))).toBe('2026-12-14');
    expect(mondayIso(at(2026, 12, 14))).toBe('2026-12-14');
    expect(mondayIso(at(2026, 12, 20))).toBe('2026-12-14');
    expect(mondayIso(at(2027, 1, 1))).toBe('2026-12-28');
    expect(mondayIso(at(2026, 3, 1))).toBe('2026-02-23');
    expect(fridayOf('2026-12-28')).toBe('2027-01-01');
  });

  it('shifts a week and labels it with the Monday and Friday', () => {
    expect(shiftWeek('2026-12-28', 1)).toBe('2027-01-04');
    expect(shiftWeek('2026-12-14', -1)).toBe('2026-12-07');
    expect(weekLabel('2026-12-14')).toBe('Dec 14 - Dec 18');
    expect(weekLabel('2026-12-28')).toBe('Dec 28 - Jan 1');
  });

  it('writes the compact form sent to the server', () => {
    expect(toCompact(at(2026, 1, 5))).toBe('20260105');
  });

  it('reads the three day key formats and refuses others', () => {
    expect(parseDayKey('12/16/2026')).toBe('2026-12-16');
    expect(parseDayKey('20261216')).toBe('2026-12-16');
    expect(parseDayKey('2026-12-16')).toBe('2026-12-16');
    expect(parseDayKey('02/30/2026')).toBeNull();
    expect(parseDayKey('tomorrow')).toBeNull();
  });

  it('maps a date to a weekday and ignores the weekend', () => {
    expect(dayOfDate('2026-12-14')).toBe('MON');
    expect(dayOfDate('2026-12-18')).toBe('FRI');
    expect(dayOfDate('2026-12-19')).toBeNull();
    expect(dayOfDate('bad')).toBeNull();
  });

  it('marks a week past when it ends before the current Monday', () => {
    const today = at(2026, 12, 16);
    expect(isPastWeek('2026-12-07', today)).toBe(true);
    expect(isPastWeek('2026-12-14', today)).toBe(false);
    expect(isPastWeek('2026-12-21', today)).toBe(false);
  });

  it('reads from the current Monday to two months ahead', () => {
    const range = readRange(at(2026, 12, 16));
    expect(range.start).toBe('2026-12-14');
    expect(range.end).toBe('2027-02-12');
    expect(weeksOf(range)[0]).toBe('2026-12-14');
    expect(weeksOf(range).length).toBeGreaterThanOrEqual(8);
    expect(weekInRange('2026-12-14', range)).toBe(true);
    expect(weekInRange('2026-12-07', range)).toBe(false);
    expect(weekInRange('2027-03-01', range)).toBe(false);
  });

  it('clamps the range end when the target month is shorter', () => {
    const range = readRange(at(2026, 12, 30));
    expect(range.start).toBe('2026-12-28');
    expect(range.end >= '2027-02-26').toBe(true);
  });

  it('gives the first and last day of the month', () => {
    expect(monthRange(at(2026, 2, 10))).toEqual({
      start: '2026-02-01',
      end: '2026-02-28',
    });
  });
});
