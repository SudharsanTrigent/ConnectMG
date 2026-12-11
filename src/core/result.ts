/**
 * Shared result and failure types (contract C0).
 * A provider call returns a value or a typed failure and never throws across a boundary.
 */

export type ServerCode = 'TX' | 'FL';

export const SERVER_CODES: readonly ServerCode[] = ['TX', 'FL'];

export function isServerCode(value: unknown): value is ServerCode {
  return value === 'TX' || value === 'FL';
}

export type Failure =
  | { kind: 'network' }
  | { kind: 'rejected'; message: string }
  | { kind: 'server'; status: number; message: string }
  | { kind: 'blocked' }
  | { kind: 'config'; missing: string[] }
  | { kind: 'blockedByGuard'; actionKey: string }
  | { kind: 'notAllowed'; reason: string }
  | { kind: 'invalid'; field?: string; message: string };

export type FailureKind = Failure['kind'];

export type Result<T> =
  | { ok: true; value: T }
  | { ok: false; failure: Failure };

export function ok<T>(value: T): Result<T> {
  return { ok: true, value };
}

export function fail<T = never>(failure: Failure): Result<T> {
  return { ok: false, failure };
}

/** A plain sentence a rep can read, for any failure. Never carries a secret. */
export function failureMessage(failure: Failure): string {
  switch (failure.kind) {
    case 'network':
      return 'No connection. Check the network and try again.';
    case 'rejected':
      return failure.message;
    case 'server':
      return failure.message;
    case 'blocked':
    case 'blockedByGuard':
      return 'This change is not sent from a development build.';
    case 'config':
      return `Missing setting: ${failure.missing.join(', ')}`;
    case 'notAllowed':
      return failure.reason;
    case 'invalid':
      return failure.message;
  }
}
