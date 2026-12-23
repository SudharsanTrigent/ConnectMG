import type { ServerGateway } from '../../../src/data/gateway';
import { createPlanningStore } from '../../../src/data/planningStore';
import type { Session } from '../../../src/domain/session';
import { createCallPlanServices } from '../../../src/domain/callPlanServices';
import type { CallPlanServices } from '../../../src/domain/callPlanServices';
import {
  MSG_DEV_PLAN_NOTICE,
  MSG_NO_AGENT,
  MSG_PLAN_EXISTS,
} from '../../../src/domain/planService';
import type { PlanOutcome } from '../../../src/domain/planService';
import {
  byKey,
  gatewayOf,
  settle,
} from '../../u4-callplan-search-and-schedule/helpers';
import { signedInSession } from '../../u4-callplan-search-and-schedule/helpers';
import {
  NOW,
  R3_EMPTY,
  R3_FAILURE,
  R3_WEEK_WORK,
  summary,
  TEST_USERNAME,
  WEEK,
} from '../fixtures';

const flush = () => new Promise<void>(resolve => setImmediate(resolve));

async function build(
  gateway: ServerGateway,
): Promise<{ services: CallPlanServices; session: Session }> {
  const session = await signedInSession();
  const services = createCallPlanServices({
    gateway,
    session,
    store: createPlanningStore(),
    now: () => NOW,
  });
  await services.scheduler.open(WEEK, 'create');
  services.scheduler.add('MON', summary('900001'));
  services.scheduler.add('MON', summary('900002'));
  services.scheduler.add('WED', summary('900003'));
  await services.store.saveResults('TX', TEST_USERNAME, {
    agents: [summary('900001')],
    filter: {
      centre: null,
      statuses: { active: true, suspended: true, cancelled: false },
      assignedToMe: true,
      radius: 400,
      maxAgents: 200,
    },
    searchedAt: '2026-12-16T09:00:00.000Z',
  });
  return { services, session };
}

const send = (
  services: CallPlanServices,
  mode: 'create' | 'edit' = 'create',
): Promise<PlanOutcome> =>
  services.plan.send(mode, WEEK, services.scheduler.week().days);

const keysOf = (requests: { key: string }[]) => requests.map(r => r.key);

describe('plan service', () => {
  it('refuses Create for a week that already has visits and sends nothing', async () => {
    const { gateway, requests } = gatewayOf(
      'release',
      byKey({ getCallPlan: R3_WEEK_WORK }),
    );
    const { services } = await build(gateway);
    const outcome = await send(services);
    expect(outcome).toEqual({ kind: 'exists', message: MSG_PLAN_EXISTS });
    expect(keysOf(requests)).toEqual(['getCallPlan']);
  });

  it('sends nothing when the check read fails', async () => {
    const { gateway, requests } = gatewayOf(
      'release',
      byKey({ getCallPlan: R3_FAILURE }),
    );
    const { services } = await build(gateway);
    const outcome = await send(services);
    expect(outcome.kind).toBe('failed');
    expect(keysOf(requests)).not.toContain('createCallPlan');
  });

  it('asks for at least one agent and makes no call', async () => {
    const { gateway, requests } = gatewayOf(
      'release',
      byKey({ getCallPlan: R3_EMPTY }),
    );
    const { services } = await build(gateway);
    await services.scheduler.clear(WEEK);
    expect(await send(services)).toEqual({
      kind: 'empty',
      message: MSG_NO_AGENT,
    });
    expect(requests).toHaveLength(0);
  });

  it('in a development build sends the plan once like a release build, with no notice, and clears the scheduler and search results', async () => {
    const { gateway, requests } = gatewayOf(
      'development',
      byKey({ getCallPlan: R3_EMPTY, createCallPlan: { ok: true } }),
    );
    const { services, session } = await build(gateway);
    const outcome = await send(services);
    expect(outcome).toEqual({ kind: 'done', message: 'Call plan created' });
    expect(outcome).not.toEqual({
      kind: 'blocked',
      message: MSG_DEV_PLAN_NOTICE,
    });
    expect(keysOf(requests).filter(k => k === 'createCallPlan')).toHaveLength(
      1,
    );
    expect(services.scheduler.week().days.MON).toHaveLength(0);
    expect(
      await services.store.loadResults(session.serverCode(), TEST_USERNAME),
    ).toBeNull();
    expect(services.plan.isSending()).toBe(false);
  });

  it('on a release success sends the whole week once, refreshes the copy and clears the scheduler and search results', async () => {
    const { gateway, requests } = gatewayOf(
      'release',
      byKey({ getCallPlan: R3_EMPTY, createCallPlan: { ok: true } }),
    );
    const { services } = await build(gateway);
    const outcome = await send(services);
    expect(outcome).toEqual({ kind: 'done', message: 'Call plan created' });
    expect(keysOf(requests).filter(k => k === 'createCallPlan')).toHaveLength(
      1,
    );
    const create = requests.find(r => r.key === 'createCallPlan');
    expect(
      JSON.parse((create?.form as Record<string, string>).call_plan),
    ).toEqual([
      {
        checkin_date: 20261214,
        visits: [{ number: '900001' }, { number: '900002' }],
      },
      { checkin_date: 20261216, visits: [{ number: '900003' }] },
    ]);
    // The check read, then the copy refresh.
    expect(
      keysOf(requests).filter(k => k === 'getCallPlan').length,
    ).toBeGreaterThanOrEqual(2);
    expect(services.scheduler.week().days.MON).toHaveLength(0);
    expect(await services.store.loadResults('TX', TEST_USERNAME)).toBeNull();
  });

  it('Update makes no check read and says the plan was updated', async () => {
    const { gateway, requests } = gatewayOf(
      'release',
      byKey({ getCallPlan: R3_EMPTY, createCallPlan: {} }),
    );
    const { services } = await build(gateway);
    const outcome = await send(services, 'edit');
    expect(outcome).toEqual({ kind: 'done', message: 'Call plan updated' });
    expect(keysOf(requests)[0]).toBe('createCallPlan');
  });

  it('on a release failure shows the server message, clears nothing and does not retry', async () => {
    const { gateway, requests } = gatewayOf(
      'release',
      byKey({
        getCallPlan: R3_EMPTY,
        createCallPlan: {
          status: 400,
          body: { message: 'INVALID - TEST rejected (Code: 400)' },
        },
      }),
    );
    const { services } = await build(gateway);
    const outcome = await send(services);
    expect(outcome).toMatchObject({ kind: 'failed', message: 'TEST rejected' });
    expect(keysOf(requests).filter(k => k === 'createCallPlan')).toHaveLength(
      1,
    );
    expect(services.scheduler.week().days.MON).toHaveLength(2);
    expect(
      await services.store.loadResults('TX', TEST_USERNAME),
    ).not.toBeNull();
  });

  it('makes one call for two quick sends, also from a second screen', async () => {
    let releaseCreate!: () => void;
    const gate = new Promise<void>(resolve => {
      releaseCreate = resolve;
    });
    const { gateway, requests } = gatewayOf('release', async request => {
      if (request.key === 'createCallPlan') {
        await gate;
      }
      return R3_EMPTY;
    });
    const { services } = await build(gateway);
    const first = send(services, 'edit');
    await settle();
    expect(services.plan.isSending()).toBe(true);
    // The second screen uses the same module-level service.
    const second = await send(services, 'edit');
    expect(second).toEqual({ kind: 'busy' });
    expect(keysOf(requests).filter(k => k === 'createCallPlan')).toHaveLength(
      1,
    );
    releaseCreate();
    expect((await first).kind).toBe('done');
    // After the call ends, a new send starts again.
    expect(services.plan.isSending()).toBe(false);
    expect((await send(services, 'edit')).kind).toBe('empty');
  });

  it('drops a reply that arrives after a server switch and clears nothing', async () => {
    let releaseCreate!: () => void;
    const gate = new Promise<void>(resolve => {
      releaseCreate = resolve;
    });
    const { gateway } = gatewayOf('release', async request => {
      if (request.key === 'createCallPlan') {
        await gate;
      }
      return R3_EMPTY;
    });
    const { services, session } = await build(gateway);
    const pending = send(services, 'edit');
    await settle();
    await session.switchServer('FL');
    releaseCreate();
    expect(await pending).toEqual({ kind: 'dropped' });
    await flush();
    expect(
      await services.store.loadResults('TX', TEST_USERNAME),
    ).not.toBeNull();
    expect(services.plan.isSending()).toBe(false);
  });
});
