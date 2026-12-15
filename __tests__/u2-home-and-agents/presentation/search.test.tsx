import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { NavigationContext } from '@react-navigation/native';
import { HeaderSearch } from '../../../src/presentation/components/HeaderSearch';
import {
  find,
  flush,
  has,
  press,
  screenText,
  type,
} from '../../u1-app-skeleton/presentation/helpers';
import { storedValue } from '../../u1-app-skeleton/mocks/asyncStorage';
import { R56_EMPTY, agentRow } from '../fixtures';
import { NORMAL_ANSWERS } from '../helpers';
import { heldTransport, renderOver, renderWith, unmountAll } from './harness';

const navigate = jest.fn();

function inNavigation(element: React.ReactElement): React.ReactElement {
  return (
    <NavigationContext.Provider value={{ navigate } as never}>
      {element}
    </NavigationContext.Provider>
  );
}

async function advance(ms: number): Promise<void> {
  await ReactTestRenderer.act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });
}

function nameSearches(requests: { key: string }[]): number {
  return requests.filter(r => r.key === 'nameSearch').length;
}

describe('Header search', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    navigate.mockClear();
  });

  afterEach(async () => {
    await unmountAll();
    jest.clearAllTimers();
    jest.useRealTimers();
  });

  it('waits 400 ms after the last key before it searches', async () => {
    const rendered = await renderWith(inNavigation(<HeaderSearch />));
    await type(rendered.renderer, 'header-search-input', 'TEST Agency');
    await advance(399);
    expect(nameSearches(rendered.requests)).toBe(0);
    await advance(1);
    expect(nameSearches(rendered.requests)).toBe(1);
    await type(rendered.renderer, 'header-search-input', 'TEST Agency 2');
    await advance(200);
    await type(rendered.renderer, 'header-search-input', 'TEST Agency 22');
    await advance(399);
    expect(nameSearches(rendered.requests)).toBe(1);
    await advance(1);
    expect(nameSearches(rendered.requests)).toBe(2);
  });

  it('does not search for fewer than 3 characters', async () => {
    const rendered = await renderWith(inNavigation(<HeaderSearch />));
    await type(rendered.renderer, 'header-search-input', 'TE');
    await advance(1000);
    await type(rendered.renderer, 'header-search-input', '  T  ');
    await advance(1000);
    expect(nameSearches(rendered.requests)).toBe(0);
    expect(has(rendered.renderer, 'search-dropdown')).toBe(false);
  });

  it('shows Producer Not Found! when no agent matches', async () => {
    const rendered = await renderWith(inNavigation(<HeaderSearch />), {
      ...NORMAL_ANSWERS,
      nameSearch: R56_EMPTY,
    });
    await type(rendered.renderer, 'header-search-input', 'TEST none');
    await advance(400);
    await flush();
    expect(screenText(rendered.renderer)).toContain('Producer Not Found!');
  });

  it('drops an answer that arrives after the field was cleared', async () => {
    const { gateway, pending } = heldTransport();
    const rendered = await renderOver(inNavigation(<HeaderSearch />), gateway);
    await type(rendered.renderer, 'header-search-input', 'TEST Agency');
    await advance(400);
    const held = pending.find(p => p.request.key === 'nameSearch');
    expect(held).toBeDefined();
    await press(rendered.renderer, 'header-search-clear');
    await ReactTestRenderer.act(async () => {
      held?.release({
        status: 200,
        body: { agents: [agentRow('900101')] },
      });
    });
    await flush();
    expect(has(rendered.renderer, 'search-result-900101')).toBe(false);
    expect(has(rendered.renderer, 'search-dropdown')).toBe(false);
  });

  it('shows at most 50 rows with the Showing 50 of N line', async () => {
    const many = Array.from({ length: 60 }, (_, i) =>
      agentRow(String(900100 + i)),
    );
    const rendered = await renderWith(inNavigation(<HeaderSearch />), {
      ...NORMAL_ANSWERS,
      nameSearch: { agents: many },
    });
    await type(rendered.renderer, 'header-search-input', 'TEST Agency');
    await advance(400);
    await flush();
    const rows = rendered.renderer.root.findAll(
      n =>
        typeof n.type === 'string' &&
        typeof n.props.testID === 'string' &&
        n.props.testID.startsWith('search-result-'),
    );
    expect(rows).toHaveLength(50);
    expect(screenText(rendered.renderer)).toContain('Showing 50 of 60');
  });

  it('opens the Summary tab and sets the last viewed agent when a result is tapped', async () => {
    const rendered = await renderWith(inNavigation(<HeaderSearch />), {
      ...NORMAL_ANSWERS,
      nameSearch: { agents: [agentRow('900101')] },
    });
    await type(rendered.renderer, 'header-search-input', 'TEST Agency');
    await advance(400);
    await flush();
    expect(find(rendered.renderer, 'search-result-900101')).toBeDefined();
    await press(rendered.renderer, 'search-result-900101');
    await flush();
    expect(navigate).toHaveBeenCalledWith(
      'Summary',
      expect.objectContaining({ agentNumber: '900101' }),
    );
    expect(storedValue('lastPlaceViewedID')).toBe('900101');
    expect(has(rendered.renderer, 'search-dropdown')).toBe(false);
  });
});
