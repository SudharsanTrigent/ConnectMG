import { createPlanningStore } from '../../../src/data/planningStore';
import { createCallPlanServices } from '../../../src/domain/callPlanServices';
import { MSG_DEV_NOTICE } from '../../../src/domain/scheduler';
import {
  NOW,
  R3_ONE_WEEK,
  TEST_USERNAME,
  planBody,
  summary,
  visitRow,
} from '../fixtures';
import {
  byKey,
  gatewayOf,
  heldGateway,
  settle,
  signedInSession,
  tick,
} from '../helpers';
import type { Decide } from '../helpers';

const WEEK = '2026-12-14';
const keys = (requests: { key: string }[]): string[] =>
  requests.map(r => r.key);

async function setup(
  kind: 'development' | 'release',
  decide: Decide = byKey({ getCallPlan: R3_ONE_WEEK }),
) {
  const session = await signedInSession();
  const { gateway, requests } = gatewayOf(kind, decide);
  const store = createPlanningStore();
  const services = createCallPlanServices({
    gateway,
    session,
    store,
    now: () => NOW,
  });
  return { session, requests, ...services };
}

/** Opens the week in edit mode and applies the saved visits of R3_ONE_WEEK. */
async function openEdit(s: Awaited<ReturnType<typeof setup>>) {
  await s.scheduler.open(WEEK, 'edit');
  const read = await s.reads.readWeek(WEEK);
  if (!read.ok) {
    throw new Error('read failed');
  }
  s.scheduler.applyRead(read.value);
  s.requests.length = 0;
}

describe('scheduler', () => {
  it('refuses a second day for an agent and names the day', async () => {
    const s = await setup('development');
    await s.scheduler.open(WEEK, 'create');
    expect(s.scheduler.add('MON', summary('900001')).ok).toBe(true);
    const again = s.scheduler.add('THU', summary('900001'));
    expect(again.ok).toBe(false);
    if (!again.ok && again.failure.kind === 'notAllowed') {
      expect(again.failure.reason).toBe(
        'TEST Agency 900001 is already scheduled on Monday',
      );
    }
    expect(s.scheduler.week().days.THU).toEqual([]);
    expect(s.scheduler.mode()).toBe('create');
  });

  it('saves each change per week and restores it when the week is opened again', async () => {
    const s = await setup('development');
    await s.scheduler.open(WEEK, 'create');
    s.scheduler.add('TUE', summary('900001'));
    s.scheduler.add('TUE', summary('900002'));
    s.scheduler.reorder('TUE', 0, 1);
    s.scheduler.selectDay('TUE');
    await s.scheduler.open('2026-12-21', 'create');
    expect(s.scheduler.week().days.TUE).toEqual([]);
    s.scheduler.add('FRI', summary('900003'));
    await s.scheduler.open(WEEK, 'create');
    expect(s.scheduler.week().days.TUE.map(a => a.agentNumber)).toEqual([
      '900002',
      '900001',
    ]);
    expect(s.scheduler.view().selectedDay).toBe('TUE');
    await s.scheduler.open('2026-12-21', 'create');
    expect(s.scheduler.week().days.FRI.map(a => a.agentNumber)).toEqual([
      '900003',
    ]);
    const saved = await s.store.loadScheduler('TX', TEST_USERNAME);
    expect(Object.keys(saved).sort()).toEqual([WEEK, '2026-12-21']);
  });

  it('merges a read in edit mode: saved visits replace, tablet-only agents stay', async () => {
    const s = await setup('development');
    await s.scheduler.open(WEEK, 'edit');
    s.scheduler.add('MON', summary('900777'));
    s.scheduler.add('WED', summary('900102'));
    const read = await s.reads.readWeek(WEEK);
    if (!read.ok) {
      throw new Error('read failed');
    }
    s.scheduler.applyRead(read.value);
    const days = s.scheduler.week().days;
    expect(days.MON.map(a => [a.agentNumber, a.savedVisitId])).toEqual([
      ['900101', '7001'],
      ['900777', undefined],
    ]);
    // 900102 is saved on Wednesday, so the tablet-only copy is dropped.
    expect(days.WED.map(a => [a.agentNumber, a.savedVisitId])).toEqual([
      ['900102', '7002'],
    ]);
  });

  it('removes a tablet-only agent with no call', async () => {
    const s = await setup('release');
    await openEdit(s);
    s.scheduler.add('THU', summary('900777'));
    expect((await s.scheduler.remove('THU', '900777')).ok).toBe(true);
    expect(s.scheduler.week().days.THU).toEqual([]);
    expect(keys(s.requests)).toEqual([]);
  });

  it('in a development build sends updateVisits, shows no notice and re-reads the week', async () => {
    let removed = false;
    const s = await setup('development', request => {
      if (request.key === 'updateVisits') {
        removed = true;
        return {};
      }
      return removed
        ? planBody([['2026-12-16', visitRow('7002', '900102')]])
        : R3_ONE_WEEK;
    });
    await openEdit(s);
    const result = await s.scheduler.remove('MON', '900101');
    expect(result.ok).toBe(true);
    await settle(20);
    const sent = s.requests.find(r => r.key === 'updateVisits');
    expect(JSON.parse(sent?.form.visits ?? '[]')).toEqual([
      { visit_id: 7001, visit_status: 'C' },
    ]);
    expect(s.requests.some(r => r.key === 'getCallPlan')).toBe(true);
    expect(s.scheduler.view().notice).not.toBe(MSG_DEV_NOTICE);
    expect(s.scheduler.view().notice).toBeNull();
    expect(s.scheduler.view().removing).toBe(false);
    expect(s.scheduler.week().days.MON).toEqual([]);
    expect(s.scheduler.week().days.WED).toHaveLength(1);
  });

  it('on a release success re-reads the week and refreshes the copy', async () => {
    let removed = false;
    const s = await setup('release', request => {
      if (request.key === 'updateVisits') {
        removed = true;
        return {};
      }
      return removed
        ? planBody([['2026-12-16', visitRow('7002', '900102')]])
        : R3_ONE_WEEK;
    });
    await openEdit(s);
    const result = await s.scheduler.remove('MON', '900101');
    expect(result.ok).toBe(true);
    await settle(20);
    const sent = s.requests.find(r => r.key === 'updateVisits');
    expect(JSON.parse(sent?.form.visits ?? '[]')).toEqual([
      { visit_id: 7001, visit_status: 'C' },
    ]);
    const reads = s.requests.filter(r => r.key === 'getCallPlan');
    // One week read, then the copy refresh over the long range.
    expect(reads.map(r => r.form.end_date)).toEqual(['20261218', '20270212']);
    expect(s.scheduler.week().days.MON).toEqual([]);
    expect(s.scheduler.week().days.WED).toHaveLength(1);
    expect((await s.lookup.copy()).status).toBe('loaded');
  });

  it('puts the agent back at its old position on a release failure', async () => {
    const s = await setup('release', request =>
      request.key === 'updateVisits'
        ? { status: 500, body: { message: 'TEST update is down' } }
        : R3_ONE_WEEK,
    );
    await openEdit(s);
    s.scheduler.add('MON', summary('900777'));
    const result = await s.scheduler.remove('MON', '900101');
    expect(result.ok).toBe(false);
    expect(s.scheduler.week().days.MON.map(a => a.agentNumber)).toEqual([
      '900101',
      '900777',
    ]);
    expect(s.scheduler.view().removing).toBe(false);
    expect(keys(s.requests)).toEqual(['updateVisits']);
  });

  it('re-reads before putting the agent back after a timeout', async () => {
    // The update worked before the answer was lost: the read no longer holds the visit.
    let updateSent = false;
    const worked = await setup('release', request => {
      if (request.key === 'updateVisits') {
        updateSent = true;
        throw new Error('timeout');
      }
      return updateSent
        ? planBody([['2026-12-16', visitRow('7002', '900102')]])
        : R3_ONE_WEEK;
    });
    await openEdit(worked);
    expect((await worked.scheduler.remove('MON', '900101')).ok).toBe(true);
    expect(keys(worked.requests).slice(0, 2)).toEqual([
      'updateVisits',
      'getCallPlan',
    ]);
    expect(worked.scheduler.week().days.MON).toEqual([]);

    // The update did not work: the read still holds it and it is put back.
    const lost = await setup('release', request => {
      if (request.key === 'updateVisits') {
        throw new Error('timeout');
      }
      return R3_ONE_WEEK;
    });
    await openEdit(lost);
    const failed = await lost.scheduler.remove('MON', '900101');
    expect(failed.ok).toBe(false);
    expect(lost.scheduler.week().days.MON.map(a => a.agentNumber)).toEqual([
      '900101',
    ]);
  });

  it('sends nothing for a second tap while a remove runs', async () => {
    const session = await signedInSession();
    const held = heldGateway('release');
    const services = createCallPlanServices({
      gateway: held.gateway,
      session,
      store: createPlanningStore(),
      now: () => NOW,
    });
    await services.scheduler.open(WEEK, 'edit');
    const reading = services.reads.readWeek(WEEK);
    await settle();
    held.pending[0].release(R3_ONE_WEEK);
    const read = await reading;
    if (read.ok) {
      services.scheduler.applyRead(read.value);
    }
    const first = services.scheduler.remove('MON', '900101');
    await settle();
    expect(services.scheduler.view().removing).toBe(true);
    const second = await services.scheduler.remove('MON', '900101');
    expect(second.ok).toBe(false);
    expect(
      held.pending.filter(p => p.request.key === 'updateVisits'),
    ).toHaveLength(1);
    held.pending[1].release({ status: 500, body: { message: 'TEST down' } });
    await first;
    expect(services.scheduler.view().removing).toBe(false);
  });

  it('clears one week from memory and storage', async () => {
    const s = await setup('development');
    await s.scheduler.open(WEEK, 'create');
    s.scheduler.add('MON', summary('900001'));
    await s.scheduler.persist();
    await s.scheduler.clear(WEEK);
    expect(s.scheduler.week().days.MON).toEqual([]);
    expect(await s.store.loadScheduler('TX', TEST_USERNAME)).toEqual({});
  });

  it('empties the open week on sign-out and drops the stored records', async () => {
    const s = await setup('development');
    await s.scheduler.open(WEEK, 'create');
    s.scheduler.add('MON', summary('900001'));
    await s.scheduler.persist();
    await s.session.signOut();
    await s.store.drain();
    await tick();
    expect(s.scheduler.view().weekStart).toBeNull();
    expect(await s.store.loadScheduler('TX', TEST_USERNAME)).toEqual({});
  });
});
