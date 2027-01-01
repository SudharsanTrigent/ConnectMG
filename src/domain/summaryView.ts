import { HOURS_GROUPS, INTERACTION_TYPES, NOTE_REASONS } from './agents';
import type {
  AgentNote,
  AgentRecord,
  AgentStatus,
  HoursGroup,
  InteractionId,
} from './agents';

/**
 * Pure mappers from an agent record to what the Summary and Notes screens show
 * (functional-spec SummaryView and Note subject parse; stories US6.1 and US6.3).
 * No call, no state.
 */

/** A value to show and whether it is drawn in the warning colour. */
export interface ShownValue {
  text: string;
  red: boolean;
}

export interface HoursRow {
  group: HoursGroup;
  /** False when the group is closed (no times). */
  enabled: boolean;
  /** "h:mm AM" or empty. */
  open: string;
  close: string;
}

export interface ShownContact {
  slot: number;
  label: string;
  email: string;
}

export interface MapPosition {
  latitude: number;
  longitude: number;
}

export interface SummaryView {
  initial: string;
  name: string;
  statusLabel: string;
  email: string;
  phone: string;
  marketingRep: string;
  hoursText: string;
  hoursList: string[];
  lastVisit: ShownValue;
  avgNb: ShownValue;
  contract: ShownValue;
  agentNumber: string;
  group: string;
  eAndO: ShownValue;
  limitText: string;
  rater: string;
  competitors: string[];
  contacts: ShownContact[];
  address: string;
  position: MapPosition | null;
}

const STATUS_LABELS: Record<AgentStatus, string> = {
  A: 'Active',
  S: 'Suspended',
  C: 'Cancelled',
};

const NOT_SET_DATES = ['', '999999', '99999999', '00000000'];

/** YYYYMMDD to MM/DD/YYYY; null for anything else. */
function dateText(raw: string | null): string | null {
  if (raw === null || NOT_SET_DATES.includes(raw) || !/^\d{8}/.test(raw)) {
    return null;
  }
  return `${raw.slice(4, 6)}/${raw.slice(6, 8)}/${raw.slice(0, 4)}`;
}

/** 5550100101 or 555-010-0101 to 555-010-0101; other text is returned as it is. */
export function formatPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 10) {
    return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`;
  }
  return raw.trim();
}

const withCommas = (digits: string): string =>
  digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');

/** Premium volume with thousands commas, or the red "Needs to be Updated!". */
export function formatAvgNb(raw: string): ShownValue {
  const digits = raw.replace(/\D/g, '').replace(/^0+/, '');
  if (digits.length === 0) {
    return { text: 'Needs to be Updated!', red: true };
  }
  return { text: withCommas(digits), red: false };
}

/** "Limits: $NM" for millions, commas under a million, "Limits: N/A" without a value. */
export function formatLimit(raw: string): string {
  const digits = raw.replace(/\D/g, '').replace(/^0+/, '');
  if (digits.length === 0) {
    return 'Limits: N/A';
  }
  const value = Number(digits);
  if (value >= 1000000) {
    const millions = Math.round((value / 1000000) * 10) / 10;
    return `Limits: $${millions}M`;
  }
  return `Limits: $${withCommas(digits)}`;
}

/** The server's HHMM x 10000 text to "h:mm AM"; empty for closed or unreadable. */
export function displayTime(raw: string): string {
  const value = Number(raw.replace(/\D/g, '') || '0') / 10000;
  const hour = Math.floor(value / 100);
  const minute = value % 100;
  if (value <= 0 || hour > 23 || minute > 59 || !Number.isInteger(value)) {
    return '';
  }
  const suffix = hour >= 12 ? 'PM' : 'AM';
  const shown = hour % 12 === 0 ? 12 : hour % 12;
  return `${shown}:${String(minute).padStart(2, '0')} ${suffix}`;
}

/**
 * "11:00 PM" to "11:00" for the hours text: 12-hour with no AM or PM, as the
 * Flutter `summary_view_model.dart` `_formatTime` shows it (23:00 shows as 11:00).
 */
function shortTime(time: string): string {
  const match = /^(\d{1,2}):(\d{2}) (AM|PM)$/.exec(time);
  return match ? `${match[1]}:${match[2]}` : time;
}

/** The three hours groups as the Edit dialog shows them. Mon-Fri reads from Monday. */
export function hoursRows(record: AgentRecord): HoursRow[] {
  const source: Record<HoursGroup, [string, string]> = {
    'Mon-Fri': ['monOpen', 'monClose'],
    Sat: ['satOpen', 'satClose'],
    Sun: ['sunOpen', 'sunClose'],
  };
  return HOURS_GROUPS.map(group => {
    const [openKey, closeKey] = source[group];
    const open = displayTime(record.hours[openKey] ?? '');
    const close = displayTime(record.hours[closeKey] ?? '');
    const enabled = open.length > 0 && close.length > 0;
    return {
      group,
      enabled,
      open: enabled ? open : '',
      close: enabled ? close : '',
    };
  });
}

function hoursLine(row: HoursRow): string {
  return `${row.group}: ${shortTime(row.open)}-${shortTime(row.close)}`;
}

/** A position is valid when both numbers exist, are in range and are not 0, 0. */
function positionOf(record: AgentRecord): MapPosition | null {
  const { latitude, longitude } = record;
  if (
    latitude === null ||
    longitude === null ||
    Math.abs(latitude) > 90 ||
    Math.abs(longitude) > 180 ||
    (latitude === 0 && longitude === 0)
  ) {
    return null;
  }
  return { latitude, longitude };
}

export function isFreeContact(contact: {
  name: string;
  title: string;
  email: string;
}): boolean {
  return (
    contact.name.trim() === '' &&
    contact.title.trim() === '' &&
    contact.email.trim() === ''
  );
}

export function toSummaryView(record: AgentRecord): SummaryView {
  const open = hoursRows(record).filter(row => row.enabled);
  const eAndO = dateText(record.eAndO);
  const lastVisit = dateText(record.lastVisitDate);
  const street = [record.address1, record.address2]
    .filter(part => part.trim().length > 0)
    .join(' ');
  const place = [record.city, [record.state, record.zip].join(' ').trim()]
    .filter(part => part.length > 0)
    .join(', ');
  return {
    initial: record.name.trim().charAt(0).toUpperCase(),
    name: record.name,
    statusLabel: STATUS_LABELS[record.status] ?? record.status,
    email: record.email,
    phone: formatPhone(record.phone),
    marketingRep: record.marketingRep.toUpperCase(),
    // Every open group on one line, as Flutter `loadStoreHours` builds it; the card cuts it with "...".
    hoursText: open.length > 0 ? open.map(hoursLine).join('   ') : 'N/A',
    hoursList: open.map(hoursLine),
    lastVisit:
      lastVisit === null
        ? { text: 'N/A', red: true }
        : { text: lastVisit, red: false },
    avgNb: formatAvgNb(record.premiumVolume),
    contract:
      record.underwritingGrade === '001'
        ? { text: 'Yes', red: false }
        : { text: 'NO', red: true },
    agentNumber: record.agentNumber,
    group: record.agencyCode,
    eAndO:
      eAndO === null
        ? { text: 'Missing!', red: true }
        : { text: eAndO, red: false },
    limitText: formatLimit(record.eAndOLimit),
    rater: record.comparativeRater.trim() || 'None',
    competitors: record.competitors
      .filter(competitor => competitor.assigned)
      .map(competitor => competitor.company),
    contacts: record.contacts
      .filter(contact => !isFreeContact(contact))
      .map(contact => ({
        slot: contact.slot,
        label: [contact.name, contact.title]
          .map(part => part.trim())
          .filter(part => part.length > 0)
          .join(', '),
        email: contact.email.trim(),
      })),
    address: [street, place].filter(part => part.length > 0).join(', '),
    position: positionOf(record),
  };
}

// ---- Notes ----

export type NoteIcon = InteractionId | 'general';

export interface ShownNote {
  author: string;
  reason: string;
  text: string;
  /** "MM/DD/YYYY | h:mm AM", or the date alone when there is no time. */
  dateText: string;
  icon: NoteIcon;
  /** The note's date as a sortable 14 digit text, empty without a date. */
  sortKey: string;
  subject: string;
}

const SEPARATOR = ' - ';

/** Splits "<interaction subject> - <reason code>" on the last separator. */
export function parseNoteSubject(subject: string): {
  icon: NoteIcon;
  reason: string;
} {
  const at = subject.lastIndexOf(SEPARATOR);
  if (at < 0) {
    return { icon: 'general', reason: subject };
  }
  const interaction = subject.slice(0, at).trim();
  const code = subject.slice(at + SEPARATOR.length).trim();
  const type = INTERACTION_TYPES.find(item => item.subject === interaction);
  const reason = NOTE_REASONS.find(item => item.code === code);
  return { icon: type ? type.id : 'general', reason: reason?.text ?? code };
}

/** The date text of a note: YYYYMMDD, YYYYMMDDHHMM or YYYYMMDDHHMMSS. */
function noteDate(raw: string | null): { text: string; key: string } {
  if (raw === null || !/^\d{8}(\d{4}|\d{6})?$/.test(raw)) {
    return { text: '', key: '' };
  }
  const day = `${raw.slice(4, 6)}/${raw.slice(6, 8)}/${raw.slice(0, 4)}`;
  const key = raw.padEnd(14, '0');
  if (raw.length === 8) {
    return { text: day, key };
  }
  const hour = Number(raw.slice(8, 10));
  const minute = raw.slice(10, 12);
  const shown = hour % 12 === 0 ? 12 : hour % 12;
  return {
    text: `${day} | ${shown}:${minute} ${hour >= 12 ? 'PM' : 'AM'}`,
    key,
  };
}

export function toShownNote(note: AgentNote): ShownNote {
  const parsed = parseNoteSubject(note.subject);
  const when = noteDate(note.date);
  return {
    author: note.createUser,
    reason: parsed.reason,
    text: note.lines,
    dateText: when.text,
    icon: parsed.icon,
    sortKey: when.key,
    subject: note.subject,
  };
}

/** Notes newest first; notes with no date go last; equal dates keep the server order. */
export function sortedNotes(notes: AgentNote[]): ShownNote[] {
  return notes
    .map((note, index) => ({ shown: toShownNote(note), index }))
    .sort((a, b) =>
      a.shown.sortKey === b.shown.sortKey
        ? a.index - b.index
        : a.shown.sortKey < b.shown.sortKey
        ? 1
        : -1,
    )
    .map(item => item.shown);
}

/** "<interaction subject> - <reason code>", as the server stores it (W5). */
export function buildNoteSubject(
  interaction: InteractionId,
  reasonCode: string,
): string {
  const type =
    INTERACTION_TYPES.find(item => item.id === interaction) ??
    INTERACTION_TYPES[0];
  return `${type.subject}${SEPARATOR}${reasonCode}`;
}

/**
 * True when the newest note already has this author, subject and text: a retried
 * save whose first call reached the server (functional-spec Edit Robustness).
 */
export function isDuplicateNote(
  notes: AgentNote[],
  author: string,
  subject: string,
  text: string,
): boolean {
  const newest = sortedNotes(notes)[0];
  return (
    newest !== undefined &&
    newest.author.trim().toLowerCase() === author.trim().toLowerCase() &&
    newest.subject.trim() === subject.trim() &&
    newest.text.trim() === text.trim()
  );
}
