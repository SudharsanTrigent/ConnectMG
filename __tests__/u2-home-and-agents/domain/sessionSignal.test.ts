import { createSession } from '../../../src/domain/session';
import { isCurrent, originOf } from '../../../src/domain/serverGuard';
import { asyncStorageControl } from '../../u1-app-skeleton/mocks/asyncStorage';

describe('Session signedOut signal and epoch (C1)', () => {
  it('publishes signedOut once after a successful sign-out and raises the epoch', async () => {
    const session = createSession();
    const listener = jest.fn();
    session.onSignedOut(listener);
    expect(session.epoch()).toBe(0);
    const result = await session.signOut();
    expect(result.ok).toBe(true);
    expect(listener).toHaveBeenCalledTimes(1);
    expect(session.epoch()).toBe(1);
  });

  it('publishes nothing and keeps the epoch when the sign-out fails', async () => {
    const session = createSession();
    const listener = jest.fn();
    session.onSignedOut(listener);
    asyncStorageControl.failGetAllKeys = true;
    const result = await session.signOut();
    expect(result.ok).toBe(false);
    expect(listener).not.toHaveBeenCalled();
    expect(session.epoch()).toBe(0);
  });

  it('stops publishing to a listener that unsubscribed', async () => {
    const session = createSession();
    const listener = jest.fn();
    const off = session.onSignedOut(listener);
    off();
    await session.signOut();
    expect(listener).not.toHaveBeenCalled();
  });
});

describe('Server guard helper', () => {
  it('accepts an answer while the server and epoch still match', () => {
    const session = createSession();
    const origin = originOf(session);
    expect(origin).toEqual({ serverCode: 'TX', epoch: 0 });
    expect(isCurrent(origin, session)).toBe(true);
  });

  it('drops an answer after a server switch', async () => {
    const session = createSession();
    const origin = originOf(session);
    await session.switchServer('FL');
    expect(isCurrent(origin, session)).toBe(false);
  });

  it('drops an answer after a sign-out even on the same server', async () => {
    const session = createSession();
    const origin = originOf(session);
    await session.signOut();
    expect(session.serverCode()).toBe('TX');
    expect(isCurrent(origin, session)).toBe(false);
  });
});
