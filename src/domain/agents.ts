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
