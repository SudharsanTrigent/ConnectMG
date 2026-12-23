import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { log } from '../../../core/logger';
import { failureMessage } from '../../../core/result';
import type { Failure } from '../../../core/result';
import {
  READ_FAILED_MESSAGE,
  fileKindOf,
  pickSpreadsheet,
} from '../../../data/prospects/filePickerPort';
import { readCopy } from '../../../data/prospects/fileReader';
import {
  clearSelected,
  deleteStoredFile,
  loadColumns,
  loadFileList,
  loadRows,
  loadSelected,
  saveColumns,
  saveImportedFile,
  saveSelected,
} from '../../../data/prospects/prospectStore';
import { parseSheet } from '../../../data/prospects/sheetParser';
import { mapRows } from '../../../domain/prospects/prospectMapper';
import {
  clampPage,
  nextSort,
  prepareRows,
  queryPage,
  sortAvailable,
  sortOrder,
} from '../../../domain/prospects/tableQuery';
import type {
  PageResult,
  PreparedRows,
} from '../../../domain/prospects/tableQuery';
import {
  DEFAULT_COLUMNS,
  DEFAULT_TABLE_VIEW,
  FIELDS,
  isSortColumn,
} from '../../../domain/prospects/types';
import type {
  Field,
  PageSize,
  SortColumn,
  TableView,
} from '../../../domain/prospects/types';

export interface ProspectsState {
  /** True until the first read of the stored files ends. */
  opening: boolean;
  files: string[];
  selected: string | null;
  /** True while a file is imported or the rows of a picked file are read. */
  busy: boolean;
  /** An import or delete failure, or the unreadable stored file message. */
  message: string | null;
  columns: Field[];
  view: TableView;
  /** Rows in the selected file, before search. */
  rowCount: number;
  page: PageResult;
  sortActive: boolean;
  /** True when the selected file's stored rows could not be read. */
  unreadable: boolean;
}

export interface ProspectsActions {
  browse: () => Promise<void>;
  select: (name: string) => Promise<void>;
  removeSelected: () => Promise<void>;
  dismissMessage: () => void;
  setSearch: (text: string) => void;
  sortBy: (column: SortColumn) => void;
  setPageSize: (size: PageSize) => void;
  setPage: (page: number) => void;
  setColumns: (columns: Field[]) => void;
}

const EMPTY_PAGE: PageResult = { items: [], total: 0, pages: 1, page: 1 };

/** Lets the screen draw the loading state before the heavy parse starts. */
const yieldToScreen = (): Promise<void> =>
  new Promise(resolve => setTimeout(resolve, 0));

/**
 * The screen state of the Prospects tab (frontend-components, State Owner) and
 * the only caller of the prospect store. The import runs as one async job: every
 * failure ends in its message and the loading state is always cleared.
 */
export function useProspects(): ProspectsState & ProspectsActions {
  const [opening, setOpening] = useState(true);
  const [files, setFiles] = useState<string[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [columns, setShownColumns] = useState<Field[]>(DEFAULT_COLUMNS);
  const [view, setView] = useState<TableView>(DEFAULT_TABLE_VIEW);
  const [prepared, setPrepared] = useState<PreparedRows | null>(null);
  const [unreadable, setUnreadable] = useState(false);

  const filesRef = useRef<string[]>([]);
  const selectedRef = useRef<string | null>(null);
  const busyRef = useRef(false);
  const aliveRef = useRef(true);
  // Each selection takes a ticket; a slower earlier read is dropped.
  const ticketRef = useRef(0);

  const applyFiles = useCallback((next: string[]) => {
    filesRef.current = next;
    setFiles(next);
  }, []);

  const applySelected = useCallback((name: string | null) => {
    selectedRef.current = name;
    setSelected(name);
  }, []);

  /** Reads one stored file's rows once and resets the table view. */
  const showFile = useCallback(
    async (name: string | null) => {
      const ticket = ++ticketRef.current;
      applySelected(name);
      setView(DEFAULT_TABLE_VIEW);
      setUnreadable(false);
      if (name === null) {
        setPrepared(null);
        return;
      }
      const loaded = await loadRows(name);
      if (!aliveRef.current || ticket !== ticketRef.current) {
        return;
      }
      if (loaded.ok) {
        setUnreadable(false);
        setPrepared(prepareRows(loaded.value));
      } else {
        setUnreadable(true);
        setPrepared(null);
        setMessage(failureMessage(loaded.failure));
      }
    },
    [applySelected],
  );

  useEffect(() => {
    aliveRef.current = true;
    (async () => {
      const [storedFiles, storedSelected, storedColumns] = await Promise.all([
        loadFileList(),
        loadSelected(),
        loadColumns(),
      ]);
      if (!aliveRef.current) {
        return;
      }
      applyFiles(storedFiles);
      if (storedColumns) {
        setShownColumns(storedColumns);
      }
      let name: string | null = null;
      if (storedSelected === null && storedFiles.length > 0) {
        name = storedFiles[0];
      } else if (
        storedSelected !== null &&
        storedFiles.includes(storedSelected)
      ) {
        name = storedSelected;
      }
      await showFile(name);
      if (aliveRef.current) {
        setOpening(false);
      }
    })();
    return () => {
      aliveRef.current = false;
    };
  }, [applyFiles, showFile]);

  const failImport = useCallback((failure: Failure, logIt: boolean) => {
    if (logIt) {
      log('warn', 'prospects.importFailed', failure.kind);
    }
    setMessage(failureMessage(failure));
  }, []);

  const browse = useCallback(async () => {
    if (busyRef.current) {
      return;
    }
    busyRef.current = true;
    setBusy(true);
    setMessage(null);
    try {
      const picked = await pickSpreadsheet();
      if (!picked.ok) {
        failImport(picked.failure, true);
        return;
      }
      if (picked.value === null) {
        return;
      }
      const { path, name } = picked.value;
      const kind = fileKindOf(name);
      const content = kind === null ? null : await readCopy(path, kind);
      if (content === null || !content.ok) {
        failImport(
          content === null
            ? { kind: 'invalid', message: READ_FAILED_MESSAGE }
            : content.failure,
          true,
        );
        return;
      }
      await yieldToScreen();
      const sheet = await parseSheet(content.value);
      if (!sheet.ok) {
        failImport(sheet.failure, true);
        return;
      }
      const mapped = mapRows(sheet.value);
      if (!mapped.ok) {
        failImport(mapped.failure, true);
        return;
      }
      const saved = await saveImportedFile(
        name,
        mapped.value,
        filesRef.current,
      );
      if (!saved.ok) {
        // The store has already logged store.failure.
        failImport(saved.failure, false);
        return;
      }
      if (!aliveRef.current) {
        return;
      }
      ticketRef.current += 1;
      applyFiles(saved.value);
      applySelected(name);
      setUnreadable(false);
      setPrepared(prepareRows(mapped.value));
      setView(DEFAULT_TABLE_VIEW);
    } catch {
      failImport({ kind: 'invalid', message: READ_FAILED_MESSAGE }, true);
    } finally {
      busyRef.current = false;
      if (aliveRef.current) {
        setBusy(false);
      }
    }
  }, [applyFiles, applySelected, failImport]);

  const select = useCallback(
    async (name: string) => {
      if (name === selectedRef.current || !filesRef.current.includes(name)) {
        return;
      }
      setMessage(null);
      await saveSelected(name);
      await showFile(name);
    },
    [showFile],
  );

  const removeSelected = useCallback(async () => {
    const name = selectedRef.current;
    if (name === null) {
      return;
    }
    const removed = await deleteStoredFile(name, filesRef.current);
    if (!aliveRef.current) {
      return;
    }
    if (!removed.ok) {
      setMessage(failureMessage(removed.failure));
      return;
    }
    setMessage(null);
    applyFiles(removed.value);
    const next = removed.value[0] ?? null;
    if (next === null) {
      await clearSelected();
    } else {
      await saveSelected(next);
    }
    await showFile(next);
  }, [applyFiles, showFile]);

  const dismissMessage = useCallback(() => setMessage(null), []);

  const setSearch = useCallback((text: string) => {
    setView(current => ({ ...current, searchText: text, page: 1 }));
  }, []);

  const rows = prepared?.rows;
  const rowCount = rows ? rows.length : 0;

  const sortBy = useCallback(
    (column: SortColumn) => {
      if (!isSortColumn(column) || !sortAvailable(rowCount)) {
        return;
      }
      setView(current => ({
        ...current,
        sort: nextSort(current.sort, column),
        page: 1,
      }));
    },
    [rowCount],
  );

  const setPageSize = useCallback((size: PageSize) => {
    setView(current => ({ ...current, pageSize: size, page: 1 }));
  }, []);

  const order = useMemo(
    () => (rows ? sortOrder(rows, view.sort) : []),
    [rows, view.sort],
  );

  const page = useMemo(
    () => (prepared ? queryPage(prepared, order, view) : EMPTY_PAGE),
    [prepared, order, view],
  );

  const pagesRef = useRef(page.pages);
  pagesRef.current = page.pages;

  const setPage = useCallback((next: number) => {
    setView(current => ({
      ...current,
      page: clampPage(next, pagesRef.current),
    }));
  }, []);

  const changeColumns = useCallback((next: Field[]) => {
    const chosen = FIELDS.filter(f => f === 'agency' || next.includes(f));
    setShownColumns(chosen);
    saveColumns(chosen).catch(() => undefined);
  }, []);

  return {
    opening,
    files,
    selected,
    busy,
    message,
    columns,
    view,
    rowCount,
    page,
    sortActive: sortAvailable(rowCount),
    unreadable,
    browse,
    select,
    removeSelected,
    dismissMessage,
    setSearch,
    sortBy,
    setPageSize,
    setPage,
    setColumns: changeColumns,
  };
}
