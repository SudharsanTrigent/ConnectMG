import { decodeHtmlEntities } from '../core/htmlText';
import type { ServerCode } from '../core/result';
import type {
  AgentCompetitor,
  AgentContact,
  AgentNote,
  AgentRecord,
  AgentStatus,
  AgentSummary,
} from '../domain/agents';
import type { ServerCall } from './gateway';

/**
 * Builds the agent calls (R5, R6, R7) and maps their answers (NFR1.2, NFR1.7).
 * The only builder of the `location` form value. Parsers throw on a shape they
 * cannot read; the gateway turns that into the "could not be read" failure.
 */
export interface Position {
  latitude: number;
  longitude: number;
}

type Obj = Record<string, unknown>;

function isObject(value: unknown): value is Obj {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Text of a string or number; anything else (null, missing, object) is empty.
 * HTML-encoded server text (`&amp;`) is decoded once, so names show as written.
 */
export function textOf(value: unknown): string {
  if (typeof value === 'string') {
    return decodeHtmlEntities(value).trim();
  }
  if (typeof value === 'number' && Number.isFinite(value)) {
    return String(value);
  }
  return '';
}

function joined(parts: unknown[], separator: string): string {
  return parts
    .map(textOf)
    .filter(part => part.length > 0)
    .join(separator);
}

function coordinate(value: unknown): number | null {
  const text = textOf(value);
  if (text.length === 0) {
    return null;
  }
  const parsed = Number(text);
  return Number.isFinite(parsed) ? parsed : null;
}

function statusOf(value: unknown): AgentStatus {
  const text = textOf(value).toUpperCase();
  if (text === 'A' || text === 'S') {
    return text;
  }
  return 'C';
}

/** A date text of 00000000 or 99999999 (or none) means no date. */
export function dateOrNull(value: unknown): string | null {
  const text = textOf(value);
  if (text.length === 0 || text === '00000000' || text === '99999999') {
    return null;
  }
  return text;
}

function list(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

// ---- R5 ----

/** The one place the `location` value is built: `<lat>::<lng>`. */
function locationValue(position: Position): string {
  return `${position.latitude}::${position.longitude}`;
}

export function buildLocationSearchCall(
  serverCode: ServerCode,
  position: Position,
  count: number,
  radius: number,
  signal?: AbortSignal,
  extra: Record<string, string> = {},
): ServerCall {
  return {
    serverCode,
    path: '/agentSearch/',
    action: 'locationSearch',
    form: {
      location: locationValue(position),
      num_agents: String(count),
      radius: String(radius),
      ...extra,
    },
    signal,
  };
}

// ---- R6 ----

export function buildNameSearchCall(
  serverCode: ServerCode,
  text: string,
  signal?: AbortSignal,
): ServerCall {
  return {
    serverCode,
    path: '/agentSearch/',
    action: 'nameSearch',
    form: {
      multi_field_search_value: text,
      multi_field_search_fields: 'agt_name::city',
      multi_field_search_sort_order: 'agent_status::agt_name',
      num_agents: '250',
    },
    signal,
  };
}

// ---- R7 ----

export function buildAgentAccessCall(
  serverCode: ServerCode,
  agentNumber: string,
  signal?: AbortSignal,
): ServerCall {
  return {
    serverCode,
    path: '/',
    action: 'agentAccess',
    form: { action: 'agentAccess', agent_number: agentNumber },
    signal,
  };
}

/** Maps the R5 and R6 answer to agent rows. */
export function parseAgentRows(body: unknown): AgentSummary[] {
  if (!isObject(body) || !Array.isArray(body.agents)) {
    throw new Error('unreadable');
  }
  return body.agents.filter(isObject).map(row => {
    const visitId = textOf(row.visit_id);
    const agent: AgentSummary = {
      agentNumber: textOf(row.agent_number),
      name: joined([row.agent_name1, row.agent_name2], ' '),
      address: joined([row.agent_address1, row.agent_address2], ' '),
      city: textOf(row.agent_city),
      state: textOf(row.agent_state),
      zip: joined([row.agent_zip1, row.agent_zip2], '-'),
      status: statusOf(row.agent_current_status),
      latitude: coordinate(row.lat),
      longitude: coordinate(row.long),
    };
    if (visitId.length > 0) {
      agent.visitId = visitId;
    }
    return agent;
  });
}

/** Maps the R7 answer of a number search to one result row, or none when no agent came back. */
export function parseAgentAccessRow(body: unknown): AgentSummary[] {
  if (!isObject(body)) {
    throw new Error('unreadable');
  }
  const agentNumber = textOf(body.AGENT_NUMBER);
  if (agentNumber.length === 0) {
    return [];
  }
  return [
    {
      agentNumber,
      name: textOf(body.AGENT_NAME1),
      address: joined([body.AGENT_PHY_ADDR1, body.AGENT_PHY_ADDR2], ' '),
      city: textOf(body.AGENT_PHY_CITY),
      state: textOf(body.AGENT_PHY_ST),
      zip: textOf(body.AGENT_PHY_ZIP1),
      status: statusOf(body.agent_current_status),
      latitude: coordinate(body.AGENT_PHY_LATITUDE),
      longitude: coordinate(body.AGENT_PHY_LONGITUDE),
    },
  ];
}

const DAYS: Array<[string, string]> = [
  ['sun', 'SUN'],
  ['mon', 'MON'],
  ['tues', 'TUES'],
  ['wed', 'WED'],
  ['thur', 'THUR'],
  ['fri', 'FRI'],
  ['sat', 'SAT'],
];

function textList(value: unknown): string[] {
  return list(value)
    .map(item => {
      if (isObject(item)) {
        return Object.values(item)
          .map(textOf)
          .filter(part => part.length > 0)
          .join(' ');
      }
      return textOf(item);
    })
    .filter(item => item.length > 0);
}

/** Maps the R7 answer to an agent record. Fields U6 does not show are dropped. */
export function parseAgentRecord(body: unknown): AgentRecord {
  if (!isObject(body)) {
    throw new Error('unreadable');
  }
  const agentNumber = textOf(body.AGENT_NUMBER);
  if (agentNumber.length === 0) {
    throw new Error('unreadable');
  }
  const hours: Record<string, string> = {};
  DAYS.forEach(([low, high]) => {
    hours[`${low}Open`] = textOf(body[`AGENT_${high}_OPEN_TIME`]);
    hours[`${low}Close`] = textOf(body[`AGENT_${high}_CLOSE_TIME`]);
  });
  const contacts: AgentContact[] = list(body.Contacts)
    .filter(isObject)
    .map(item => ({
      name: textOf(item.AGENT_CONTACT_NAME),
      title: textOf(item.AGENT_CONTACT_TITLE),
      email: textOf(item.AGENT_CONTACT_EMAIL),
    }));
  const notes: AgentNote[] = list(body.AGENT_NOTES)
    .filter(isObject)
    .map(item => ({
      subject: textOf(item.NOTES_SUBJECT),
      lines: textOf(item.NOTES_LINES),
      date: dateOrNull(item.NOTES_DATE),
      createUser: textOf(item.NOTES_CREATE_USER),
    }));
  const competitors: AgentCompetitor[] = list(body.AGENT_COMPETITORS)
    .filter(isObject)
    .map(item => ({
      company: textOf(item.COMPETITOR_COMPANY_NAME),
      state: textOf(item.COMPETITOR_STATE),
      id: textOf(item.COMPETITOR_ID),
      assigned: textOf(item.IS_AGENT_ASSIGNED).toUpperCase() === 'YES',
    }));
  const enabled = textOf(body.AGENT_CHECKIN_ENABLED).toUpperCase();
  return {
    agentNumber,
    name: textOf(body.AGENT_NAME1),
    status: statusOf(body.agent_current_status),
    statusCode: textOf(body.AGENT_STATUS),
    suspensionCode: textOf(body.AGENT_SUSP_CODE),
    suspensionReason: textOf(body.AGENT_SUSP_REASON),
    suspensionDate: dateOrNull(body.AGENT_SUSP_DATE),
    agentId: textOf(body.agent_id),
    email: textOf(body.AGENT_EMAIL_ADDR),
    phone: joined(
      [body.AGENT_PH_AREA, body.AGENT_PH_NBR1, body.AGENT_PH_NBR2],
      '-',
    ),
    fax: joined(
      [body.AGENT_FAX_AREA, body.AGENT_FAX_NBR1, body.AGENT_FAX_NBR2],
      '-',
    ),
    address1: textOf(body.AGENT_PHY_ADDR1),
    address2: textOf(body.AGENT_PHY_ADDR2),
    city: textOf(body.AGENT_PHY_CITY),
    state: textOf(body.AGENT_PHY_ST),
    zip: joined([body.AGENT_PHY_ZIP1, body.AGENT_PHY_ZIP2], '-'),
    county: textOf(body.AGENT_PHY_COUNTY),
    latitude: coordinate(body.AGENT_PHY_LATITUDE),
    longitude: coordinate(body.AGENT_PHY_LONGITUDE),
    marketingRep: textOf(body.marketing_rep) || textOf(body.AGENT_MKT_REP),
    marketingRepFullName: textOf(body.marketing_rep_full_name),
    marketingRepEmail: textOf(body.marketing_rep_email),
    marketingGrade: textOf(body.AGENT_MKTG_GRADE),
    underwritingGrade: textOf(body.AGENT_UW_GRADE),
    premiumVolume: textOf(body.AGENT_PREM_VOLUME),
    comparativeRater: textOf(body.AGENT_COMPARATIVE_RATER),
    notifyMethod: textOf(body.AGENT_NOTIFY_METHOD),
    contractDate: dateOrNull(body.AGENT_CONTRACT_DATE),
    contractVersion: textOf(body.AGENT_CONTRACT_VERSION_NUM),
    eAndO: textOf(body.AGENT_E_AND_O),
    eAndOLimit: textOf(body.AGENT_E_AND_O_LIM),
    hours,
    checkInEnabled: enabled === 'Y' || enabled === 'YES' || enabled === 'TRUE',
    totalCheckIns: textOf(body.callplan_total_checkins),
    totalCheckInsByCurrentRep: textOf(
      body.callplan_total_checkins_by_current_rep,
    ),
    lastVisitDate: dateOrNull(body.callplan_last_visit_date),
    lastVisitByRepDate: dateOrNull(body.callplan_last_visit_by_rep_date),
    contacts,
    notes,
    marketingAdviceNotes: textList(body.AGENT_MARKETING_ADVICE_NOTES),
    competitors,
    officers: textList(body.Officers),
    recentPolicies: textList(body.RECENT_POLICIES),
  };
}
