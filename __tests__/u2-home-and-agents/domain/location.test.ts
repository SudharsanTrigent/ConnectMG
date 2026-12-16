import { createLocationProvider } from '../../../src/domain/location';
import { createSession } from '../../../src/domain/session';
import { asyncStorageMock } from '../../u1-app-skeleton/mocks/asyncStorage';
import {
  geolocationMock,
  locationControl,
  useAndroid,
} from '../mocks/location';

describe('Location provider (C4)', () => {
  beforeEach(() => {
    useAndroid();
  });

  it('reads a fresh position every time and holds it in memory only', async () => {
    const session = createSession();
    const provider = createLocationProvider({
      session,
      now: () => new Date('2026-12-16T10:00:00.000Z'),
    });
    const first = await provider.currentPosition();
    locationControl.latitude = 11;
    const second = await provider.currentPosition();
    expect(first).toEqual({
      ok: true,
      value: {
        latitude: 10.5,
        longitude: 20.5,
        updatedAt: '2026-12-16T10:00:00.000Z',
      },
    });
    expect(second.ok && second.value.latitude).toBe(11);
    expect(geolocationMock.getCurrentPosition).toHaveBeenCalledTimes(2);
    expect(provider.lastFix()?.latitude).toBe(11);
    expect(asyncStorageMock.setItem).not.toHaveBeenCalled();
  });

  it('returns a plain notAllowed failure without reading when permission is refused', async () => {
    locationControl.androidPermission = 'denied';
    const provider = createLocationProvider({ session: createSession() });
    const result = await provider.currentPosition();
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.failure.kind).toBe('notAllowed');
    }
    expect(geolocationMock.getCurrentPosition).not.toHaveBeenCalled();
  });

  it('returns the failure and holds nothing when the position cannot be read', async () => {
    locationControl.failNormal = true;
    locationControl.failFallback = true;
    const provider = createLocationProvider({ session: createSession() });
    const result = await provider.currentPosition();
    expect(result.ok).toBe(false);
    expect(provider.lastFix()).toBeNull();
  });

  it('asks only for foreground permission, ignoring the background flag', async () => {
    const provider = createLocationProvider({ session: createSession() });
    expect(await provider.requestPermission(true)).toBe('foregroundOnly');
    expect(await provider.permission()).toBe('foregroundOnly');
  });

  it('drops the held position when Session publishes signedOut, and not on a server switch', async () => {
    const session = createSession();
    const provider = createLocationProvider({ session });
    await provider.currentPosition();
    await session.switchServer('FL');
    expect(provider.lastFix()).not.toBeNull();
    await session.signOut();
    expect(provider.lastFix()).toBeNull();
  });

  it('does not keep a position that finished reading after a sign-out', async () => {
    const session = createSession();
    const provider = createLocationProvider({ session });
    const pending = provider.currentPosition();
    provider.clear();
    await pending;
    expect(provider.lastFix()).toBeNull();
  });

  it('clear drops the position on its own', async () => {
    const provider = createLocationProvider({ session: createSession() });
    await provider.currentPosition();
    provider.clear();
    expect(provider.lastFix()).toBeNull();
  });
});
