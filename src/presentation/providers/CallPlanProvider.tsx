import React, { createContext, useContext, useMemo } from 'react';
import {
  callPlanServices,
  createCallPlanServices,
} from '../../domain/callPlanServices';
import type { CallPlanServices } from '../../domain/callPlanServices';
import { session as appSession } from '../../domain/session';
import type { Session } from '../../domain/session';
import { useSession } from './SessionProvider';

const built = new WeakMap<Session, CallPlanServices>();

/**
 * The call plan services for a session. The app's own session gets the shared
 * ones; any other session (a test) gets its own, built once.
 */
export function callPlanFor(session: Session): CallPlanServices {
  if (session === appSession) {
    return callPlanServices;
  }
  let services = built.get(session);
  if (!services) {
    services = createCallPlanServices({ session });
    built.set(session, services);
  }
  return services;
}

const CallPlanContext = createContext<CallPlanServices | null>(null);

interface Props {
  children: React.ReactNode;
  services: CallPlanServices;
}

/** Overrides the call plan services, for tests. The app does not need it. */
export function CallPlanProvider({ children, services }: Props) {
  return (
    <CallPlanContext.Provider value={services}>
      {children}
    </CallPlanContext.Provider>
  );
}

export function useCallPlan(): CallPlanServices {
  const override = useContext(CallPlanContext);
  const { session } = useSession();
  return useMemo(() => override ?? callPlanFor(session), [override, session]);
}
