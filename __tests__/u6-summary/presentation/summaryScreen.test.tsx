import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { SummaryScreen } from '../../../src/presentation/screens/summary/SummaryScreen';
import {
  find,
  flush,
  has,
  press,
  screenText,
} from '../../u1-app-skeleton/presentation/helpers';
import {
  renderOver,
  renderWith,
  respondWith,
  heldTransport,
  unmountAll,
} from '../../u2-home-and-agents/presentation/harness';
import { R7_FULL, R8_PRODUCTION } from '../fixtures';

const ANSWERS = { agentAccess: R7_FULL, mobile_mktg_store: R8_PRODUCTION };

afterEach(unmountAll);

const noop = () => undefined;

async function renderSummary(
  answers: Record<string, unknown> = ANSWERS,
  agentNumber: string | null = '900101',
) {
  return renderWith(
    <SummaryScreen agentNumber={agentNumber ?? undefined} onOpenNotes={noop} />,
    answers,
  );
}

const callsOf = (requests: { key: string }[], key: string) =>
  requests.filter(request => request.key === key).length;

describe('SummaryScreen', () => {
  it('loads the default agent 999999 with read calls only when none was viewed', async () => {
    const rendered = await renderSummary(ANSWERS, null);
    await flush();
    expect(has(rendered.renderer, 'agent-card')).toBe(true);
    expect(callsOf(rendered.requests, 'agentAccess')).toBe(1);
    expect(callsOf(rendered.requests, 'mobile_mktg_store')).toBe(1);
    expect(rendered.requests).toHaveLength(2);
    expect(JSON.stringify(rendered.requests)).toContain('999999');
    expect(JSON.stringify(rendered.requests)).not.toContain('agentUpdate');
  });
  it('lets an opened agent win over the default', async () => {
    const rendered = await renderSummary(ANSWERS, '900101');
    await flush();
    const text = JSON.stringify(rendered.requests);
    expect(text).toContain('900101');
    expect(text).not.toContain('999999');
  });
  it('starts the record and the production reads together and fills the cards', async () => {
    const held = heldTransport();
    const rendered = await renderOver(
      <SummaryScreen agentNumber="900101" onOpenNotes={noop} />,
      held.gateway,
    );
    // Both reads are already in flight before either answer arrives.
    expect(held.pending.map(call => call.request.key).sort()).toEqual([
      'agentAccess',
      'mobile_mktg_store',
    ]);
    await ReactTestRenderer.act(async () => {
      held.pending.forEach(call =>
        call.release({
          status: 200,
          body: call.request.key === 'agentAccess' ? R7_FULL : R8_PRODUCTION,
        }),
      );
      await Promise.resolve();
    });
    await flush();
    const text = screenText(rendered.renderer);
    expect(text).toContain('TEST SUMMARY AGENCY');
    expect(text).toContain('555-010-0101');
    expect(text).toContain('TESTGRP');
    expect(text).toContain('ITC');
    expect(text).toContain('TEST Rival One');
    expect(has(rendered.renderer, 'agent-metric-new-business')).toBe(true);
  });

  it('keeps the record when the production fails, and retries it on its own', async () => {
    let productionFails = true;
    const { gateway, requests } = respondWith(request => {
      if (request.key === 'agentAccess') {
        return R7_FULL;
      }
      return productionFails
        ? { status: 500, body: { message: 'x' } }
        : R8_PRODUCTION;
    });
    const rendered = await renderOver(
      <SummaryScreen agentNumber="900101" onOpenNotes={noop} />,
      gateway,
    );
    await flush();
    expect(screenText(rendered.renderer)).toContain('TEST SUMMARY AGENCY');
    expect(has(rendered.renderer, 'state-error-retry')).toBe(true);
    productionFails = false;
    await press(rendered.renderer, 'state-error-retry');
    await flush();
    expect(has(rendered.renderer, 'agent-metric-new-business')).toBe(true);
    expect(callsOf(requests, 'agentAccess')).toBe(1);
    expect(callsOf(requests, 'mobile_mktg_store')).toBe(2);
  });

  it('shows only the failure and Retry when the record fails, then loads on Retry', async () => {
    let recordFails = true;
    const { gateway } = respondWith(request => {
      if (request.key === 'agentAccess') {
        return recordFails ? { status: 500, body: { message: 'x' } } : R7_FULL;
      }
      return R8_PRODUCTION;
    });
    const rendered = await renderOver(
      <SummaryScreen agentNumber="900101" onOpenNotes={noop} />,
      gateway,
    );
    await flush();
    expect(has(rendered.renderer, 'state-error')).toBe(true);
    expect(has(rendered.renderer, 'agent-card')).toBe(false);
    recordFails = false;
    await press(rendered.renderer, 'state-error-retry');
    await flush();
    expect(has(rendered.renderer, 'agent-card')).toBe(true);
  });

  it('keeps the old values when a refresh fails', async () => {
    let fail = false;
    const { gateway } = respondWith(request => {
      if (fail) {
        return { status: 500, body: { message: 'x' } };
      }
      return request.key === 'agentAccess' ? R7_FULL : R8_PRODUCTION;
    });
    const rendered = await renderOver(
      <SummaryScreen agentNumber="900101" onOpenNotes={noop} />,
      gateway,
    );
    await flush();
    fail = true;
    await press(rendered.renderer, 'agent-refresh');
    await flush();
    expect(screenText(rendered.renderer)).toContain('TEST SUMMARY AGENCY');
    expect(has(rendered.renderer, 'block-message')).toBe(true);
  });

  it('reloads the default agent when the server is switched', async () => {
    const rendered = await renderSummary(ANSWERS, null);
    await flush();
    expect(has(rendered.renderer, 'agent-card')).toBe(true);
    const before = rendered.requests.length;
    await ReactTestRenderer.act(async () => {
      await rendered.session.switchServer('FL');
    });
    await flush();
    expect(has(rendered.renderer, 'agent-card')).toBe(true);
    expect(rendered.requests.length).toBeGreaterThan(before);
    expect(screenText(rendered.renderer)).not.toContain('No agents near by');
  });
  it('moves from an opened agent to the default agent on a server switch', async () => {
    const rendered = await renderSummary();
    await flush();
    await ReactTestRenderer.act(async () => {
      await rendered.session.switchServer('FL');
    });
    await flush();
    expect(JSON.stringify(rendered.requests)).toContain('999999');
    expect(has(rendered.renderer, 'agent-card')).toBe(true);
  });
  it('draws red values with their label', async () => {
    const worse = {
      ...R7_FULL,
      AGENT_PREM_VOLUME: '000000000000',
      AGENT_UW_GRADE: '002',
      AGENT_E_AND_O: '999999',
      callplan_last_visit_date: '',
    };
    const rendered = await renderSummary({ ...ANSWERS, agentAccess: worse });
    await flush();
    const text = screenText(rendered.renderer);
    expect(text).toContain('Needs to be Updated!');
    expect(text).toContain('Missing!');
    expect(text).toContain('NO');
    expect(text).toContain('N/A');
    expect(
      find(rendered.renderer, 'fact-avg-nb')?.props.accessibilityLabel,
    ).toBe('Avg.NB/MO: Needs to be Updated!, needs attention');
  });

  it('builds the map only when its card comes into view, and says so without a position', async () => {
    const rendered = await renderSummary();
    await flush();
    expect(has(rendered.renderer, 'agent-map')).toBe(false);
    const wrap = find(rendered.renderer, 'address-card-wrap');
    await ReactTestRenderer.act(async () => {
      wrap?.props.onLayout({
        nativeEvent: { layout: { y: 900, height: 400 } },
      });
      find(rendered.renderer, 'summary-screen')?.props.onLayout({
        nativeEvent: { layout: { height: 1000 } },
      });
    });
    expect(has(rendered.renderer, 'agent-map')).toBe(true);

    const none = await renderSummary({
      ...ANSWERS,
      agentAccess: {
        ...R7_FULL,
        AGENT_PHY_LATITUDE: '',
        AGENT_PHY_LONGITUDE: '',
      },
    });
    await flush();
    expect(has(none.renderer, 'map-none')).toBe(true);
    expect(screenText(none.renderer)).toContain(
      'No map position for this agent',
    );
  });

  it('opens with two calls at most and sends none on a period switch', async () => {
    const rendered = await renderSummary();
    await flush();
    expect(rendered.requests).toHaveLength(2);
    await press(rendered.renderer, 'period-ytd');
    await press(rendered.renderer, 'period-itd');
    expect(rendered.requests).toHaveLength(2);
  });

  it('places the add control after the rows and the limit message at 5 contacts', async () => {
    const rendered = await renderSummary();
    await flush();
    // The fixture has an empty fourth slot, so one more contact can be added.
    expect(has(rendered.renderer, 'contact-add')).toBe(true);
    expect(has(rendered.renderer, 'contact-row-4')).toBe(false);
    const full = {
      ...R7_FULL,
      Contacts: (R7_FULL.Contacts as Record<string, string>[]).map(
        (contact, index) =>
          index === 3
            ? {
                AGENT_CONTACT_NAME: 'TEST Dee',
                AGENT_CONTACT_TITLE: 'Aide',
                AGENT_CONTACT_EMAIL: 'dee@test.invalid',
              }
            : contact,
      ),
    };
    const limited = await renderSummary({ ...ANSWERS, agentAccess: full });
    await flush();
    expect(has(limited.renderer, 'contact-add')).toBe(false);
    expect(screenText(limited.renderer)).toContain(
      'The limit of 5 contacts is reached.',
    );
  });
});
