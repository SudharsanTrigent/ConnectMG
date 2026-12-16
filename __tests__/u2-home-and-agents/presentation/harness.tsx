import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { createGateway } from '../../../src/data/gateway';
import type { ServerGateway } from '../../../src/data/gateway';
import type {
  Transport,
  TransportRequest,
  TransportResponse,
} from '../../../src/data/transport';
import { createAgentDirectory } from '../../../src/domain/agentDirectory';
import { createLocationProvider } from '../../../src/domain/location';
import { createMetricsProvider } from '../../../src/domain/metricsProvider';
import type { Session } from '../../../src/domain/session';
import { ServicesProvider } from '../../../src/presentation/providers/ServicesProvider';
import type { Services } from '../../../src/presentation/providers/ServicesProvider';
import { renderWithProviders } from '../../u1-app-skeleton/presentation/helpers';
import { NORMAL_ANSWERS, scriptedGateway, signedInSession } from '../helpers';

const mounted: ReactTestRenderer.ReactTestRenderer[] = [];
const heldCalls: {
  request: TransportRequest;
  release: (answer: TransportResponse) => void;
}[] = [];

/** Unmounts every tree this harness rendered, so no timer or answer touches a torn-down tree. */
export async function unmountAll(): Promise<void> {
  const trees = mounted.splice(0, mounted.length);
  const held = heldCalls.splice(0, heldCalls.length);
  await ReactTestRenderer.act(async () => {
    trees.forEach(tree => tree.unmount());
    // A call still held at the end is answered, so its timeout timer is cleared.
    held.forEach(call => call.release({ status: 200, body: {} }));
    await Promise.resolve();
  });
}

export interface Harness {
  session: Session;
  services: Services;
  requests: TransportRequest[];
}

export function servicesFor(
  session: Session,
  gateway: ServerGateway,
): Services {
  return {
    metrics: createMetricsProvider({
      gateway,
      session,
      now: () => new Date(2026, 11, 16),
    }),
    agents: createAgentDirectory({ gateway, session }),
    location: createLocationProvider({ session }),
  };
}

/** Renders the element with scripted answers for every call. */
export async function renderWith(
  element: React.ReactElement,
  answers: Record<string, unknown> = NORMAL_ANSWERS,
) {
  const session = await signedInSession();
  const { gateway, requests } = scriptedGateway(answers);
  const services = servicesFor(session, gateway);
  const rendered = await renderWithProviders(
    <ServicesProvider services={services}>{element}</ServicesProvider>,
    { session },
  );
  mounted.push(rendered.renderer);
  return { ...rendered, session, services, requests };
}

/** A transport whose answers are decided by a function on each request. */
export function respondWith(
  decide: (request: TransportRequest) => TransportResponse | unknown,
): { gateway: ServerGateway; requests: TransportRequest[] } {
  const requests: TransportRequest[] = [];
  const transport: Transport = async request => {
    requests.push(request);
    const answer = decide(request) as
      | TransportResponse
      | Record<string, unknown>;
    if (
      typeof answer === 'object' &&
      answer !== null &&
      'status' in answer &&
      'body' in answer
    ) {
      return answer as TransportResponse;
    }
    return { status: 200, body: answer };
  };
  return {
    gateway: createGateway({
      buildKind: () => 'development',
      httpTransport: transport,
    }),
    requests,
  };
}

interface Pending {
  request: TransportRequest;
  release: (answer: TransportResponse) => void;
}

/** A transport that holds every call until the test releases it. */
export function heldTransport(): {
  gateway: ServerGateway;
  pending: Pending[];
} {
  const pending: Pending[] = [];
  const transport: Transport = request =>
    new Promise<TransportResponse>(resolve => {
      const entry = { request, release: resolve };
      pending.push(entry);
      heldCalls.push(entry);
    });
  return {
    gateway: createGateway({
      buildKind: () => 'development',
      httpTransport: transport,
    }),
    pending,
  };
}

/** Renders over a given gateway (held or decided by the test). */
export async function renderOver(
  element: React.ReactElement,
  gateway: ServerGateway,
) {
  const session = await signedInSession();
  const services = servicesFor(session, gateway);
  const rendered = await renderWithProviders(
    <ServicesProvider services={services}>{element}</ServicesProvider>,
    { session },
  );
  mounted.push(rendered.renderer);
  return { ...rendered, session, services };
}
