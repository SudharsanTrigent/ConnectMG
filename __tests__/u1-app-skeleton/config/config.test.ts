import { buildKind, readConfig } from '../../../src/config/config';

declare const process: { env: { NODE_ENV?: string } };
import { FAKE_SETTINGS, SETTING_NAMES } from '../fixtures';
import { configMock } from '../mocks/config';

describe('config', () => {
  it('returns the settings for both servers and the map key', () => {
    const result = readConfig();
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.servers.TX.baseUrl).toBe(FAKE_SETTINGS.TX_BASE_URL);
      expect(result.value.servers.FL.login).toBe(FAKE_SETTINGS.FL_API_LOGIN);
      expect(result.value.mapsKey).toBe(FAKE_SETTINGS.GOOGLE_MAPS_KEY);
    }
  });

  it.each(SETTING_NAMES.filter(name => name !== 'GOOGLE_MAPS_KEY'))(
    'names the setting %s when it is missing',
    name => {
      delete configMock[name];
      const result = readConfig();
      expect(result.ok).toBe(false);
      if (!result.ok && result.failure.kind === 'config') {
        expect(result.failure.missing).toEqual([name]);
      }
    },
  );

  it('runs without the map key and reports it as null (U4)', () => {
    delete configMock.GOOGLE_MAPS_KEY;
    const result = readConfig();
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.mapsKey).toBeNull();
    }
  });

  it('treats an empty or blank value as missing and never returns a value', () => {
    configMock.TX_API_SECRET = '';
    configMock.FL_BASE_URL = '   ';
    const result = readConfig();
    expect(result.ok).toBe(false);
    if (!result.ok && result.failure.kind === 'config') {
      expect(result.failure.missing).toEqual(['TX_API_SECRET', 'FL_BASE_URL']);
      expect(JSON.stringify(result.failure)).not.toContain(
        FAKE_SETTINGS.TX_API_LOGIN,
      );
    }
  });

  it('does not refuse an address that is not https', () => {
    configMock.TX_BASE_URL = 'http://tx.example.invalid/webapp/';
    const result = readConfig();
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.servers.TX.baseUrl).toBe(
        'http://tx.example.invalid/webapp',
      );
    }
  });

  it('reports the test run as the build kind under Jest', () => {
    expect(buildKind()).toBe('test');
  });

  it('reports development or release outside the test run', () => {
    const env = process.env.NODE_ENV;
    const dev = (globalThis as { __DEV__?: boolean }).__DEV__;
    try {
      process.env.NODE_ENV = 'development';
      (globalThis as { __DEV__?: boolean }).__DEV__ = true;
      expect(buildKind()).toBe('development');
      (globalThis as { __DEV__?: boolean }).__DEV__ = false;
      expect(buildKind()).toBe('release');
    } finally {
      process.env.NODE_ENV = env;
      (globalThis as { __DEV__?: boolean }).__DEV__ = dev;
    }
  });
});
