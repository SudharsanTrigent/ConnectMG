import type { AgentStatus, AgentSummary } from './agents';

/** Types of the Call Plan Unit (U4), from functional-spec Data Shapes. */
export type Day = 'MON' | 'TUE' | 'WED' | 'THU' | 'FRI';

export const DAYS: readonly Day[] = ['MON', 'TUE', 'WED', 'THU', 'FRI'];

export const DAY_NAMES: Record<Day, string> = {
  MON: 'Monday',
  TUE: 'Tuesday',
  WED: 'Wednesday',
  THU: 'Thursday',
  FRI: 'Friday',
};

/** What is known about one week: whether it has a plan and on which days. */
export interface WeekPlanStatus {
  /** The Monday, as YYYY-MM-DD. */
  weekStart: string;
  hasPlan: boolean;
  plannedDays: Day[];
  /** True when the week ends before the current week's Monday. */
  isPast: boolean;
}

/** One row of getCallPlan. A coordinate that is missing or not a number is null. */
export interface PlannedVisit {
  visitId: string;
  /** The planned date as YYYY-MM-DD. */
  date: string;
  day: Day;
  agentNumber: string;
  agentName: string;
  address: string;
  city: string;
  state: string;
  zip: string;
  status: string;
  suspensionCode: string;
  marketingRep: string;
  latitude: number | null;
  longitude: number | null;
  /** Open and close text for Sunday to Saturday. */
  hours: { open: string; close: string }[];
}

export interface Centre {
  latitude: number;
  longitude: number;
}

export interface StatusChoice {
  active: boolean;
  suspended: boolean;
  cancelled: boolean;
}

/** The filter choices that do not include the centre. */
export interface FilterOptions {
  statuses: StatusChoice;
  assignedToMe: boolean;
  /** Miles, whole number from 10 to 1000. */
  radius: number;
  maxAgents: number;
}

export interface RegionFilter extends FilterOptions {
  centre: Centre;
  /** The full address of a place the rep searched. */
  centreName?: string;
}

/**
 * The filter as kept with the results. The centre is null when it came from the
 * tablet's position: that centre is held in memory only (security-design).
 */
export interface StoredFilter extends FilterOptions {
  centre: Centre | null;
  centreName?: string;
}

/** The last search, kept so the list survives going back to Set Region. */
export interface SearchResults {
  agents: AgentSummary[];
  filter: StoredFilter;
  searchedAt: string;
}

export interface ScheduledAgent extends AgentSummary {
  /** The plan's visit id from getCallPlan. Only saved agents have one. */
  savedVisitId?: string;
}

export type SchedulerDays = Record<Day, ScheduledAgent[]>;

/** One week of the scheduler as kept on the tablet. */
export interface SchedulerState {
  weekStart: string;
  days: SchedulerDays;
  selectedDay: Day;
}

export type CopyStatus = 'loaded' | 'empty' | 'error' | 'missing';

/** The rep's call plan for the current Monday to two months ahead. */
export interface CallPlanCopy {
  status: CopyStatus;
  /** ISO time of the last successful load, or null. */
  loadedAt: string | null;
  /** Planned visits by date (YYYY-MM-DD). */
  visitsByDate: Record<string, PlannedVisit[]>;
}

export function statusOfText(text: string): AgentStatus {
  const value = text.trim().toUpperCase();
  return value === 'A' || value === 'S' ? value : 'C';
}
