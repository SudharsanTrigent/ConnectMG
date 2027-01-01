import { useCallback, useEffect, useRef, useState } from 'react';
import { elevatedNotesStore } from '../../data/elevatedNotesStore';
import type { ElevatedNotesStore } from '../../data/elevatedNotesStore';

export interface ElevatedNotes {
  /** True when this agent's note text was saved with Elevate ticked on this tablet. */
  isElevated: (agentNumber: string, text: string) => boolean;
  /** Keeps a note as elevated after a successful save. */
  add: (agentNumber: string, text: string) => Promise<void>;
}

const entryOf = (agentNumber: string, text: string): string =>
  `${agentNumber}|${text.trim()}`;

/**
 * The tablet's elevated notes list (S5): read once, extended after a
 * successful elevated save. It never leaves the tablet.
 */
export function useElevatedNotes(
  store: ElevatedNotesStore = elevatedNotesStore,
): ElevatedNotes {
  const [entries, setEntries] = useState<string[]>([]);
  const aliveRef = useRef(true);
  useEffect(() => {
    aliveRef.current = true;
    store
      .list()
      .then(list => {
        if (aliveRef.current) {
          setEntries(list);
        }
      })
      .catch(() => undefined);
    return () => {
      aliveRef.current = false;
    };
  }, [store]);

  const isElevated = useCallback(
    (agentNumber: string, text: string) =>
      entries.includes(entryOf(agentNumber, text)),
    [entries],
  );
  const add = useCallback(
    async (agentNumber: string, text: string) => {
      await store.add(agentNumber, text);
      if (aliveRef.current) {
        setEntries(held => [...held, entryOf(agentNumber, text)]);
      }
    },
    [store],
  );
  return { isElevated, add };
}
