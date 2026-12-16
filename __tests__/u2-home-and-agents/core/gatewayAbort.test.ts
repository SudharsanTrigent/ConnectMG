import { createGateway } from '../../../src/data/gateway';
import type { ServerCall } from '../../../src/data/gateway';
import type { Transport } from '../../../src/data/transport';

const CALL: ServerCall = {
  serverCode: 'TX',
  path: '/callPlan/',
  action: 'visitStats',
  form: { action: 'visitStats', username: 'u2.test.rep' },
};
const parseAny = (body: unknown): unknown => body;

function gatewayWith(http: Transport) {
  return createGateway({ buildKind: () => 'release', httpTransport: http });
}

describe('Gateway abort signal (R-01)', () => {
  it('returns the ordinary network failure with no warning line for a call aborted before it starts', async () => {
    const http = jest.fn<ReturnType<Transport>, Parameters<Transport>>();
    const controller = new AbortController();
    controller.abort();
    const result = await gatewayWith(http).send(
      { ...CALL, signal: controller.signal },
      parseAny,
    );
    expect(result).toEqual({ ok: false, failure: { kind: 'network' } });
    expect(http).not.toHaveBeenCalled();
    expect(console.warn).not.toHaveBeenCalled();
  });

  it('ends a call in progress at once when it is aborted, with no warning line', async () => {
    const http: Transport = () => new Promise(() => {});
    const controller = new AbortController();
    const pending = gatewayWith(http).send(
      { ...CALL, signal: controller.signal },
      parseAny,
    );
    controller.abort();
    expect(await pending).toEqual({ ok: false, failure: { kind: 'network' } });
    expect(console.warn).not.toHaveBeenCalled();
  });

  it('passes the signal to the transport', async () => {
    const http = jest.fn(async () => ({ status: 200, body: {} }));
    const controller = new AbortController();
    await gatewayWith(http).send(
      { ...CALL, signal: controller.signal },
      parseAny,
    );
    expect(http).toHaveBeenCalledWith(
      expect.objectContaining({ signal: controller.signal }),
    );
  });

  it('still logs a real network failure', async () => {
    const http: Transport = async () => {
      throw new Error('boom');
    };
    const controller = new AbortController();
    const result = await gatewayWith(http).send(
      { ...CALL, signal: controller.signal },
      parseAny,
    );
    expect(result).toEqual({ ok: false, failure: { kind: 'network' } });
    expect(console.warn).toHaveBeenCalledTimes(1);
  });

  it('is harmless to abort after the answer arrived', async () => {
    const http = jest.fn(async () => ({ status: 200, body: { done: true } }));
    const controller = new AbortController();
    const result = await gatewayWith(http).send(
      { ...CALL, signal: controller.signal },
      parseAny,
    );
    controller.abort();
    expect(result).toEqual({ ok: true, value: { done: true } });
    expect(console.warn).not.toHaveBeenCalled();
  });

  it('keeps the old behavior for a call with no signal', async () => {
    const http = jest.fn(async () => ({ status: 200, body: { done: true } }));
    const result = await gatewayWith(http).send(CALL, parseAny);
    expect(result.ok).toBe(true);
  });
});
