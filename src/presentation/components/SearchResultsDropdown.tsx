import React from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import { SEARCH_ROW_LIMIT } from '../../config/settings';
import type { AgentSummary } from '../../domain/agents';
import type { ThemeTokens } from '../../domain/theme';
import type { SearchStatus } from '../hooks/useAgentSearch';
import { useTheme } from '../providers/ThemeProvider';
import { useThemedStyles } from '../providers/useThemedStyles';
import { SearchResultRow } from './SearchResultRow';

const makeStyles = (t: ThemeTokens) => ({
  box: {
    marginTop: 4,
    maxHeight: 420,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: t.bgBorder,
    backgroundColor: t.bgSurface,
    paddingHorizontal: 12,
  },
  loading: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    padding: 16,
  },
  loadingText: { marginLeft: 12, fontSize: 15, color: t.textLight },
  message: { fontSize: 15, color: t.textWarning, paddingVertical: 12 },
  more: { fontSize: 14, color: t.textLight, paddingVertical: 12 },
});

interface Props {
  status: SearchStatus;
  results: AgentSummary[];
  total: number;
  message: string | null;
  onChoose: (agent: AgentSummary) => void;
}

/** The result list under the search field: loading row, up to 50 rows, or a message. */
export function SearchResultsDropdown({
  status,
  results,
  total,
  message,
  onChoose,
}: Props) {
  const styles = useThemedStyles(makeStyles);
  const { tokens } = useTheme();
  if (status === 'idle' && !message) {
    return null;
  }
  return (
    <View testID="search-dropdown" style={styles.box}>
      {status === 'loading' ? (
        <View testID="search-loading" style={styles.loading}>
          <ActivityIndicator color={tokens.iconPrimary} />
          <Text style={styles.loadingText}>Searching</Text>
        </View>
      ) : null}
      {status === 'results' ? (
        <ScrollView
          accessibilityRole="list"
          accessibilityLabel={`${total} results`}
        >
          {results.map((agent, index) => (
            <SearchResultRow
              key={`${agent.agentNumber}-${index}`}
              agent={agent}
              onPress={() => onChoose(agent)}
            />
          ))}
          {total > SEARCH_ROW_LIMIT ? (
            <Text testID="search-more" style={styles.more}>
              {`Showing ${SEARCH_ROW_LIMIT} of ${total}. Type more to narrow the search.`}
            </Text>
          ) : null}
        </ScrollView>
      ) : null}
      {message ? (
        <Text testID="search-message" style={styles.message}>
          {message}
        </Text>
      ) : null}
    </View>
  );
}
