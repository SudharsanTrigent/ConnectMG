import React, { useMemo, useRef, useState } from 'react';
import { Animated, PanResponder, Pressable, Text, View } from 'react-native';
import type {
  AccessibilityActionEvent,
  GestureResponderEvent,
  LayoutChangeEvent,
  PanResponderGestureState,
} from 'react-native';
import type { ScheduledAgent } from '../../domain/callPlan';
import type { ThemeTokens } from '../../domain/theme';
import { useThemedStyles } from '../providers/useThemedStyles';

/** How long a finger rests on a row before the row can be dragged. */
export const LONG_PRESS_MS = 300;
/** A finger that moves further than this before the long press is not a drag. */
const SLOP = 8;
const FALLBACK_ROW_HEIGHT = 56;

/** Where a row dragged by `dy` points lands, kept inside the list. */
export function dropIndex(
  from: number,
  dy: number,
  rowHeight: number,
  count: number,
): number {
  const height = rowHeight > 0 ? rowHeight : FALLBACK_ROW_HEIGHT;
  const target = from + Math.round(dy / height);
  return Math.max(0, Math.min(count - 1, target));
}

/** How far a resting row moves aside while another row is dragged over it. */
export function shiftFor(
  index: number,
  from: number,
  to: number,
  rowHeight: number,
): number {
  if (from < to && index > from && index <= to) {
    return -rowHeight;
  }
  if (from > to && index >= to && index < from) {
    return rowHeight;
  }
  return 0;
}

const makeStyles = (t: ThemeTokens) => ({
  row: {
    minHeight: 56,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    borderBottomWidth: 1,
    borderBottomColor: t.bgBorder,
    backgroundColor: t.bgSurface,
  },
  lifted: {
    zIndex: 10,
    elevation: 6,
    borderRadius: 8,
    borderBottomColor: t.tintBlue,
    backgroundColor: t.tintBlue,
    shadowColor: t.textDark,
    shadowOpacity: 0.2,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  rowBody: { flex: 1, paddingVertical: 8 },
  name: { fontSize: 15, fontWeight: '600' as const, color: t.textDark },
  detail: { fontSize: 13, color: t.textLight },
  handle: {
    minWidth: 32,
    minHeight: 44,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  handleText: { fontSize: 18, color: t.textLight },
  small: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  smallOff: { opacity: 0.35 },
  minus: { fontSize: 22, color: t.statusDanger },
});

interface Props {
  agents: ScheduledAgent[];
  removing: boolean;
  /** Moves the agent at `from` to `to` in the selected day. */
  onReorder: (from: number, to: number) => void;
  onRemove: (agent: ScheduledAgent) => void;
}

interface Drag {
  from: number;
  to: number;
}

/**
 * The selected day's agents. Press and hold a row, then drag it up or down to
 * reorder. Screen reader users get Move up and Move down actions on each row.
 */
export function DraggableScheduledList({
  agents,
  removing,
  onReorder,
  onRemove,
}: Props) {
  const styles = useThemedStyles(makeStyles);
  const [drag, setDrag] = useState<Drag | null>(null);
  const translateY = useRef(new Animated.Value(0)).current;
  const rowHeight = useRef(FALLBACK_ROW_HEIGHT);

  // The latest values for the touch handlers, which are made once per row.
  const latest = useRef({ agents, onReorder, drag });
  latest.current = { agents, onReorder, drag };

  const onLayout = (event: LayoutChangeEvent) => {
    const height = event.nativeEvent.layout.height;
    if (height > 0) {
      rowHeight.current = height;
    }
  };

  const responders = useMemo(
    () =>
      agents.map((_agent, index) => {
        let timer: ReturnType<typeof setTimeout> | null = null;
        let active = false;
        const clear = () => {
          if (timer) {
            clearTimeout(timer);
            timer = null;
          }
        };
        const finish = (gesture: PanResponderGestureState | null) => {
          clear();
          if (!active) {
            return;
          }
          active = false;
          const count = latest.current.agents.length;
          const to = gesture
            ? dropIndex(index, gesture.dy, rowHeight.current, count)
            : index;
          translateY.setValue(0);
          setDrag(null);
          if (to !== index) {
            latest.current.onReorder(index, to);
          }
        };
        return PanResponder.create({
          onStartShouldSetPanResponder: () => true,
          onMoveShouldSetPanResponder: () => active,
          onPanResponderTerminationRequest: () => !active,
          onPanResponderGrant: () => {
            clear();
            timer = setTimeout(() => {
              timer = null;
              active = true;
              translateY.setValue(0);
              setDrag({ from: index, to: index });
            }, LONG_PRESS_MS);
          },
          onPanResponderMove: (
            _event: GestureResponderEvent,
            gesture: PanResponderGestureState,
          ) => {
            if (!active) {
              // Moving before the long press means the finger was not holding.
              if (Math.abs(gesture.dy) > SLOP || Math.abs(gesture.dx) > SLOP) {
                clear();
              }
              return;
            }
            translateY.setValue(gesture.dy);
            const count = latest.current.agents.length;
            const to = dropIndex(index, gesture.dy, rowHeight.current, count);
            if (!latest.current.drag || latest.current.drag.to !== to) {
              setDrag({ from: index, to });
            }
          },
          onPanResponderRelease: (_event, gesture) => finish(gesture),
          onPanResponderTerminate: () => finish(null),
        });
      }),
    // A new list of agents makes new handlers; the row indexes change with it.
    [agents, translateY],
  );

  return (
    <View testID="scheduled-list">
      {agents.map((agent, index) => {
        const lifted = drag !== null && drag.from === index;
        const shift =
          drag !== null && !lifted
            ? shiftFor(index, drag.from, drag.to, rowHeight.current)
            : 0;
        const actions = [
          ...(index > 0 ? [{ name: 'moveUp', label: 'Move up' }] : []),
          ...(index < agents.length - 1
            ? [{ name: 'moveDown', label: 'Move down' }]
            : []),
        ];
        const onAction = (event: AccessibilityActionEvent) => {
          if (event.nativeEvent.actionName === 'moveUp' && index > 0) {
            onReorder(index, index - 1);
          } else if (
            event.nativeEvent.actionName === 'moveDown' &&
            index < agents.length - 1
          ) {
            onReorder(index, index + 1);
          }
        };
        return (
          <Animated.View
            key={agent.agentNumber}
            testID={`scheduled-row-${agent.agentNumber}`}
            onLayout={index === 0 ? onLayout : undefined}
            style={[
              styles.row,
              lifted ? styles.lifted : null,
              {
                transform: [{ translateY: lifted ? translateY : shift }],
              },
            ]}
          >
            <View
              testID={`drag-${agent.agentNumber}`}
              accessible
              accessibilityRole="adjustable"
              accessibilityLabel={`${agent.name}, ${agent.agentNumber}. Press and hold, then drag to reorder.`}
              accessibilityActions={actions}
              onAccessibilityAction={onAction}
              style={styles.rowBody}
              {...responders[index].panHandlers}
            >
              <Text style={styles.name} numberOfLines={1}>
                {agent.name}
              </Text>
              <Text style={styles.detail} numberOfLines={1}>
                {`${agent.agentNumber} · ${agent.city}`}
              </Text>
            </View>
            <View
              style={styles.handle}
              importantForAccessibility="no"
              {...responders[index].panHandlers}
            >
              <Text style={styles.handleText}>≡</Text>
            </View>
            <Pressable
              testID={`remove-${agent.agentNumber}`}
              accessibilityRole="button"
              accessibilityLabel={`Remove ${agent.name}`}
              accessibilityState={{ disabled: removing }}
              disabled={removing}
              onPress={() => onRemove(agent)}
              style={[styles.small, removing ? styles.smallOff : null]}
            >
              <Text style={styles.minus}>−</Text>
            </Pressable>
          </Animated.View>
        );
      })}
    </View>
  );
}
