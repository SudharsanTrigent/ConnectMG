import { toBase64 } from '../../../src/core/base64';
import {
  ALLOWED_READS,
  ALLOWED_WRITES,
  cleanServerMessage,
  createGateway,
  gateway,
} from '../../../src/data/gateway';
import type { ServerCall } from '../../../src/data/gateway';
import { MOCK_REJECTED_PASSWORD } from '../../../src/data/mockTransport';
import type { Transport } from '../../../src/data/transport';
import type { BuildKind } from '../../../src/config/config';
import {
  ALL_FAKE_SECRETS,
  FAKE_LOGIN_BODY,
  FAKE_PASSWORD,
  FAKE_SETTINGS,
  FAKE_USERNAME,
} from '../fixtures';
import { configMock } from '../mocks/config';

function call(action: string, extra: Partial<ServerCall> = {}): ServerCall {
  return {
    serverCode: 'TX',
    path: '/callPlan/',
    action,
    form: { username: 'someone' },
    ...extra,
  };
}

function makeGateway(kind: BuildKind, http: Transport, mock?: Transport) {
  return createGateway({
    buildKind: () => kind,
    httpTransport: http,
    ...(mock ? { mockTransport: mock } : {}),
  });
}

const okTransport = (): jest.Mock =>
  jest.fn(async () => ({ status: 200, body: { done: true } }));

const parseAny = (body: unknown): unknown => body;

describe('gateway write guard', () => {
  it.each(ALLOWED_READS)('classifies %s as a read', key => {
    expect(gateway.classify(call(key))).toBe('read');
  });

  it.each(ALLOWED_WRITES)('classifies %s as an allowed write', key => {
    expect(gateway.classify(call(key))).toBe('write');
  });

  it('classifies a reports table call by its table value', () => {
    const reports = {
      serverCode: 'TX' as const,
      path: '/reports/',
      table: 'mobile_mktg_rep',
      form: {},
    };
    expect(gateway.classify(reports)).toBe('read');
  });

  it.each(['createCallPlan', 'updateVisits'])(
    'lets the write %s through the guard to the transport in a development build',
    async key => {
      const http = okTransport();
      const result = await makeGateway('development', http).send(
        call(key),
        parseAny,
      );
      expect(result).toEqual({ ok: true, value: { done: true } });
      expect(http).toHaveBeenCalledTimes(1);
    },
  );

  it.each(['createCallPlan', 'updateVisits'])(
    'lists %s as an allowed write',
    key => {
      expect(ALLOWED_WRITES).toContain(key);
    },
  );

  it.each(['agentUpdate', 'sendSms'])(
    'blocks the unlisted write %s in a development build without reaching a server',
    async key => {
      const http = okTransport();
      const result = await makeGateway('development', http).send(
        call(key),
        parseAny,
      );
      expect(result).toEqual({
        ok: false,
        failure: { kind: 'blockedByGuard', actionKey: key },
      });
      expect(http).not.toHaveBeenCalled();
    },
  );

  it('blocks an unknown or missing action value (fails closed)', async () => {
    const http = okTransport();
    const guarded = makeGateway('development', http);
    const unknown = await guarded.send(call('somethingNew'), parseAny);
    const missing = await guarded.send(
      { serverCode: 'TX', path: '/x/', form: {} },
      parseAny,
    );
    expect(unknown.ok).toBe(false);
    expect(missing).toEqual({
      ok: false,
      failure: { kind: 'blockedByGuard', actionKey: 'unknown' },
    });
    expect(guarded.classify({ serverCode: 'TX', path: '/x/', form: {} })).toBe(
      'write',
    );
    expect(http).not.toHaveBeenCalled();
  });

  it('blocks a call whose form action or table differs from the declared one', async () => {
    const http = okTransport();
    const guarded = makeGateway('development', http);
    const action = await guarded.send(
      call('getCallPlan', { form: { action: 'createCallPlan' } }),
      parseAny,
    );
    const table = await guarded.send(
      {
        serverCode: 'TX',
        path: '/reports/',
        table: 'mobile_mktg_rep',
        form: { table: 'mobile_mktg_other' },
      },
      parseAny,
    );
    expect(action).toEqual({
      ok: false,
      failure: { kind: 'blockedByGuard', actionKey: 'getCallPlan' },
    });
    expect(table.ok).toBe(false);
    expect(http).not.toHaveBeenCalled();
  });
  it('lets a call through when the form action matches the declared one', async () => {
    const http = okTransport();
    const result = await makeGateway('development', http).send(
      call('getCallPlan', { form: { action: 'getCallPlan' } }),
      parseAny,
    );
    expect(result.ok).toBe(true);
    expect(http).toHaveBeenCalledTimes(1);
  });
  it.each([...ALLOWED_READS, ...ALLOWED_WRITES])(
    'lets %s reach the selected server in a development build',
    async key => {
      const http = okTransport();
      const result = await makeGateway('development', http).send(
        call(key, { serverCode: 'FL' }),
        parseAny,
      );
      expect(result.ok).toBe(true);
      expect(http).toHaveBeenCalledTimes(1);
      const request = http.mock.calls[0][0];
      expect(request.url).toBe(`${FAKE_SETTINGS.FL_BASE_URL}/callPlan/`);
      expect(request.headers.Authorization).toBe(
        `Basic ${toBase64(
          `${FAKE_SETTINGS.FL_API_LOGIN}:${FAKE_SETTINGS.FL_API_SECRET}`,
        )}`,
      );
    },
  );

  it('answers every call from the mock in the test run, including allowed writes', async () => {
    const http = okTransport();
    const mock = jest.fn(async () => ({ status: 200, body: { mocked: true } }));
    const testGateway = makeGateway('test', http, mock);
    const write = await testGateway.send(call('checkIn'), parseAny);
    const read = await testGateway.send(call('getCallPlan'), parseAny);
    expect(write).toEqual({ ok: true, value: { mocked: true } });
    expect(read.ok).toBe(true);
    expect(mock).toHaveBeenCalledTimes(2);
    expect(http).not.toHaveBeenCalled();
  });

  it('allows every call in a release build', async () => {
    const http = okTransport();
    const result = await makeGateway('release', http).send(
      call('createCallPlan'),
      parseAny,
    );
    expect(result.ok).toBe(true);
    expect(http).toHaveBeenCalledTimes(1);
  });

  it('returns a config failure naming the missing setting', async () => {
    delete configMock.FL_API_LOGIN;
    const result = await makeGateway('release', okTransport()).send(
      call('getCallPlan'),
      parseAny,
    );
    expect(result).toEqual({
      ok: false,
      failure: { kind: 'config', missing: ['FL_API_LOGIN'] },
    });
  });
});

describe('gateway failures', () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  it('times out after 30 seconds when the transport never answers', async () => {
    jest.useFakeTimers();
    const never: Transport = () => new Promise(() => {});
    const pending = makeGateway('release', never).send(
      call('getCallPlan'),
      parseAny,
    );
    await jest.advanceTimersByTimeAsync(29999);
    let settled = false;
    pending.then(() => {
      settled = true;
    });
    await Promise.resolve();
    expect(settled).toBe(false);
    await jest.advanceTimersByTimeAsync(1);
    expect(await pending).toEqual({ ok: false, failure: { kind: 'network' } });
  });

  it('passes the 30-second timeout to the transport', async () => {
    const http = okTransport();
    await makeGateway('release', http).send(call('getCallPlan'), parseAny);
    expect(http.mock.calls[0][0].timeoutMs).toBe(30000);
  });

  it('turns a lost connection into a network failure and never rethrows the error', async () => {
    const lost: Transport = () =>
      Promise.reject(
        new Error(`connect failed with Authorization: Basic ${FAKE_PASSWORD}`),
      );
    const result = await makeGateway('release', lost).send(
      call('getCallPlan'),
      parseAny,
    );
    expect(result).toEqual({ ok: false, failure: { kind: 'network' } });
    expect(JSON.stringify(result)).not.toContain(FAKE_PASSWORD);
  });

  it('turns error statuses into server failures with the server message', async () => {
    const answer = (status: number, body: unknown): Transport =>
      jest.fn(async () => ({ status, body }));
    const client = await makeGateway(
      'release',
      answer(404, { message: 'AppException: Agent not found (Code: 404)' }),
    ).send(call('agentAccess'), parseAny);
    const plain = await makeGateway('release', answer(503, null)).send(
      call('agentAccess'),
      parseAny,
    );
    const textual = await makeGateway(
      'release',
      answer(400, 'INVALID - Bad input'),
    ).send(call('agentAccess'), parseAny);
    expect(client).toEqual({
      ok: false,
      failure: { kind: 'server', status: 404, message: 'Agent not found' },
    });
    expect(plain).toEqual({
      ok: false,
      failure: { kind: 'server', status: 503, message: 'Server error: 503' },
    });
    expect(textual).toEqual({
      ok: false,
      failure: { kind: 'server', status: 400, message: 'Bad input' },
    });
  });

  it('turns an answer the parser cannot read into a server failure', async () => {
    const result = await makeGateway('release', okTransport()).send(
      call('getCallPlan'),
      () => {
        throw new Error('bad shape');
      },
    );
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.failure.kind).toBe('server');
    }
  });

  it('never reaches a real network in the test run', async () => {
    const result = await gateway.send(call('getCallPlan'), parseAny);
    expect(result.ok).toBe(true);
  });
});

describe('gateway.login', () => {
  const loginWith = (status: number, body: unknown) =>
    makeGateway(
      'release',
      jest.fn(async () => ({ status, body })),
    ).login('TX', FAKE_USERNAME, FAKE_PASSWORD);

  it('returns the user record when the server accepts the sign-in', async () => {
    const result = await loginWith(200, FAKE_LOGIN_BODY);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.fullName).toBe('Fake Rep');
    }
  });

  it('sends the typed username and password in the form body only', async () => {
    const http = jest.fn(async () => ({ status: 200, body: FAKE_LOGIN_BODY }));
    await makeGateway('release', http).login(
      'FL',
      FAKE_USERNAME,
      FAKE_PASSWORD,
    );
    const request = (
      http.mock.calls[0] as unknown as [
        {
          form: Record<string, string>;
          headers: Record<string, string>;
          url: string;
        },
      ]
    )[0];
    expect(request.form).toEqual({
      username: FAKE_USERNAME,
      password: FAKE_PASSWORD,
    });
    expect(request.url).toBe(`${FAKE_SETTINGS.FL_BASE_URL}/marketingRep/`);
    expect(JSON.stringify(request.headers)).not.toContain(FAKE_PASSWORD);
  });

  it('turns a 4xx answer into a rejected failure with a clean message', async () => {
    const result = await loginWith(401, {
      message:
        'Failed to perform POST Form request: AppException: INVALID - Password is incorrect. (Code: 401)',
    });
    expect(result).toEqual({
      ok: false,
      failure: { kind: 'rejected', message: 'Password is incorrect.' },
    });
  });

  it('turns a 200 answer holding only a message into a rejected failure', async () => {
    const result = await loginWith(200, { message: 'INVALID - Unknown user' });
    expect(result).toEqual({
      ok: false,
      failure: { kind: 'rejected', message: 'Unknown user' },
    });
  });

  it('turns a 5xx or unreadable answer into a server failure', async () => {
    const down = await loginWith(500, '');
    const odd = await loginWith(200, { something: 'else' });
    const empty4xx = await loginWith(403, null);
    expect(down.ok === false && down.failure.kind).toBe('server');
    expect(odd.ok === false && odd.failure.kind).toBe('server');
    expect(empty4xx).toEqual({
      ok: false,
      failure: { kind: 'rejected', message: 'Sign-in was refused.' },
    });
  });

  it('turns a lost connection into a network failure', async () => {
    const result = await makeGateway(
      'release',
      jest.fn(() => Promise.reject(new Error('offline'))),
    ).login('TX', FAKE_USERNAME, FAKE_PASSWORD);
    expect(result).toEqual({ ok: false, failure: { kind: 'network' } });
  });

  it('answers accepted and rejected sign-ins from the mock in the test run', async () => {
    const accepted = await gateway.login('TX', FAKE_USERNAME, FAKE_PASSWORD);
    const rejected = await gateway.login(
      'TX',
      FAKE_USERNAME,
      MOCK_REJECTED_PASSWORD,
    );
    expect(accepted.ok).toBe(true);
    expect(rejected).toEqual({
      ok: false,
      failure: { kind: 'rejected', message: 'Password is incorrect.' },
    });
  });

  it('returns a config failure when a setting is missing', async () => {
    delete configMock.TX_BASE_URL;
    const result = await gateway.login('TX', FAKE_USERNAME, FAKE_PASSWORD);
    expect(result.ok === false && result.failure.kind).toBe('config');
  });

  it('writes no credential to any log', async () => {
    const warn = jest.spyOn(console, 'warn');
    const error = jest.spyOn(console, 'error');
    const log = jest.spyOn(console, 'log');
    await gateway.login('TX', FAKE_USERNAME, MOCK_REJECTED_PASSWORD);
    await gateway.login('TX', FAKE_USERNAME, FAKE_PASSWORD);
    await gateway.send(call('createCallPlan'), parseAny);
    await makeGateway(
      'release',
      jest.fn(() => Promise.reject(new Error(FAKE_PASSWORD))),
    ).login('TX', FAKE_USERNAME, FAKE_PASSWORD);
    const output = JSON.stringify([
      ...warn.mock.calls,
      ...error.mock.calls,
      ...log.mock.calls,
    ]);
    expect(output.length).toBeGreaterThan(2);
    ALL_FAKE_SECRETS.concat([MOCK_REJECTED_PASSWORD, FAKE_USERNAME]).forEach(
      secret => expect(output).not.toContain(secret),
    );
  });
});

describe('cleanServerMessage', () => {
  it('removes technical prefixes and the trailing code', () => {
    expect(
      cleanServerMessage(
        'Failed to perform POST Form request: AppException: INVALID - Password is incorrect. (Code: 123)',
      ),
    ).toBe('Password is incorrect.');
    expect(cleanServerMessage('  Plain text  ')).toBe('Plain text');
  });
});

describe('base64', () => {
  it('encodes text for the Authorization header', () => {
    expect(toBase64('user:pass')).toBe('dXNlcjpwYXNz');
    expect(toBase64('a:b')).toBe('YTpi');
    expect(toBase64('ab')).toBe('YWI=');
    expect(toBase64('é')).toBe('w6k=');
  });
});
