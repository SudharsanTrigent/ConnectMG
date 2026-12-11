import React, { createContext, useContext, useSyncExternalStore } from 'react';
import { session as appSession } from '../../domain/session';
import type { Session, SessionState } from '../../domain/session';

export interface SessionContextValue {
  state: SessionState;
  session: Session;
}

const SessionReactContext = createContext<SessionContextValue | null>(null);

interface Props {
  children: React.ReactNode;
  session?: Session;
}

export function SessionProvider({ children, session = appSession }: Props) {
  const state = useSyncExternalStore(session.subscribe, session.getState);
  return (
    <SessionReactContext.Provider value={{ state, session }}>
      {children}
    </SessionReactContext.Provider>
  );
}

export function useSession(): SessionContextValue {
  const value = useContext(SessionReactContext);
  if (!value) {
    throw new Error('useSession must be used inside SessionProvider');
  }
  return value;
}
