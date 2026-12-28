import React from 'react';
import { StyleSheet, Text } from 'react-native';
import ReactTestRenderer from 'react-test-renderer';
import type { ReactTestInstance } from 'react-test-renderer';
import { darkTokens, lightTokens } from '../../../src/domain/theme';
import { AgentCard } from '../../../src/presentation/components/summary/AgentCard';
import { SummaryScreen } from '../../../src/presentation/screens/summary/SummaryScreen';
import { find, flush, has } from '../../u1-app-skeleton/presentation/helpers';
import {
  renderWith,
  unmountAll,
} from '../../u2-home-and-agents/presentation/harness';
import { R7_FULL, R8_PRODUCTION } from '../fixtures';

const ANSWERS = { agentAccess: R7_FULL, mobile_mktg_store: R8_PRODUCTION };
const HANDLERS = [
  'onPress',
  'onPressIn',
  'onPressOut',
  'onLongPress',
  'onValueChange',
  'onChange',
  'onResponderRelease',
  'onStartShouldSetResponder',
];

afterEach(unmountAll);

async function renderSummary() {
  const rendered = await renderWith(
    <SummaryScreen agentNumber="900101" onOpenNotes={() => undefined} />,
    ANSWERS,
  );
  await flush();
  return rendered;
}

/** Every node from the switch down, including the switch itself. */
function switchTree(node: ReactTestInstance): ReactTestInstance[] {
  return [node, ...node.findAll(() => true)];
}

function trackStyle(node: ReactTestInstance) {
  return StyleSheet.flatten(node.props.style);
}

describe('Check In placeholder on the agent card (Step 18)', () => {
  it('shows the Check In label and the switch in the slot', async () => {
    const { renderer } = await renderSummary();
    const slot = find(renderer, 'check-in-slot');
    expect(slot).toBeDefined();
    const label = find(renderer, 'check-in-label');
    expect(label?.props.children).toBe('Check In');
    expect(has(renderer, 'check-in-switch')).toBe(true);
    expect(has(renderer, 'agent-refresh')).toBe(true);
    expect(has(renderer, 'agent-edit')).toBe(true);
  });

  it('marks the switch as an off, disabled switch for screen readers', async () => {
    const { renderer } = await renderSummary();
    const sw = find(renderer, 'check-in-switch');
    expect(sw?.props.accessibilityRole).toBe('switch');
    expect(sw?.props.accessibilityLabel).toBe('Check In, not available yet');
    expect(sw?.props.accessibilityState).toEqual({
      disabled: true,
      checked: false,
    });
  });

  it('has no press handler and sends no call when touched', async () => {
    const { renderer, requests } = await renderSummary();
    const before = requests.length;
    const sw = find(renderer, 'check-in-switch');
    expect(sw).toBeDefined();
    const nodes = switchTree(sw as ReactTestInstance);
    HANDLERS.forEach(handler => {
      nodes.forEach(node => {
        expect(typeof node.props[handler]).not.toBe('function');
      });
    });
    await flush();
    expect(requests.length).toBe(before);
  });

  it('draws the knob on the left in the light theme colours', async () => {
    const { renderer } = await renderSummary();
    const sw = find(renderer, 'check-in-switch') as ReactTestInstance;
    const style = trackStyle(sw);
    expect(style.alignItems).toBe('flex-start');
    expect(style.borderColor).toBe(lightTokens.iconPrimary);
    expect(style.backgroundColor).toBe(lightTokens.tintNeutral);
  });

  it('uses the dark theme colours in dark mode', async () => {
    const { renderer, theme } = await renderSummary();
    await ReactTestRenderer.act(async () => {
      await theme.setMode('dark');
    });
    const sw = find(renderer, 'check-in-switch') as ReactTestInstance;
    const style = trackStyle(sw);
    expect(style.borderColor).toBe(darkTokens.iconPrimary);
    expect(style.backgroundColor).toBe(darkTokens.tintNeutral);
  });

  it('lets U7 pass its own content into the slot in place of the placeholder', async () => {
    const { renderer } = await renderSummary();
    const card = renderer.root.findAll(node => node.type === AgentCard)[0];
    // The screen passes nothing, so the placeholder shows.
    expect(card.props.checkIn).toBeUndefined();
    const own = await renderWith(
      <AgentCard
        {...(card.props as React.ComponentProps<typeof AgentCard>)}
        checkIn={<Text testID="u7-check-in">U7</Text>}
      />,
      ANSWERS,
    );
    const slot = find(own.renderer, 'check-in-slot');
    expect(
      slot?.findAll(node => node.props.testID === 'u7-check-in').length,
    ).toBeGreaterThan(0);
    expect(has(own.renderer, 'check-in-switch')).toBe(false);
  });
});
