import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { BackHandler } from 'react-native';
import type { CallPlanServices } from '../../../src/domain/callPlanServices';
import { MSG_DEV_PLAN_NOTICE } from '../../../src/domain/planService';
import type { Day, ScheduledAgent } from '../../../src/domain/callPlan';
import { OptimizeRoutesScreen } from '../../../src/presentation/screens/callPlan/OptimizeRoutesScreen';
import {
  find,
  has,
  press,
  screenText,
} from '../../u1-app-skeleton/presentation/helpers';
import { byKey } from '../../u4-callplan-search-and-schedule/helpers';
import {
  fromPage,
  liveInstances,
  sentTo,
} from '../../u4-callplan-search-and-schedule/mocks/webview';
import {
  AGENT_A,
  AGENT_B,
  AGENT_C,
  AGENT_D,
  DIRECTIONS_DENIED,
  directionsOk,
  R3_EMPTY,
  R3_WEEK_WORK,
  WEEK,
} from '../fixtures';
import { renderU5, settleAll, unmountAll } from './harness';
import type { Options } from './harness';

afterEach(async () => {
  jest.restoreAllMocks();
  await unmountAll();
});

function seed(plan: [Day, ScheduledAgent[]][]) {
  return async (services: CallPlanServices) => {
    await services.scheduler.open(WEEK, 'create');
    plan.forEach(([day, agents]) =>
      agents.forEach(agent => services.scheduler.add(day, agent)),
    );
  };
}

const ids = (renderer: ReactTestRenderer.ReactTestRenderer, prefix: string) =>
  renderer.root
    .findAll(
      n =>
        typeof n.type === 'string' && String(n.props.testID).startsWith(prefix),
    )
    .map(n => (n.props.testID as string).slice(prefix.length));

async function open(
  plan: [Day, ScheduledAgent[]][],
  options: Options = {},
  handlers: { onBack?: () => void; onDone?: () => void } = {},
) {
  const onDone = handlers.onDone ?? jest.fn();
  const onBack = handlers.onBack ?? jest.fn();
  const rendered = await renderU5(
    <OptimizeRoutesScreen
      weekStart={WEEK}
      mode="create"
      onBack={onBack}
      onDone={onDone}
    />,
    { before: seed(plan), ...options },
  );
  await settleAll();
  return { ...rendered, onDone, onBack };
}

const disabled = (
  renderer: ReactTestRenderer.ReactTestRenderer,
  id: string,
): boolean | undefined => find(renderer, id)?.props.accessibilityState.disabled;

describe('Optimize Routes', () => {
  it('opens on Monday and shows the stops in route order with numbers, the line and the pins', async () => {
    const { renderer } = await open(
      [['MON', [AGENT_A, AGENT_B, AGENT_C, AGENT_D]]],
      { directions: () => directionsOk({ order: [2, 0, 1] }) },
    );
    expect(
      find(renderer, 'route-day-MON')?.props.accessibilityState.selected,
    ).toBe(true);
    expect(ids(renderer, 'stop-row-')).toEqual([
      '900003',
      '900001',
      '900002',
      '900004',
    ]);
    expect(find(renderer, 'stop-number-900003')?.props.children).toBe('1');
    expect(find(renderer, 'stop-number-900004')?.props.children).toBe('4');
    expect(screenText(renderer)).toContain('42.3 km · 1h 12m');

    const [web] = liveInstances();
    await ReactTestRenderer.act(async () =>
      fromPage(web, { type: 'mapReady' }),
    );
    const messages = sentTo(web);
    expect(messages.map(m => m.type)).toEqual(
      expect.arrayContaining(['setMode', 'routeLine', 'numberedPins']),
    );
    const pins = messages.find(m => m.type === 'numberedPins').pins;
    expect(pins.map((p: { a: string; n: number }) => [p.n, p.a])).toEqual([
      [1, '900003'],
      [2, '900001'],
      [3, '900002'],
      [4, '900004'],
    ]);
  });

  it('shows a failed day with its message, Retry and "Not optimized", and keeps Create enabled', async () => {
    const answers = [directionsOk(), DIRECTIONS_DENIED, directionsOk()];
    const { renderer, fetchCalls } = await open(
      [
        ['MON', [AGENT_A]],
        ['TUE', [AGENT_B]],
      ],
      { directions: (_url, call) => answers[call - 1] },
    );
    expect(find(renderer, 'route-day-TUE-mark')?.props.children).toBe(
      'Not optimized',
    );
    expect(disabled(renderer, 'send-plan')).toBe(false);
    await press(renderer, 'route-day-TUE');
    expect(has(renderer, 'day-failed')).toBe(true);
    expect(screenText(renderer)).toContain('REQUEST_DENIED');
    // The rep's own order stays visible.
    expect(ids(renderer, 'stop-row-')).toEqual(['900002']);
    await press(renderer, 'day-retry');
    await settleAll();
    expect(fetchCalls).toHaveLength(3);
    expect(has(renderer, 'day-failed')).toBe(false);
    expect(has(renderer, 'route-day-TUE-mark')).toBe(false);
  });

  it('does not reorder a day with one agent and asks for no waypoints', async () => {
    const { renderer, fetchCalls } = await open([['WED', [AGENT_A]]], {
      origin: null,
      directions: () => directionsOk(),
    });
    await press(renderer, 'route-day-WED');
    expect(ids(renderer, 'stop-row-')).toEqual(['900001']);
    expect(fetchCalls).toHaveLength(1);
    expect(decodeURIComponent(fetchCalls[0].url)).not.toContain('waypoints=');
  });

  it('Create shows the existing-week message and sends nothing', async () => {
    const { renderer, requests } = await open([['MON', [AGENT_A]]], {
      kind: 'release',
      decide: byKey({ getCallPlan: R3_WEEK_WORK, createCallPlan: {} }),
    });
    await press(renderer, 'send-plan');
    await settleAll();
    expect(find(renderer, 'plan-banner-message')?.props.children).toBe(
      'Call plan already exists for this week',
    );
    expect(requests.map(r => r.key)).not.toContain('createCallPlan');
  });

  it('in a development build sends the plan with no notice and returns home on success', async () => {
    const { renderer, requests, services, onDone } = await open(
      [['MON', [AGENT_A, AGENT_B]]],
      {
        kind: 'development',
        decide: byKey({ getCallPlan: R3_EMPTY, createCallPlan: { ok: true } }),
        directions: () => directionsOk(),
      },
    );
    await press(renderer, 'send-plan');
    await settleAll();
    expect(requests.filter(r => r.key === 'createCallPlan')).toHaveLength(1);
    expect(has(renderer, 'dev-notice')).toBe(false);
    expect(screenText(renderer)).not.toContain(MSG_DEV_PLAN_NOTICE);
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(services.scheduler.week().days.MON).toHaveLength(0);
  });

  it('disables every button and the back button during a send, then returns home on a release success', async () => {
    let release!: () => void;
    const gate = new Promise<void>(resolve => {
      release = resolve;
    });
    const handlers: (() => boolean)[] = [];
    jest.spyOn(BackHandler, 'addEventListener').mockImplementation(((
      _name: string,
      handler: () => boolean,
    ) => {
      handlers.push(handler);
      return { remove: () => undefined };
    }) as never);
    const { renderer, onDone, services } = await open([['MON', [AGENT_A]]], {
      kind: 'release',
      decide: async request => {
        if (request.key === 'createCallPlan') {
          await gate;
        }
        return R3_EMPTY;
      },
    });
    await press(renderer, 'send-plan');
    await settleAll(3);
    expect(disabled(renderer, 'send-plan')).toBe(true);
    expect(disabled(renderer, 'back-to-list')).toBe(true);
    expect(disabled(renderer, 'optimize-back')).toBe(true);
    expect(handlers[handlers.length - 1]()).toBe(true);
    release();
    await settleAll();
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(services.scheduler.week().days.MON).toHaveLength(0);
    expect(handlers[handlers.length - 1]()).toBe(false);
  });

  it('on a release failure shows the message with Retry, keeps everything and sends again only on Retry', async () => {
    const { renderer, requests, services } = await open([['MON', [AGENT_A]]], {
      kind: 'release',
      decide: byKey({
        getCallPlan: R3_EMPTY,
        createCallPlan: {
          status: 400,
          body: { message: 'INVALID - TEST rejected (Code: 400)' },
        },
      }),
    });
    await press(renderer, 'send-plan');
    await settleAll();
    expect(find(renderer, 'plan-banner-message')?.props.children).toBe(
      'TEST rejected',
    );
    expect(requests.filter(r => r.key === 'createCallPlan')).toHaveLength(1);
    expect(services.scheduler.week().days.MON).toHaveLength(1);
    await press(renderer, 'plan-retry');
    await settleAll();
    expect(requests.filter(r => r.key === 'createCallPlan')).toHaveLength(2);
  });

  it('selects a stop row and highlights its pin, and a pin tap selects its row', async () => {
    const { renderer } = await open([['MON', [AGENT_A, AGENT_B]]], {
      directions: () => directionsOk(),
    });
    const [web] = liveInstances();
    await ReactTestRenderer.act(async () =>
      fromPage(web, { type: 'mapReady' }),
    );
    await press(renderer, 'stop-row-900002');
    expect(
      sentTo(web)
        .filter(m => m.type === 'selectPin')
        .pop(),
    ).toEqual({
      type: 'selectPin',
      agent: '900002',
    });
    expect(
      find(renderer, 'stop-row-900002')?.props.accessibilityState.selected,
    ).toBe(true);
    await ReactTestRenderer.act(async () =>
      fromPage(web, { type: 'pinTapped', agent: '900001' }),
    );
    expect(
      find(renderer, 'stop-row-900001')?.props.accessibilityState.selected,
    ).toBe(true);
    // Tapping the same row again clears the selection.
    await press(renderer, 'stop-row-900001');
    expect(
      sentTo(web)
        .filter(m => m.type === 'selectPin')
        .pop(),
    ).toEqual({
      type: 'selectPin',
      agent: null,
    });
  });
});
