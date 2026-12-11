import { createGateway } from '../../../src/data/gateway';
import {
  KEY_SERVER_CODE,
  KEY_USER_RECORD,
  loadUserRecord,
  saveUserRecord,
} from '../../../src/data/localStore';
import { MOCK_REJECTED_PASSWORD } from '../../../src/data/mockTransport';
import type { Transport } from '../../../src/data/transport';
import type { UserRecord } from '../../../src/data/userRecord';
import {
  MSG_SAVE_SIGN_IN_FAILED,
  MSG_SIGN_IN_AGAIN,
  MSG_SIGN_OUT_FAILED,
  createSession,
} from '../../../src/domain/session';
import {
  ALL_FAKE_SECRETS,
  FAKE_LOGIN_BODY,
  FAKE_PASSWORD,
  FAKE_USERNAME,
} from '../fixtures';
import {
  asyncStorageControl,
  seedStorage,
  storedKeys,
  storedValue,
} from '../mocks/asyncStorage';
import { configMock } from '../mocks/config';
import {
  keychainControl,
  keychainHolds,
  seedCredentials,
} from '../mocks/keychain';

const RECORD: UserRecord = {
  fullName: 'Old Name',
  email: 'old@example.invalid',
  securityTags: {},
  currentCheckedInAgent: null,
  currentCheckedInVisitId: null,
  lastCheckedOutAgent: null,
};

/** A session over the real stores (mocked natives) and the gateway answering from the mock. */
const mockSession = () => createSession();

function sessionWith(http: Transport) {
  return createSession({
    gateway: createGateway({ buildKind: () => 'release', httpTransport: http }),
  });
}

const offline: Transport = () => Promise.reject(new Error('offline'));
const serverDown: Transport = async () => ({ status: 500, body: null });

async function signedInRecordAndKeychain(password = FAKE_PASSWORD) {
  await saveUserRecord(RECORD);
  seedCredentials(FAKE_USERNAME, password);
}

describe('Session restore (W1)', () => {
  it('goes to Login when there is no saved record', async () => {
    const session = mockSession();
    expect(await session.restore()).toBe('signedOut');
    expect(session.getState().notice).toBeNull();
    expect(session.currentUser()).toBeNull();
  });

  it('stops on a config problem naming the missing setting', async () => {
    delete configMock.TX_API_SECRET;
    const session = mockSession();
    expect(await session.restore()).toBe('configStop');
    expect(session.getState().missingSettings).toEqual(['TX_API_SECRET']);
  });

  it('signs in again when the record is saved but the password is missing', async () => {
    await saveUserRecord(RECORD);
    const session = mockSession();
    expect(await session.restore()).toBe('signedOut');
    expect(session.getState().notice).toBe(MSG_SIGN_IN_AGAIN);
    expect(await loadUserRecord()).toBeNull();
  });

  it('refreshes the record and goes Home when the saved sign-in is accepted', async () => {
    await signedInRecordAndKeychain();
    const session = mockSession();
    expect(await session.restore()).toBe('signedIn');
    expect(session.currentUser()).toEqual({
      username: FAKE_USERNAME,
      fullName: 'Mock Rep',
      email: 'mock.rep@example.invalid',
    });
    expect((await loadUserRecord())?.fullName).toBe('Mock Rep');
  });

  it('removes the record and the password when the saved sign-in is rejected', async () => {
    await signedInRecordAndKeychain(MOCK_REJECTED_PASSWORD);
    const session = mockSession();
    expect(await session.restore()).toBe('signedOut');
    expect(session.getState().notice).toBe(MSG_SIGN_IN_AGAIN);
    expect(await loadUserRecord()).toBeNull();
    expect(keychainHolds()).toBeNull();
  });

  it('keeps the record and shows Retry on a network or server failure', async () => {
    for (const http of [offline, serverDown]) {
      await signedInRecordAndKeychain();
      const session = sessionWith(http);
      expect(await session.restore()).toBe('signedIn');
      expect(session.getState().user?.fullName).toBe('Old Name');
      expect(session.getState().retryMessage).toBeTruthy();
      expect(await loadUserRecord()).toEqual(RECORD);
    }
  });

  it('uses the saved server for the check and Retry clears the message once it works', async () => {
    await signedInRecordAndKeychain();
    seedStorage({ [KEY_SERVER_CODE]: 'FL' });
    let up = false;
    const urls: string[] = [];
    const http: Transport = async request => {
      urls.push(request.url);
      return up
        ? { status: 200, body: FAKE_LOGIN_BODY }
        : { status: 500, body: null };
    };
    const session = sessionWith(http);
    await session.restore();
    expect(session.serverCode()).toBe('FL');
    expect(urls[0]).toContain('fl.example.invalid');
    up = true;
    await session.restore();
    expect(session.getState().retryMessage).toBeNull();
    expect(session.getState().user?.fullName).toBe('Fake Rep');
  });
});

describe('Session sign-in and sign-out (W2, W3)', () => {
  it('requires both fields and sends no call when one is missing', async () => {
    const http = jest.fn(async () => ({ status: 200, body: FAKE_LOGIN_BODY }));
    const session = sessionWith(http);
    const noUser = await session.signIn('', FAKE_PASSWORD);
    const noPassword = await session.signIn(FAKE_USERNAME, '');
    expect(noUser.ok === false && noUser.failure).toMatchObject({
      kind: 'invalid',
      field: 'username',
    });
    expect(noPassword.ok === false && noPassword.failure).toMatchObject({
      kind: 'invalid',
      field: 'password',
    });
    expect(http).not.toHaveBeenCalled();
  });

  it('saves the record and credentials and signs in', async () => {
    const session = mockSession();
    const result = await session.signIn(FAKE_USERNAME, FAKE_PASSWORD);
    expect(result.ok).toBe(true);
    expect(session.getState().phase).toBe('signedIn');
    expect(keychainHolds()).toEqual({
      username: FAKE_USERNAME,
      password: FAKE_PASSWORD,
    });
    expect((await loadUserRecord())?.fullName).toBe('Mock Rep');
  });

  it('never keeps the password in session state or the saved record', async () => {
    const session = mockSession();
    await session.signIn(FAKE_USERNAME, FAKE_PASSWORD);
    expect(JSON.stringify(session.getState())).not.toContain(FAKE_PASSWORD);
    expect(storedValue(KEY_USER_RECORD)).not.toContain(FAKE_PASSWORD);
  });

  it('shows the plain server message when the sign-in is rejected', async () => {
    const session = mockSession();
    const result = await session.signIn(FAKE_USERNAME, MOCK_REJECTED_PASSWORD);
    expect(result).toEqual({
      ok: false,
      failure: { kind: 'rejected', message: 'Password is incorrect.' },
    });
    expect(session.getState().phase).toBe('signedOut');
    expect(keychainHolds()).toBeNull();
  });

  it('returns a network failure when the server cannot be reached', async () => {
    const session = sessionWith(offline);
    const result = await session.signIn(FAKE_USERNAME, FAKE_PASSWORD);
    expect(result.ok === false && result.failure.kind).toBe('network');
  });

  it('keeps nothing when saving to secure storage fails', async () => {
    keychainControl.failSet = true;
    const session = mockSession();
    const result = await session.signIn(FAKE_USERNAME, FAKE_PASSWORD);
    expect(result).toEqual({
      ok: false,
      failure: { kind: 'notAllowed', reason: MSG_SAVE_SIGN_IN_FAILED },
    });
    expect(session.getState().phase).toBe('signedOut');
    expect(await loadUserRecord()).toBeNull();
  });

  it('removes the credentials again when the record cannot be saved', async () => {
    asyncStorageControl.failSet = true;
    const session = mockSession();
    const result = await session.signIn(FAKE_USERNAME, FAKE_PASSWORD);
    expect(result.ok).toBe(false);
    expect(keychainHolds()).toBeNull();
    expect(session.getState().phase).toBe('signedOut');
  });

  it('signs out, keeps the prospect files, theme and server, and removes credentials', async () => {
    const session = mockSession();
    await session.signIn(FAKE_USERNAME, FAKE_PASSWORD);
    seedStorage({
      prospectData_files: '[]',
      theme_mode: 'dark',
      lastClosestAgent: 'x',
    });
    const result = await session.signOut();
    expect(result.ok).toBe(true);
    expect(session.getState().phase).toBe('signedOut');
    expect(session.currentUser()).toBeNull();
    expect(keychainHolds()).toBeNull();
    expect(storedKeys()).toEqual(['prospectData_files', 'theme_mode']);
  });

  it('stays signed in with a usable sign-in when the clear fails', async () => {
    const session = mockSession();
    await session.signIn(FAKE_USERNAME, FAKE_PASSWORD);
    seedStorage({ lastClosestAgent: 'x' });
    asyncStorageControl.failRemove = true;
    const result = await session.signOut();
    expect(result).toEqual({
      ok: false,
      failure: { kind: 'notAllowed', reason: MSG_SIGN_OUT_FAILED },
    });
    expect(session.getState().phase).toBe('signedIn');
    expect(keychainHolds()).not.toBeNull();
    expect(await loadUserRecord()).not.toBeNull();
  });

  it('reports a failed credential removal and stays signed in', async () => {
    const session = mockSession();
    await session.signIn(FAKE_USERNAME, FAKE_PASSWORD);
    keychainControl.failReset = true;
    const result = await session.signOut();
    expect(result.ok).toBe(false);
    expect(session.getState().phase).toBe('signedIn');
  });
});

describe('Session switch server (W4)', () => {
  async function signedIn(http?: Transport) {
    const session = http ? sessionWith(http) : mockSession();
    await saveUserRecord(RECORD);
    seedCredentials(FAKE_USERNAME, FAKE_PASSWORD);
    await session.restore();
    return session;
  }

  it('defaults to TX, switches at once, saves the choice and signals exactly once to every listener', async () => {
    const session = await signedIn();
    const listeners = [jest.fn(), jest.fn(), jest.fn()];
    listeners.forEach(listener => session.onServerChanged(listener));
    expect(session.serverCode()).toBe('TX');
    const result = await session.switchServer('FL');
    expect(result.ok).toBe(true);
    expect(session.serverCode()).toBe('FL');
    expect(storedValue(KEY_SERVER_CODE)).toBe('FL');
    listeners.forEach(listener => {
      expect(listener).toHaveBeenCalledTimes(1);
      expect(listener).toHaveBeenCalledWith('FL');
    });
  });

  it('does nothing when the chosen server is already selected', async () => {
    const session = await signedIn();
    const listener = jest.fn();
    session.onServerChanged(listener);
    expect((await session.switchServer('TX')).ok).toBe(true);
    expect(listener).not.toHaveBeenCalled();
  });

  it('refuses an unknown server code', async () => {
    const session = await signedIn();
    const result = await session.switchServer('ZZ' as never);
    expect(result.ok === false && result.failure.kind).toBe('invalid');
  });

  it('stops signalling after a listener unsubscribes', async () => {
    const session = await signedIn();
    const listener = jest.fn();
    const stop = session.onServerChanged(listener);
    stop();
    await session.switchServer('FL');
    expect(listener).not.toHaveBeenCalled();
  });

  it('switches back with a second signal when the sign-in is rejected on the new server', async () => {
    const http: Transport = async request =>
      request.url.includes('fl.example.invalid')
        ? { status: 400, body: { message: 'INVALID - Unknown user (Code: 5)' } }
        : { status: 200, body: FAKE_LOGIN_BODY };
    const session = await signedIn(http);
    const heard: string[] = [];
    session.onServerChanged(code => heard.push(code));
    const result = await session.switchServer('FL');
    expect(result).toEqual({
      ok: false,
      failure: {
        kind: 'rejected',
        message: 'Your sign-in is not valid on FL. Staying on TX.',
      },
    });
    expect(session.serverCode()).toBe('TX');
    expect(storedValue(KEY_SERVER_CODE)).toBe('TX');
    expect(heard).toEqual(['FL', 'TX']);
    expect(session.getState().phase).toBe('signedIn');
  });

  it('keeps the switch and the record on a network failure', async () => {
    let calls = 0;
    const http: Transport = async () => {
      calls += 1;
      if (calls === 1) {
        return { status: 200, body: FAKE_LOGIN_BODY };
      }
      throw new Error('offline');
    };
    const session = await signedIn(http);
    const result = await session.switchServer('FL');
    expect(result.ok === false && result.failure.kind).toBe('network');
    expect(session.serverCode()).toBe('FL');
    expect(session.getState().retryMessage).toBeTruthy();
    expect(session.currentUser()).not.toBeNull();
  });

  it('reports a failed save of the choice but keeps the switch', async () => {
    const session = await signedIn();
    asyncStorageControl.failSet = true;
    const result = await session.switchServer('FL');
    expect(result.ok).toBe(false);
    expect(session.serverCode()).toBe('FL');
  });

  it('logs no password or build login across sign-in, switch and sign-out', async () => {
    const session = mockSession();
    await session.signIn(FAKE_USERNAME, FAKE_PASSWORD);
    await session.switchServer('FL');
    await session.signOut();
    await session.signIn(FAKE_USERNAME, MOCK_REJECTED_PASSWORD);
    const output = JSON.stringify([
      ...(console.warn as jest.Mock).mock.calls,
      ...(console.error as jest.Mock).mock.calls,
      ...(console.log as jest.Mock).mock.calls,
    ]);
    ALL_FAKE_SECRETS.concat([MOCK_REJECTED_PASSWORD]).forEach(secret =>
      expect(output).not.toContain(secret),
    );
  });
});
