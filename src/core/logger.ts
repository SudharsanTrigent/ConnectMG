import type { FailureKind, ServerCode } from './result';

/**
 * The only way code writes a log line (NFR1.8).
 * It accepts an event name, a failure kind and a server code and nothing else:
 * no form body, no headers, no URL, no free text.
 */
export type LogEvent =
  | 'config.missing'
  | 'gateway.failure'
  | 'gateway.blocked'
  | 'prospects.importFailed'
  | 'session.restore'
  | 'session.signIn'
  | 'session.signOut'
  | 'session.switch'
  | 'route.failure'
  | 'plan.failure'
  | 'plan.dropped'
  | 'store.failure'
  | 'theme.saveFailed';

export type LogLevel = 'info' | 'warn' | 'error';

export function log(
  level: LogLevel,
  event: LogEvent,
  kind?: FailureKind,
  server?: ServerCode,
): void {
  // Release builds keep warnings and errors only.
  if (!__DEV__ && level === 'info') {
    return;
  }
  const parts = [`[connectmg] ${event}`];
  if (kind) {
    parts.push(`kind=${kind}`);
  }
  if (server) {
    parts.push(`server=${server}`);
  }
  const line = parts.join(' ');
  if (level === 'error') {
    console.error(line);
  } else if (level === 'warn') {
    console.warn(line);
  } else {
    console.log(line);
  }
}
