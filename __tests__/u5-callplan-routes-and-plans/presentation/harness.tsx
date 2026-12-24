import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import type { LatLng } from '../../../src/core/geo';
import { ok } from '../../../src/core/result';
import { createDirectionsSource } from '../../../src/data/directionsSource';
import { createPlanningStore } from '../../../src/data/planningStore';
import { createTickStore } from '../../../src/data/tickStore';
import { createAgentDirectory } from '../../../src/domain/agentDirectory';
import { createCallPlanServices } from '../../../src/domain/callPlanServices';
import type { CallPlanServices } from '../../../src/domain/callPlanServices';
import type { LocationProvider } from '../../../src/domain/location';
import { createMetricsProvider } from '../../../src/domain/metricsProvider';
import type { Session } from '../../../src/domain/session';
import { CallPlanProvider } from '../../../src/presentation/providers/CallPlanProvider';
import { ServicesProvider } from '../../../src/presentation/providers/ServicesProvider';
import { configMock } from '../../u1-app-skeleton/mocks/config';
import { renderWithProviders } from '../../u1-app-skeleton/presentation/helpers';
import {
  byKey,
  gatewayOf,
  signedInSession,
} from '../../u4-callplan-search-and-schedule/helpers';
import type { Decide } from '../../u4-callplan-search-and-schedule/helpers';
import { fetchOf, NOW, ORIGIN_NEAR, TEST_MAP_KEY } from '../fixtures';
import type { FetchCall, FetchImpl } from '../fixtures';

const mounted: ReactTestRenderer.ReactTestRenderer[] = [];

/** Unmounts every tree rendered by this harness. */
export async function unmountAll(): Promise<void> {
  const trees = mounted.splice(0, mounted.length);
  await ReactTestRenderer.act(async () => {
    trees.forEach(tree => tree.unmount());
    await Promise.resolve();
  });
}

/** A location provider that always answers with the given position. */
export function fakeLocation(position: LatLng | null): LocationProvider {
  const fix = position ? { ...position, updatedAt: NOW.toISOString() } : null;
  return {
    currentPosition: async () =>
      fix
        ? ok(fix)
        : { ok: false, failure: { kind: 'notAllowed', reason: 'No position' } },
    permission: async () => 'granted',
    requestPermission: async () => 'granted',
    clear: () => undefined,
    lastFix: () => null,
  };
}

export interface Rendered {
  renderer: ReactTestRenderer.ReactTestRenderer;
  session: Session;
  services: CallPlanServices;
  requests: { key: string; form?: Record<string, string> }[];
  fetchCalls: FetchCall[];
}

export interface Options {
  kind?: 'development' | 'release';
  decide?: Decide;
  /** Answers for Google Directions, by call number from 1. */
  directions?: (url: string, call: number) => unknown;
  fetchImpl?: FetchImpl;
  now?: Date;
  origin?: LatLng | null;
  /** Runs before the screen is rendered, for example to fill the scheduler. */
  before?: (services: CallPlanServices) => Promise<void>;
}

/** Renders a U5 screen over scripted server, Google and tablet answers. */
export async function renderU5(
  element: React.ReactElement,
  {
    kind = 'development',
    decide = byKey({}),
    directions = () => ({ status: 'ZERO_RESULTS', routes: [] }),
    fetchImpl,
    now = NOW,
    origin = ORIGIN_NEAR,
    before,
  }: Options = {},
): Promise<Rendered> {
  configMock.GOOGLE_MAPS_KEY = TEST_MAP_KEY;
  const session = await signedInSession();
  const { gateway, requests } = gatewayOf(kind, decide);
  const google = fetchOf(directions);
  const services = createCallPlanServices({
    gateway,
    session,
    store: createPlanningStore(),
    now: () => now,
    directions: createDirectionsSource({
      readKey: () => TEST_MAP_KEY,
      fetchImpl: fetchImpl ?? google.fetchImpl,
    }),
    ticks: createTickStore({ now: () => now }),
  });
  if (before) {
    await before(services);
  }
  const home = {
    metrics: createMetricsProvider({ gateway, session, now: () => now }),
    agents: createAgentDirectory({ gateway, session }),
    location: fakeLocation(origin),
  };
  const rendered = await renderWithProviders(
    <ServicesProvider services={home}>
      <CallPlanProvider services={services}>{element}</CallPlanProvider>
    </ServicesProvider>,
    { session },
  );
  mounted.push(rendered.renderer);
  return {
    renderer: rendered.renderer,
    session,
    services,
    requests: requests as Rendered['requests'],
    fetchCalls: google.calls,
  };
}

/** Lets pending promises, timers of the immediate kind and effects settle inside act. */
export async function settleAll(times = 10): Promise<void> {
  await ReactTestRenderer.act(async () => {
    for (let i = 0; i < times; i += 1) {
      await new Promise<void>(resolve => setImmediate(() => resolve()));
    }
  });
}
