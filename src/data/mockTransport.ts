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
      return { status: 200, body: [] };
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
  Promise.resolve(answer(request));
