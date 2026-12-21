import { gateway as appGateway } from '../data/gateway';
import type { ServerGateway } from '../data/gateway';
import { geocodingSource as appGeocoding } from '../data/geocodingSource';
import type { GeocodingSource } from '../data/geocodingSource';
import { planningStore as appStore } from '../data/planningStore';
import type { PlanningStore } from '../data/planningStore';
import { createCallPlanLookup } from './callPlanLookup';
import type { CallPlanLookup } from './callPlanLookup';
import { createCallPlanReads } from './callPlanReads';
import type { CallPlanReads } from './callPlanReads';
import { createScheduler } from './scheduler';
import type { Scheduler } from './scheduler';
import { session as appSession } from './session';
import type { Session } from './session';

/** Everything the Call Plan screens use that is not U2's Agents and Location. */
export interface CallPlanServices {
  reads: CallPlanReads;
  lookup: CallPlanLookup;
  scheduler: Scheduler;
  store: PlanningStore;
  geocoding: GeocodingSource;
  now: () => Date;
}

export interface CallPlanServicesDeps {
  gateway: Pick<ServerGateway, 'send'>;
  session: Session;
  store: PlanningStore;
  geocoding: GeocodingSource;
  now: () => Date;
}

/**
 * Registers the sign-out clear (NFR Design R-03): queued writes finish first,
 * then every record of the user is removed on both servers. The username is
 * remembered while signed in, because Session has forgotten it when `signedOut`
 * is published.
 */
export function registerPlanningSignOut(
  session: Pick<Session, 'subscribe' | 'currentUser' | 'onSignedOut'>,
  store: Pick<PlanningStore, 'drain' | 'clearUser'>,
): () => void {
  let lastUser: string | null = session.currentUser()?.username ?? null;
  const stopWatching = session.subscribe(() => {
    const user = session.currentUser();
    if (user) {
      lastUser = user.username;
    }
  });
  const stopSignOut = session.onSignedOut(() => {
    const user = lastUser;
    lastUser = null;
    void store
      .drain()
      .then(() => (user ? store.clearUser(user) : undefined))
      .catch(() => undefined);
  });
  return () => {
    stopWatching();
    stopSignOut();
  };
}

export function createCallPlanServices(
  overrides: Partial<CallPlanServicesDeps> = {},
): CallPlanServices {
  const deps: CallPlanServicesDeps = {
    gateway: appGateway,
    session: appSession,
    store: appStore,
    geocoding: appGeocoding,
    now: () => new Date(),
    ...overrides,
  };
  const reads = createCallPlanReads({
    gateway: deps.gateway,
    session: deps.session,
    now: deps.now,
  });
  const lookup = createCallPlanLookup({
    reads,
    store: deps.store,
    session: deps.session,
    now: deps.now,
  });
  const scheduler = createScheduler({
    gateway: deps.gateway,
    session: deps.session,
    store: deps.store,
    reads,
    lookup,
  });
  registerPlanningSignOut(deps.session, deps.store);
  return {
    reads,
    lookup,
    scheduler,
    store: deps.store,
    geocoding: deps.geocoding,
    now: deps.now,
  };
}

/** The app's own services, shared by every screen. */
export const callPlanServices: CallPlanServices = createCallPlanServices();
