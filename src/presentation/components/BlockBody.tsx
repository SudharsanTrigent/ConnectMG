import React from 'react';
import { Text } from 'react-native';
import type { ThemeTokens } from '../../domain/theme';
import type { BlockState } from '../hooks/blockState';
import { useThemedStyles } from '../providers/useThemedStyles';
import { EmptyState, ErrorState, PartialState, Skeleton } from './StateBlocks';

const makeStyles = (t: ThemeTokens) => ({
  message: { fontSize: 14, color: t.textWarning, marginBottom: 8 },
});

interface Props<T> {
  state: BlockState<T>;
  emptyMessage: string;
  /** Names the part in the banner shown when a reload failed. */
  partName: string;
  onRetry: () => void;
  render: (value: T) => React.ReactNode;
}

/**
 * Shows one Home block in its state: skeleton, error with Retry, empty, or the
 * value. A reload that failed keeps the old value with a Retry banner (W1 step 5).
 */
export function BlockBody<T>({
  state,
  emptyMessage,
  partName,
  onRetry,
  render,
}: Props<T>) {
  const styles = useThemedStyles(makeStyles);
  if (state.value === null || state.status === 'empty') {
    if (state.status === 'error') {
      return <ErrorState message={state.message ?? ''} onRetry={onRetry} />;
    }
    if (state.status === 'empty') {
      return <EmptyState message={emptyMessage} />;
    }
    return <Skeleton />;
  }
  if (state.message) {
    return (
      <>
        <Text testID="block-message" style={styles.message}>
          {state.message}
        </Text>
        <PartialState failedParts={[partName]} onRetry={onRetry}>
          {render(state.value)}
        </PartialState>
      </>
    );
  }
  return <>{render(state.value)}</>;
}
