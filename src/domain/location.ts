import { fail, ok } from '../core/result';
import type { Result } from '../core/result';
import * as locationSource from '../data/locationSource';
import type { PermissionState } from '../data/locationSource';
import { session as appSession } from './session';
import type { Session } from './session';

export type { PermissionState };

export interface LocationFix {
  latitude: number;
  longitude: number;
  updatedAt: string;
}

/** Contract C4. `lastFix` is an addition: the in-memory position the provider holds. */
export interface LocationProvider {
  /** Always reads a fresh position. */
  currentPosition(): Promise<Result<LocationFix>>;
  permission(): Promise<PermissionState>;
  /** Foreground permission only; the background flag is U7's and is ignored here. */
  requestPermission(background: boolean): Promise<PermissionState>;
  /** Drops the held position. Called when Session publishes signedOut. */
  clear(): void;
  /** The last position read, or null. Memory only. */
  lastFix(): LocationFix | null;
}

export interface LocationDeps {
  source: Pick<
    typeof locationSource,
    'checkPermission' | 'askPermission' | 'readPosition'
  >;
  session: Pick<Session, 'onSignedOut'>;
  now: () => Date;
}

export function createLocationProvider(
  overrides: Partial<LocationDeps> = {},
): LocationProvider {
  const deps: LocationDeps = {
    source: locationSource,
    session: appSession,
    now: () => new Date(),
    ...overrides,
  };
  let held: LocationFix | null = null;
  let generation = 0;

  const clear = (): void => {
    generation += 1;
    held = null;
  };
  deps.session.onSignedOut(clear);

  return {
    async currentPosition() {
      const started = generation;
      if ((await deps.source.checkPermission()) === 'denied') {
        return fail({
          kind: 'notAllowed',
          reason: locationSource.MSG_LOCATION_REFUSED,
        });
      }
      const read = await deps.source.readPosition();
      if (!read.ok) {
        return fail(read.failure);
      }
      const fix: LocationFix = {
        latitude: read.value.latitude,
        longitude: read.value.longitude,
        updatedAt: deps.now().toISOString(),
      };
      // A sign-out during the read means this position belongs to no one.
      if (started === generation) {
        held = fix;
      }
      return ok(fix);
    },
    permission: () => deps.source.checkPermission(),
    requestPermission: () => deps.source.askPermission(),
    clear,
    lastFix: () => held,
  };
}

export const locationProvider: LocationProvider = createLocationProvider();
