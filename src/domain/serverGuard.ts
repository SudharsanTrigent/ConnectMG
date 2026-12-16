import type { ServerCode } from '../core/result';
import { session as appSession } from './session';
import type { Session } from './session';

/** What a call started under: the server code and the sign-out epoch (NFR1.8). */
export interface Origin {
  serverCode: ServerCode;
  epoch: number;
}

export type GuardSource = Pick<Session, 'serverCode' | 'epoch'>;

/** Captures the origin when a call starts. */
export function originOf(source: GuardSource = appSession): Origin {
  return { serverCode: source.serverCode(), epoch: source.epoch() };
}

/**
 * True only while both the selected server and the sign-out epoch still match
 * the origin. Every call kind checks its answer with this one helper.
 */
export function isCurrent(
  origin: Origin,
  source: GuardSource = appSession,
): boolean {
  return (
    source.serverCode() === origin.serverCode && source.epoch() === origin.epoch
  );
}
