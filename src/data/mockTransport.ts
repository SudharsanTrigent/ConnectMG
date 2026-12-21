import { addDays, parseIso, toCompact, toIso } from '../domain/weeks';
import type {
  Transport,
  TransportRequest,
  TransportResponse,
} from './transport';

/** In the mock, a login with this password is answered as wrong. Made-up value. */
export const MOCK_REJECTED_PASSWORD = 'mock-wrong-password';

const MOCK_USER = {
  full_name: 'Mock Rep',
  email: 'mock.rep@example.invalid',
  current_checked_in_agent: '',
  current_checked_in_visit_id: '',
  last_checked_out_agent: '',
  security_tags: {},
};

/** Invented agents for the mock location and name searches (NFR1.11). */
export const MOCK_AGENT_ROWS = [
  {
    visit_id: '',
    agent_number: '900001',
    agent_current_status: 'A',
    agent_name1: 'TEST Agency One',
    agent_name2: '',
    agent_address1: '1 Test Street',
    agent_address2: '',
    agent_city: 'Testville',
    agent_state: 'TX',
    agent_zip1: '00001',
    agent_zip2: '',
    lat: '10.5',
    long: '20.5',
  },
  {
    visit_id: '',
    agent_number: '900002',
    agent_current_status: 'S',
    agent_name1: 'TEST Agency Two',
    agent_name2: '',
    agent_address1: '2 Test Street',
    agent_address2: '',
    agent_city: 'Testville',
    agent_state: 'TX',
    agent_zip1: '00001',
    agent_zip2: '',
    lat: '10.6',
    long: '20.6',
  },
];

/** An invented reports row for the mock rep statistics (NFR1.11). */
export const MOCK_REP_ROW = {
  AgencyCount: '12',
  OfficeCount: '15',
  WP_YTD: 100200,
  WP_YTD_DELTA_D: 2000,
  WP_MTD: 8000,
  WP_MTD_DELTA_D: 400,
  WP_ITD: 900000,
  WP_ITD_DELTA_D: 9000,
  PIF_MTD: 340,
  PIF_MTD_DELTA_D: 10,
  NBC_MTD: 20,
  NBC_MTD_DELTA_D: 1,
  NBC_YTD: 210,
  NBC_YTD_DELTA_D: 4,
  NBC_ITD: 1900,
  NBC_ITD_DELTA_D: 30,
  IL_MTD: 40,
  EP_MTD: 100,
  IL_YTD: 600,
  EP_YTD: 1000,
  IL_ITD: 5000,
  EP_ITD: 8000,
  RQC_MTD: 30,
  RQC_MTD_DELTA_D: -2,
  RQC_YTD: 300,
  RQC_YTD_DELTA_D: 6,
  RQC_ITD: 2800,
  RQC_ITD_DELTA_D: 20,
};

/** An invented agent record for the mock agent access answer (NFR1.11). */
export const MOCK_AGENT_RECORD = {
  AGENT_NUMBER: '900001',
  AGENT_NAME1: 'TEST Agency One',
  agent_current_status: 'A',
  AGENT_PHY_ADDR1: '1 Test Street',
  AGENT_PHY_CITY: 'Testville',
  AGENT_PHY_ST: 'TX',
  AGENT_PHY_ZIP1: '00001',
  AGENT_PHY_LATITUDE: '10.5',
  AGENT_PHY_LONGITUDE: '20.5',
};

/** A username that makes the mock call plan and updateVisits answer with a failure. */
export const MOCK_FAILING_USER = 'mock-fail';
/** A username that makes the mock call plan answer with the empty plan. */
export const MOCK_EMPTY_USER = 'mock-empty';
/** A username whose updateVisits call is never answered (the timeout test). */
export const MOCK_HELD_USER = 'mock-hold';

function planKey(iso: string): string {
  const [year, month, day] = iso.split('-');
  return `${month}/${day}/${year}`;
}

function planRow(visitId: string, agent: (typeof MOCK_AGENT_ROWS)[number]) {
  return {
    VisitId: visitId,
    AgentNumber: agent.agent_number,
    AgentName: agent.agent_name1,
    AgentAddress: agent.agent_address1,
    AgentCity: agent.agent_city,
    AgentState: agent.agent_state,
    AgentZIP: agent.agent_zip1,
    AgentCurrentStatus: agent.agent_current_status,
    AgentStatus: agent.agent_current_status,
    AgentSuspCode: '',
    AgentMktRep: 'mock.rep',
    AgentLatitude: agent.lat,
    AgentLongitude: agent.long,
    MonOpen: '08:00',
    MonClose: '17:00',
  };
}

/**
 * The mock call plan: the first three weeks of the asked range hold a visit on
 * Monday and one on Wednesday. A range of one week holds the same two.
 */
function callPlanAnswer(request: TransportRequest): TransportResponse {
  const user = (request.form.username ?? '').toLowerCase();
  if (user === MOCK_FAILING_USER) {
    return {
      status: 500,
      body: { message: 'AppException: TEST call plan is down (Code: 500)' },
    };
  }
  const compact = /^(\d{4})(\d{2})(\d{2})$/;
  const from = compact.exec(request.form.start_date ?? '');
  const to = compact.exec(request.form.end_date ?? '');
  if (user === MOCK_EMPTY_USER || !from || !to) {
    return { status: 200, body: [] };
  }
  const start = parseIso(`${from[1]}-${from[2]}-${from[3]}`);
  const end = parseIso(`${to[1]}-${to[2]}-${to[3]}`);
  if (!start || !end) {
    return { status: 200, body: [] };
  }
  const body: Record<string, unknown[]> = {};
  const [one, two] = MOCK_AGENT_ROWS;
  let count = 0;
  for (let day = start; day <= end && count < 120; day = addDays(day, 1)) {
    count += 1;
    const weekday = (day.getDay() + 6) % 7;
    const week = Math.floor((count - 1 + ((start.getDay() + 6) % 7)) / 7);
    if (week < 3 && (weekday === 0 || weekday === 2)) {
      const iso = toIso(day);
      body[planKey(iso)] = [
        planRow(`7${toCompact(day)}`, weekday === 0 ? one : two),
      ];
    }
  }
  return { status: 200, body };
}

function updateVisitsAnswer(request: TransportRequest): TransportResponse {
  if ((request.form.username ?? '').toLowerCase() === MOCK_FAILING_USER) {
    return {
      status: 500,
      body: { message: 'AppException: TEST update is down (Code: 500)' },
    };
  }
  return { status: 200, body: {} };
}
function answer(request: TransportRequest): TransportResponse {
  switch (request.key) {
    case 'login':
    case 'reloginStatus':
      if (request.form.password === MOCK_REJECTED_PASSWORD) {
        return {
          status: 400,
          body: {
            message:
              'Failed to perform POST Form request: AppException: INVALID - Password is incorrect. (Code: 400)',
          },
        };
      }
      return { status: 200, body: MOCK_USER };
    case 'getCallPlan':
      return callPlanAnswer(request);
    case 'updateVisits':
      return updateVisitsAnswer(request);
    case 'visitStats':
      return { status: 200, body: { visits_completed: 7 } };
    case 'locationSearch':
    case 'nameSearch':
      return { status: 200, body: { agents: MOCK_AGENT_ROWS } };
    case 'agentAccess':
      return { status: 200, body: MOCK_AGENT_RECORD };
    case 'mobile_mktg_rep':
      return { status: 200, body: { success: [MOCK_REP_ROW] } };
    case 'mobile_mktg_store':
    case 'mobile_mktg_prefix':
      return { status: 200, body: { success: [] } };
    default:
      // Allowed writes and anything else: an empty, successful answer.
      return { status: 200, body: {} };
  }
}

/** Answers every call from memory. No network is touched. */
export const mockTransport: Transport = request =>
  request.key === 'updateVisits' &&
  (request.form.username ?? '').toLowerCase() === MOCK_HELD_USER
    ? new Promise<TransportResponse>(() => undefined)
    : Promise.resolve(answer(request));
