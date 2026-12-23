import {
  GEOCODE_URL,
  MSG_GEOCODE_FAILED,
  createGeocodingSource,
} from '../../../src/data/geocodingSource';
import { GEO_DENIED, GEO_OK, GEO_OK_EMPTY, GEO_ZERO } from '../fixtures';

const KEY = 'test-geocoding-key-0123456789';

function answering(body: unknown, status = 200) {
  const calls: string[] = [];
  const source = createGeocodingSource({
    readKey: () => KEY,
    fetchImpl: async url => {
      calls.push(url);
      return {
        ok: status >= 200 && status < 300,
        status,
        json: async () => body,
      };
    },
  });
  return { source, calls };
}

describe('geocoding source', () => {
  it('returns the first result with its centre and full address', async () => {
    const { source, calls } = answering(GEO_OK);
    const result = await source.search('1 TEST Plaza');
    expect(result).toEqual({
      ok: true,
      value: {
        centre: { latitude: 31.5, longitude: -97.25 },
        address: '1 TEST Plaza, Testville, TX 00001, USA',
      },
    });
    expect(calls).toHaveLength(1);
    expect(calls[0].startsWith(`${GEOCODE_URL}?address=1%20TEST%20Plaza`)).toBe(
      true,
    );
  });

  it('treats ZERO_RESULTS and an empty OK as no place', async () => {
    expect(await answering(GEO_ZERO).source.search('x')).toEqual({
      ok: true,
      value: null,
    });
    expect(await answering(GEO_OK_EMPTY).source.search('x')).toEqual({
      ok: true,
      value: null,
    });
  });

  it('treats any other status, a bad shape or an HTTP error as a failure', async () => {
    const denied = await answering(GEO_DENIED).source.search('x');
    expect(denied).toEqual({
      ok: false,
      failure: { kind: 'server', status: 200, message: MSG_GEOCODE_FAILED },
    });
    expect((await answering('junk').source.search('x')).ok).toBe(false);
    expect(
      (
        await answering({
          status: 'OK',
          results: [{ geometry: { location: { lat: 'a', lng: 2 } } }],
        }).source.search('x')
      ).ok,
    ).toBe(false);
    expect((await answering(GEO_OK, 500).source.search('x')).ok).toBe(false);
  });

  it('names the missing setting when there is no key and sends nothing', async () => {
    const fetchImpl = jest.fn();
    const source = createGeocodingSource({ readKey: () => null, fetchImpl });
    expect(await source.search('x')).toEqual({
      ok: false,
      failure: { kind: 'config', missing: ['GOOGLE_MAPS_KEY'] },
    });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('fails with the network failure after 20 seconds', async () => {
    jest.useFakeTimers();
    try {
      let aborted = false;
      const source = createGeocodingSource({
        readKey: () => KEY,
        fetchImpl: (_url, init) =>
          new Promise((_resolve, reject) => {
            init.signal.addEventListener('abort', () => {
              aborted = true;
              reject(new Error('aborted'));
            });
          }),
      });
      const pending = source.search('x');
      await jest.advanceTimersByTimeAsync(19999);
      expect(aborted).toBe(false);
      await jest.advanceTimersByTimeAsync(2);
      expect(await pending).toEqual({
        ok: false,
        failure: { kind: 'network' },
      });
      expect(aborted).toBe(true);
    } finally {
      jest.useRealTimers();
    }
  });

  it('fails with the network failure when fetch rejects', async () => {
    const source = createGeocodingSource({
      readKey: () => KEY,
      fetchImpl: () => Promise.reject(new Error(`boom ${KEY}`)),
    });
    const result = await source.search('x');
    expect(result).toEqual({ ok: false, failure: { kind: 'network' } });
    expect(JSON.stringify(result)).not.toContain(KEY);
  });

  it('never logs the typed place or the key', async () => {
    const typed = 'TEST Secret Place 12345';
    await answering(GEO_DENIED).source.search(typed);
    await createGeocodingSource({
      readKey: () => KEY,
      fetchImpl: () => Promise.reject(new Error(typed)),
    }).search(typed);
    const lines = [
      ...(console.warn as jest.Mock).mock.calls,
      ...(console.error as jest.Mock).mock.calls,
      ...(console.log as jest.Mock).mock.calls,
    ]
      .flat()
      .join(' ');
    expect(lines).toContain('gateway.failure');
    expect(lines).not.toContain(typed);
    expect(lines).not.toContain(KEY);
    expect(lines).not.toContain('Secret');
  });
});
