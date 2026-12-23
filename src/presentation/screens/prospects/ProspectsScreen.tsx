import React, { useState } from 'react';
import { View } from 'react-native';
import type { Prospect } from '../../../domain/prospects/types';
import type { ThemeTokens } from '../../../domain/theme';
import { ColumnsSheet } from '../../components/prospects/ColumnsSheet';
import { FileBar } from '../../components/prospects/FileBar';
import { ImportErrorBanner } from '../../components/prospects/ImportErrorBanner';
import { ProspectDetailSheet } from '../../components/prospects/ProspectDetailSheet';
import { ProspectTable } from '../../components/prospects/ProspectTable';
import { TableFooter } from '../../components/prospects/TableFooter';
import { TableToolbar } from '../../components/prospects/TableToolbar';
import { EmptyState, Skeleton } from '../../components/StateBlocks';
import { useProspects } from '../../hooks/prospects/useProspects';
import { useThemedStyles } from '../../providers/useThemedStyles';

const makeStyles = (t: ThemeTokens) => ({
  screen: { flex: 1, backgroundColor: t.bgPage },
  body: { flex: 1 },
  loading: { padding: 16 },
});

/** The Prospects tab: import, pick and delete files, then browse one file (U3). */
export function ProspectsScreen() {
  const styles = useThemedStyles(makeStyles);
  const prospects = useProspects();
  const [columnsOpen, setColumnsOpen] = useState(false);
  const [detail, setDetail] = useState<Prospect | null>(null);

  const {
    opening,
    files,
    selected,
    busy,
    message,
    unreadable,
    columns,
    view,
    rowCount,
    page,
  } = prospects;

  const body = () => {
    if (opening || busy) {
      return (
        <View style={styles.loading}>
          <Skeleton lines={6} />
        </View>
      );
    }
    if (files.length === 0) {
      return (
        <EmptyState
          message="No prospects yet"
          actionLabel="Browse Files"
          onAction={prospects.browse}
        />
      );
    }
    if (selected === null) {
      return <EmptyState message="Choose a file to see its prospects" />;
    }
    if (unreadable) {
      return null;
    }
    if (rowCount === 0) {
      return <EmptyState message="This file has no prospects" />;
    }
    return (
      <>
        <TableToolbar
          searchText={view.searchText}
          onSearch={prospects.setSearch}
          onOpenColumns={() => setColumnsOpen(true)}
        />
        {page.total === 0 ? (
          <EmptyState message="No prospects match your search" />
        ) : (
          <>
            <ProspectTable
              rows={page.items}
              columns={columns}
              sort={view.sort}
              sortActive={prospects.sortActive}
              pageSize={view.pageSize}
              onSort={prospects.sortBy}
              onOpenRow={setDetail}
            />
            <TableFooter
              pageSize={view.pageSize}
              shown={page.items.length}
              total={page.total}
              page={page.page}
              pages={page.pages}
              onPageSize={prospects.setPageSize}
              onPage={prospects.setPage}
            />
          </>
        )}
      </>
    );
  };

  return (
    <View testID="prospects-screen" style={styles.screen}>
      <FileBar
        files={files}
        selected={selected}
        busy={busy || opening}
        onSelect={prospects.select}
        onBrowse={prospects.browse}
        onDelete={prospects.removeSelected}
      />
      {message ? (
        <ImportErrorBanner
          message={message}
          onDismiss={prospects.dismissMessage}
        />
      ) : null}
      <View style={styles.body}>{body()}</View>
      {columnsOpen ? (
        <ColumnsSheet
          shown={columns}
          onChange={prospects.setColumns}
          onClose={() => setColumnsOpen(false)}
        />
      ) : null}
      {detail ? (
        <ProspectDetailSheet
          prospect={detail}
          onClose={() => setDetail(null)}
        />
      ) : null}
    </View>
  );
}
