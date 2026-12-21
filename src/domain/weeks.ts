import { PLAN_RANGE_MONTHS } from '../config/settings';
import { DAYS } from './callPlan';
import type { Day } from './callPlan';

/**
 * Week and date helpers for the call plan (W1). Weeks run Monday to Friday and
 * use the tablet's calendar. Dates are text: `YYYY-MM-DD` inside the app,
 * `YYYYMMDD` on the wire.
 */
const MONTHS = [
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

const pad = (value: number, width = 2): string =>
  String(value).padStart(width, '0');

/** A valid `YYYY-MM-DD` text as a local date at noon, or null. */
export function parseIso(text: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  return match ? realDate(+match[1], +match[2], +match[3]) : null;
}

function realDate(year: number, month: number, day: number): Date | null {
  const date = new Date(year, month - 1, day, 12);
  return date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
    ? date
    : null;
}

export function toIso(date: Date): string {
  return `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate(),
  )}`;
}

/** The `YYYYMMDD` form sent to the server. */
export function toCompact(date: Date): string {
  return toIso(date).replace(/-/g, '');
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
    12,
  );
  next.setDate(next.getDate() + days);
  return next;
}

/** The Monday of the week that holds the date (a Sunday belongs to the week before). */
export function mondayOf(date: Date): Date {
  const offset = (date.getDay() + 6) % 7;
  return addDays(date, -offset);
}

export function mondayIso(date: Date): string {
  return toIso(mondayOf(date));
}

/** The Friday of a week given by its Monday. */
export function fridayOf(weekStart: string): string {
  const monday = parseIso(weekStart);
  return monday ? toIso(addDays(monday, 4)) : weekStart;
}

export function shiftWeek(weekStart: string, weeks: number): string {
  const monday = parseIso(weekStart);
  return monday ? toIso(addDays(monday, weeks * 7)) : weekStart;
}

/** `MMM d - MMM d` for the Monday and Friday of the week. */
export function weekLabel(weekStart: string): string {
  const monday = parseIso(weekStart);
  if (!monday) {
    return weekStart;
  }
  const friday = addDays(monday, 4);
  const part = (date: Date): string =>
    `${MONTHS[date.getMonth()]} ${date.getDate()}`;
  return `${part(monday)} - ${part(friday)}`;
}

/**
 * Reads a day key from getCallPlan: `MM/dd/yyyy`, `YYYYMMDD` or `YYYY-MM-DD`
 * (functional-spec Data Shapes). Returns `YYYY-MM-DD`, or null when it is none of them.
 */
export function parseDayKey(text: string): string | null {
  const value = text.trim();
  let date: Date | null = null;
  let match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(value);
  if (match) {
    date = realDate(+match[3], +match[1], +match[2]);
  } else if ((match = /^(\d{4})(\d{2})(\d{2})$/.exec(value))) {
    date = realDate(+match[1], +match[2], +match[3]);
  } else {
    date = parseIso(value);
  }
  return date ? toIso(date) : null;
}

/** The weekday of a date, or null for a Saturday or Sunday. */
export function dayOfDate(iso: string): Day | null {
  const date = parseIso(iso);
  if (!date) {
    return null;
  }
  const index = (date.getDay() + 6) % 7;
  return index < DAYS.length ? DAYS[index] : null;
}

/** True when the week ends before the current week's Monday. */
export function isPastWeek(weekStart: string, today: Date): boolean {
  return weekStart < mondayIso(today);
}

export interface ReadRange {
  start: string;
  end: string;
}

/** The current Monday to the Friday of the week two months ahead (W1 step 2). */
export function readRange(today: Date): ReadRange {
  const monday = mondayOf(today);
  const target = new Date(
    monday.getFullYear(),
    monday.getMonth() + PLAN_RANGE_MONTHS,
    1,
    12,
  );
  const lastDay = new Date(
    target.getFullYear(),
    target.getMonth() + 1,
    0,
    12,
  ).getDate();
  target.setDate(Math.min(monday.getDate(), lastDay));
  return { start: toIso(monday), end: fridayOf(mondayIso(target)) };
}

/** True when the whole week lies inside the range. */
export function weekInRange(weekStart: string, range: ReadRange): boolean {
  return weekStart >= range.start && fridayOf(weekStart) <= range.end;
}

/** Every Monday from the range start to its end. */
export function weeksOf(range: ReadRange): string[] {
  const weeks: string[] = [];
  let week = range.start;
  while (week <= range.end && weeks.length < 60) {
    weeks.push(week);
    week = shiftWeek(week, 1);
  }
  return weeks;
}

/** First and last day of the month of a date, as `YYYY-MM-DD`. */
export function monthRange(today: Date): ReadRange {
  return {
    start: toIso(new Date(today.getFullYear(), today.getMonth(), 1, 12)),
    end: toIso(new Date(today.getFullYear(), today.getMonth() + 1, 0, 12)),
  };
}
