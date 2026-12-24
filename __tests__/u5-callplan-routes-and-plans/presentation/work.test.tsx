import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { tickStoreKey } from '../../../src/data/tickStore';
import { WorkScreen } from '../../../src/presentation/screens/callPlan/WorkScreen';
import {
  find,
  has,
  press,
  screenText,
} from '../../u1-app-skeleton/presentation/helpers';
import { storedValue } from '../../u1-app-skeleton/mocks/asyncStorage';
import { byKey } from '../../u4-callplan-search-and-schedule/helpers';
import type { Decide } from '../../u4-callplan-search-and-schedule/helpers';
import {
  fromPage,
  liveInstances,
  sentTo,
} from '../../u4-callplan-search-and-schedule/mocks/webview';
import {
  DIRECTIONS_DENIED,
  directionsOk,
  PAST_WEEK,
  R3_FAILURE,
  R3_WEEK_NEXT,
  R3_WEEK_PAST,
  R3_WEEK_WORK,
  TEST_USERNAME,
  WEEK,
} from '../fixtures';
import { renderU5, settleAll, unmountAll } from './harness';
import type { Options } from './harness';

afterEach(unmountAll);

async function open(
  week: string,
  options: Options = {},
  handlers: { onBack?: () => void } = {},
) {
  const rendered = await renderU5(
    <WorkScreen weekStart={week} onBack={handlers.onBack ?? jest.fn()} />,
    options,
  );
  await settleAll();
  return rendered;
}

const ids = (renderer: ReactTestRenderer.ReactTestRenderer, prefix: string) =>
  renderer.root
    .findAll(
      n =>
        typeof n.type === 'string' && String(n.props.testID).startsWith(prefix),
    )
    .map(n => (n.props.testID as string).slice(prefix.length));

describe('Work view', () => {
  it('shows the day visits with tick boxes in a current week and none in a past week', async () => {
    const current = await open(WEEK, {
      decide: byKey({ getCallPlan: R3_WEEK_WORK }),
    });
    expect(ids(current.renderer, 'visit-row-')).toEqual([
      'TEST-0001',
      'TEST-0002',
    ]);
    expect(has(current.renderer, 'tick-TEST-0001')).toBe(true);
    expect(find(current.renderer, 'work-day-MON-count')?.props.children).toBe(
      '2',
    );
    expect(find(current.renderer, 'work-day-WED-count')?.props.children).toBe(
      '1',
    );
    expect(screenText(current.renderer)).toContain('0 of 2 visited');
    expect(
      find(current.renderer, 'visit-row-TEST-0001')?.props.accessibilityLabel,
    ).toBe('TEST One, not visited');
    await unmountAll();

    const past = await open(PAST_WEEK, {
      decide: byKey({ getCallPlan: R3_WEEK_PAST }),
    });
    await press(past.renderer, 'work-day-TUE');
    expect(has(past.renderer, 'visit-row-TEST-0020')).toBe(true);
    expect(has(past.renderer, 'tick-TEST-0020')).toBe(false);
    // The map is still there; only the tick boxes are missing.
    expect(has(past.renderer, 'work-map')).toBe(true);
  });

  it('a tick updates the row, the count and the pin at once, saves on the tablet and makes no call', async () => {
    const { renderer, requests } = await open(WEEK, {
      decide: byKey({ getCallPlan: R3_WEEK_WORK }),
    });
    const [web] = liveInstances();
    await ReactTestRenderer.act(async () =>
      fromPage(web, { type: 'mapReady' }),
    );
    const readsBefore = requests.length;
    await press(renderer, 'tick-TEST-0001');
    expect(
      find(renderer, 'tick-TEST-0001')?.props.accessibilityState.checked,
    ).toBe(true);
    expect(
      find(renderer, 'visit-row-TEST-0001')?.props.accessibilityLabel,
    ).toBe('TEST One, visited');
    expect(screenText(renderer)).toContain('1 of 2 visited');
    expect(sentTo(web).filter(m => m.type === 'tickColour')).toEqual([
      { type: 'tickColour', agent: '900101', ticked: true },
    ]);
    await settleAll();
    expect(requests).toHaveLength(readsBefore);
    expect(
      JSON.parse(
        storedValue(tickStoreKey('TX', TEST_USERNAME, WEEK)) as string,
      ),
    ).toEqual(['12/14/2026TEST-0001']);
    // Unticking removes it.
    await press(renderer, 'tick-TEST-0001');
    expect(screenText(renderer)).toContain('0 of 2 visited');
  });

  it('shows Retry for a failed week read and then the visits', async () => {
    let failing = true;
    const decide: Decide = () => (failing ? R3_FAILURE : R3_WEEK_WORK);
    const { renderer } = await open(WEEK, { decide });
    expect(has(renderer, 'state-error')).toBe(true);
    expect(screenText(renderer)).toContain('TEST call plan is down');
    expect(has(renderer, 'visit-list')).toBe(false);
    failing = false;
    await press(renderer, 'state-error-retry');
    await settleAll();
    expect(ids(renderer, 'visit-row-')).toHaveLength(2);
  });

  it('shows "No call plan for this week" for an empty week', async () => {
    const { renderer } = await open(WEEK, {
      decide: byKey({ getCallPlan: [] }),
    });
    expect(screenText(renderer)).toContain('No call plan for this week');
  });

  it('selects a row and its pin by a tap, and a pin tap selects its row', async () => {
    const { renderer } = await open(WEEK, {
      decide: byKey({ getCallPlan: R3_WEEK_WORK }),
      directions: () => directionsOk(),
    });
    const [web] = liveInstances();
    await ReactTestRenderer.act(async () =>
      fromPage(web, { type: 'mapReady' }),
    );
    await press(renderer, 'visit-row-TEST-0001');
    expect(
      sentTo(web)
        .filter(m => m.type === 'selectPin')
        .pop(),
    ).toEqual({
      type: 'selectPin',
      agent: '900101',
    });
    await ReactTestRenderer.act(async () =>
      fromPage(web, { type: 'pinTapped', agent: '900102' }),
    );
    expect(
      find(renderer, 'visit-row-TEST-0002')?.props.accessibilityState.selected,
    ).toBe(true);
    expect(
      find(renderer, 'visit-row-TEST-0001')?.props.accessibilityState.selected,
    ).toBe(false);
    // Selecting never ticks.
    expect(screenText(renderer)).toContain('0 of 2 visited');
    // The pin numbers follow the saved list order.
    const pins = sentTo(web)
      .filter(m => m.type === 'numberedPins')
      .pop().pins;
    expect(pins.map((p: { n: number; a: string }) => [p.n, p.a])).toEqual([
      [1, '900101'],
      [2, '900102'],
    ]);
  });

  it('shows a failed route line with Retry over the map and keeps ticking', async () => {
    const answers = [DIRECTIONS_DENIED, directionsOk()];
    const { renderer, fetchCalls } = await open(WEEK, {
      decide: byKey({ getCallPlan: R3_WEEK_WORK }),
      directions: (_url, call) => answers[call - 1] ?? directionsOk(),
    });
    expect(has(renderer, 'line-error')).toBe(true);
    expect(screenText(renderer)).toContain('REQUEST_DENIED');
    await press(renderer, 'tick-TEST-0002');
    expect(screenText(renderer)).toContain('1 of 2 visited');
    const [web] = liveInstances();
    await ReactTestRenderer.act(async () =>
      fromPage(web, { type: 'mapReady' }),
    );
    await press(renderer, 'line-retry');
    await settleAll();
    expect(has(renderer, 'line-error')).toBe(false);
    expect(fetchCalls.length).toBeGreaterThanOrEqual(2);
    expect(
      sentTo(web).some(m => m.type === 'routeLine' && m.points.length === 3),
    ).toBe(true);
  });

  it('moves to another week and drops a late answer for the old week', async () => {
    let release!: () => void;
    const gate = new Promise<void>(resolve => {
      release = resolve;
    });
    const decide: Decide = async request => {
      if (request.form?.start_date === '20261214') {
        await gate;
        return R3_WEEK_WORK;
      }
      return R3_WEEK_NEXT;
    };
    const { renderer } = await renderU5(
      <WorkScreen weekStart={WEEK} onBack={jest.fn()} />,
      { decide },
    );
    await settleAll(3);
    await press(renderer, 'work-next');
    await settleAll();
    expect(screenText(renderer)).toContain('Dec 21 - Dec 25');
    expect(ids(renderer, 'visit-row-')).toEqual([]);
    await press(renderer, 'work-day-TUE');
    expect(ids(renderer, 'visit-row-')).toEqual(['TEST-0010']);
    release();
    await settleAll();
    // The old week's answer arrives late and is not shown.
    expect(ids(renderer, 'visit-row-')).toEqual(['TEST-0010']);
    expect(screenText(renderer)).toContain('Dec 21 - Dec 25');
  });
});
