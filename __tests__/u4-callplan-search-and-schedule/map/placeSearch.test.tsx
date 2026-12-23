import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { createGeocodingSource } from '../../../src/data/geocodingSource';
import { createCallPlanServices } from '../../../src/domain/callPlanServices';
import { usePlaceSearch } from '../../../src/presentation/hooks/usePlaceSearch';
import type { PlaceState } from '../../../src/presentation/hooks/usePlaceSearch';
import { CallPlanProvider } from '../../../src/presentation/providers/CallPlanProvider';
import { renderWithProviders } from '../../u1-app-skeleton/presentation/helpers';
import { GEO_DENIED, GEO_OK, GEO_ZERO } from '../fixtures';

function setup(body: unknown, status = 200) {
  const calls: string[] = [];
  const geocoding = createGeocodingSource({
    readKey: () => 'test-geocoding-key-0123456789',
    fetchImpl: async url => {
      calls.push(url);
      return { ok: status === 200, status, json: async () => body };
    },
  });
  const services = createCallPlanServices({ geocoding });
  let api!: ReturnType<typeof usePlaceSearch>;
  function Probe() {
    api = usePlaceSearch();
    return null;
  }
  return {
    calls,
    api: () => api,
    mount: () =>
      renderWithProviders(
        <CallPlanProvider services={services}>
          <Probe />
        </CallPlanProvider>,
      ),
  };
}

async function search(
  h: ReturnType<typeof setup>,
  text: string,
): Promise<PlaceState> {
  let result!: PlaceState;
  await ReactTestRenderer.act(async () => {
    result = await h.api().search(text);
  });
  return result;
}

describe('place search', () => {
  it('makes one call per search and returns the centre and full address', async () => {
    const h = setup(GEO_OK);
    await h.mount();
    expect(h.calls).toHaveLength(0);
    const result = await search(h, '  1 TEST Plaza ');
    expect(h.calls).toHaveLength(1);
    expect(result.status).toBe('found');
    expect(result.centre).toEqual({ latitude: 31.5, longitude: -97.25 });
    expect(result.address).toBe('1 TEST Plaza, Testville, TX 00001, USA');
    expect(h.api().state.status).toBe('found');
  });

  it('sends nothing for an empty search', async () => {
    const h = setup(GEO_OK);
    await h.mount();
    expect((await search(h, '   ')).status).toBe('idle');
    expect(h.calls).toHaveLength(0);
  });

  it('says so when no place is found', async () => {
    const h = setup(GEO_ZERO);
    await h.mount();
    const result = await search(h, 'nowhere');
    expect(result.status).toBe('none');
    expect(result.message).toBe('No place found for this search');
    expect(result.centre).toBeNull();
  });

  it('reports a failure with a message and no centre', async () => {
    const h = setup(GEO_DENIED);
    await h.mount();
    const result = await search(h, 'x');
    expect(result.status).toBe('failed');
    expect(result.centre).toBeNull();
    expect(result.message).toBeTruthy();
  });

  it('can be cleared back to idle', async () => {
    const h = setup(GEO_OK);
    await h.mount();
    await search(h, 'x');
    await ReactTestRenderer.act(async () => h.api().clear());
    expect(h.api().state.status).toBe('idle');
  });
});
