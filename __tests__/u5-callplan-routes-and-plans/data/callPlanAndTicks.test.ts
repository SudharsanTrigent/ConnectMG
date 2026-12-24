import {
  buildCreateCallPlanCall,
  buildGetCallPlanCall,
} from '../../../src/data/callPlanSource';
import { classifyCall } from '../../../src/data/gateway';
import { clearForSignOut } from '../../../src/data/localStore';
import { storeKey } from '../../../src/data/planningStore';
import {
  createTickStore,
  MSG_TOO_MANY_TICKS,
  tickStoreKey,
  weekOfTickKey,
} from '../../../src/data/tickStore';
import {
  asyncStorageControl,
  seedStorage,
  storedKeys,
  storedValue,
} from '../../u1-app-skeleton/mocks/asyncStorage';
import { gatewayOf } from '../../u4-callplan-search-and-schedule/helpers';
import { NEXT_WEEK, NOW, PAST_WEEK, TEST_USERNAME, WEEK } from '../fixtures';

const store = () => createTickStore({ now: () => NOW });

describe('createCallPlan form', () => {
  const payload = [
    { checkin_date: 20261214, visits: [{ id: 7001 }, { number: '900002' }] },
  ];

  it('is built exactly and classed as a write, while getCallPlan is a read', () => {
    const call = buildCreateCallPlanCall('TX', TEST_USERNAME, payload);
    expect(call).toEqual({
      serverCode: 'TX',
      path: '/callPlan/',
      action: 'createCallPlan',
      form: {
        action: 'createCallPlan',
        username: 'test.rep',
        call_plan: JSON.stringify(payload),
      },
    });
    expect(classifyCall(call)).toBe('write');
    expect(
      classifyCall(
        buildGetCallPlanCall('TX', TEST_USERNAME, '20261214', '20261218'),
      ),
    ).toBe('read');
  });

  it('passes the guard in a development build and is sent to the transport with the form fields', async () => {
    const { gateway, requests } = gatewayOf('development', () => ({
      ok: true,
    }));
    const sent = await gateway.send(
      buildCreateCallPlanCall('TX', TEST_USERNAME, payload),
      () => 'done',
    );
    expect(sent.ok).toBe(true);
    expect(requests).toHaveLength(1);
    expect(requests[0].key).toBe('createCallPlan');
    expect(Object.keys(requests[0].form).sort()).toEqual([
      'action',
      'call_plan',
      'username',
    ]);
  });

  it('is sent in a release build with the form fields and nothing else', async () => {
    const { gateway, requests } = gatewayOf('release', () => ({ ok: true }));
    const sent = await gateway.send(
      buildCreateCallPlanCall('FL', TEST_USERNAME, payload),
      () => 'done',
    );
    expect(sent.ok).toBe(true);
    expect(requests).toHaveLength(1);
    expect(Object.keys(requests[0].form).sort()).toEqual([
      'action',
      'call_plan',
      'username',
    ]);
  });
});

describe('tick store', () => {
  it('keeps ticks apart per server, user and week', async () => {
    const ticks = store();
    await ticks.set('TX', 'Test.Rep', WEEK, 'a', true);
    await ticks.set('FL', 'Test.Rep', WEEK, 'b', true);
    await ticks.set('TX', 'other.rep', WEEK, 'c', true);
    await ticks.set('TX', 'Test.Rep', NEXT_WEEK, 'd', true);
    expect([...(await ticks.load('TX', 'Test.Rep', WEEK))]).toEqual(['a']);
    expect([...(await ticks.load('FL', 'Test.Rep', WEEK))]).toEqual(['b']);
    expect([...(await ticks.load('TX', 'other.rep', WEEK))]).toEqual(['c']);
    expect([...(await ticks.load('TX', 'Test.Rep', NEXT_WEEK))]).toEqual(['d']);
    // The key holds a hash of the user, not the user name.
    expect(storedKeys().join(',')).not.toContain('Test.Rep');
    expect(storedKeys().join(',')).not.toContain('test.rep');
    expect(weekOfTickKey(tickStoreKey('TX', 'Test.Rep', WEEK))).toBe(WEEK);
  });

  it('unticks, and removes the key when the last tick goes', async () => {
    const ticks = store();
    const key = tickStoreKey('TX', 'Test.Rep', WEEK);
    await ticks.set('TX', 'Test.Rep', WEEK, 'a', true);
    await ticks.set('TX', 'Test.Rep', WEEK, 'a', true);
    expect(JSON.parse(storedValue(key) as string)).toEqual(['a']);
    await ticks.set('TX', 'Test.Rep', WEEK, 'a', false);
    expect(storedValue(key)).toBeUndefined();
  });

  it('removes a corrupt value and starts the week with no ticks', async () => {
    const key = tickStoreKey('TX', 'Test.Rep', WEEK);
    seedStorage({ [key]: '{"not":"a list"}' });
    expect((await store().load('TX', 'Test.Rep', WEEK)).size).toBe(0);
    expect(storedValue(key)).toBeUndefined();
    seedStorage({ [key]: 'not json' });
    expect((await store().load('TX', 'Test.Rep', WEEK)).size).toBe(0);
    seedStorage({ [key]: '[1,2]' });
    expect((await store().load('TX', 'Test.Rep', WEEK)).size).toBe(0);
    expect(storedValue(key)).toBeUndefined();
  });

  it('refuses a tick over 1,000 and keeps the existing ones', async () => {
    const key = tickStoreKey('TX', 'Test.Rep', WEEK);
    const full = Array.from({ length: 1000 }, (_, i) => `t${i}`);
    seedStorage({ [key]: JSON.stringify(full) });
    const ticks = store();
    const refused = await ticks.set('TX', 'Test.Rep', WEEK, 'extra', true);
    expect(!refused.ok && refused.failure).toEqual({
      kind: 'notAllowed',
      reason: MSG_TOO_MANY_TICKS,
    });
    expect(JSON.parse(storedValue(key) as string)).toHaveLength(1000);
    // Unticking still works at the cap.
    expect((await ticks.set('TX', 'Test.Rep', WEEK, 't1', false)).ok).toBe(
      true,
    );
  });

  it('reports a failed save', async () => {
    const ticks = store();
    asyncStorageControl.failSet = true;
    const result = await ticks.set('TX', 'Test.Rep', WEEK, 'a', true);
    expect(result.ok).toBe(false);
  });

  it('cleans up finished weeks of any server and user, on first use and on demand', async () => {
    seedStorage({
      [tickStoreKey('TX', 'Test.Rep', PAST_WEEK)]: '["old"]',
      [tickStoreKey('FL', 'other.rep', '2026-11-30')]: '["older"]',
      [tickStoreKey('TX', 'Test.Rep', WEEK)]: '["now"]',
      [tickStoreKey('TX', 'Test.Rep', NEXT_WEEK)]: '["later"]',
      'callPlanTicks:broken': '["x"]',
      unrelated: 'keep',
    });
    const ticks = store();
    await ticks.load('TX', 'Test.Rep', WEEK);
    expect(storedKeys()).toEqual(
      [
        tickStoreKey('TX', 'Test.Rep', WEEK),
        tickStoreKey('TX', 'Test.Rep', NEXT_WEEK),
        'unrelated',
      ].sort(),
    );
    seedStorage({ [tickStoreKey('TX', 'Test.Rep', PAST_WEEK)]: '["again"]' });
    await ticks.cleanup();
    expect(storedKeys()).not.toContain(
      tickStoreKey('TX', 'Test.Rep', PAST_WEEK),
    );
  });

  it('drops ticks whose visit left the week after a read', async () => {
    const ticks = store();
    await ticks.set('TX', 'Test.Rep', WEEK, 'keep', true);
    await ticks.set('TX', 'Test.Rep', WEEK, 'gone', true);
    const kept = await ticks.pruneWeek(
      'TX',
      'Test.Rep',
      WEEK,
      new Set(['keep']),
    );
    expect([...kept]).toEqual(['keep']);
    expect([...(await ticks.load('TX', 'Test.Rep', WEEK))]).toEqual(['keep']);
  });
});

describe('sign-out and ticks', () => {
  it('keeps a callPlanTicks key and removes U4 planning keys', async () => {
    const tickKey = tickStoreKey('TX', 'Test.Rep', WEEK);
    seedStorage({
      [tickKey]: '["a"]',
      [storeKey('TX', 'Test.Rep', 'scheduler')]: '{}',
      [storeKey('TX', 'Test.Rep', 'copy')]: '{}',
      user_record: '{}',
      theme_mode: 'light',
    });
    const cleared = await clearForSignOut();
    expect(cleared.ok).toBe(true);
    expect(storedKeys()).toEqual([tickKey, 'theme_mode'].sort());
  });
});
