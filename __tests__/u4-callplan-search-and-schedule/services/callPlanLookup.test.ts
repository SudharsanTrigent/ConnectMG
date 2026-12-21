import { createPlanningStore } from '../../../src/data/planningStore';
import { createCallPlanServices } from '../../../src/domain/callPlanServices';
import { NOW, R3_FAILING, R3_ONE_WEEK } from '../fixtures';
import { byKey, gatewayOf, signedInSession, tick } from '../helpers';
import { storedKeys } from '../../u1-app-skeleton/mocks/asyncStorage';

async function setup(
  decide = byKey({ getCallPlan: R3_ONE_WEEK }),
  start = NOW,
) {
  const session = await signedInSession();
  const { gateway, requests } = gatewayOf('development', decide);
  const store = createPlanningStore();
  const clock = { now: start };
  const services = createCallPlanServices({
    gateway,
    session,
    store,
    now: () => clock.now,
  });
  return { session, requests, clock, ...services };
}

const planCalls = (requests: { key: string }[]): number =>
  requests.filter(r => r.key === 'getCallPlan').length;

describe('call plan lookup', () => {
  it('answers from a copy loaded today with no call', async () => {
    const { lookup, requests } = await setup();
    await lookup.refresh();
    expect(planCalls(requests)).toBe(1);
    const found = await lookup.todaysVisitId('900102');
    expect(found).toEqual({ ok: true, value: '7002' });
    // 900101 is planned on Monday, not today: visit type A.
    expect(await lookup.todaysVisitId('900101')).toEqual({
      ok: true,
      value: null,
    });
    expect(await lookup.todaysVisitId('999999')).toEqual({
      ok: true,
      value: null,
    });
    expect(planCalls(requests)).toBe(1);
  });

  it('runs one refresh when the copy was loaded yesterday', async () => {
    const { lookup, requests, clock } = await setup();
    await lookup.refresh();
    clock.now = new Date(2026, 11, 17, 8, 0, 0);
    expect(planCalls(requests)).toBe(1);
    const [a, b] = await Promise.all([
      lookup.todaysVisitId('900102'),
      lookup.todaysVisitId('900101'),
    ]);
    expect(planCalls(requests)).toBe(2);
    // On the 17th the visit planned for the 16th is no longer today's.
    expect(a).toEqual({ ok: true, value: null });
    expect(b).toEqual({ ok: true, value: null });
  });

  it('runs one refresh when no copy exists', async () => {
    const { lookup, requests } = await setup();
    const found = await lookup.todaysVisitId('900102');
    expect(found).toEqual({ ok: true, value: '7002' });
    expect(planCalls(requests)).toBe(1);
  });

  it('returns the failure when the refresh fails, never visit type A', async () => {
    const { lookup } = await setup(byKey({ getCallPlan: R3_FAILING }));
    const found = await lookup.todaysVisitId('900102');
    expect(found.ok).toBe(false);
    if (!found.ok) {
      expect(found.failure.kind).toBe('server');
    }
  });

  it('keeps the old copy and marks it error when a refresh fails', async () => {
    let failing = false;
    const { lookup, clock } = await setup(request =>
      request.key === 'getCallPlan' ? (failing ? R3_FAILING : R3_ONE_WEEK) : {},
    );
    await lookup.refresh();
    failing = true;
    clock.now = new Date(2026, 11, 16, 11, 0, 0);
    await expect(lookup.refresh()).resolves.toBeUndefined();
    const copy = await lookup.copy();
    expect(copy.status).toBe('error');
    expect(Object.keys(copy.visitsByDate)).toEqual([
      '2026-12-14',
      '2026-12-16',
    ]);
  });

  it('skips a Home refresh within one minute of a load', async () => {
    const { lookup, requests, clock } = await setup();
    await lookup.refresh({ skipIfRecent: true });
    expect(planCalls(requests)).toBe(1);
    clock.now = new Date(NOW.getTime() + 59000);
    await lookup.refresh({ skipIfRecent: true });
    expect(planCalls(requests)).toBe(1);
    clock.now = new Date(NOW.getTime() + 61000);
    await lookup.refresh({ skipIfRecent: true });
    expect(planCalls(requests)).toBe(2);
    // A plain refresh always reads.
    await lookup.refresh();
    expect(planCalls(requests)).toBe(3);
  });

  it('marks an empty answer as empty and still answers type A', async () => {
    const { lookup } = await setup(byKey({ getCallPlan: [] }));
    await lookup.refresh();
    expect((await lookup.copy()).status).toBe('empty');
    expect(await lookup.todaysVisitId('900102')).toEqual({
      ok: true,
      value: null,
    });
  });

  it('clears the copy at sign-out and reads for the new server after a switch', async () => {
    const { lookup, requests, session, store } = await setup();
    await lookup.refresh();
    expect((await lookup.copy()).status).toBe('loaded');
    await session.switchServer('FL');
    await Promise.resolve();
    await tick();
    expect(requests.filter(r => r.key === 'getCallPlan')).toHaveLength(2);
    expect(requests[requests.length - 1].url).toContain('fl.example');
    await session.signOut();
    await store.drain();
    await tick();
    expect((await lookup.copy()).status).toBe('missing');
    expect(storedKeys().filter(key => key.startsWith('callplan.'))).toEqual([]);
  });
});
