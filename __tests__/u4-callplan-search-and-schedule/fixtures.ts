/**
 * Mock answers for R3 (getCallPlan), R5 (location search) and Google
 * geocoding. All data is invented and every name starts with TEST. Nothing
 * here is copied from a real server.
 */
import type { TransportResponse } from '../../src/data/transport';
import type { AgentSummary } from '../../src/domain/agents';
import type { PlannedVisit } from '../../src/domain/callPlan';
import { dayOfDate } from '../../src/domain/weeks';

export const TEST_USERNAME = 'Test.Rep';

/** The tablet clock of the tests: Wednesday 16 December 2026, nine in the morning. */
export const NOW = new Date(2026, 11, 16, 9, 0, 0);

export function visitRow(
  visitId: string,
  agentNumber: string,
  overrides: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    VisitId: visitId,
    AgentNumber: agentNumber,
    AgentName: `TEST Agency ${agentNumber}`,
    AgentAddress: '1 Test Street',
    AgentCity: 'Testville',
    AgentState: 'TX',
    AgentZIP: '00001',
    AgentCurrentStatus: 'A',
    AgentStatus: 'A',
    AgentSuspCode: '',
    AgentMktRep: 'test.rep',
    AgentLatitude: '10.5',
    AgentLongitude: '20.5',
    SunOpen: '',
    SunClose: '',
    MonOpen: '08:00',
    MonClose: '17:00',
    ...overrides,
  };
}

/** `MM/dd/yyyy` key of a `YYYY-MM-DD` date. */
export const dayKey = (iso: string): string => {
  const [y, m, d] = iso.split('-');
  return `${m}/${d}/${y}`;
};

/** A getCallPlan answer from a list of [date, visit row] pairs. */
export function planBody(
  entries: [string, Record<string, unknown>][],
): Record<string, unknown[]> {
  const body: Record<string, unknown[]> = {};
  entries.forEach(([date, row]) => {
    const key = dayKey(date);
    body[key] = [...(body[key] ?? []), row];
  });
  return body;
}

/** Three weeks of visits: Dec 14 (Mon, Wed), Dec 21 (Tue), Jan 4 (Fri). */
export const R3_THREE_WEEKS = planBody([
  ['2026-12-14', visitRow('7001', '900101')],
  ['2026-12-16', visitRow('7002', '900102', { AgentCurrentStatus: 'S' })],
  ['2026-12-22', visitRow('7003', '900103')],
  ['2027-01-08', visitRow('7004', '900104')],
]);

/** One week of visits: Dec 14 (Mon) and Dec 16 (Wed, which is today). */
export const R3_ONE_WEEK = planBody([
  ['2026-12-14', visitRow('7001', '900101')],
  ['2026-12-16', visitRow('7002', '900102')],
]);

export const R3_EMPTY: unknown[] = [];

export const R3_FAILING: TransportResponse = {
  status: 500,
  body: { message: 'AppException: TEST call plan is down (Code: 500)' },
};

/** The week of the past: Dec 7 to Dec 11. */
export const R3_PAST_WEEK = planBody([
  ['2026-12-08', visitRow('6001', '900201')],
]);

/** One R5 row. Names are invented; the markup-like ones test safe handling. */
export function agentRow(
  number: string,
  overrides: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    visit_id: '',
    agent_number: number,
    agent_current_status: 'A',
    agent_name1: `TEST Agency ${number}`,
    agent_name2: '',
    agent_address1: `${number} Test Street`,
    agent_address2: '',
    agent_city: 'Testville',
    agent_state: 'TX',
    agent_zip1: '00001',
    agent_zip2: '',
    lat: '10.5',
    long: '20.5',
    ...overrides,
  };
}

/**
 * Up to 200 invented agents. Every 10th has no coordinates; the first rows have
 * names with a quote, a backslash, a script end tag and markup.
 */
export function agentRows(count: number): Record<string, unknown>[] {
  const nasty = [
    'TEST O"Brien \\ Co',
    'TEST </script><b>Bold</b>',
    "TEST 'Quote' & <i>Italic</i>",
  ];
  return Array.from({ length: count }, (_, i) => {
    const number = String(910000 + i);
    const overrides: Record<string, unknown> = {
      lat: String(10 + i * 0.001),
      long: String(20 + i * 0.001),
    };
    if (i < nasty.length) {
      overrides.agent_name1 = nasty[i];
    }
    if (i % 10 === 5) {
      overrides.lat = '';
      overrides.long = '';
    }
    if (i % 7 === 3) {
      overrides.agent_current_status = 'S';
    }
    if (i % 11 === 4) {
      overrides.agent_current_status = 'C';
    }
    return agentRow(number, overrides);
  });
}

export const R5_NORMAL = { agents: agentRows(30) };
export const R5_FULL = { agents: agentRows(200) };
export const R5_EMPTY = { agents: [] };
export const R5_FAILING: TransportResponse = {
  status: 500,
  body: { message: 'TEST search is down' },
};

// Google geocoding
export const GEO_OK = {
  status: 'OK',
  results: [
    {
      formatted_address: '1 TEST Plaza, Testville, TX 00001, USA',
      geometry: { location: { lat: 31.5, lng: -97.25 } },
    },
  ],
};
export const GEO_ZERO = { status: 'ZERO_RESULTS', results: [] };
export const GEO_OK_EMPTY = { status: 'OK', results: [] };
export const GEO_DENIED = {
  status: 'REQUEST_DENIED',
  results: [],
  error_message: 'TEST denied',
};

/** An agent as the search hook would hand it to the scheduler. */
export function summary(
  number: string,
  overrides: Partial<AgentSummary> = {},
): AgentSummary {
  return {
    agentNumber: number,
    name: `TEST Agency ${number}`,
    address: `${number} Test Street`,
    city: 'Testville',
    state: 'TX',
    zip: '00001',
    status: 'A',
    latitude: 10.5,
    longitude: 20.5,
    ...overrides,
  };
}

/** A planned visit for tests that need one without a server answer. */
export function plannedVisit(
  visitId: string,
  agentNumber: string,
  date: string,
  overrides: Partial<PlannedVisit> = {},
): PlannedVisit {
  return {
    visitId,
    date,
    day: dayOfDate(date) ?? 'MON',
    agentNumber,
    agentName: `TEST Agency ${agentNumber}`,
    address: '1 Test Street',
    city: 'Testville',
    state: 'TX',
    zip: '00001',
    status: 'A',
    suspensionCode: '',
    marketingRep: 'test.rep',
    latitude: 10.5,
    longitude: 20.5,
    hours: [],
    ...overrides,
  };
}
