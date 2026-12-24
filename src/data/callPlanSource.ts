import { decodeHtmlEntities } from '../core/htmlText';
import type { ServerCode } from '../core/result';
import type { PlannedVisit } from '../domain/callPlan';
import type { PlanDay } from '../domain/createPlan';
import { dayOfDate, parseDayKey } from '../domain/weeks';
import type { ServerCall } from './gateway';

/**
 * Builds the getCallPlan (R3) and updateVisits (W2) forms and maps the plan
 * answer (functional-spec W1, W5; NFR1.1, NFR1.3). Only these two forms are
 * built here, and createCallPlan (U5). The parser throws on a shape it cannot read;
 * the gateway turns that into the "could not be read" failure.
 */
type Obj = Record<string, unknown>;

function isObject(value: unknown): value is Obj {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** HTML-encoded server text (`&amp;`) is decoded once, so names show as written. */
function textOf(value: unknown): string {
  if (typeof value === 'string') {
    return decodeHtmlEntities(value).trim();
  }
  if (typeof value === 'number' && Number.isFinite(value)) {
    return String(value);
  }
  return '';
}

function coordinate(value: unknown): number | null {
  const text = textOf(value);
  if (text.length === 0) {
    return null;
  }
  const parsed = Number(text);
  return Number.isFinite(parsed) ? parsed : null;
}

const HOUR_PREFIXES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** `start` and `end` are `YYYYMMDD`. */
export function buildGetCallPlanCall(
  serverCode: ServerCode,
  username: string,
  start: string,
  end: string,
): ServerCall {
  return {
    serverCode,
    path: '/callPlan/',
    action: 'getCallPlan',
    form: {
      action: 'getCallPlan',
      username: username.toLowerCase(),
      start_date: start,
      end_date: end,
      include_cancelled_visits: 'N',
    },
  };
}

/** Cancels saved visits: `visits` is `[{"visit_id": <id>, "visit_status": "C"}]`. */
export function buildUpdateVisitsCall(
  serverCode: ServerCode,
  username: string,
  visitIds: string[],
): ServerCall {
  const visits = visitIds.map(id => ({
    visit_id: /^\d+$/.test(id) ? Number(id) : id,
    visit_status: 'C',
  }));
  return {
    serverCode,
    path: '/callPlan/',
    action: 'updateVisits',
    form: {
      action: 'updateVisits',
      username: username.toLowerCase(),
      visits: JSON.stringify(visits),
    },
  };
}

/**
 * Creates the week's call plan (W4, U5): `payload` is the list of days with
 * their visits (`{ id }` or `{ number }` only), sent as JSON text in `call_plan`.
 * A write: the guard blocks it in development and test builds.
 */
export function buildCreateCallPlanCall(
  serverCode: ServerCode,
  username: string,
  payload: PlanDay[],
): ServerCall {
  return {
    serverCode,
    path: '/callPlan/',
    action: 'createCallPlan',
    form: {
      action: 'createCallPlan',
      username: username.toLowerCase(),
      call_plan: JSON.stringify(payload),
    },
  };
}

function mapVisit(row: Obj, date: string): PlannedVisit | null {
  const agentNumber = textOf(row.AgentNumber);
  const day = dayOfDate(date);
  if (agentNumber.length === 0 || day === null) {
    return null;
  }
  return {
    visitId: textOf(row.VisitId),
    date,
    day,
    agentNumber,
    agentName: textOf(row.AgentName),
    address: textOf(row.AgentAddress),
    city: textOf(row.AgentCity),
    state: textOf(row.AgentState),
    zip: textOf(row.AgentZIP),
    status: textOf(row.AgentCurrentStatus) || textOf(row.AgentStatus),
    suspensionCode: textOf(row.AgentSuspCode),
    marketingRep: textOf(row.AgentMktRep),
    latitude: coordinate(row.AgentLatitude),
    longitude: coordinate(row.AgentLongitude),
    hours: HOUR_PREFIXES.map(prefix => ({
      open: textOf(row[`${prefix}Open`]),
      close: textOf(row[`${prefix}Close`]),
    })),
  };
}

/**
 * Maps the R3 answer to planned visits. `[]` is the empty plan. A key that is
 * not a date, and a weekend date, are dropped; so is a visit with no agent number.
 */
export function parseCallPlan(body: unknown): PlannedVisit[] {
  if (Array.isArray(body) && body.length === 0) {
    return [];
  }
  if (!isObject(body)) {
    throw new Error('unreadable');
  }
  const visits: PlannedVisit[] = [];
  Object.keys(body).forEach(key => {
    const date = parseDayKey(key);
    const rows = body[key];
    if (date === null || !Array.isArray(rows)) {
      return;
    }
    rows.filter(isObject).forEach(row => {
      const visit = mapVisit(row, date);
      if (visit) {
        visits.push(visit);
      }
    });
  });
  return visits.sort((a, b) =>
    a.date === b.date ? 0 : a.date < b.date ? -1 : 1,
  );
}
