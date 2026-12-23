import React from 'react';
import { SearchResultsScreen } from '../../../src/presentation/screens/callPlan/SearchResultsScreen';
import {
  find,
  has,
  press,
  screenText,
} from '../../u1-app-skeleton/presentation/helpers';
import { byKey } from '../../u4-callplan-search-and-schedule/helpers';
import { summary, TEST_USERNAME, WEEK, R3_WEEK_WORK } from '../fixtures';
import { renderU5, settleAll, unmountAll } from './harness';
import type { Options } from './harness';

afterEach(unmountAll);

const filter = {
  centre: null,
  statuses: { active: true, suspended: true, cancelled: false },
  assignedToMe: true,
  radius: 400,
  maxAgents: 200,
};

async function open(
  mode: 'create' | 'edit',
  options: Options = {},
  onPlanSent: () => void = jest.fn(),
) {
  const rendered = await renderU5(
    <SearchResultsScreen
      weekStart={WEEK}
      mode={mode}
      onBack={jest.fn()}
      onRefine={jest.fn()}
      onPlanSent={onPlanSent}
    />,
    {
      before: async services => {
        await services.store.saveResults('TX', TEST_USERNAME, {
          agents: [summary('900101')],
          filter,
          searchedAt: '2026-12-16T09:00:00.000Z',
        });
      },
      ...options,
    },
  );
  await settleAll();
  return rendered;
}

describe('Search Results buttons (Update Call Plan)', () => {
  it('shows only Optimize Routes in Create mode and explains a tap on it with no agents', async () => {
    const { renderer } = await open('create');
    expect(has(renderer, 'optimize-routes')).toBe(true);
    expect(has(renderer, 'update-plan')).toBe(false);
    expect(
      find(renderer, 'optimize-routes')?.props.accessibilityState.disabled,
    ).toBe(true);
    await press(renderer, 'optimize-routes-tap');
    expect(screenText(renderer)).toContain('Please add some agents');
  });

  it('shows Optimize Routes and Update Call Plan in Edit mode and sends with no route step', async () => {
    const onPlanSent = jest.fn();
    const { renderer, requests, fetchCalls, services } = await open(
      'edit',
      {
        kind: 'release',
        decide: byKey({ getCallPlan: R3_WEEK_WORK, createCallPlan: {} }),
      },
      onPlanSent,
    );
    expect(has(renderer, 'optimize-routes')).toBe(true);
    expect(has(renderer, 'update-plan')).toBe(true);
    expect(
      find(renderer, 'update-plan')?.props.accessibilityState.disabled,
    ).toBe(false);
    await press(renderer, 'update-plan');
    await settleAll();
    const created = requests.filter(r => r.key === 'createCallPlan');
    expect(created).toHaveLength(1);
    // The saved visits go by id, in the order the server gave them.
    expect(
      JSON.parse((created[0].form as Record<string, string>).call_plan),
    ).toEqual([
      {
        checkin_date: 20261214,
        visits: [{ id: 'TEST-0001' }, { id: 'TEST-0002' }],
      },
      { checkin_date: 20261216, visits: [{ id: 'TEST-0003' }] },
    ]);
    expect(fetchCalls).toHaveLength(0);
    expect(onPlanSent).toHaveBeenCalledTimes(1);
    expect(services.scheduler.week().days.MON).toHaveLength(0);
  });

  it('in a development build sends the update with no notice and reports the plan sent', async () => {
    const onPlanSent = jest.fn();
    const { renderer, requests, services } = await open(
      'edit',
      {
        kind: 'development',
        decide: byKey({ getCallPlan: R3_WEEK_WORK, createCallPlan: {} }),
      },
      onPlanSent,
    );
    await press(renderer, 'update-plan');
    await settleAll();
    expect(screenText(renderer)).not.toContain('development build');
    expect(requests.filter(r => r.key === 'createCallPlan')).toHaveLength(1);
    expect(onPlanSent).toHaveBeenCalledTimes(1);
    expect(services.scheduler.week().days.MON).toHaveLength(0);
  });
});
