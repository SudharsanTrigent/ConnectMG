import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import {
  DraggableScheduledList,
  dropIndex,
  shiftFor,
} from '../../../src/presentation/components/DraggableScheduledList';
import { ThemeProvider } from '../../../src/presentation/providers/ThemeProvider';
import { press } from '../../u1-app-skeleton/presentation/helpers';
import { AGENT_A, AGENT_B, AGENT_C } from '../fixtures';

describe('drag to reorder: where a dragged row lands', () => {
  it('moves by whole rows, rounding to the nearest row', () => {
    expect(dropIndex(0, 0, 56, 3)).toBe(0);
    expect(dropIndex(0, 30, 56, 3)).toBe(1);
    expect(dropIndex(0, 120, 56, 3)).toBe(2);
    expect(dropIndex(2, -60, 56, 3)).toBe(1);
  });

  it('stays inside the list when dragged past either end', () => {
    expect(dropIndex(0, -500, 56, 3)).toBe(0);
    expect(dropIndex(1, 900, 56, 3)).toBe(2);
  });

  it('uses the standard row height when none was measured', () => {
    expect(dropIndex(0, 60, 0, 3)).toBe(1);
  });
});

describe('drag to reorder: rows moving aside', () => {
  it('lifts the rows between when dragging down', () => {
    expect(shiftFor(1, 0, 2, 56)).toBe(-56);
    expect(shiftFor(2, 0, 2, 56)).toBe(-56);
    expect(shiftFor(3, 0, 2, 56)).toBe(0);
  });

  it('lowers the rows between when dragging up', () => {
    expect(shiftFor(0, 2, 0, 56)).toBe(56);
    expect(shiftFor(1, 2, 0, 56)).toBe(56);
    expect(shiftFor(2, 2, 0, 56)).toBe(0);
  });

  it('moves nothing when the row is dropped where it started', () => {
    expect(shiftFor(0, 1, 1, 56)).toBe(0);
    expect(shiftFor(2, 1, 1, 56)).toBe(0);
  });
});

describe('drag to reorder: the list', () => {
  async function renderList(onReorder: jest.Mock, onRemove = jest.fn()) {
    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await ReactTestRenderer.act(async () => {
      renderer = ReactTestRenderer.create(
        <ThemeProvider>
          <DraggableScheduledList
            agents={[AGENT_A, AGENT_B, AGENT_C]}
            removing={false}
            onReorder={onReorder}
            onRemove={onRemove}
          />
        </ThemeProvider>,
      );
    });
    return renderer;
  }
  const row = (renderer: ReactTestRenderer.ReactTestRenderer, id: string) =>
    renderer.root.find(
      n => typeof n.type === 'string' && n.props.testID === id,
    );

  it('shows no arrow buttons and offers drag on each row', async () => {
    const renderer = await renderList(jest.fn());
    expect(
      renderer.root.findAll(
        n =>
          typeof n.type === 'string' &&
          String(n.props.testID).startsWith('move-'),
      ),
    ).toHaveLength(0);
    const first = row(renderer, `drag-${AGENT_A.agentNumber}`);
    expect(first.props.accessibilityLabel).toContain('Press and hold');
    expect(typeof first.props.onResponderGrant).toBe('function');
  });

  it('offers Move down only on the first row and Move up only on the last', async () => {
    const renderer = await renderList(jest.fn());
    const names = (id: string) =>
      (row(renderer, id).props.accessibilityActions as { name: string }[]).map(
        a => a.name,
      );
    expect(names(`drag-${AGENT_A.agentNumber}`)).toEqual(['moveDown']);
    expect(names(`drag-${AGENT_B.agentNumber}`)).toEqual([
      'moveUp',
      'moveDown',
    ]);
    expect(names(`drag-${AGENT_C.agentNumber}`)).toEqual(['moveUp']);
  });

  it('reorders by one row from the accessibility actions', async () => {
    const onReorder = jest.fn();
    const renderer = await renderList(onReorder);
    await ReactTestRenderer.act(async () => {
      row(renderer, `drag-${AGENT_B.agentNumber}`).props.onAccessibilityAction({
        nativeEvent: { actionName: 'moveUp' },
      });
    });
    expect(onReorder).toHaveBeenCalledWith(1, 0);
  });

  it('keeps the remove button working', async () => {
    const onRemove = jest.fn();
    const renderer = await renderList(jest.fn(), onRemove);
    await press(renderer, `remove-${AGENT_C.agentNumber}`);
    expect(onRemove).toHaveBeenCalledWith(AGENT_C);
  });
});
