import React, { createContext, useContext, useMemo } from 'react';
import {
  agentDirectory,
  createAgentDirectory,
} from '../../domain/agentDirectory';
import type { AgentDirectory } from '../../domain/agentDirectory';
import {
  createLocationProvider,
  locationProvider,
} from '../../domain/location';
import type { LocationProvider } from '../../domain/location';
import {
  createMetricsProvider,
  metricsProvider,
} from '../../domain/metricsProvider';
import type { MetricsProvider } from '../../domain/metricsProvider';
import { session as appSession } from '../../domain/session';
import type { Session } from '../../domain/session';
import { useSession } from './SessionProvider';

/** The Metrics, Agents and Location providers that the Home hooks use. */
export interface Services {
  metrics: MetricsProvider;
  agents: AgentDirectory;
  location: LocationProvider;
}

const built = new WeakMap<Session, Services>();

/**
 * The services for a session. The app's own session gets the shared providers;
 * any other session (a test) gets its own, built once and listening to it.
 */
export function servicesFor(session: Session): Services {
  if (session === appSession) {
    return {
      metrics: metricsProvider,
      agents: agentDirectory,
      location: locationProvider,
    };
  }
  let services = built.get(session);
  if (!services) {
    services = {
      metrics: createMetricsProvider({ session }),
      agents: createAgentDirectory({ session }),
      location: createLocationProvider({ session }),
    };
    built.set(session, services);
  }
  return services;
}

const ServicesContext = createContext<Services | null>(null);

interface Props {
  children: React.ReactNode;
  services: Services;
}

/** Overrides the services, for tests. The app does not need it. */
export function ServicesProvider({ children, services }: Props) {
  return (
    <ServicesContext.Provider value={services}>
      {children}
    </ServicesContext.Provider>
  );
}

export function useServices(): Services {
  const override = useContext(ServicesContext);
  const { session } = useSession();
  return useMemo(() => override ?? servicesFor(session), [override, session]);
}
