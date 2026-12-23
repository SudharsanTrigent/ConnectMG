import { MAX_TICKS_PER_WEEK } from '../config/settings';
import { fail, ok } from '../core/result';
import type { Result, ServerCode } from '../core/result';
import { mondayIso } from '../domain/weeks';
import * as localStore from './localStore';
import { userHash } from './planningStore';

/**
 * Ticks of the Work view, kept on the tablet only (NFR1.12 to NFR1.15).
 * Keys: `callPlanTicks:<server>:<userHash>:<weekStart>`; the value is a JSON
 * array of tick keys. Sign-out keeps these keys (U1's KEPT_PREFIXES). A value
 * that is not an array of texts is removed and read as no ticks.
 */
export const TICK_PREFIX = 'callPlanTicks:';
export const MSG_TOO_MANY_TICKS = 'Too many ticks for this week';

export function tickStoreKey(
  server: ServerCode,
  username: string,
  weekStart: string,
): string {
  return `${TICK_PREFIX}${server}:${userHash(username)}:${weekStart}`;
}

/** The week Monday written in a tick key, or null when the key is malformed. */
export function weekOfTickKey(key: string): string | null {
  const parts = key.split(':');
  return parts.length === 4 &&
    parts[0] + ':' === TICK_PREFIX &&
    /^\d{4}-\d{2}-\d{2}$/.test(parts[3])
    ? parts[3]
    : null;
}

export interface TickStore {
  load(
    server: ServerCode,
    username: string,
    weekStart: string,
  ): Promise<Set<string>>;
  /** Ticks or unticks one visit. A week holds at most 1,000 ticks. */
  set(
    server: ServerCode,
    username: string,
    weekStart: string,
    tick: string,
    ticked: boolean,
  ): Promise<Result<void>>;
  /** Drops ticks whose visit is no longer in the week; returns what is left. */
  pruneWeek(
    server: ServerCode,
    username: string,
    weekStart: string,
    validTicks: ReadonlySet<string>,
  ): Promise<Set<string>>;
  /** Removes the ticks of every week before this week's Monday, for any server and user. */
  cleanup(): Promise<void>;
  /** Resolves when every queued write has finished. */
  drain(): Promise<void>;
}

export interface TickStoreDeps {
  read: (key: string) => Promise<string | null>;
  write: (key: string, value: string) => Promise<unknown>;
  remove: (keys: string[]) => Promise<void>;
  listKeys: () => Promise<string[]>;
  now: () => Date;
}

function textList(value: unknown): string[] | null {
  return Array.isArray(value) && value.every(item => typeof item === 'string')
    ? (value as string[])
    : null;
}

export function createTickStore(
  overrides: Partial<TickStoreDeps> = {},
): TickStore {
  const deps: TickStoreDeps = {
    read: localStore.readText,
    write: localStore.writeText,
    remove: localStore.removeTexts,
    listKeys: localStore.listKeys,
    now: () => new Date(),
    ...overrides,
  };
  // Writes to one key run one after the other.
  const queues = new Map<string, Promise<unknown>>();
  let cleaned = false;

  function enqueue<T>(key: string, work: () => Promise<T>): Promise<T> {
    const previous = queues.get(key) ?? Promise.resolve();
    const next = previous.then(work, work);
    const tail = next.catch(() => undefined);
    queues.set(key, tail);
    void tail.then(() => {
      if (queues.get(key) === tail) {
        queues.delete(key);
      }
    });
    return next;
  }

  async function readList(key: string): Promise<string[]> {
    const text = await deps.read(key);
    if (text === null) {
      return [];
    }
    try {
      const list = textList(JSON.parse(text));
      if (list) {
        return list;
      }
    } catch {
      // fall through: the value is removed below
    }
    await deps.remove([key]);
    return [];
  }

  /** False when the tablet could not save the list. */
  async function writeList(key: string, list: string[]): Promise<boolean> {
    if (list.length === 0) {
      await deps.remove([key]);
      return true;
    }
    const written = (await deps.write(key, JSON.stringify(list))) as
      | { ok?: boolean }
      | undefined;
    return written?.ok !== false;
  }

  async function cleanup(): Promise<void> {
    cleaned = true;
    const monday = mondayIso(deps.now());
    const keys = (await deps.listKeys()).filter(key =>
      key.startsWith(TICK_PREFIX),
    );
    const doomed = keys.filter(key => {
      const week = weekOfTickKey(key);
      return week === null || week < monday;
    });
    if (doomed.length > 0) {
      await deps.remove(doomed);
    }
  }

  /** The cleanup runs the first time the store is used in an app session (NFR1.14). */
  async function firstUse(): Promise<void> {
    if (!cleaned) {
      await cleanup();
    }
  }

  return {
    async load(server, username, weekStart) {
      await firstUse();
      const key = tickStoreKey(server, username, weekStart);
      await (queues.get(key) ?? Promise.resolve());
      return new Set(await readList(key));
    },

    async set(server, username, weekStart, tick, ticked) {
      await firstUse();
      const key = tickStoreKey(server, username, weekStart);
      return enqueue(key, async (): Promise<Result<void>> => {
        const list = await readList(key);
        const has = list.includes(tick);
        if (ticked && !has) {
          if (list.length >= MAX_TICKS_PER_WEEK) {
            return fail({ kind: 'notAllowed', reason: MSG_TOO_MANY_TICKS });
          }
          list.push(tick);
        } else if (!ticked && has) {
          list.splice(list.indexOf(tick), 1);
        } else {
          return ok(undefined);
        }
        return (await writeList(key, list))
          ? ok(undefined)
          : fail({
              kind: 'notAllowed',
              reason: 'Could not save to this tablet.',
            });
      });
    },

    async pruneWeek(server, username, weekStart, validTicks) {
      await firstUse();
      const key = tickStoreKey(server, username, weekStart);
      return enqueue(key, async () => {
        const list = await readList(key);
        const kept = list.filter(tick => validTicks.has(tick));
        if (kept.length !== list.length) {
          await writeList(key, kept);
        }
        return new Set(kept);
      });
    },

    cleanup,

    async drain() {
      for (let round = 0; round < 10 && queues.size > 0; round += 1) {
        await Promise.all(Array.from(queues.values()));
      }
    },
  };
}

export const tickStore: TickStore = createTickStore();
