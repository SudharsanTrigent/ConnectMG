import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { GoalsOverlay } from '../../../src/presentation/components/GoalsOverlay';
import { MainTabs } from '../../../src/presentation/navigation/MainTabs';
import {
  has,
  press,
  screenText,
} from '../../u1-app-skeleton/presentation/helpers';
import { R3_EMPTY, R3_FAILING, R3_THREE_WEEKS } from '../fixtures';
import { byKey } from '../helpers';
import {
  DEFAULT_ANSWERS,
  renderCallPlan,
  settleAll,
  unmountAll,
} from './harness';

afterEach(unmountAll);

const getCallPlans = (requests: { key: string }[]) =>
  requests.filter(r => r.key === 'getCallPlan');

describe('Goals overlay', () => {
  it('lists the planned visits of the week with day, name and number', async () => {
    const { renderer } = await renderCallPlan(
      <GoalsOverlay period="week" onClose={jest.fn()} />,
    );
    await settleAll();
    const text = screenText(renderer);
    expect(text).toContain('This Week');
    expect(text).toContain('TEST Agency 900101');
    expect(text).toContain('900102');
    expect(text).toContain('Monday');
  });

  it('shows the empty message when nothing is planned', async () => {
    const { renderer } = await renderCallPlan(
      <GoalsOverlay period="month" onClose={jest.fn()} />,
      { decide: byKey({ ...DEFAULT_ANSWERS, getCallPlan: R3_EMPTY }) },
    );
    await settleAll();
    expect(screenText(renderer)).toContain('No visits planned for this period');
  });

  it('shows the failure with Retry and reads again on Retry', async () => {
    let fail = true;
    const { renderer, requests } = await renderCallPlan(
      <GoalsOverlay period="week" onClose={jest.fn()} />,
      { decide: () => (fail ? R3_FAILING : R3_THREE_WEEKS) },
    );
    await settleAll();
    expect(has(renderer, 'state-error-retry')).toBe(true);
    fail = false;
    await press(renderer, 'state-error-retry');
    await settleAll();
    expect(getCallPlans(requests)).toHaveLength(2);
    expect(screenText(renderer)).toContain('TEST Agency 900101');
  });

  it('reads from the call plan copy loaded today without a new call', async () => {
    const { renderer, requests } = await renderCallPlan(
      <GoalsOverlay period="week" onClose={jest.fn()} />,
      { before: services => services.lookup.refresh() },
    );
    await settleAll();
    // The one call is the refresh that filled the copy before the overlay opened.
    expect(getCallPlans(requests)).toHaveLength(1);
    expect(screenText(renderer)).toContain('TEST Agency 900101');
  });
  it('closes from the close button', async () => {
    const onClose = jest.fn();
    const { renderer } = await renderCallPlan(
      <GoalsOverlay period="week" onClose={onClose} />,
    );
    await settleAll();
    await press(renderer, 'goals-overlay-close');
    expect(onClose).toHaveBeenCalled();
  });
});

describe('Home tab wiring', () => {
  function tabs() {
    return (
      <NavigationContainer>
        <MainTabs />
      </NavigationContainer>
    );
  }

  it('refreshes the call plan copy when Home opens, and not again within a minute', async () => {
    const { requests, services } = await renderCallPlan(tabs());
    await settleAll();
    expect(getCallPlans(requests)).toHaveLength(1);
    await services.lookup.refresh({ skipIfRecent: true });
    expect(getCallPlans(requests)).toHaveLength(1);
  });

  it('opens the Goals overlay when a ring is pressed', async () => {
    const { renderer } = await renderCallPlan(tabs());
    await settleAll();
    await press(renderer, 'goal-week');
    await settleAll();
    expect(has(renderer, 'goals-overlay')).toBe(true);
    await press(renderer, 'goals-overlay-close');
    await settleAll();
    expect(has(renderer, 'goals-overlay')).toBe(false);
  });
});
