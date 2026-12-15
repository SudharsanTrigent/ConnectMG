import { readConfig } from '../config/config';
import type { AppConfig } from '../config/config';
import { log } from '../core/logger';
import { fail, failureMessage, isServerCode, ok } from '../core/result';
import type { Result, ServerCode } from '../core/result';
import { gateway } from '../data/gateway';
import type { ServerGateway } from '../data/gateway';
import * as localStore from '../data/localStore';
import * as secureStore from '../data/secureStore';
import type { UserRecord } from '../data/userRecord';

export const MSG_SIGN_IN_AGAIN = 'Sign in again';
export const MSG_SAVE_SIGN_IN_FAILED =
  'Could not save your sign-in on this tablet';
export const MSG_SIGN_OUT_FAILED = 'Could not sign out. Try again.';
export const MSG_SAVE_CHOICE_FAILED = 'Could not save your choice';

export type SessionPhase =
  | 'starting'
  | 'configStop'
  | 'checking'
  | 'signedOut'
  | 'signingIn'
  | 'signedIn'
  | 'switchingServer';

export interface SessionState {
  phase: SessionPhase;
  serverCode: ServerCode;
  /** The saved user record. Never holds a password or token. */
  user: UserRecord | null;
  /** The signed-in username (not a secret). */
  username: string | null;
  /** Names of missing build settings, for the Configuration Problem screen. */
  missingSettings: string[];
  /** A notice shown on Login, for example "Sign in again". */
  notice: string | null;
  /** A failure message shown with Retry after a start-up check that could not finish. */
  retryMessage: string | null;
}

export interface SessionContext {
  serverCode(): ServerCode;
  currentUser(): { username: string; fullName: string; email: string } | null;
  switchServer(next: ServerCode): Promise<Result<void>>;
  onServerChanged(listener: (next: ServerCode) => void): () => void;
  /** Published once after a successful sign-out (contract C1, added by U2). */
  onSignedOut(listener: () => void): () => void;
  /** Rises by one each time `signedOut` is published. */
  epoch(): number;
  signOut(): Promise<Result<void>>;
}

export interface Session extends SessionContext {
  getState(): SessionState;
  subscribe(listener: () => void): () => void;
  /** App start check (W1). Resolves with the phase it ended in. */
  restore(): Promise<SessionPhase>;
  signIn(username: string, password: string): Promise<Result<void>>;
}

export interface SessionDeps {
  gateway: Pick<ServerGateway, 'login'>;
  readConfig: () => Result<AppConfig>;
  local: Pick<
    typeof localStore,
    | 'loadUserRecord'
    | 'saveUserRecord'
    | 'removeUserRecord'
    | 'loadServerCode'
    | 'saveServerCode'
    | 'clearForSignOut'
  >;
  secure: Pick<
    typeof secureStore,
    'saveCredentials' | 'readCredentials' | 'removeCredentials'
  >;
}

const defaultDeps = (): SessionDeps => ({
  gateway,
  readConfig: () => readConfig(),
  local: localStore,
  secure: secureStore,
});

export function createSession(overrides: Partial<SessionDeps> = {}): Session {
  const deps: SessionDeps = { ...defaultDeps(), ...overrides };
  let state: SessionState = {
    phase: 'starting',
    serverCode: localStore.DEFAULT_SERVER,
    user: null,
    username: null,
    missingSettings: [],
    notice: null,
    retryMessage: null,
  };
  const stateListeners = new Set<() => void>();
  const serverListeners = new Set<(next: ServerCode) => void>();
  const signedOutListeners = new Set<() => void>();
  let signOutEpoch = 0;

  const set = (patch: Partial<SessionState>): void => {
    state = { ...state, ...patch };
    Array.from(stateListeners).forEach(listener => listener());
  };

  // One signal per switch (W4.3).
  const publishServerChanged = (code: ServerCode): void => {
    Array.from(serverListeners).forEach(listener => listener(code));
  };

  const signedOutPatch = (notice: string | null): Partial<SessionState> => ({
    phase: 'signedOut',
    user: null,
    username: null,
    notice,
    retryMessage: null,
  });

  async function restore(): Promise<SessionPhase> {
    const config = deps.readConfig();
    if (!config.ok) {
      set({
        phase: 'configStop',
        missingSettings:
          config.failure.kind === 'config' ? config.failure.missing : [],
      });
      return 'configStop';
    }
    if (state.phase === 'starting') {
      set({ phase: 'checking' });
    }
    const [record, credentials, server] = await Promise.all([
      deps.local.loadUserRecord(),
      deps.secure.readCredentials(),
      deps.local.loadServerCode(),
    ]);
    set({ serverCode: server });
    if (!record) {
      set(signedOutPatch(null));
      return 'signedOut';
    }
    if (!credentials) {
      await deps.local.removeUserRecord();
      set(signedOutPatch(MSG_SIGN_IN_AGAIN));
      return 'signedOut';
    }
    const checked = await deps.gateway.login(
      server,
      credentials.username,
      credentials.password,
    );
    if (checked.ok) {
      await deps.local.saveUserRecord(checked.value);
      set({
        phase: 'signedIn',
        user: checked.value,
        username: credentials.username,
        notice: null,
        retryMessage: null,
      });
      return 'signedIn';
    }
    if (checked.failure.kind === 'rejected') {
      log('info', 'session.restore', 'rejected', server);
      await deps.local.removeUserRecord();
      await deps.secure.removeCredentials();
      set(signedOutPatch(MSG_SIGN_IN_AGAIN));
      return 'signedOut';
    }
    // network or server: keep the record, go to Home, show the message with Retry.
    log('warn', 'session.restore', checked.failure.kind, server);
    set({
      phase: 'signedIn',
      user: record,
      username: credentials.username,
      notice: null,
      retryMessage: failureMessage(checked.failure),
    });
    return 'signedIn';
  }

  async function signIn(
    username: string,
    password: string,
  ): Promise<Result<void>> {
    if (username.trim().length === 0) {
      return fail({
        kind: 'invalid',
        field: 'username',
        message: 'Enter your username.',
      });
    }
    if (password.length === 0) {
      return fail({
        kind: 'invalid',
        field: 'password',
        message: 'Enter your password.',
      });
    }
    set({ phase: 'signingIn', notice: null });
    const server = state.serverCode;
    const login = await deps.gateway.login(server, username, password);
    if (!login.ok) {
      log('info', 'session.signIn', login.failure.kind, server);
      set({ phase: 'signedOut' });
      return fail(login.failure);
    }
    const savedCredentials = await deps.secure.saveCredentials(
      username,
      password,
    );
    if (!savedCredentials.ok) {
      set({ phase: 'signedOut' });
      return fail({ kind: 'notAllowed', reason: MSG_SAVE_SIGN_IN_FAILED });
    }
    const savedRecord = await deps.local.saveUserRecord(login.value);
    if (!savedRecord.ok) {
      await deps.secure.removeCredentials();
      set({ phase: 'signedOut' });
      return fail({ kind: 'notAllowed', reason: MSG_SAVE_SIGN_IN_FAILED });
    }
    set({
      phase: 'signedIn',
      user: login.value,
      username,
      notice: null,
      retryMessage: null,
    });
    return ok(undefined);
  }

  async function signOut(): Promise<Result<void>> {
    // Stored data first, credentials last: a failed clear leaves a usable sign-in.
    const cleared = await deps.local.clearForSignOut();
    if (!cleared.ok) {
      log('warn', 'session.signOut', cleared.failure.kind, state.serverCode);
      return fail({ kind: 'notAllowed', reason: MSG_SIGN_OUT_FAILED });
    }
    const removed = await deps.secure.removeCredentials();
    if (!removed.ok) {
      log('warn', 'session.signOut', removed.failure.kind, state.serverCode);
      return fail({ kind: 'notAllowed', reason: MSG_SIGN_OUT_FAILED });
    }
    set(signedOutPatch(null));
    signOutEpoch += 1;
    Array.from(signedOutListeners).forEach(listener => listener());
    return ok(undefined);
  }

  async function switchServer(next: ServerCode): Promise<Result<void>> {
    if (!isServerCode(next)) {
      return fail({
        kind: 'invalid',
        field: 'serverCode',
        message: 'Choose TX or FL.',
      });
    }
    const previous = state.serverCode;
    if (next === previous) {
      return ok(undefined);
    }
    const wasSignedIn = state.phase === 'signedIn';
    set({
      serverCode: next,
      phase: wasSignedIn ? 'switchingServer' : state.phase,
    });
    publishServerChanged(next);
    const saved = await deps.local.saveServerCode(next);
    const settle = (): void => {
      if (wasSignedIn) {
        set({ phase: 'signedIn' });
      }
    };
    if (!wasSignedIn) {
      return saved.ok
        ? ok(undefined)
        : fail({ kind: 'notAllowed', reason: MSG_SAVE_CHOICE_FAILED });
    }
    const credentials = await deps.secure.readCredentials();
    if (!credentials) {
      settle();
      return fail({ kind: 'notAllowed', reason: MSG_SIGN_IN_AGAIN });
    }
    const checked = await deps.gateway.login(
      next,
      credentials.username,
      credentials.password,
    );
    if (checked.ok) {
      await deps.local.saveUserRecord(checked.value);
      set({ user: checked.value, retryMessage: null });
      settle();
      return saved.ok
        ? ok(undefined)
        : fail({ kind: 'notAllowed', reason: MSG_SAVE_CHOICE_FAILED });
    }
    if (checked.failure.kind === 'rejected') {
      log('info', 'session.switch', 'rejected', next);
      set({ serverCode: previous });
      publishServerChanged(previous);
      await deps.local.saveServerCode(previous);
      settle();
      return fail({
        kind: 'rejected',
        message: `Your sign-in is not valid on ${next}. Staying on ${previous}.`,
      });
    }
    // network or server: the switch stays and the rep keeps the saved record.
    log('warn', 'session.switch', checked.failure.kind, next);
    set({ retryMessage: failureMessage(checked.failure) });
    settle();
    return fail(checked.failure);
  }

  return {
    getState: () => state,
    subscribe(listener) {
      stateListeners.add(listener);
      return () => {
        stateListeners.delete(listener);
      };
    },
    restore,
    signIn,
    signOut,
    switchServer,
    serverCode: () => state.serverCode,
    currentUser: () =>
      state.user && state.username
        ? {
            username: state.username,
            fullName: state.user.fullName,
            email: state.user.email,
          }
        : null,
    onServerChanged(listener) {
      serverListeners.add(listener);
      return () => {
        serverListeners.delete(listener);
      };
    },
    onSignedOut(listener) {
      signedOutListeners.add(listener);
      return () => {
        signedOutListeners.delete(listener);
      };
    },
    epoch: () => signOutEpoch,
  };
}

export const session: Session = createSession();
