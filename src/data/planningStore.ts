import { sha256Hex } from '../core/sha256';
import type { ServerCode } from '../core/result';
import { SERVER_CODES } from '../core/result';
import { DAYS } from '../domain/callPlan';
import type {
  CallPlanCopy,
  Centre,
  CopyStatus,
  Day,
  PlannedVisit,
  ScheduledAgent,
  SchedulerDays,
  SchedulerState,
  SearchResults,
  StoredFilter,
} from '../domain/callPlan';
import * as localStore from './localStore';

/**
 * The scheduler, the last search results and the call plan copy, as JSON over
 * the U1 local store (NFR1.9, NFR1.10, NFR1.11, NFR1.14; NFR Design R-03, R-07).
 * Keys: `callplan.<server>.<userHash>.<kind>`. The raw username is not in a key.
 * A record that fails its shape check is removed and read as empty.
 */
type Kind = 'scheduler' | 'results' | 'copy';
const KINDS: Kind[] = ['scheduler', 'results', 'copy'];

type Obj = Record<string, unknown>;

function isObject(value: unknown): value is Obj {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

const isText = (value: unknown): value is string => typeof value === 'string';
const isNumberOrNull = (value: unknown): boolean =>
  value === null || (typeof value === 'number' && Number.isFinite(value));

/** The first 16 hex characters of the SHA-256 of the lower-cased username. */
export function userHash(username: string): string {
  return sha256Hex(username.trim().toLowerCase()).slice(0, 16);
}

export function storeKey(
  server: ServerCode,
  username: string,
  kind: Kind,
): string {
  return `callplan.${server}.${userHash(username)}.${kind}`;
}

// ---- shape checks ----

function isAgent(value: unknown): value is ScheduledAgent {
  return (
    isObject(value) &&
    isText(value.agentNumber) &&
    value.agentNumber.length > 0 &&
    isText(value.name) &&
    isText(value.address) &&
    isText(value.city) &&
    isText(value.state) &&
    isText(value.zip) &&
    (value.status === 'A' || value.status === 'S' || value.status === 'C') &&
    isNumberOrNull(value.latitude) &&
    isNumberOrNull(value.longitude) &&
    (value.savedVisitId === undefined || isText(value.savedVisitId))
  );
}

function isDays(value: unknown): value is SchedulerDays {
  return (
    isObject(value) &&
    DAYS.every(day => Array.isArray(value[day]) && value[day].every(isAgent))
  );
}

function isSchedulerState(value: unknown): value is SchedulerState {
  return (
    isObject(value) &&
    isText(value.weekStart) &&
    isDays(value.days) &&
    DAYS.includes(value.selectedDay as Day)
  );
}

function isCentre(value: unknown): value is Centre {
  return (
    isObject(value) &&
    typeof value.latitude === 'number' &&
    Number.isFinite(value.latitude) &&
    typeof value.longitude === 'number' &&
    Number.isFinite(value.longitude)
  );
}

function isFilter(value: unknown): value is StoredFilter {
  return (
    isObject(value) &&
    isObject(value.statuses) &&
    typeof value.statuses.active === 'boolean' &&
    typeof value.statuses.suspended === 'boolean' &&
    typeof value.statuses.cancelled === 'boolean' &&
    typeof value.assignedToMe === 'boolean' &&
    typeof value.radius === 'number' &&
    typeof value.maxAgents === 'number' &&
    (value.centre === null || isCentre(value.centre)) &&
    (value.centreName === undefined || isText(value.centreName))
  );
}

function isResults(value: unknown): value is SearchResults {
  return (
    isObject(value) &&
    Array.isArray(value.agents) &&
    value.agents.every(isAgent) &&
    isFilter(value.filter) &&
    isText(value.searchedAt)
  );
}

function isVisit(value: unknown): value is PlannedVisit {
  return (
    isObject(value) &&
    isText(value.visitId) &&
    isText(value.date) &&
    DAYS.includes(value.day as Day) &&
    isText(value.agentNumber) &&
    isText(value.agentName) &&
    isText(value.status) &&
    isNumberOrNull(value.latitude) &&
    isNumberOrNull(value.longitude) &&
    Array.isArray(value.hours)
  );
}

const COPY_STATUSES: CopyStatus[] = ['loaded', 'empty', 'error', 'missing'];

function isCopy(value: unknown): value is CallPlanCopy {
  return (
    isObject(value) &&
    COPY_STATUSES.includes(value.status as CopyStatus) &&
    (value.loadedAt === null || isText(value.loadedAt)) &&
    isObject(value.visitsByDate) &&
    Object.values(value.visitsByDate).every(
      list => Array.isArray(list) && list.every(isVisit),
    )
  );
}

export const MISSING_COPY: CallPlanCopy = {
  status: 'missing',
  loadedAt: null,
  visitsByDate: {},
};

export interface PlanningStore {
  /** Every saved week of the scheduler, by Monday. */
  loadScheduler(
    server: ServerCode,
    username: string,
  ): Promise<Record<string, SchedulerState>>;
  saveSchedulerWeek(
    server: ServerCode,
    username: string,
    state: SchedulerState,
  ): Promise<void>;
  removeSchedulerWeek(
    server: ServerCode,
    username: string,
    weekStart: string,
  ): Promise<void>;
  /** Removes scheduler weeks that start before the given Monday. */
  removePastWeeks(
    server: ServerCode,
    username: string,
    currentMonday: string,
  ): Promise<void>;
  loadResults(
    server: ServerCode,
    username: string,
  ): Promise<SearchResults | null>;
  saveResults(
    server: ServerCode,
    username: string,
    results: SearchResults,
  ): Promise<void>;
  clearResults(server: ServerCode, username: string): Promise<void>;
  /** A missing or corrupt copy is `missing`. */
  loadCopy(server: ServerCode, username: string): Promise<CallPlanCopy>;
  saveCopy(
    server: ServerCode,
    username: string,
    copy: CallPlanCopy,
  ): Promise<void>;
  /** Resolves when every queued write has finished (sign-out, R-03). */
  drain(): Promise<void>;
  /** Removes every record of one user on both servers, and the held centres. */
  clearUser(username: string): Promise<void>;
}

export interface PlanningStoreDeps {
  read: (key: string) => Promise<string | null>;
  write: (key: string, value: string) => Promise<unknown>;
  remove: (keys: string[]) => Promise<void>;
}

export function createPlanningStore(
  overrides: Partial<PlanningStoreDeps> = {},
): PlanningStore {
  const deps: PlanningStoreDeps = {
    read: localStore.readText,
    write: localStore.writeText,
    remove: localStore.removeTexts,
    ...overrides,
  };
  // Writes to one key run one after the other, so an older copy never lands last.
  const queues = new Map<string, Promise<unknown>>();
  // A position-based centre is never stored; it is held here for the session.
  const heldCentres = new Map<string, Centre>();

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

  async function readJson<T>(
    key: string,
    check: (value: unknown) => value is T,
  ): Promise<T | null> {
    const text = await deps.read(key);
    if (text === null) {
      return null;
    }
    try {
      const parsed: unknown = JSON.parse(text);
      if (check(parsed)) {
        return parsed;
      }
    } catch {
      // fall through: the record is removed below
    }
    await deps.remove([key]);
    return null;
  }

  const isWeeks = (value: unknown): value is Record<string, SchedulerState> =>
    isObject(value) &&
    Object.keys(value).every(week => isSchedulerState(value[week]));

  async function updateWeeks(
    key: string,
    change: (weeks: Record<string, SchedulerState>) => void,
  ): Promise<void> {
    await enqueue(key, async () => {
      const weeks = (await readJson(key, isWeeks)) ?? {};
      change(weeks);
      if (Object.keys(weeks).length === 0) {
        await deps.remove([key]);
      } else {
        await deps.write(key, JSON.stringify(weeks));
      }
    });
  }

  return {
    async loadScheduler(server, username) {
      const key = storeKey(server, username, 'scheduler');
      // A pending write finishes first, so a read sees the latest state.
      await (queues.get(key) ?? Promise.resolve());
      return (await readJson(key, isWeeks)) ?? {};
    },

    saveSchedulerWeek(server, username, state) {
      return updateWeeks(storeKey(server, username, 'scheduler'), weeks => {
        weeks[state.weekStart] = state;
      });
    },

    removeSchedulerWeek(server, username, weekStart) {
      return updateWeeks(storeKey(server, username, 'scheduler'), weeks => {
        delete weeks[weekStart];
      });
    },

    removePastWeeks(server, username, currentMonday) {
      return updateWeeks(storeKey(server, username, 'scheduler'), weeks => {
        Object.keys(weeks)
          .filter(week => week < currentMonday)
          .forEach(week => delete weeks[week]);
      });
    },

    async loadResults(server, username) {
      const key = storeKey(server, username, 'results');
      await (queues.get(key) ?? Promise.resolve());
      const stored = await readJson(key, isResults);
      if (stored === null) {
        return null;
      }
      const held = heldCentres.get(key);
      if (stored.filter.centre === null && held) {
        return { ...stored, filter: { ...stored.filter, centre: held } };
      }
      return stored;
    },

    saveResults(server, username, results) {
      const key = storeKey(server, username, 'results');
      const { centre, centreName } = results.filter;
      // The centre is stored only when it came from the place search.
      const stored: SearchResults = {
        ...results,
        filter: {
          ...results.filter,
          centre: centreName === undefined ? null : centre,
        },
      };
      if (centreName === undefined && centre !== null) {
        heldCentres.set(key, centre);
      } else {
        heldCentres.delete(key);
      }
      return enqueue(key, async () => {
        await deps.write(key, JSON.stringify(stored));
      });
    },

    clearResults(server, username) {
      const key = storeKey(server, username, 'results');
      heldCentres.delete(key);
      return enqueue(key, () => deps.remove([key]));
    },

    async loadCopy(server, username) {
      const key = storeKey(server, username, 'copy');
      await (queues.get(key) ?? Promise.resolve());
      return (await readJson(key, isCopy)) ?? MISSING_COPY;
    },

    saveCopy(server, username, copy) {
      const key = storeKey(server, username, 'copy');
      return enqueue(key, async () => {
        await deps.write(key, JSON.stringify(copy));
      });
    },

    async drain() {
      for (let round = 0; round < 10 && queues.size > 0; round += 1) {
        await Promise.all(Array.from(queues.values()));
      }
    },

    async clearUser(username) {
      const keys = SERVER_CODES.flatMap(server =>
        KINDS.map(kind => storeKey(server, username, kind)),
      );
      keys.forEach(key => heldCentres.delete(key));
      await deps.remove(keys);
    },
  };
}

export const planningStore: PlanningStore = createPlanningStore();
