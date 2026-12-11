import { useEffect, useState } from 'react';
import type { Session } from '../../domain/session';

export const SPLASH_MINIMUM_MS = 2000;

/**
 * The 2-second splash and the session check start together; the app routes when
 * both are done, so the wait is the longer of the two, not their sum (NFR7.1).
 */
export function useStartCheck(
  session: Session,
  minimumMs: number = SPLASH_MINIMUM_MS,
): boolean {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let alive = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const minimum = new Promise<void>(resolve => {
      timer = setTimeout(resolve, minimumMs);
    });
    Promise.all([session.restore(), minimum])
      .catch(() => undefined)
      .then(() => {
        if (alive) {
          setReady(true);
        }
      });
    return () => {
      alive = false;
      if (timer) {
        clearTimeout(timer);
      }
    };
  }, [session, minimumMs]);

  return ready;
}
