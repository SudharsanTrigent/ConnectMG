import { directionsSource as appDirections } from '../data/directionsSource';
import type { DirectionsSource } from '../data/directionsSource';
import { gateway as appGateway } from '../data/gateway';
import type { ServerGateway } from '../data/gateway';
import { geocodingSource as appGeocoding } from '../data/geocodingSource';
import type { GeocodingSource } from '../data/geocodingSource';
import { planningStore as appStore } from '../data/planningStore';
import type { PlanningStore } from '../data/planningStore';
import { tickStore as appTicks } from '../data/tickStore';
import type { TickStore } from '../data/tickStore';
import { createCallPlanLookup } from './callPlanLookup';
import type { CallPlanLookup } from './callPlanLookup';
import { createCallPlanReads } from './callPlanReads';
import type { CallPlanReads } from './callPlanReads';
import { createPlanService } from './planService';
import type { PlanService } from './planService';
import { createRoutePlanner } from './routePlanner';
import type { RoutePlanner } from './routePlanner';
import { createScheduler } from './scheduler';
import type { Scheduler } from './scheduler';
import { session as appSession } from './session';
import type { Session } from './session';
import { createWorkService } from './workWeek';
import type { WorkService } from './workWeek';

/** Everything the Call Plan screens use that is not U2's Agents and Location. */
export interface CallPlanServices {
  reads: CallPlanReads;
  lookup: CallPlanLookup;
  scheduler: Scheduler;
  store: PlanningStore;
  geocoding: GeocodingSource;
  now: () => Date;
  /** Route for one day (U5). */
  planner: RoutePlanner;
  /** Create Call Plan and Update Call Plan; one instance for every screen (U5). */
  plan: PlanService;
  /** The Work view's week read and ticks (U5). */
  work: WorkService;
}

export interface CallPlanServicesDeps {
  gateway: Pick<ServerGateway, 'send'>;
  session: Session;
  store: PlanningStore;
  geocoding: GeocodingSource;
  now: () => Date;
  directions: DirectionsSource;
  ticks: TickStore;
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
    directions: appDirections,
    ticks: appTicks,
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
  const plan = createPlanService({
    gateway: deps.gateway,
    session: deps.session,
    reads,
    scheduler,
    lookup,
    store: deps.store,
  });
  const work = createWorkService({
    reads,
    ticks: deps.ticks,
    session: deps.session,
    now: deps.now,
  });
  return {
    reads,
    lookup,
    scheduler,
    store: deps.store,
    geocoding: deps.geocoding,
    now: deps.now,
    planner: createRoutePlanner(deps.directions),
    plan,
    work,
  };
}

/** The app's own services, shared by every screen. */
export const callPlanServices: CallPlanServices = createCallPlanServices();
