import {
  MAX_AGENTS,
  RADIUS_DEFAULT,
  RADIUS_MAX,
  RADIUS_MIN,
} from '../config/settings';
import { fail, ok } from '../core/result';
import type { Result } from '../core/result';
import type { AgentSearchFilter } from './agentDirectory';
import type { AgentStatus } from './agents';
import type {
  Centre,
  FilterOptions,
  RegionFilter,
  StatusChoice,
} from './callPlan';

/** Filter rules of Set Region (W2, W3). */
export const MSG_RADIUS = 'Radius must be between 10 and 1000';

/** Active and Suspended on, Canceled off, Assigned To Me, radius 400, up to 200 agents. */
export function defaultFilterOptions(): FilterOptions {
  return {
    statuses: { active: true, suspended: true, cancelled: false },
    assignedToMe: true,
    radius: RADIUS_DEFAULT,
    maxAgents: MAX_AGENTS,
  };
}

/** A whole number from 10 to 1000, else a refusal naming the range. */
export function checkRadius(value: number): Result<number> {
  if (Number.isInteger(value) && value >= RADIUS_MIN && value <= RADIUS_MAX) {
    return ok(value);
  }
  return fail({ kind: 'invalid', field: 'radius', message: MSG_RADIUS });
}

/** Reads the typed radius text; blank or not a number is refused like a bad range. */
export function parseRadius(text: string): Result<number> {
  const trimmed = text.trim();
  return /^\d+$/.test(trimmed)
    ? checkRadius(Number(trimmed))
    : fail({ kind: 'invalid', field: 'radius', message: MSG_RADIUS });
}

export function statusList(statuses: StatusChoice): AgentStatus[] {
  const list: AgentStatus[] = [];
  if (statuses.active) {
    list.push('A');
  }
  if (statuses.suspended) {
    list.push('S');
  }
  if (statuses.cancelled) {
    list.push('C');
  }
  return list;
}

/**
 * Switches one status. The last one on cannot be switched off: the choice is
 * returned unchanged.
 */
export function toggleStatus(
  statuses: StatusChoice,
  key: keyof StatusChoice,
): StatusChoice {
  const next = { ...statuses, [key]: !statuses[key] };
  return statusList(next).length === 0 ? statuses : next;
}

/** The `agent_current_status` value (`A::S`), or null when all three are on. */
export function statusValue(statuses: StatusChoice): string | null {
  const list = statusList(statuses);
  return list.length === 3 || list.length === 0 ? null : list.join('::');
}

export function withCentre(
  options: FilterOptions,
  centre: Centre,
  centreName?: string,
): RegionFilter {
  return centreName === undefined
    ? { ...options, centre }
    : { ...options, centre, centreName };
}

/** The filter as U2's agent search takes it. */
export function toSearchFilter(filter: RegionFilter): AgentSearchFilter {
  return {
    centre: filter.centre,
    radius: filter.radius,
    statuses: statusList(filter.statuses),
    assignedToMe: filter.assignedToMe,
    maxAgents: filter.maxAgents,
  };
}
