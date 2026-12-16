import { createGateway } from '../../src/data/gateway';
import { createRecentStore } from '../../src/data/recentStore';
import { createAgentDirectory } from '../../src/domain/agentDirectory';
import { createMetricsProvider } from '../../src/domain/metricsProvider';
import { createSession } from '../../src/domain/session';
import type { Session } from '../../src/domain/session';
import {
  R4_NORMAL,
  R56_NORMAL,
  R7_NORMAL,
  R8_NORMAL,
  TEST_USERNAME,
  scriptedTransport,
} from './fixtures';

/** A session signed in as the invented test rep, over the mock login answer. */
export async function signedInSession(): Promise<Session> {
  const session = createSession();
  const signedIn = await session.signIn(TEST_USERNAME, 'test-password-1');
  if (!signedIn.ok) {
    throw new Error('test sign-in failed');
  }
  return session;
}

export const NORMAL_ANSWERS = {
  visitStats: R4_NORMAL,
  locationSearch: R56_NORMAL,
  nameSearch: R56_NORMAL,
  agentAccess: R7_NORMAL,
  mobile_mktg_rep: R8_NORMAL,
};

/** A gateway in a development build whose real transport is scripted. */
export function scriptedGateway(
  answers: Record<string, unknown> = NORMAL_ANSWERS,
) {
  const scripted = scriptedTransport(answers);
  return {
    gateway: createGateway({
      buildKind: () => 'development',
      httpTransport: scripted.transport,
    }),
    requests: scripted.requests,
  };
}

export async function directoryWith(
  answers: Record<string, unknown> = NORMAL_ANSWERS,
) {
  const session = await signedInSession();
  const { gateway, requests } = scriptedGateway(answers);
  const recent = createRecentStore();
  const directory = createAgentDirectory({ gateway, session, recent });
  return { session, directory, requests, recent };
}

export async function metricsWith(
  answers: Record<string, unknown> = NORMAL_ANSWERS,
  now: Date = new Date(2026, 11, 16),
) {
  const session = await signedInSession();
  const { gateway, requests } = scriptedGateway(answers);
  const metrics = createMetricsProvider({ gateway, session, now: () => now });
  return { session, metrics, requests };
}
