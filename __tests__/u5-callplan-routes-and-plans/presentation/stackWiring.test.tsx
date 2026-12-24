import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { CallPlanStack } from '../../../src/presentation/navigation/CallPlanStack';
import { has, press } from '../../u1-app-skeleton/presentation/helpers';
import { byKey } from '../../u4-callplan-search-and-schedule/helpers';
import { R3_WEEK_WORK } from '../fixtures';
import { renderU5, settleAll, unmountAll } from './harness';

afterEach(unmountAll);

const stack = () => (
  <NavigationContainer>
    <CallPlanStack />
  </NavigationContainer>
);

describe('Call Plan stack wiring', () => {
  it('opens Work from Call Plan home and comes back', async () => {
    const { renderer } = await renderU5(stack(), {
      decide: byKey({ getCallPlan: R3_WEEK_WORK }),
    });
    await settleAll();
    await press(renderer, 'week-work');
    await settleAll();
    expect(has(renderer, 'work-screen')).toBe(true);
    await press(renderer, 'work-back');
    await settleAll();
    expect(has(renderer, 'work-screen')).toBe(false);
  });

  it('opens Optimize Routes from Search Results and goes back to the list', async () => {
    const { renderer } = await renderU5(stack(), {
      decide: byKey({ getCallPlan: R3_WEEK_WORK }),
    });
    await settleAll();
    await press(renderer, 'week-edit');
    await settleAll();
    expect(has(renderer, 'search-results')).toBe(true);
    await press(renderer, 'optimize-routes');
    await settleAll();
    expect(has(renderer, 'optimize-routes-screen')).toBe(true);
    await press(renderer, 'back-to-list');
    await settleAll();
    expect(has(renderer, 'optimize-routes-screen')).toBe(false);
    expect(has(renderer, 'search-results')).toBe(true);
  });
});
