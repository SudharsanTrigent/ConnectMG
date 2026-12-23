import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { createGeocodingSource } from '../../../src/data/geocodingSource';
import { createPlanningStore } from '../../../src/data/planningStore';
import { createAgentDirectory } from '../../../src/domain/agentDirectory';
import { createCallPlanServices } from '../../../src/domain/callPlanServices';
import type { CallPlanServices } from '../../../src/domain/callPlanServices';
import { createLocationProvider } from '../../../src/domain/location';
import { createMetricsProvider } from '../../../src/domain/metricsProvider';
import type { Session } from '../../../src/domain/session';
import { CallPlanProvider } from '../../../src/presentation/providers/CallPlanProvider';
import { ServicesProvider } from '../../../src/presentation/providers/ServicesProvider';
import { configMock } from '../../u1-app-skeleton/mocks/config';
import { renderWithProviders } from '../../u1-app-skeleton/presentation/helpers';
import { NOW, R3_ONE_WEEK, R5_NORMAL } from '../fixtures';
import { byKey, gatewayOf, signedInSession } from '../helpers';
import type { Decide } from '../helpers';

const mounted: ReactTestRenderer.ReactTestRenderer[] = [];

/** Unmounts every tree rendered by this harness. */
export async function unmountAll(): Promise<void> {
  const trees = mounted.splice(0, mounted.length);
  await ReactTestRenderer.act(async () => {
    trees.forEach(tree => tree.unmount());
    await Promise.resolve();
  });
}

export const MAP_KEY = 'test-map-key-0123456789abcdef';

export interface Rendered {
  renderer: ReactTestRenderer.ReactTestRenderer;
  session: Session;
  services: CallPlanServices;
  requests: { key: string; params?: unknown }[];
}

export const DEFAULT_ANSWERS = {
  getCallPlan: R3_ONE_WEEK,
  locationSearch: R5_NORMAL,
  updateVisits: { ok: true },
};

/** Renders the element over a gateway of the given build kind with scripted answers. */
export async function renderCallPlan(
  element: React.ReactElement,
  {
    kind = 'development',
    decide = byKey(DEFAULT_ANSWERS),
    geocode,
    now = NOW,
    before,
  }: {
    kind?: 'development' | 'release';
    decide?: Decide;
    geocode?: (url: string) => unknown;
    now?: Date;
    /** Runs before the screen is rendered, for example to store results. */
    before?: (services: CallPlanServices) => Promise<void>;
  } = {},
): Promise<Rendered> {
  configMock.GOOGLE_MAPS_KEY = MAP_KEY;
  const session = await signedInSession();
  const { gateway, requests } = gatewayOf(kind, decide);
  const geocoding = createGeocodingSource({
    readKey: () => MAP_KEY,
    fetchImpl: async url => ({
      ok: true,
      status: 200,
      json: async () => (geocode ? geocode(url) : { status: 'ZERO_RESULTS' }),
    }),
  });
  const services = createCallPlanServices({
    gateway,
    session,
    store: createPlanningStore(),
    geocoding,
    now: () => now,
  });
  if (before) {
    await before(services);
  }
  const home = {
    metrics: createMetricsProvider({ gateway, session, now: () => now }),
    agents: createAgentDirectory({ gateway, session }),
    location: createLocationProvider({ session }),
  };
  const rendered = await renderWithProviders(
    <ServicesProvider services={home}>
      <CallPlanProvider services={services}>{element}</CallPlanProvider>
    </ServicesProvider>,
    { session },
  );
  mounted.push(rendered.renderer);
  return { renderer: rendered.renderer, session, services, requests };
}

/** Lets pending promises and effects settle inside act. */
export async function settleAll(times = 8): Promise<void> {
  await ReactTestRenderer.act(async () => {
    for (let i = 0; i < times; i += 1) {
      await new Promise<void>(resolve => setImmediate(() => resolve()));
    }
  });
}
