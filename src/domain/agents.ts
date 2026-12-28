import { AGENT_NUMBER_MIN } from '../config/settings';
import { fail } from '../core/result';
import type { Failure, Result } from '../core/result';

/** Agent types (contract C5, completed by functional-spec Data Shapes). */
export type AgentStatus = 'A' | 'S' | 'C';

export interface AgentSummary {
  agentNumber: string;
  name: string;
  address: string;
  city: string;
  state: string;
  zip: string;
  status: AgentStatus;
  latitude: number | null;
  longitude: number | null;
  visitId?: string;
}

/** What the recently viewed card stores and shows. */
export interface RecentAgent {
  agentNumber: string;
  name: string;
  city: string;
  state: string;
  status: AgentStatus;
  viewedAt: string;
}

export interface AgentContact {
  /** The server list position plus one, 1 to 5 (added by U6). */
  slot: number;
  name: string;
  title: string;
  email: string;
}

export interface AgentNote {
  subject: string;
  lines: string;
  date: string | null;
  createUser: string;
}

export interface AgentCompetitor {
  company: string;
  state: string;
  id: string;
  assigned: boolean;
}

/** The agent access answer in camel case. Only the fields U6 shows are mapped. */
export interface AgentRecord {
  agentNumber: string;
  name: string;
  status: AgentStatus;
  statusCode: string;
  suspensionCode: string;
  suspensionReason: string;
  suspensionDate: string | null;
  agentId: string;
  /** From AGENT_AGENCY_CODE, shown as Group (added by U6). */
  agencyCode: string;
  email: string;
  phone: string;
  fax: string;
  address1: string;
  address2: string;
  city: string;
  state: string;
  zip: string;
  county: string;
  latitude: number | null;
  longitude: number | null;
  marketingRep: string;
  marketingRepFullName: string;
  marketingRepEmail: string;
  marketingGrade: string;
  underwritingGrade: string;
  premiumVolume: string;
  comparativeRater: string;
  notifyMethod: string;
  contractDate: string | null;
  contractVersion: string;
  eAndO: string;
  eAndOLimit: string;
  hours: Record<string, string>;
  checkInEnabled: boolean;
  totalCheckIns: string;
  totalCheckInsByCurrentRep: string;
  lastVisitDate: string | null;
  lastVisitByRepDate: string | null;
  contacts: AgentContact[];
  notes: AgentNote[];
  marketingAdviceNotes: string[];
  competitors: AgentCompetitor[];
  officers: string[];
  recentPolicies: string[];
}

/** The weekdays that make up the Mon-Fri hours group. */
export const WEEKDAYS = ['mon', 'tues', 'wed', 'thur', 'fri'] as const;
export type HoursGroup = 'Mon-Fri' | 'Sat' | 'Sun';
export const HOURS_GROUPS: readonly HoursGroup[] = ['Mon-Fri', 'Sat', 'Sun'];

/** Open and close of one hours group as typed, "h:mm AM", or empty for closed. */
export interface HoursTimes {
  open: string;
  close: string;
}

/**
 * What the rep changed on one agent (contract C5 `update`, functional-spec
 * AgentChange). Only the changed fields are present.
 */
export interface AgentChange {
  email?: string;
  phoneArea?: string;
  phoneNumber1?: string;
  phoneNumber2?: string;
  /** Digits only; the form builder pads them to 12. */
  premiumVolume?: string;
  /** Only the groups that changed. */
  hours?: Partial<Record<HoursGroup, HoursTimes>>;
  comparativeRater?: string;
  /** The ticked competitor ids; an empty list sends 0. */
  competitors?: string[];
  /** One contact slot; three empty values delete it. */
  contactSlot?: { slot: number; name: string; title: string; email: string };
  note?: { author: string; subject: string; lines: string };
}

/** The comparative raters, in the Flutter order (functional-spec S6). */
export const RATER_OPTIONS: readonly string[] = [
  'ITC',
  'AmWINS Rater',
  'Quick Quote',
  'FSC',
  'Quomation',
  'Accu-Auto',
  'CCI',
  'EZLYNX',
  'PL Rater',
  'Other',
  'None',
];

export interface NoteReason {
  code: string;
  text: string;
}

/** The note reasons (functional-spec S5). Code D is not used in the agent section. */
export const NOTE_REASONS: readonly NoteReason[] = [
  { code: 'A', text: 'New Appointment/Train' },
  { code: 'B', text: 'New Appointment/Follow-up' },
  { code: 'C', text: 'Low Volume' },
  { code: 'E', text: 'Underwriting Request' },
  { code: 'F', text: 'Claims Request' },
  { code: 'G', text: 'Loss Ratio' },
  { code: 'H', text: 'Agent Request' },
  { code: 'I', text: 'Marketing Call' },
  { code: 'J', text: 'Other' },
];
export const DEFAULT_NOTE_REASON = 'I';

export type InteractionId = 'phone' | 'email' | 'csr' | 'owner';

export interface InteractionType {
  id: InteractionId;
  label: string;
  /** The subject the server stores before the reason code. */
  subject: string;
}

/** The interaction types of a note (functional-spec S5). The first is the default. */
export const INTERACTION_TYPES: readonly InteractionType[] = [
  { id: 'phone', label: 'Phone', subject: 'TELEPHONE CONTACT' },
  { id: 'email', label: 'Email', subject: 'EMAIL CONTACT' },
  {
    id: 'csr',
    label: 'On-site with the CSR',
    subject: 'PERSONAL CONTACT (CSR)',
  },
  {
    id: 'owner',
    label: 'On-site with the owner',
    subject: 'PERSONAL CONTACT (AGT)',
  },
];

export const MSG_UNREADABLE = 'The server answer could not be read.';
export const MSG_PRODUCER_NOT_FOUND = 'Producer Not Found!';
export const MSG_AGENT_NUMBER_MISSING = 'Error: Agent number is missing';

/** The failure for an answer that is not in the expected shape. */
export function unreadableAnswer<T = never>(): Result<T> {
  const failure: Failure = {
    kind: 'server',
    status: 200,
    message: MSG_UNREADABLE,
  };
  return fail(failure);
}

/** A trimmed text of digits only whose value is above 99999 is an agent number (W6 step 3). */
export function isAgentNumberSearch(text: string): boolean {
  const trimmed = text.trim();
  return /^\d+$/.test(trimmed) && Number(trimmed) > AGENT_NUMBER_MIN;
}

export function statusLabel(status: AgentStatus): string {
  if (status === 'A') {
    return 'Active';
  }
  return status === 'S' ? 'Suspended' : 'Cancelled';
}
