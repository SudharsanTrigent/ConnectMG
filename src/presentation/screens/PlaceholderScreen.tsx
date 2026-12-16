import React from 'react';
import { Text, View } from 'react-native';
import type { ThemeTokens } from '../../domain/theme';
import { ErrorState } from '../components/StateBlocks';
import { useSession } from '../providers/SessionProvider';
import { useThemedStyles } from '../providers/useThemedStyles';

const makeStyles = (t: ThemeTokens) => ({
  screen: {
    flex: 1,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    padding: 24,
    backgroundColor: t.bgPage,
  },
  name: { fontSize: 28, fontWeight: '700' as const, color: t.textDark },
  note: { fontSize: 16, color: t.textLight, marginTop: 8 },
});

/** Replaced by the real screen when its Unit is built. */
export function PlaceholderScreen({
  name,
  detail,
}: {
  name: string;
  /** An opened agent's name and number, shown until the real screen is built. */
  detail?: string;
}) {
  const styles = useThemedStyles(makeStyles);
  const { state, session } = useSession();
  return (
    <View testID={`placeholder-${name}`} style={styles.screen}>
      {state.retryMessage ? (
        <ErrorState
          message={state.retryMessage}
          onRetry={() => {
            session.restore();
          }}
        />
      ) : null}
      <Text style={styles.name}>{name}</Text>
      {detail ? (
        <Text testID="placeholder-detail" style={styles.note}>
          {detail}
        </Text>
      ) : null}
      <Text style={styles.note}>Built in a later step</Text>
    </View>
  );
}
