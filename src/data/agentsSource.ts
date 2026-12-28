import { decodeHtmlEntities } from '../core/htmlText';
import type { ServerCode } from '../core/result';
import type {
  AgentChange,
  AgentCompetitor,
  AgentContact,
  AgentNote,
  AgentRecord,
  AgentStatus,
  AgentSummary,
} from '../domain/agents';
import { WEEKDAYS } from '../domain/agents';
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

// ---- W5 to W10 ----

/**
 * "h:mm AM" to the server's HHMM x 10000 text (9:30 AM is 9300000). An empty or
 * unreadable time is `0`, the value that closes the day (functional-spec AgentChange).
 */
export function toServerTime(time: string): string {
  const match = /^\s*(\d{1,2}):(\d{2})\s*(AM|PM)\s*$/i.exec(time);
  if (!match) {
    return '0';
  }
  let hour = Number(match[1]);
  const minute = Number(match[2]);
  const pm = match[3].toUpperCase() === 'PM';
  if (pm && hour !== 12) {
    hour += 12;
  } else if (!pm && hour === 12) {
    hour = 0;
  }
  return String((hour * 100 + minute) * 10000);
}

/** The agent number form value of an edit: digits only, padded with zeros to 12. */
function premiumText(digits: string): string {
  const only = digits.replace(/[^0-9]/g, '');
  return (only.length === 0 ? '0' : only).padStart(12, '0');
}

/**
 * C5 `update` form builder (contract C5, calls W5 to W10, NFR1.1). The
 * only builder of `action=agentUpdate`. Only the fields present in the change
 * go into the form. The edit guard runs before this is called; the gateway
 * blocks the call again in every non-release build.
 */
export function buildAgentUpdateCall(
  serverCode: ServerCode,
  agentNumber: string,
  change: AgentChange,
): ServerCall {
  const form: Record<string, string> = {
    action: 'agentUpdate',
    agent_number: agentNumber,
  };
  if (change.note) {
    form.new_contact = JSON.stringify({
      NOTES_AUTHOR: change.note.author,
      NOTES_SUBJECT: change.note.subject,
      NOTES_LINES: change.note.lines,
    });
  }
  if (change.comparativeRater !== undefined) {
    form.agent_comparative_rater = change.comparativeRater;
  }
  if (change.competitors) {
    form.competitors =
      change.competitors.length > 0 ? change.competitors.join(',') : '0';
  }
  if (change.contactSlot) {
    const { slot, name, title, email } = change.contactSlot;
    form[`agent_contact_name${slot}`] = name;
    form[`agent_contact_title${slot}`] = title;
    form[`agent_contact_email${slot}`] = email;
  }
  if (change.email !== undefined) {
    form.agent_email_addr = change.email.trim();
  }
  if (change.phoneArea !== undefined) {
    form.agent_ph_area = change.phoneArea;
  }
  if (change.phoneNumber1 !== undefined) {
    form.agent_ph_nbr1 = change.phoneNumber1;
  }
  if (change.phoneNumber2 !== undefined) {
    form.agent_ph_nbr2 = change.phoneNumber2;
  }
  if (change.premiumVolume !== undefined) {
    form.agent_prem_volume = premiumText(change.premiumVolume);
  }
  const setDay = (day: string, open: string, close: string): void => {
    form[`agent_${day}_open_time`] = toServerTime(open);
    form[`agent_${day}_close_time`] = toServerTime(close);
  };
  const monFri = change.hours?.['Mon-Fri'];
  if (monFri) {
    WEEKDAYS.forEach(day => setDay(day, monFri.open, monFri.close));
  }
  const sat = change.hours?.Sat;
  if (sat) {
    setDay('sat', sat.open, sat.close);
  }
  const sun = change.hours?.Sun;
  if (sun) {
    setDay('sun', sun.open, sun.close);
  }
  return { serverCode, path: '/', action: 'agentUpdate', form };
}

/** Reads the answer of an edit call: any object is a success. Anything else is unreadable. */
export function parseUpdateAnswer(body: unknown): true {
  if (!isObject(body)) {
    throw new Error('unreadable');
  }
  return true;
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

/**
 * The note's date text: `NOTES_DATE` when it holds one, otherwise the create
 * date and create time joined (YYYYMMDD then HHMMSS), as the Flutter app reads
 * them. The Summary mapper shows the time when the text carries one.
 */
function noteStamp(item: Obj): string | null {
  const direct = dateOrNull(item.NOTES_DATE);
  if (direct !== null) {
    return direct;
  }
  const created = dateOrNull(item.NOTES_CREATE_DATE);
  if (created === null) {
    return null;
  }
  return `${created}${textOf(item.NOTES_CREATE_TIME)}`;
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
  // The slot is the list position plus one, set before any entry is skipped,
  // so a gap never shifts a slot (functional-spec Data Shapes, added by U6).
  // An entry with no name, title or email is kept: it is a free slot.
  const contacts: AgentContact[] = [];
  list(body.Contacts).forEach((item, index) => {
    if (isObject(item)) {
      contacts.push({
        slot: index + 1,
        name: textOf(item.AGENT_CONTACT_NAME),
        title: textOf(item.AGENT_CONTACT_TITLE),
        email: textOf(item.AGENT_CONTACT_EMAIL),
      });
    }
  });
  const notes: AgentNote[] = list(body.AGENT_NOTES)
    .filter(isObject)
    .map(item => ({
      subject: textOf(item.NOTES_SUBJECT),
      lines: textOf(item.NOTES_LINES),
      date: noteStamp(item),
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
    agencyCode: textOf(body.AGENT_AGENCY_CODE),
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
