import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import type { CallPlanServices } from '../../../src/domain/callPlanServices';
import { SearchResultsScreen } from '../../../src/presentation/screens/callPlan/SearchResultsScreen';
import {
  find,
  has,
  press,
  screenText,
  type,
} from '../../u1-app-skeleton/presentation/helpers';
import { summary, TEST_USERNAME } from '../fixtures';
import { fromPage, liveInstances, sentTo } from '../mocks/webview';
import { renderCallPlan, settleAll, unmountAll } from './harness';

afterEach(unmountAll);

const WEEK = '2026-12-14';
const AGENTS = [
  summary('900001'),
  summary('900002', { latitude: null, longitude: null }),
  summary('900003', { name: 'TEST Brokerage Three' }),
];

async function seed(services: CallPlanServices): Promise<void> {
  await services.store.saveResults('TX', TEST_USERNAME, {
    agents: AGENTS,
    filter: {
      centre: { latitude: 10.5, longitude: 20.5 },
      centreName: 'TEST Plaza',
      statuses: { active: true, suspended: true, cancelled: false },
      assignedToMe: true,
      radius: 400,
      maxAgents: 200,
    },
    searchedAt: '2026-12-16T09:00:00.000Z',
  });
}

function screen(
  mode: 'create' | 'edit' = 'create',
  handlers: Partial<React.ComponentProps<typeof SearchResultsScreen>> = {},
  week = WEEK,
) {
  return (
    <SearchResultsScreen
      weekStart={week}
      mode={mode}
      onBack={jest.fn()}
      onRefine={jest.fn()}
      {...handlers}
    />
  );
}

const render = (
  mode: 'create' | 'edit' = 'create',
  options: Parameters<typeof renderCallPlan>[1] = {},
  handlers: Partial<React.ComponentProps<typeof SearchResultsScreen>> = {},
  week = WEEK,
) =>
  renderCallPlan(screen(mode, handlers, week), {
    before: seed,
    ...options,
  });

const ids = (renderer: ReactTestRenderer.ReactTestRenderer, prefix: string) =>
  renderer.root
    .findAll(
      n =>
        typeof n.type === 'string' && String(n.props.testID).startsWith(prefix),
    )
    .map(n => n.props.testID as string);

describe('Search Results', () => {
  it('lists the agents with the count and filters by name or number without a call', async () => {
    const { renderer, requests } = await render();
    await settleAll();
    expect(screenText(renderer)).toContain('3 agents');
    expect(ids(renderer, 'result-row-')).toHaveLength(3);
    await type(renderer, 'agent-filter', 'brokerage');
    expect(ids(renderer, 'result-row-')).toEqual(['result-row-900003']);
    await type(renderer, 'agent-filter', '900001');
    expect(ids(renderer, 'result-row-')).toEqual(['result-row-900001']);
    expect(requests).toHaveLength(0);
  });

  it('shows pins only for agents with coordinates and keeps the others in the list', async () => {
    const { renderer } = await render();
    await settleAll();
    await press(renderer, 'view-map');
    const [web] = liveInstances();
    await ReactTestRenderer.act(async () =>
      fromPage(web, { type: 'mapReady' }),
    );
    const agentsMessage = sentTo(web).find(m => m.type === 'setAgents');
    expect(agentsMessage.agents.map((a: { n: string }) => a.n)).toEqual([
      '900001',
      '900003',
    ]);
    expect(has(renderer, 'result-row-900002')).toBe(true);
  });

  it('adds an agent to the selected day and shows it scheduled', async () => {
    const { renderer } = await render();
    await settleAll();
    await press(renderer, 'add-900001');
    expect(has(renderer, 'scheduled-row-900001')).toBe(true);
    expect(find(renderer, 'sched-day-MON-count')?.props.children).toBe('1');
    expect(has(renderer, 'scheduled-900001')).toBe(true);
    expect(screenText(renderer)).toContain('Scheduled');
  });

  it('refuses a second day for a scheduled agent and names the day', async () => {
    const { renderer } = await render();
    await settleAll();
    await press(renderer, 'add-900001');
    await press(renderer, 'sched-day-TUE');
    await press(renderer, 'add-900001');
    expect(screenText(renderer)).toContain(
      'TEST Agency 900001 is already scheduled on Monday',
    );
    expect(find(renderer, 'sched-day-TUE-count')?.props.children).toBe('0');
  });

  it('moves agents up and down and removes them at once', async () => {
    const { renderer } = await render();
    await settleAll();
    await press(renderer, 'add-900001');
    await press(renderer, 'add-900003');
    const order = () =>
      ids(renderer, 'scheduled-row-').map(id =>
        id.replace('scheduled-row-', ''),
      );
    expect(order()).toEqual(['900001', '900003']);
    await press(renderer, 'move-down-900001');
    expect(order()).toEqual(['900003', '900001']);
    await press(renderer, 'move-up-900001');
    expect(order()).toEqual(['900001', '900003']);
    await press(renderer, 'remove-900001');
    await settleAll();
    expect(order()).toEqual(['900003']);
  });

  it('disables the previous week arrow on the current week and moves on to a later week', async () => {
    const { renderer } = await render();
    await settleAll();
    expect(
      find(renderer, 'scheduler-prev')?.props.accessibilityState.disabled,
    ).toBe(true);
    await press(renderer, 'scheduler-next');
    await settleAll();
    expect(
      find(renderer, 'scheduler-prev')?.props.accessibilityState.disabled,
    ).toBe(false);
    expect(screenText(renderer)).toContain('Dec 21 - Dec 25');
  });

  it('loads the saved visits of the week in Edit mode', async () => {
    const { renderer } = await render('edit');
    await settleAll();
    expect(has(renderer, 'scheduled-row-900101')).toBe(true);
    expect(screenText(renderer)).toContain('Edit');
    await press(renderer, 'sched-day-WED');
    expect(has(renderer, 'scheduled-row-900102')).toBe(true);
  });

  it('removes a saved visit on the tablet with the development notice and no re-read', async () => {
    const { renderer, requests } = await render('edit');
    await settleAll();
    const readsBefore = requests.filter(r => r.key === 'getCallPlan').length;
    await press(renderer, 'remove-900101');
    await settleAll();
    expect(has(renderer, 'scheduled-row-900101')).toBe(false);
    expect(has(renderer, 'dev-notice')).toBe(true);
    expect(screenText(renderer)).toContain(
      'This change was not sent to the server because this is a development build.',
    );
    expect(requests.some(r => r.key === 'updateVisits')).toBe(false);
    expect(requests.filter(r => r.key === 'getCallPlan')).toHaveLength(
      readsBefore,
    );
  });

  it('enables Optimize Routes only with an agent scheduled and hands over on tap', async () => {
    const onOptimize = jest.fn();
    const { renderer } = await render('create', {}, { onOptimize });
    await settleAll();
    const disabled = () =>
      find(renderer, 'optimize-routes')?.props.accessibilityState.disabled;
    expect(disabled()).toBe(true);
    await press(renderer, 'add-900001');
    expect(disabled()).toBe(false);
    await press(renderer, 'optimize-routes');
    expect(onOptimize).toHaveBeenCalledTimes(1);
  });

  it('shows the empty state with Refine Search before any search', async () => {
    const onRefine = jest.fn();
    const { renderer } = await renderCallPlan(screen('create', { onRefine }));
    await settleAll();
    expect(screenText(renderer)).toContain('No search yet');
    await press(renderer, 'state-empty-action');
    expect(onRefine).toHaveBeenCalled();
  });

  it('filters 200 stored agents by name or number with no call', async () => {
    const many = Array.from({ length: 200 }, (_, i) =>
      summary(String(910000 + i), { name: `TEST Agency ${i}` }),
    );
    const { renderer, requests } = await renderCallPlan(screen(), {
      before: async s => {
        await s.store.saveResults('TX', TEST_USERNAME, {
          agents: many,
          filter: {
            centre: null,
            statuses: { active: true, suspended: true, cancelled: false },
            assignedToMe: true,
            radius: 400,
            maxAgents: 200,
          },
          searchedAt: '2026-12-16T09:00:00.000Z',
        });
      },
    });
    await settleAll();
    expect(screenText(renderer)).toContain('200 agents');
    await type(renderer, 'agent-filter', 'Agency 199');
    expect(ids(renderer, 'result-row-')).toEqual(['result-row-910199']);
    expect(requests).toHaveLength(0);
  });
});
