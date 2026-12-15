import {
  KEY_LAST_VIEWED,
  KEY_RECENT_FL,
  KEY_RECENT_TX,
  createRecentStore,
} from '../../../src/data/recentStore';
import type { RecentAgent } from '../../../src/domain/agents';
import {
  asyncStorageControl,
  asyncStorageMock,
  seedStorage,
  storedKeys,
  storedValue,
} from '../../u1-app-skeleton/mocks/asyncStorage';

function agent(number: string): RecentAgent {
  return {
    agentNumber: number,
    name: `TEST Agency ${number}`,
    city: 'Testville',
    state: 'TX',
    status: 'A',
    viewedAt: '2026-12-16T10:00:00.000Z',
  };
}

describe('recent store', () => {
  it('puts the newest agent first and removes an earlier entry for the same agent', async () => {
    const store = createRecentStore();
    await store.add('TX', agent('900001'));
    await store.add('TX', agent('900002'));
    await store.add('TX', agent('900001'));
    const list = await store.list('TX');
    expect(list.map(a => a.agentNumber)).toEqual(['900001', '900002']);
  });

  it('keeps at most 19 agents', async () => {
    const store = createRecentStore();
    for (let i = 0; i < 25; i += 1) {
      await store.add('TX', agent(String(900000 + i)));
    }
    const list = await store.list('TX');
    expect(list).toHaveLength(19);
    expect(list[0].agentNumber).toBe('900024');
    expect(list[18].agentNumber).toBe('900006');
  });

  it('keeps a separate list and key for each server', async () => {
    const store = createRecentStore();
    await store.add('TX', agent('900001'));
    await store.add('FL', agent('900002'));
    expect((await store.list('TX')).map(a => a.agentNumber)).toEqual([
      '900001',
    ]);
    expect((await store.list('FL')).map(a => a.agentNumber)).toEqual([
      '900002',
    ]);
    expect(storedKeys()).toEqual([KEY_RECENT_FL, KEY_RECENT_TX]);
  });

  it('reads a saved list from storage', async () => {
    seedStorage({ [KEY_RECENT_TX]: JSON.stringify([agent('900007')]) });
    const list = await createRecentStore().list('TX');
    expect(list[0].agentNumber).toBe('900007');
  });

  it('treats an unreadable list as empty and replaces it on the next add', async () => {
    seedStorage({ [KEY_RECENT_TX]: '{not json' });
    const store = createRecentStore();
    expect(await store.list('TX')).toEqual([]);
    await store.add('TX', agent('900001'));
    expect(JSON.parse(storedValue(KEY_RECENT_TX) as string)).toHaveLength(1);
  });

  it('drops stored entries that are not in the right shape', async () => {
    seedStorage({
      [KEY_RECENT_TX]: JSON.stringify([agent('900001'), { agentNumber: 5 }, 7]),
    });
    expect(await createRecentStore().list('TX')).toHaveLength(1);
    seedStorage({ [KEY_RECENT_FL]: JSON.stringify({ not: 'a list' }) });
    expect(await createRecentStore().list('FL')).toEqual([]);
  });

  it('keeps the list in memory when the write fails and reports the failure', async () => {
    const store = createRecentStore();
    asyncStorageControl.failSet = true;
    const result = await store.add('TX', agent('900001'));
    expect(result.ok).toBe(false);
    expect((await store.list('TX')).map(a => a.agentNumber)).toEqual([
      '900001',
    ]);
  });

  it('saves and reads the last viewed agent, and clears it on its own', async () => {
    const store = createRecentStore();
    expect(await store.lastViewed()).toBeNull();
    await store.setLastViewed('900001');
    expect(await store.lastViewed()).toBe('900001');
    await store.clearLastViewed();
    expect(await store.lastViewed()).toBeNull();
  });

  it('clears both lists and the last viewed agent at sign-out', async () => {
    const store = createRecentStore();
    await store.add('TX', agent('900001'));
    await store.add('FL', agent('900002'));
    await store.setLastViewed('900001');
    expect(storedKeys()).toEqual([
      KEY_LAST_VIEWED,
      KEY_RECENT_FL,
      KEY_RECENT_TX,
    ]);
    await store.clear();
    expect(storedKeys()).toEqual([]);
    expect(await store.list('TX')).toEqual([]);
  });

  it('writes only the five-field entries and a time, never a position or search text', async () => {
    const store = createRecentStore();
    await store.add('TX', agent('900001'));
    const writes = asyncStorageMock.setItem.mock.calls.map(call => call[1]);
    expect(writes).toHaveLength(1);
    const entry = JSON.parse(writes[0])[0];
    expect(Object.keys(entry).sort()).toEqual([
      'agentNumber',
      'city',
      'name',
      'state',
      'status',
      'viewedAt',
    ]);
  });
});
