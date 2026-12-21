import { createGateway } from '../../src/data/gateway';
import type { ServerGateway } from '../../src/data/gateway';
import type {
  Transport,
  TransportRequest,
  TransportResponse,
} from '../../src/data/transport';
import { createSession } from '../../src/domain/session';
import type { Session } from '../../src/domain/session';
import { TEST_USERNAME } from './fixtures';

/** A session signed in as the invented test rep, over the mock login answer. */
export async function signedInSession(): Promise<Session> {
  const session = createSession();
  const signedIn = await session.signIn(TEST_USERNAME, 'test-password-1');
  if (!signedIn.ok) {
    throw new Error('test sign-in failed');
  }
  return session;
}

export type Decide = (
  request: TransportRequest,
) => TransportResponse | unknown | Promise<TransportResponse | unknown>;

function asResponse(answer: unknown): TransportResponse {
  if (
    typeof answer === 'object' &&
    answer !== null &&
    'status' in answer &&
    'body' in answer
  ) {
    return answer as TransportResponse;
  }
  return { status: 200, body: answer };
}

/** A gateway of the given build kind whose transport is decided by the test. */
export function gatewayOf(
  kind: 'development' | 'release',
  decide: Decide,
): { gateway: ServerGateway; requests: TransportRequest[] } {
  const requests: TransportRequest[] = [];
  const transport: Transport = async request => {
    requests.push(request);
    return asResponse(await decide(request));
  };
  return {
    gateway: createGateway({ buildKind: () => kind, httpTransport: transport }),
    requests,
  };
}

/** Answers by call key; an unlisted key is answered with an empty object. */
export function byKey(answers: Record<string, unknown>): Decide {
  return request => answers[request.key] ?? {};
}

/** A transport that holds each call until the test releases it. */
export function heldGateway(kind: 'development' | 'release' = 'release'): {
  gateway: ServerGateway;
  pending: {
    request: TransportRequest;
    release: (answer: unknown) => void;
  }[];
} {
  const pending: {
    request: TransportRequest;
    release: (answer: unknown) => void;
  }[] = [];
  const transport: Transport = request =>
    new Promise<TransportResponse>(resolve => {
      pending.push({
        request,
        release: answer => resolve(asResponse(answer)),
      });
    });
  return {
    gateway: createGateway({ buildKind: () => kind, httpTransport: transport }),
    pending,
  };
}

/** Lets queued promise work run. */
export async function settle(times = 5): Promise<void> {
  for (let i = 0; i < times; i += 1) {
    await Promise.resolve();
  }
}

/** Lets timers of the immediate kind and pending promises run. */
export function tick(): Promise<void> {
  return new Promise<void>(resolve => setImmediate(() => resolve()));
}
