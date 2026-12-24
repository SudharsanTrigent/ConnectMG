import { buildKind, readConfig } from '../config/config';
import type { AppConfig, BuildKind } from '../config/config';
import { toBase64 } from '../core/base64';
import { log } from '../core/logger';
import { fail, ok } from '../core/result';
import type { Failure, Result, ServerCode } from '../core/result';
import { mockTransport } from './mockTransport';
import { CALL_TIMEOUT_MS, httpTransport } from './transport';
import type { Transport, TransportResponse } from './transport';
import { parseUserRecord } from './userRecord';
import type { UserRecord } from './userRecord';

export type CallKind = 'read' | 'write';

export interface ServerCall {
  serverCode: ServerCode;
  /** For example '/callPlan/'. */
  path: string;
  /** The call's action key, for example 'getCallPlan' or 'checkIn'. */
  action?: string;
  /** The reports table, for example 'mobile_mktg_rep'. */
  table?: string;
  /** Form fields, never credentials. */
  form: Record<string, string>;
  /** When it aborts, the call ends with the ordinary network failure and no log line. */
  signal?: AbortSignal;
}

export interface ServerGateway {
  send<T>(call: ServerCall, parse: (body: unknown) => T): Promise<Result<T>>;
  login(
    serverCode: ServerCode,
    username: string,
    password: string,
  ): Promise<Result<UserRecord>>;
  classify(call: ServerCall): CallKind;
}

// The fixed allow-list (functional-spec W6.2). Anything not here is a blocked write.
export const ALLOWED_READS: readonly string[] = [
  'login',
  'reloginStatus',
  'getCallPlan',
  'visitStats',
  'locationSearch',
  'nameSearch',
  'agentAccess',
  'mobile_mktg_rep',
  'mobile_mktg_store',
  'mobile_mktg_prefix',
];
// createCallPlan and updateVisits reach the real servers in every build: the
// person asked for call plan creation and edits to be sent (2026-12-22).
export const ALLOWED_WRITES: readonly string[] = [
  'checkIn',
  'checkOut',
  'autoCheckOut',
  'createCallPlan',
  'updateVisits',
];

function callKey(call: Pick<ServerCall, 'action' | 'table'>): string {
  return call.action ?? call.table ?? '';
}

export function classifyCall(
  call: Pick<ServerCall, 'action' | 'table'>,
): CallKind {
  return ALLOWED_READS.includes(callKey(call)) ? 'read' : 'write';
}

export function isAllowedCall(
  call: Pick<ServerCall, 'action' | 'table'>,
): boolean {
  const key = callKey(call);
  return ALLOWED_READS.includes(key) || ALLOWED_WRITES.includes(key);
}

const PREFIXES = [
  'Failed to perform POST Form request: ',
  'AppException: ',
  'INVALID - ',
];

/** Removes technical prefixes and the trailing "(Code: nnn)" from a server message (W2.5). */
export function cleanServerMessage(text: string): string {
  let message = text.trim();
  let changed = true;
  while (changed) {
    changed = false;
    for (const prefix of PREFIXES) {
      if (message.startsWith(prefix)) {
        message = message.slice(prefix.length).trim();
        changed = true;
      }
    }
  }
  return message.replace(/\s*\(Code:\s*\d+\)\s*$/, '').trim();
}

function messageOf(body: unknown): string | null {
  if (typeof body === 'string' && body.trim().length > 0) {
    return cleanServerMessage(body);
  }
  if (typeof body === 'object' && body !== null && !Array.isArray(body)) {
    const message = (body as Record<string, unknown>).message;
    if (typeof message === 'string' && message.trim().length > 0) {
      return cleanServerMessage(message);
    }
  }
  return null;
}

function statusFailure(response: TransportResponse): Failure {
  const fallback =
    response.status >= 500
      ? `Server error: ${response.status}`
      : `Client error: ${response.status}`;
  return {
    kind: 'server',
    status: response.status,
    message: messageOf(response.body) || fallback,
  };
}

class TimedOut extends Error {}

function withTimeout<T>(
  work: Promise<T>,
  ms: number,
  signal?: AbortSignal,
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const finish = (): void => {
      clearTimeout(timer);
      signal?.removeEventListener('abort', onAbort);
    };
    const onAbort = (): void => {
      finish();
      reject(new TimedOut());
    };
    const timer = setTimeout(onAbort, ms);
    signal?.addEventListener('abort', onAbort);
    work.then(
      value => {
        finish();
        resolve(value);
      },
      () => {
        finish();
        reject(new TimedOut());
      },
    );
  });
}

export interface GatewayDeps {
  readConfig: () => Result<AppConfig>;
  buildKind: () => BuildKind;
  httpTransport: Transport;
  mockTransport: Transport;
}

const DEFAULT_DEPS: GatewayDeps = {
  readConfig: () => readConfig(),
  buildKind,
  httpTransport,
  mockTransport,
};

export function createGateway(
  overrides: Partial<GatewayDeps> = {},
): ServerGateway {
  const deps: GatewayDeps = { ...DEFAULT_DEPS, ...overrides };

  /** Runs one call. Every transport error is caught here and turned into a typed failure. */
  async function execute(
    call: ServerCall,
    key: string,
    form: Record<string, string>,
  ): Promise<Result<TransportResponse>> {
    const config = deps.readConfig();
    if (!config.ok) {
      return fail(config.failure);
    }
    const kind = deps.buildKind();
    if (kind !== 'release' && !isAllowedCall({ action: key })) {
      log('warn', 'gateway.blocked', 'blockedByGuard', call.serverCode);
      return fail({ kind: 'blockedByGuard', actionKey: key || 'unknown' });
    }
    if (call.signal?.aborted) {
      // An abort is the caller's own choice: no warning line (R-01).
      return fail({ kind: 'network' });
    }
    const server = config.value.servers[call.serverCode];
    const transport = kind === 'test' ? deps.mockTransport : deps.httpTransport;
    try {
      const response = await withTimeout(
        transport({
          serverCode: call.serverCode,
          key,
          url: `${server.baseUrl}${call.path}`,
          headers: {
            Authorization: `Basic ${toBase64(
              `${server.login}:${server.secret}`,
            )}`,
          },
          form,
          timeoutMs: CALL_TIMEOUT_MS,
          signal: call.signal,
        }),
        CALL_TIMEOUT_MS,
        call.signal,
      );
      return ok(response);
    } catch {
      // The original error can carry the Authorization header: it is dropped here.
      if (call.signal?.aborted) {
        return fail({ kind: 'network' });
      }
      log('warn', 'gateway.failure', 'network', call.serverCode);
      return fail({ kind: 'network' });
    }
  }

  return {
    classify: classifyCall,

    async send<T>(
      call: ServerCall,
      parse: (body: unknown) => T,
    ): Promise<Result<T>> {
      const key = callKey(call);
      // The guard key must match what the server receives: a form that names
      // another action or table than the declared one is blocked.
      const formAction = call.form.action;
      const formTable = call.form.table;
      if (
        (formAction !== undefined && formAction !== call.action) ||
        (formTable !== undefined && formTable !== call.table)
      ) {
        log('warn', 'gateway.blocked', 'blockedByGuard', call.serverCode);
        return fail({ kind: 'blockedByGuard', actionKey: key || 'unknown' });
      }
      const sent = await execute(call, key, call.form);
      if (!sent.ok) {
        return fail(sent.failure);
      }
      const response = sent.value;
      if (response.status < 200 || response.status > 299) {
        const failure = statusFailure(response);
        log('warn', 'gateway.failure', failure.kind, call.serverCode);
        return fail(failure);
      }
      try {
        return ok(parse(response.body));
      } catch {
        log('warn', 'gateway.failure', 'server', call.serverCode);
        return fail({
          kind: 'server',
          status: response.status,
          message: 'The server answer could not be read.',
        });
      }
    },

    async login(serverCode, username, password) {
      // The only place the rep's password enters a form body (contract C2 exception).
      const sent = await execute(
        { serverCode, path: '/marketingRep/', action: 'login', form: {} },
        'login',
        { username, password },
      );
      if (!sent.ok) {
        return fail(sent.failure);
      }
      const response = sent.value;
      if (response.status >= 500) {
        const failure = statusFailure(response);
        log('warn', 'gateway.failure', failure.kind, serverCode);
        return fail(failure);
      }
      if (response.status >= 400) {
        log('warn', 'gateway.failure', 'rejected', serverCode);
        return fail({
          kind: 'rejected',
          message: messageOf(response.body) || 'Sign-in was refused.',
        });
      }
      const record = parseUserRecord(response.body);
      if (record) {
        return ok(record);
      }
      const message = messageOf(response.body);
      if (message) {
        log('warn', 'gateway.failure', 'rejected', serverCode);
        return fail({ kind: 'rejected', message });
      }
      log('warn', 'gateway.failure', 'server', serverCode);
      return fail({
        kind: 'server',
        status: response.status,
        message: 'The server answer could not be read.',
      });
    },
  };
}

/** The app's gateway. Callers pass only a server code; logins come from build settings. */
export const gateway: ServerGateway = createGateway();
