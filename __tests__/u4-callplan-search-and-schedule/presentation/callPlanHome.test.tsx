import React from 'react';
import { CallPlanHomeScreen } from '../../../src/presentation/screens/callPlan/CallPlanHomeScreen';
import {
  has,
  press,
  screenText,
} from '../../u1-app-skeleton/presentation/helpers';
import {
  R3_EMPTY,
  R3_FAILING,
  R3_ONE_WEEK,
  R3_PAST_WEEK,
  TEST_USERNAME,
  summary,
} from '../fixtures';
import { byKey } from '../helpers';
import {
  DEFAULT_ANSWERS,
  renderCallPlan,
  settleAll,
  unmountAll,
} from './harness';

const THIS_WEEK = '2026-12-14';
const NEXT_WEEK = '2026-12-21';

afterEach(unmountAll);

function screen(
  handlers: Partial<React.ComponentProps<typeof CallPlanHomeScreen>> = {},
) {
  return (
    <CallPlanHomeScreen onCreate={jest.fn()} onEdit={jest.fn()} {...handlers} />
  );
}

describe('Call Plan home', () => {
  it('offers Edit and Work for the current week that has a plan, and lists it under Upcoming', async () => {
    const { renderer } = await renderCallPlan(screen());
    await settleAll();
    expect(has(renderer, 'week-edit')).toBe(true);
    expect(has(renderer, 'week-work')).toBe(true);
    expect(has(renderer, 'week-create')).toBe(false);
    expect(screenText(renderer)).toContain('2 of 5 days planned');
    expect(has(renderer, `upcoming-${THIS_WEEK}`)).toBe(true);
  });

  it('offers Create for a later week with no plan and opens Set Region for it', async () => {
    const onCreate = jest.fn();
    const { renderer } = await renderCallPlan(screen({ onCreate }));
    await settleAll();
    await press(renderer, 'week-next');
    expect(has(renderer, 'week-create')).toBe(true);
    expect(has(renderer, 'week-edit')).toBe(false);
    expect(screenText(renderer)).toContain('0 of 5 days planned');
    await press(renderer, 'week-create');
    expect(onCreate).toHaveBeenCalledWith(NEXT_WEEK);
  });

  it('opens Edit for the week that has a plan', async () => {
    const onEdit = jest.fn();
    const { renderer } = await renderCallPlan(screen({ onEdit }));
    await settleAll();
    await press(renderer, 'week-edit');
    expect(onEdit).toHaveBeenCalledWith(THIS_WEEK);
  });

  it('offers Work only for a past week with a plan, read on its own', async () => {
    let calls = 0;
    const { renderer, requests } = await renderCallPlan(screen(), {
      decide: request => {
        calls += 1;
        return request.key === 'getCallPlan' && calls > 1
          ? R3_PAST_WEEK
          : R3_ONE_WEEK;
      },
    });
    await settleAll();
    await press(renderer, 'week-prev');
    await settleAll();
    expect(
      requests.filter(r => r.key === 'getCallPlan').length,
    ).toBeGreaterThan(1);
    expect(has(renderer, 'week-work')).toBe(true);
    expect(has(renderer, 'week-create')).toBe(false);
    expect(has(renderer, 'week-edit')).toBe(false);
  });

  it('offers nothing for a past week with no plan and says so', async () => {
    let calls = 0;
    const { renderer } = await renderCallPlan(screen(), {
      decide: () => {
        calls += 1;
        return calls > 1 ? R3_EMPTY : R3_ONE_WEEK;
      },
    });
    await settleAll();
    await press(renderer, 'week-prev');
    await settleAll();
    expect(has(renderer, 'week-create')).toBe(false);
    expect(has(renderer, 'week-work')).toBe(false);
    expect(screenText(renderer)).toContain('Nothing was planned that week');
  });

  it('offers no action for a week that could not be read, and shows Retry', async () => {
    let calls = 0;
    const { renderer } = await renderCallPlan(screen(), {
      decide: () => {
        calls += 1;
        return calls > 1 ? R3_FAILING : R3_ONE_WEEK;
      },
    });
    await settleAll();
    await press(renderer, 'week-prev');
    await settleAll();
    ['week-create', 'week-edit', 'week-work'].forEach(id =>
      expect(has(renderer, id)).toBe(false),
    );
    expect(has(renderer, 'state-error-retry')).toBe(true);
  });

  it('shows the empty state when no week has a plan', async () => {
    const { renderer } = await renderCallPlan(screen(), {
      decide: byKey({ ...DEFAULT_ANSWERS, getCallPlan: R3_EMPTY }),
    });
    await settleAll();
    expect(screenText(renderer)).toContain('No call plan created');
    expect(has(renderer, 'week-create')).toBe(true);
  });

  it('removes scheduler weeks that ended before the current Monday when it opens', async () => {
    const { services } = await renderCallPlan(screen(), {
      before: async s => {
        const day = (week: string) => ({
          weekStart: week,
          selectedDay: 'MON' as const,
          days: {
            MON: [summary('900001')],
            TUE: [],
            WED: [],
            THU: [],
            FRI: [],
          },
        });
        await s.store.saveSchedulerWeek('TX', TEST_USERNAME, day('2026-12-07'));
        await s.store.saveSchedulerWeek('TX', TEST_USERNAME, day(THIS_WEEK));
      },
    });
    await settleAll();
    const kept = await services.store.loadScheduler('TX', TEST_USERNAME);
    expect(Object.keys(kept)).toEqual([THIS_WEEK]);
  });
});
