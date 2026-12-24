import { ok } from '../../../src/core/result';
import { createTickStore, tickStoreKey } from '../../../src/data/tickStore';
import {
  createWorkService,
  MSG_PAST_WEEK_TICK,
} from '../../../src/domain/workWeek';
import { tickKeyOf } from '../../../src/domain/ticks';
import {
  seedStorage,
  storedKeys,
} from '../../u1-app-skeleton/mocks/asyncStorage';
import { signedInSession } from '../../u4-callplan-search-and-schedule/helpers';
import {
  NEXT_WEEK,
  NOW,
  PAST_WEEK,
  plannedVisit,
  TEST_USERNAME,
  visitsOfWeek,
  WEEK,
} from '../fixtures';

async function setup() {
  const session = await signedInSession();
  const ticks = createTickStore({ now: () => NOW });
  const readWeek = jest.fn(async (week: string) => {
    if (week === PAST_WEEK) {
      return ok([plannedVisit('TEST-0020', '900120', '2026-12-08')]);
    }
    if (week === NEXT_WEEK) {
      return ok([plannedVisit('TEST-0010', '900110', '2026-12-22')]);
    }
    return ok(visitsOfWeek());
  });
  const work = createWorkService({
    reads: { readWeek },
    ticks,
    session,
    now: () => NOW,
  });
  return { session, ticks, work, readWeek };
}

describe('work week', () => {
  it('groups the visits by day in the order the server gave them', async () => {
    const { work } = await setup();
    const result = await work.readWeek(WEEK);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.isPast).toBe(false);
      expect(result.value.days.MON.map(v => v.visitId)).toEqual([
        'TEST-0001',
        'TEST-0002',
      ]);
      expect(result.value.days.WED.map(v => v.visitId)).toEqual(['TEST-0003']);
      expect(result.value.days.TUE).toEqual([]);
    }
  });

  it('saves a tick on the tablet and restores it with the next read', async () => {
    const { work } = await setup();
    const visit = visitsOfWeek()[1];
    expect((await work.setTick(WEEK, visit, true)).ok).toBe(true);
    const again = await work.readWeek(WEEK);
    expect(again.ok && [...again.value.ticks]).toEqual([tickKeyOf(visit)]);
    expect((await work.setTick(WEEK, visit, false)).ok).toBe(true);
    const cleared = await work.readWeek(WEEK);
    expect(cleared.ok && cleared.value.ticks.size).toBe(0);
  });

  it('drops ticks whose visit is no longer in the week', async () => {
    const { work } = await setup();
    const key = tickStoreKey('TX', TEST_USERNAME, WEEK);
    seedStorage({
      [key]: JSON.stringify([
        tickKeyOf(visitsOfWeek()[0]),
        '12/15/2026TEST-9999',
      ]),
    });
    const result = await work.readWeek(WEEK);
    expect(result.ok && [...result.value.ticks]).toEqual([
      tickKeyOf(visitsOfWeek()[0]),
    ]);
  });

  it('refuses a tick in a past week and shows no ticks there', async () => {
    const { work } = await setup();
    const visit = plannedVisit('TEST-0020', '900120', '2026-12-08');
    const refused = await work.setTick(PAST_WEEK, visit, true);
    expect(!refused.ok && refused.failure).toEqual({
      kind: 'notAllowed',
      reason: MSG_PAST_WEEK_TICK,
    });
    seedStorage({ [tickStoreKey('TX', TEST_USERNAME, PAST_WEEK)]: '["x"]' });
    const week = await work.readWeek(PAST_WEEK);
    expect(week.ok && week.value.isPast).toBe(true);
    expect(week.ok && week.value.ticks.size).toBe(0);
  });

  it('removes the ticks of finished weeks when Work opens and keeps a later week', async () => {
    const { work } = await setup();
    seedStorage({
      [tickStoreKey('TX', TEST_USERNAME, PAST_WEEK)]: '["x"]',
      [tickStoreKey('FL', 'other.rep', PAST_WEEK)]: '["y"]',
      [tickStoreKey('TX', TEST_USERNAME, NEXT_WEEK)]: '["z"]',
    });
    await work.open();
    expect(
      storedKeys().filter(key => key.startsWith('callPlanTicks:')),
    ).toEqual([tickStoreKey('TX', TEST_USERNAME, NEXT_WEEK)]);
  });

  it('drops the read when the server changed while it ran', async () => {
    const { work, session, readWeek } = await setup();
    readWeek.mockImplementationOnce(async () => {
      await session.switchServer('FL');
      return ok(visitsOfWeek());
    });
    const result = await work.readWeek(WEEK);
    expect(result.ok).toBe(false);
  });
});
