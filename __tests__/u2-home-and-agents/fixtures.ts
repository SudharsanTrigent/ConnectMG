/**
 * Mock answers for R4 to R8 (normal, empty, failing). All data is invented and
 * every name starts with TEST. Nothing here is copied from a real server.
 */
import {
  MOCK_AGENT_RECORD,
  MOCK_AGENT_ROWS,
  MOCK_REP_ROW,
} from '../../src/data/mockTransport';
import type {
  Transport,
  TransportRequest,
  TransportResponse,
} from '../../src/data/transport';

export { MOCK_AGENT_RECORD, MOCK_AGENT_ROWS, MOCK_REP_ROW };

export const TEST_USERNAME = 'Test.Rep';

// R4 visit stats
export const R4_NORMAL = { visits_completed: 12 };
export const R4_TEXT = { visits_completed: '21' };
export const R4_UNREADABLE = { visits_completed: 'many' };
export const R4_FAILING: TransportResponse = {
  status: 500,
  body: { message: 'AppException: TEST visit stats are down (Code: 500)' },
};

// R5 and R6 agent searches
export const R56_NORMAL = { agents: MOCK_AGENT_ROWS };
export const R56_EMPTY = { agents: [] };
export const R56_FAILING: TransportResponse = {
  status: 500,
  body: { message: 'TEST search is down' },
};

// R7 agent access
export const R7_NORMAL = MOCK_AGENT_RECORD;
export const R7_EMPTY = {};
export const R7_FAILING: TransportResponse = {
  status: 500,
  body: { message: 'TEST agent access is down' },
};

// R8 reports
export const R8_NORMAL = { success: [MOCK_REP_ROW] };
export const R8_EMPTY = { success: [] };
export const R8_FAILING: TransportResponse = {
  status: 500,
  body: { message: 'TEST reports are down' },
};

export function agentRow(
  number: string,
  overrides: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    ...MOCK_AGENT_ROWS[0],
    agent_number: number,
    agent_name1: `TEST Agency ${number}`,
    ...overrides,
  };
}

/** A transport that answers by call key and records every request it saw. */
export function scriptedTransport(
  answers: Record<string, TransportResponse | unknown>,
): { transport: Transport; requests: TransportRequest[] } {
  const requests: TransportRequest[] = [];
  const transport: Transport = async request => {
    requests.push(request);
    const answer = answers[request.key];
    if (
      typeof answer === 'object' &&
      answer !== null &&
      'status' in answer &&
      'body' in answer
    ) {
      return answer as TransportResponse;
    }
    return { status: 200, body: answer ?? {} };
  };
  return { transport, requests };
}
