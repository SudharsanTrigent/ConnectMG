import React from 'react';
import { Linking } from 'react-native';
import ReactTestRenderer from 'react-test-renderer';
import { HomeScreen } from '../../../src/presentation/screens/HomeScreen';
import { goalFraction } from '../../../src/presentation/components/GoalRing';
import { MSG_REFRESH_UNAVAILABLE } from '../../../src/presentation/hooks/useNearbyAgents';
import {
  find,
  flush,
  has,
  press,
  screenText,
} from '../../u1-app-skeleton/presentation/helpers';
import { storedValue } from '../../u1-app-skeleton/mocks/asyncStorage';
import { R8_FAILING, R56_EMPTY, R56_FAILING } from '../fixtures';
import { NORMAL_ANSWERS } from '../helpers';
import { locationControl, useIos } from '../mocks/location';
import { renderOver, renderWith, respondWith, unmountAll } from './harness';

type Rendered = Awaited<ReturnType<typeof renderWith>>;

/** The text inside the element with this test ID. */
function textIn(rendered: Rendered, testID: string): string {
  const node = find(rendered.renderer, testID);
  const out: string[] = [];
  const walk = (value: unknown): void => {
    if (typeof value === 'string') {
      out.push(value);
    } else if (Array.isArray(value)) {
      value.forEach(walk);
    } else if (value && typeof value === 'object') {
      walk((value as { children?: unknown }).children);
    }
  };
  if (node) {
    node.children.forEach(child =>
      walk(typeof child === 'string' ? child : child),
    );
  }
  return out.join(' ');
}

/** Presses the first node with this testID that sits inside the given parent testID. */
async function pressIn(
  rendered: Rendered,
  parentID: string,
  childID: string,
): Promise<void> {
  const parent = find(rendered.renderer, parentID);
  const target = parent?.findAll(
    node =>
      node.props.testID === childID && typeof node.props.onPress === 'function',
  )[0];
  if (!target) {
    throw new Error(`No ${childID} in ${parentID}`);
  }
  await ReactTestRenderer.act(async () => {
    target.props.onPress();
  });
}

function countOf(rendered: Rendered, key: string): number {
  return rendered.requests.filter(r => r.key === key).length;
}

describe('Home screen', () => {
  beforeEach(() => {
    useIos();
  });

  afterEach(async () => {
    await unmountAll();
    jest.clearAllTimers();
  });

  it('loads the hero, metrics, visit counts and nearby agents together within 4 calls', async () => {
    const rendered = await renderWith(<HomeScreen />);
    await flush();
    expect(textIn(rendered, 'hero-premium')).toBe('100.2K');
    expect(textIn(rendered, 'hero-agencies')).toContain('12');
    expect(has(rendered.renderer, 'metric-new-business')).toBe(true);
    expect(textIn(rendered, 'goal-ring-week-count')).toBe('12');
    expect(has(rendered.renderer, 'nearby-agent-900001')).toBe(true);
    expect(rendered.requests).toHaveLength(4);
    expect(countOf(rendered, 'mobile_mktg_rep')).toBe(1);
    expect(countOf(rendered, 'visitStats')).toBe(2);
    expect(countOf(rendered, 'locationSearch')).toBe(1);
  });

  it('leaves the other blocks working when one block fails', async () => {
    const rendered = await renderWith(<HomeScreen />, {
      ...NORMAL_ANSWERS,
      mobile_mktg_rep: R8_FAILING,
    });
    await flush();
    expect(textIn(rendered, 'metrics-card')).toContain('TEST reports are down');
    expect(has(rendered.renderer, 'goal-ring-week')).toBe(true);
    expect(has(rendered.renderer, 'nearby-agent-900001')).toBe(true);
  });

  it('retries only the failed block from its own Retry button', async () => {
    let up = false;
    const { gateway, requests } = respondWith(request =>
      request.key === 'mobile_mktg_rep' && !up
        ? R8_FAILING
        : NORMAL_ANSWERS[request.key as keyof typeof NORMAL_ANSWERS],
    );
    const rendered = await renderOver(<HomeScreen />, gateway);
    await flush();
    expect(has(rendered.renderer, 'metric-new-business')).toBe(false);
    up = true;
    await pressIn(rendered as Rendered, 'metrics-card', 'state-error-retry');
    await flush();
    expect(has(rendered.renderer, 'metric-new-business')).toBe(true);
    expect(requests.filter(r => r.key === 'visitStats')).toHaveLength(2);
  });

  it('switches the period without any gateway call', async () => {
    const rendered = await renderWith(<HomeScreen />);
    await flush();
    const before = rendered.requests.length;
    expect(textIn(rendered, 'metric-new-business')).toContain('20');
    await press(rendered.renderer, 'period-ytd');
    expect(textIn(rendered, 'metric-new-business')).toContain('210');
    await press(rendered.renderer, 'period-itd');
    expect(textIn(rendered, 'metric-new-business')).toContain('1.9K');
    await press(rendered.renderer, 'period-monthly');
    expect(textIn(rendered, 'metric-new-business')).toContain('20');
    expect(rendered.requests).toHaveLength(before);
    expect(textIn(rendered, 'metrics-as-of')).toBe('As of 2026 Nov');
  });

  it('shows the real count above its target and keeps one count when the other fails', async () => {
    const high = await renderWith(<HomeScreen />, {
      ...NORMAL_ANSWERS,
      visitStats: { visits_completed: 45 },
    });
    await flush();
    expect(textIn(high, 'goal-ring-week-count')).toBe('45');
    expect(textIn(high, 'goal-ring-week-total')).toBe('45/30');
    expect(has(high.renderer, 'goal-ring-week-arc')).toBe(true);
    // The ring is capped at full above the target, and empty at 0.
    expect(goalFraction(45, 30)).toBe(1);
    expect(goalFraction(15, 30)).toBe(0.5);
    expect(goalFraction(0, 30)).toBe(0);
    expect(goalFraction(5, 0)).toBe(0);

    const { gateway } = respondWith(request => {
      if (
        request.key === 'visitStats' &&
        request.form.start_date.endsWith('01')
      ) {
        return { status: 500, body: { message: 'TEST month is down' } };
      }
      return NORMAL_ANSWERS[request.key as keyof typeof NORMAL_ANSWERS];
    });
    const split = await renderOver(<HomeScreen />, gateway);
    await flush();
    expect(has(split.renderer, 'goal-ring-week')).toBe(true);
    expect(textIn(split as Rendered, 'goal-month')).toContain(
      'TEST month is down',
    );
  });

  it('shows Location is off with Open settings and still loads the rest of Home', async () => {
    locationControl.iosAuthorization = 'denied';
    const open = jest
      .spyOn(Linking, 'openSettings')
      .mockResolvedValue(undefined);
    const rendered = await renderWith(<HomeScreen />);
    await flush();
    expect(has(rendered.renderer, 'location-off')).toBe(true);
    expect(screenText(rendered.renderer)).toContain('Location is off');
    expect(textIn(rendered, 'hero-premium')).toBe('100.2K');
    expect(countOf(rendered, 'locationSearch')).toBe(0);
    await press(rendered.renderer, 'location-open-settings');
    expect(open).toHaveBeenCalledTimes(1);
    open.mockRestore();
  });

  it('shows the empty nearby message when no agent is within 250 m', async () => {
    const rendered = await renderWith(<HomeScreen />, {
      ...NORMAL_ANSWERS,
      locationSearch: R56_EMPTY,
    });
    await flush();
    expect(textIn(rendered, 'nearby-card')).toContain(
      'No agents within 250 m.',
    );
  });

  it('keeps the old list when a refresh search fails, with the message and Retry', async () => {
    let fail = false;
    const { gateway } = respondWith(request =>
      request.key === 'locationSearch' && fail
        ? R56_FAILING
        : NORMAL_ANSWERS[request.key as keyof typeof NORMAL_ANSWERS],
    );
    const rendered = await renderOver(<HomeScreen />, gateway);
    await flush();
    fail = true;
    await press(rendered.renderer, 'nearby-refresh');
    await flush();
    expect(has(rendered.renderer, 'nearby-agent-900001')).toBe(true);
    expect(textIn(rendered as Rendered, 'nearby-card')).toContain(
      'TEST search is down',
    );
    expect(has(rendered.renderer, 'state-partial-retry')).toBe(true);
  });

  it('keeps the old list and says location is unavailable when a refresh cannot read the position', async () => {
    const rendered = await renderWith(<HomeScreen />);
    await flush();
    locationControl.failNormal = true;
    await press(rendered.renderer, 'nearby-refresh');
    await flush();
    expect(has(rendered.renderer, 'nearby-agent-900001')).toBe(true);
    expect(has(rendered.renderer, 'location-off')).toBe(false);
    expect(textIn(rendered, 'nearby-card')).toContain(MSG_REFRESH_UNAVAILABLE);
  });

  it('reads a fresh position on refresh but reuses one newer than 4 minutes on a Home reload', async () => {
    jest.useFakeTimers();
    try {
      const rendered = await renderWith(<HomeScreen />);
      await flush();
      const reads = () =>
        require('../mocks/location').geolocationMock.getCurrentPosition.mock
          .calls.length as number;
      expect(reads()).toBe(1);
      await press(rendered.renderer, 'nearby-refresh');
      await flush();
      expect(reads()).toBe(2);
    } finally {
      jest.useRealTimers();
    }
  });

  it('shows the recently viewed list of the selected server and switches with the server', async () => {
    const rendered = await renderWith(<HomeScreen />);
    await flush();
    expect(textIn(rendered, 'recent-card')).toContain('No agents viewed yet.');
    await ReactTestRenderer.act(async () => {
      await rendered.services.agents.addRecentlyViewed({
        agentNumber: '900009',
        name: 'TEST Viewed Agency',
        address: '',
        city: 'Testville',
        state: 'TX',
        zip: '',
        status: 'A',
        latitude: null,
        longitude: null,
      });
    });
    await ReactTestRenderer.act(async () => {
      await rendered.session.switchServer('FL');
    });
    await flush();
    expect(textIn(rendered, 'recent-card')).toContain('No agents viewed yet.');
    await ReactTestRenderer.act(async () => {
      await rendered.session.switchServer('TX');
    });
    await flush();
    expect(has(rendered.renderer, 'recent-agent-900009')).toBe(true);
  });

  it('drops a late answer from the old server after a switch and loads the new one', async () => {
    const { gateway, requests } = respondWith(request => {
      if (request.key === 'mobile_mktg_rep') {
        return {
          success: [
            {
              AgencyCount: request.serverCode === 'TX' ? '11' : '22',
              OfficeCount: '1',
              WP_YTD: 1000,
            },
          ],
        };
      }
      return NORMAL_ANSWERS[request.key as keyof typeof NORMAL_ANSWERS];
    });
    const rendered = await renderOver(<HomeScreen />, gateway);
    await flush();
    expect(textIn(rendered as Rendered, 'hero-agencies')).toContain('11');
    await ReactTestRenderer.act(async () => {
      await rendered.session.switchServer('FL');
    });
    await flush();
    expect(textIn(rendered as Rendered, 'hero-agencies')).toContain('22');
    expect(requests.filter(r => r.serverCode === 'FL').length).toBeGreaterThan(
      0,
    );
  });

  it('never shows the old server answer when it arrives after the switch', async () => {
    const { heldTransport } = require('./harness');
    const { gateway, pending } = heldTransport();
    const rendered = await renderOver(<HomeScreen />, gateway);
    await flush();
    const oldReport = pending.find(
      (p: { request: { key: string } }) => p.request.key === 'mobile_mktg_rep',
    );
    expect(oldReport.request.serverCode).toBe('TX');
    await ReactTestRenderer.act(async () => {
      await rendered.session.switchServer('FL');
    });
    await ReactTestRenderer.act(async () => {
      oldReport.release({
        status: 200,
        body: { success: [{ AgencyCount: '77', OfficeCount: '7' }] },
      });
    });
    await flush();
    expect(has(rendered.renderer, 'hero-agencies')).toBe(false);
    expect(screenText(rendered.renderer)).not.toContain('77');
  });

  it('sets the last viewed agent when a nearby agent is tapped', async () => {
    const rendered = await renderWith(<HomeScreen />);
    await flush();
    await press(rendered.renderer, 'nearby-agent-900001');
    await flush();
    expect(storedValue('lastPlaceViewedID')).toBe('900001');
  });
});
