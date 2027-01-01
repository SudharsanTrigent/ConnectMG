import React from 'react';
import type { ReactTestInstance } from 'react-test-renderer';
import { SummaryScreen } from '../../../src/presentation/screens/summary/SummaryScreen';
import { find, flush, has } from '../../u1-app-skeleton/presentation/helpers';
import {
  renderWith,
  unmountAll,
} from '../../u2-home-and-agents/presentation/harness';
import { R7_FULL, R8_PRODUCTION } from '../fixtures';

// The window size the screen reads; each test sets it before rendering.
const mockWindow = { width: 1600, height: 2560, scale: 1, fontScale: 1 };
jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => mockWindow,
}));

const ANSWERS = { agentAccess: R7_FULL, mobile_mktg_store: R8_PRODUCTION };
const CARDS = [
  'agent-card',
  'agent-metrics-card',
  'codes-card',
  'license-card',
  'rater-card',
  'competitors-card',
  'contacts-card',
  'address-card',
];

afterEach(unmountAll);

async function renderAt(width: number, height: number) {
  mockWindow.width = width;
  mockWindow.height = height;
  const rendered = await renderWith(
    <SummaryScreen agentNumber="900101" onOpenNotes={() => undefined} />,
    ANSWERS,
  );
  await flush();
  return rendered;
}

/** The testIDs of the cards inside a column, in the order they are drawn. */
function cardsIn(column: ReactTestInstance | undefined): string[] {
  if (!column) {
    return [];
  }
  return column
    .findAll(
      node =>
        typeof node.type === 'string' && CARDS.includes(node.props.testID),
    )
    .map(node => node.props.testID as string);
}

describe('Summary layout by orientation', () => {
  it('draws every card in one column in portrait, in the Figma order', async () => {
    const { renderer } = await renderAt(1600, 2560);
    expect(has(renderer, 'summary-portrait')).toBe(true);
    expect(has(renderer, 'summary-landscape')).toBe(false);
    expect(cardsIn(find(renderer, 'summary-portrait'))).toEqual(CARDS);
  });

  it('puts the cards in three columns in landscape', async () => {
    const { renderer } = await renderAt(2560, 1600);
    expect(has(renderer, 'summary-portrait')).toBe(false);
    expect(cardsIn(find(renderer, 'summary-column-left'))).toEqual([
      'codes-card',
      'license-card',
      'address-card',
    ]);
    expect(cardsIn(find(renderer, 'summary-column-centre'))).toEqual([
      'agent-card',
      'agent-metrics-card',
    ]);
    expect(cardsIn(find(renderer, 'summary-column-right'))).toEqual([
      'rater-card',
      'competitors-card',
      'contacts-card',
    ]);
  });

  it('shows the Check In placeholder in its slot and Refresh and Edit on its row', async () => {
    const { renderer } = await renderAt(2560, 1600);
    const slot = find(renderer, 'check-in-slot');
    expect(slot).toBeDefined();
    expect(
      slot?.findAll(node => node.props.testID === 'check-in-switch').length,
    ).toBeGreaterThan(0);
    expect(has(renderer, 'agent-refresh')).toBe(true);
    expect(has(renderer, 'agent-edit')).toBe(true);
  });

  it('cuts the hours to one line in the 12-hour form', async () => {
    const { renderer } = await renderAt(1600, 2560);
    const hours = find(renderer, 'fact-hours-value');
    expect(hours?.props.numberOfLines).toBe(1);
    expect(hours?.props.ellipsizeMode).toBe('tail');
    expect(hours?.props.children).toBe('Mon-Fri: 9:30-5:00');
  });

  it('draws the Summary metric tiles with their info buttons', async () => {
    const { renderer } = await renderAt(1600, 2560);
    [
      'new-business',
      'loss-ratio',
      'written-premium',
      'inforce',
      'requotes',
      'penetration',
    ].forEach(id => {
      expect(has(renderer, `agent-metric-${id}`)).toBe(true);
      expect(has(renderer, `agent-metric-${id}-info`)).toBe(true);
    });
    expect(has(renderer, 'notes-button')).toBe(true);
  });
});
