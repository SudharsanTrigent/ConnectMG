import React from 'react';
import { SetRegionScreen } from '../../../src/presentation/screens/callPlan/SetRegionScreen';
import { locationControl } from '../../u2-home-and-agents/mocks/location';
import {
  find,
  has,
  press,
  screenText,
  type,
} from '../../u1-app-skeleton/presentation/helpers';
import { GEO_OK, GEO_ZERO, TEST_USERNAME } from '../fixtures';
import { renderCallPlan, settleAll, unmountAll } from './harness';

afterEach(unmountAll);

const WEEK = '2026-12-14';

function screen(onResults = jest.fn()) {
  return (
    <SetRegionScreen
      weekStart={WEEK}
      onBack={jest.fn()}
      onResults={onResults}
    />
  );
}

const locationSearches = (requests: { key: string }[]) =>
  requests.filter(r => r.key === 'locationSearch');

describe('Set Region', () => {
  it('starts with the default filters and Reset returns to them', async () => {
    const { renderer } = await renderCallPlan(screen());
    await settleAll();
    const checked = (id: string) =>
      find(renderer, id)?.props.accessibilityState.checked;
    expect(checked('filter-active')).toBe(true);
    expect(checked('filter-suspended')).toBe(true);
    expect(checked('filter-cancelled')).toBe(false);
    expect(checked('filter-assigned-me')).toBe(true);
    expect(find(renderer, 'radius-input')?.props.value).toBe('400');
    await press(renderer, 'filter-cancelled');
    await press(renderer, 'filter-assigned-any');
    await type(renderer, 'radius-input', '250');
    expect(checked('filter-cancelled')).toBe(true);
    await press(renderer, 'filters-reset');
    await settleAll();
    expect(checked('filter-cancelled')).toBe(false);
    expect(checked('filter-assigned-me')).toBe(true);
    expect(find(renderer, 'radius-input')?.props.value).toBe('400');
  });

  it('keeps the last status on', async () => {
    const { renderer } = await renderCallPlan(screen());
    await settleAll();
    await press(renderer, 'filter-active');
    await press(renderer, 'filter-suspended');
    const checked = (id: string) =>
      find(renderer, id)?.props.accessibilityState.checked;
    expect(checked('filter-active')).toBe(false);
    expect(checked('filter-suspended')).toBe(true);
  });

  it('refuses a radius outside 10 to 1000 and sends no call', async () => {
    const { renderer, requests } = await renderCallPlan(screen());
    await settleAll();
    await type(renderer, 'radius-input', '5');
    expect(screenText(renderer)).toContain(
      'Radius must be between 10 and 1000',
    );
    expect(
      find(renderer, 'show-results')?.props.accessibilityState.disabled,
    ).toBe(true);
    await press(renderer, 'show-results');
    await type(renderer, 'radius-input', '1001');
    expect(has(renderer, 'radius-error')).toBe(true);
    expect(locationSearches(requests)).toHaveLength(0);
  });

  it('runs the search from the position and opens the results, saving them', async () => {
    const onResults = jest.fn();
    const { renderer, requests, services } = await renderCallPlan(
      screen(onResults),
    );
    await settleAll();
    await press(renderer, 'show-results');
    await settleAll();
    expect(onResults).toHaveBeenCalledTimes(1);
    const searches = locationSearches(requests);
    expect(searches).toHaveLength(1);
    expect(requests.some(r => r.key === 'getCallPlan')).toBe(false);
    const stored = await services.store.loadResults('TX', TEST_USERNAME);
    expect(stored?.agents.length).toBeGreaterThan(0);
    expect(stored?.filter.radius).toBe(400);
  });

  it('keeps Show Results off when no centre can be found', async () => {
    locationControl.failNormal = true;
    locationControl.failFallback = true;
    const { renderer } = await renderCallPlan(screen());
    await settleAll();
    expect(has(renderer, 'centre-missing')).toBe(true);
    expect(
      find(renderer, 'show-results')?.props.accessibilityState.disabled,
    ).toBe(true);
  });

  it('looks a place up once per tap and shows its full address', async () => {
    const geocode = jest.fn(() => GEO_OK);
    const { renderer } = await renderCallPlan(screen(), { geocode });
    await settleAll();
    await type(renderer, 'place-input', '1 TEST Plaza');
    expect(geocode).not.toHaveBeenCalled();
    await press(renderer, 'place-search-button');
    await settleAll();
    expect(geocode).toHaveBeenCalledTimes(1);
    expect(screenText(renderer)).toContain(
      '1 TEST Plaza, Testville, TX 00001, USA',
    );
  });

  it('says so when no place is found and keeps the centre', async () => {
    const { renderer } = await renderCallPlan(screen(), {
      geocode: () => GEO_ZERO,
    });
    await settleAll();
    await type(renderer, 'place-input', 'nowhere');
    await press(renderer, 'place-search-button');
    await settleAll();
    expect(screenText(renderer)).toContain('No place found for this search');
    expect(
      find(renderer, 'show-results')?.props.accessibilityState.disabled,
    ).toBe(false);
  });
});
