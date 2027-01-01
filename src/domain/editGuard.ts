import type { BuildKind } from '../config/config';
import { log } from '../core/logger';

export const MSG_DEV_BUILD =
  'Development build: changes are not sent to the server.';
export const MSG_EDITING_NOT_SET_UP = 'Editing is not set up in this build.';

export type EditVerdict =
  | { allowed: true }
  | { allowed: false; reason: string };

/**
 * The edit guard (NFR1.1 to NFR1.4, Edit Safety Rule). Three checks in order:
 * 1. the build kind is `release`; 2. the test account setting is present;
 * 3. the signed-in username differs from it, ignoring spaces at the ends and
 * letter case. It fails closed: no signed-in user refuses. It reads no network
 * and logs one refusal line with no name, agent or value.
 */
export function editVerdict(
  kind: BuildKind,
  username: string | null,
  testAccount: string | null,
): EditVerdict {
  if (kind !== 'release') {
    log('warn', 'gateway.blocked', 'blockedByGuard');
    return { allowed: false, reason: MSG_DEV_BUILD };
  }
  const setting = testAccount?.trim() ?? '';
  if (setting.length === 0) {
    log('warn', 'gateway.blocked', 'notAllowed');
    return { allowed: false, reason: MSG_EDITING_NOT_SET_UP };
  }
  const user = username?.trim() ?? '';
  if (user.length === 0 || user.toLowerCase() === setting.toLowerCase()) {
    log('warn', 'gateway.blocked', 'notAllowed');
    return { allowed: false, reason: MSG_DEV_BUILD };
  }
  return { allowed: true };
}
