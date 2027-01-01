import type {
  AgentChange,
  AgentRecord,
  HoursGroup,
  HoursTimes,
} from './agents';
import { HOURS_GROUPS } from './agents';
import {
  buildNoteSubject,
  formatAvgNb,
  hoursRows,
  isFreeContact,
} from './summaryView';
import type { InteractionId } from './agents';

/**
 * Builds an `AgentChange` from what the rep typed in a dialog, compared with the
 * held record (functional-spec S4 to S8). Only changed fields are present; no
 * change returns null and no call is made.
 */

/** One hours group as typed: a tick and the two times, "h:mm AM". */
export interface HoursInput extends HoursTimes {
  enabled: boolean;
}

export interface EditValues {
  email: string;
  /** As typed, for example 555-010-0101. */
  phone: string;
  premiumVolume: string;
  hours: Record<HoursGroup, HoursInput>;
}

/** Splits a typed phone on `-` into area code and two parts (no format check, Q3). */
export function splitPhone(phone: string): [string, string, string] {
  const parts = phone.split('-').map(part => part.trim());
  return [parts[0] ?? '', parts[1] ?? '', parts[2] ?? ''];
}

const digitsOf = (text: string): string =>
  text.replace(/\D/g, '').replace(/^0+/, '');

function withValues<T extends object>(change: T): T | null {
  return Object.keys(change).length > 0 ? change : null;
}

/** The starting values of the Edit dialog, from the held record. */
export function editValuesOf(record: AgentRecord): EditValues {
  const rows = hoursRows(record);
  const hours = {} as Record<HoursGroup, HoursInput>;
  HOURS_GROUPS.forEach((group, index) => {
    const row = rows[index];
    hours[group] = { enabled: row.enabled, open: row.open, close: row.close };
  });
  return {
    email: record.email,
    phone: record.phone,
    premiumVolume: formatAvgNb(record.premiumVolume).red
      ? ''
      : digitsOf(record.premiumVolume),
    hours,
  };
}

/** The Edit dialog's Update: changed fields only, or null when nothing changed. */
export function buildEditChange(
  record: AgentRecord,
  values: EditValues,
): AgentChange | null {
  const change: AgentChange = {};
  if (values.email.trim() !== record.email.trim()) {
    change.email = values.email.trim();
  }
  const typed = splitPhone(values.phone);
  const held = splitPhone(record.phone);
  if (typed.some((part, index) => part !== held[index])) {
    [change.phoneArea, change.phoneNumber1, change.phoneNumber2] = typed;
  }
  if (digitsOf(values.premiumVolume) !== digitsOf(record.premiumVolume)) {
    change.premiumVolume = values.premiumVolume.replace(/\D/g, '');
  }
  const before = hoursRows(record);
  const hours: Partial<Record<HoursGroup, HoursTimes>> = {};
  HOURS_GROUPS.forEach((group, index) => {
    const now = values.hours[group];
    const was = before[index];
    const open = now.enabled ? now.open : '';
    const close = now.enabled ? now.close : '';
    if (open !== was.open || close !== was.close) {
      hours[group] = { open, close };
    }
  });
  if (Object.keys(hours).length > 0) {
    change.hours = hours;
  }
  return withValues(change);
}

/** The Rater dialog's Update: the chosen option, or null when it is the current one. */
export function buildRaterChange(
  record: AgentRecord,
  choice: string,
): AgentChange | null {
  const current = record.comparativeRater.trim() || 'None';
  return choice === current ? null : { comparativeRater: choice };
}

/** The Competitors dialog's Update: the ticked ids, or null when the set is unchanged. */
export function buildCompetitorsChange(
  record: AgentRecord,
  ticked: string[],
): AgentChange | null {
  const before = record.competitors
    .filter(competitor => competitor.assigned)
    .map(competitor => competitor.id)
    .sort();
  const now = [...new Set(ticked)].sort();
  const same =
    before.length === now.length &&
    before.every((id, index) => id === now[index]);
  if (same) {
    return null;
  }
  // Keep the server's order for the ids that are sent.
  const ordered = record.competitors
    .filter(competitor => now.includes(competitor.id))
    .map(competitor => competitor.id);
  return { competitors: ordered };
}

export interface ContactInput {
  name: string;
  title: string;
  email: string;
}

/** The Edit contact dialog's Update for one slot, or null when nothing changed. */
export function buildContactChange(
  record: AgentRecord,
  slot: number,
  values: ContactInput,
): AgentChange | null {
  const held = record.contacts.find(contact => contact.slot === slot);
  const name = values.name.trim();
  const title = values.title.trim();
  const email = values.email.trim();
  if (
    held &&
    held.name.trim() === name &&
    held.title.trim() === title &&
    held.email.trim() === email
  ) {
    return null;
  }
  if (!held && name === '' && title === '' && email === '') {
    return null;
  }
  return { contactSlot: { slot, name, title, email } };
}

/** The Delete button of the Edit contact dialog: three empty values for the slot (W9). */
export function buildContactDelete(slot: number): AgentChange {
  return { contactSlot: { slot, name: '', title: '', email: '' } };
}

export const MAX_CONTACTS = 5;

/**
 * The slot an add opens: the lowest empty entry, otherwise the number after the
 * last slot the server sent; null when all 5 are used.
 */
export function nextFreeSlot(record: AgentRecord): number | null {
  const free = record.contacts
    .filter(isFreeContact)
    .map(contact => contact.slot)
    .sort((a, b) => a - b);
  if (free.length > 0) {
    return free[0];
  }
  const last = record.contacts.reduce((top, c) => Math.max(top, c.slot), 0);
  return last < MAX_CONTACTS ? last + 1 : null;
}

/** The Notes screen's Save: the note with its subject, or null when the text is empty. */
export function buildNoteChange(
  author: string,
  interaction: InteractionId,
  reasonCode: string,
  text: string,
): AgentChange | null {
  const lines = text.trim();
  if (lines.length === 0) {
    return null;
  }
  return {
    note: { author, subject: buildNoteSubject(interaction, reasonCode), lines },
  };
}
