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
      return { status: 200, body: { visits_completed: 0 } };
    case 'locationSearch':
    case 'nameSearch':
      return { status: 200, body: { agents: [] } };
    case 'agentAccess':
      return { status: 200, body: {} };
    case 'mobile_mktg_rep':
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
