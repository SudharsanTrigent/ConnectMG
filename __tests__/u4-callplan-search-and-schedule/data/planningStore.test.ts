import {
  createPlanningStore,
  storeKey,
  userHash,
} from '../../../src/data/planningStore';
import type {
  CallPlanCopy,
  SchedulerState,
  SearchResults,
} from '../../../src/domain/callPlan';
import { emptyDays } from '../../../src/domain/scheduleRules';
import {
  asyncStorageControl,
  seedStorage,
  storedKeys,
  storedValue,
} from '../../u1-app-skeleton/mocks/asyncStorage';
import { TEST_USERNAME, plannedVisit, summary } from '../fixtures';

const week = (weekStart: string, agents: string[] = []): SchedulerState => {
  const days = emptyDays();
  days.MON = agents.map(n => summary(n));
  return { weekStart, days, selectedDay: 'MON' };
};

const results = (centreName?: string): SearchResults => ({
  agents: [summary('900001')],
  filter: {
    statuses: { active: true, suspended: true, cancelled: false },
    assignedToMe: true,
    radius: 400,
    maxAgents: 200,
    centre: { latitude: 31.5, longitude: -97.25 },
    ...(centreName === undefined ? {} : { centreName }),
  },
  searchedAt: '2026-12-16T09:00:00.000Z',
});

describe('planning store', () => {
  it('keeps records per server and user hash with no raw username in a key', async () => {
    const store = createPlanningStore();
    await store.saveSchedulerWeek('TX', TEST_USERNAME, week('2026-12-14'));
    await store.saveSchedulerWeek(
      'FL',
      TEST_USERNAME,
      week('2026-12-14', ['1']),
    );
    await store.saveCopy('TX', TEST_USERNAME, {
      status: 'empty',
      loadedAt: '2026-12-16T09:00:00.000Z',
      visitsByDate: {},
    });
    const hash = userHash(TEST_USERNAME);
    expect(hash).toHaveLength(16);
    expect(userHash(' TEST.rep ')).toBe(hash);
    expect(storedKeys()).toEqual([
      `callplan.FL.${hash}.scheduler`,
      `callplan.TX.${hash}.copy`,
      `callplan.TX.${hash}.scheduler`,
    ]);
    expect(storedKeys().join(' ').toLowerCase()).not.toContain('test.rep');
    const tx = await store.loadScheduler('TX', TEST_USERNAME);
    const fl = await store.loadScheduler('FL', TEST_USERNAME);
    expect(tx['2026-12-14'].days.MON).toHaveLength(0);
    expect(fl['2026-12-14'].days.MON).toHaveLength(1);
  });

  it('matches a known SHA-256 value', () => {
    // sha256("abc") is ba7816bf 8f01cfea 414140de 5dae2223 b00361a3 96177a9c b410ff61 f20015ad
    expect(userHash('abc')).toBe('ba7816bf8f01cfea');
  });

  it('removes a corrupt record and reads it as empty', async () => {
    const store = createPlanningStore();
    const schedulerKey = storeKey('TX', TEST_USERNAME, 'scheduler');
    const copyKey = storeKey('TX', TEST_USERNAME, 'copy');
    const resultsKey = storeKey('TX', TEST_USERNAME, 'results');
    seedStorage({
      [schedulerKey]: '{"2026-12-14": {"weekStart": 5}}',
      [copyKey]: 'not json',
      [resultsKey]: '{"agents": [{}]}',
    });
    expect(await store.loadScheduler('TX', TEST_USERNAME)).toEqual({});
    expect((await store.loadCopy('TX', TEST_USERNAME)).status).toBe('missing');
    expect(await store.loadResults('TX', TEST_USERNAME)).toBeNull();
    expect(storedKeys()).toEqual([]);
  });

  it('queues writes to one key so the last write holds the latest state', async () => {
    const store = createPlanningStore();
    await Promise.all([
      store.saveSchedulerWeek('TX', TEST_USERNAME, week('2026-12-14', ['1'])),
      store.saveSchedulerWeek('TX', TEST_USERNAME, week('2026-12-21', ['2'])),
      store.saveSchedulerWeek(
        'TX',
        TEST_USERNAME,
        week('2026-12-14', ['1', '3']),
      ),
    ]);
    const loaded = await store.loadScheduler('TX', TEST_USERNAME);
    expect(Object.keys(loaded).sort()).toEqual(['2026-12-14', '2026-12-21']);
    expect(loaded['2026-12-14'].days.MON.map(a => a.agentNumber)).toEqual([
      '1',
      '3',
    ]);
  });

  it('drains a pending write and then clears the user on both servers', async () => {
    const store = createPlanningStore();
    await store.saveCopy('FL', TEST_USERNAME, {
      status: 'empty',
      loadedAt: null,
      visitsByDate: {},
    });
    await store.saveResults('TX', TEST_USERNAME, results('A Place'));
    const pending = store.saveSchedulerWeek(
      'TX',
      TEST_USERNAME,
      week('2026-12-14', ['1']),
    );
    await store.drain();
    await store.clearUser(TEST_USERNAME);
    await pending;
    expect(storedKeys()).toEqual([]);
    // A second user's record is not touched.
    await store.saveCopy('TX', 'other.rep', {
      status: 'empty',
      loadedAt: null,
      visitsByDate: {},
    });
    await store.clearUser(TEST_USERNAME);
    expect(storedKeys()).toHaveLength(1);
  });

  it('removes scheduler weeks that start before the current Monday', async () => {
    const store = createPlanningStore();
    await store.saveSchedulerWeek(
      'TX',
      TEST_USERNAME,
      week('2026-12-07', ['1']),
    );
    await store.saveSchedulerWeek(
      'TX',
      TEST_USERNAME,
      week('2026-12-14', ['2']),
    );
    await store.removePastWeeks('TX', TEST_USERNAME, '2026-12-14');
    expect(Object.keys(await store.loadScheduler('TX', TEST_USERNAME))).toEqual(
      ['2026-12-14'],
    );
    await store.removePastWeeks('TX', TEST_USERNAME, '2027-01-04');
    expect(storedKeys()).toEqual([]);
  });

  it('never stores a position-based centre but keeps it for the session', async () => {
    const store = createPlanningStore();
    await store.saveResults('TX', TEST_USERNAME, results());
    const text = storedValue(storeKey('TX', TEST_USERNAME, 'results')) ?? '';
    expect(text).not.toContain('31.5');
    expect(JSON.parse(text).filter.centre).toBeNull();
    const loaded = await store.loadResults('TX', TEST_USERNAME);
    expect(loaded?.filter.centre).toEqual({
      latitude: 31.5,
      longitude: -97.25,
    });
    // A place-search centre is stored with its name.
    await store.saveResults('TX', TEST_USERNAME, results('A Place'));
    const stored = storedValue(storeKey('TX', TEST_USERNAME, 'results')) ?? '';
    expect(JSON.parse(stored).filter.centre).toEqual({
      latitude: 31.5,
      longitude: -97.25,
    });
    await store.clearResults('TX', TEST_USERNAME);
    expect(await store.loadResults('TX', TEST_USERNAME)).toBeNull();
  });

  it('round-trips the call plan copy and survives a failing storage', async () => {
    const store = createPlanningStore();
    const copy: CallPlanCopy = {
      status: 'loaded',
      loadedAt: '2026-12-16T09:00:00.000Z',
      visitsByDate: {
        '2026-12-16': [plannedVisit('7001', '900101', '2026-12-16')],
      },
    };
    await store.saveCopy('TX', TEST_USERNAME, copy);
    expect(await store.loadCopy('TX', TEST_USERNAME)).toEqual(copy);
    asyncStorageControl.failGet = true;
    expect((await store.loadCopy('TX', TEST_USERNAME)).status).toBe('missing');
  });
});
