import {
  askPermission,
  checkPermission,
  readPosition,
} from '../../../src/data/locationSource';
import {
  androidRequest,
  geolocationMock,
  locationControl,
  useAndroid,
  useIos,
} from '../mocks/location';

describe('location source on Android', () => {
  beforeEach(() => {
    useAndroid();
  });

  it('asks for foreground permission only and reports foregroundOnly when granted', async () => {
    expect(await askPermission()).toBe('foregroundOnly');
    expect(androidRequest).toHaveBeenCalledTimes(1);
    const asked = (androidRequest.mock.calls[0] as unknown[])[0];
    expect(asked).toBe('android.permission.ACCESS_FINE_LOCATION');
  });

  it('reports denied when the rep refuses, and asks only once', async () => {
    locationControl.androidPermission = 'denied';
    expect(await askPermission()).toBe('denied');
    expect(androidRequest).toHaveBeenCalledTimes(1);
  });

  it('checks the permission without asking', async () => {
    expect(await checkPermission()).toBe('foregroundOnly');
    locationControl.androidPermission = 'denied';
    expect(await checkPermission()).toBe('denied');
    expect(androidRequest).not.toHaveBeenCalled();
  });

  it('reads a position in normal mode', async () => {
    const result = await readPosition();
    expect(result).toEqual({
      ok: true,
      value: { latitude: 10.5, longitude: 20.5 },
    });
    expect(geolocationMock.getCurrentPosition).toHaveBeenCalledTimes(1);
  });

  it('falls back once to the system location manager when the normal read fails', async () => {
    locationControl.failNormal = true;
    const result = await readPosition();
    expect(result.ok).toBe(true);
    expect(geolocationMock.getCurrentPosition).toHaveBeenCalledTimes(2);
    const second = geolocationMock.getCurrentPosition.mock
      .calls[1] as unknown[];
    expect(second[2]).toEqual(
      expect.objectContaining({ forceLocationManager: true, timeout: 2000 }),
    );
  });

  it('returns a plain failure when both reads fail', async () => {
    locationControl.failNormal = true;
    locationControl.failFallback = true;
    const result = await readPosition();
    expect(result).toEqual({
      ok: false,
      failure: { kind: 'notAllowed', reason: 'Location is unavailable.' },
    });
  });

  it('does not try the fallback when the permission was refused', async () => {
    locationControl.failNormal = true;
    locationControl.failCode = 1;
    const result = await readPosition();
    expect(result.ok).toBe(false);
    expect(geolocationMock.getCurrentPosition).toHaveBeenCalledTimes(1);
  });

  it('gives up after 3 plus 2 seconds when a read never answers', async () => {
    jest.useFakeTimers();
    try {
      locationControl.hang = true;
      const pending = readPosition();
      await jest.advanceTimersByTimeAsync(3000);
      expect(geolocationMock.getCurrentPosition).toHaveBeenCalledTimes(2);
      await jest.advanceTimersByTimeAsync(2000);
      expect((await pending).ok).toBe(false);
    } finally {
      jest.useRealTimers();
    }
  });
});

describe('location source on iOS', () => {
  beforeEach(() => {
    useIos();
  });

  it('requests when-in-use authorization and remembers the answer', async () => {
    expect(await checkPermission()).toBe('unknown');
    expect(await askPermission()).toBe('foregroundOnly');
    expect(geolocationMock.requestAuthorization).toHaveBeenCalledWith(
      'whenInUse',
    );
    // iOS cannot be checked without asking, so the check stays unknown.
    expect(await checkPermission()).toBe('unknown');
    locationControl.iosAuthorization = 'denied';
    expect(await askPermission()).toBe('denied');
  });

  it('does not use the Android fallback on iOS', async () => {
    locationControl.failNormal = true;
    const result = await readPosition();
    expect(result.ok).toBe(false);
    expect(geolocationMock.getCurrentPosition).toHaveBeenCalledTimes(1);
  });
});
