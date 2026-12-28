import * as localStore from './localStore';

/**
 * The notes the rep ticked Elevate on, kept on the tablet only, as the Flutter
 * app does (functional-spec S5, NFR1.7). Each entry is "<agent number>|<note text>".
 * The key survives sign-out (it is in `localStore`'s kept list). An unreadable
 * value is an empty list. Holds no credential.
 */
export const KEY_ELEVATED_NOTES = 'elevatedNotes';

type Local = Pick<typeof localStore, 'readText' | 'writeText'>;

export interface ElevatedNotesStore {
  list(): Promise<string[]>;
  add(agentNumber: string, text: string): Promise<void>;
  isElevated(agentNumber: string, text: string): Promise<boolean>;
}

const entryOf = (agentNumber: string, text: string): string =>
  `${agentNumber}|${text.trim()}`;

export function createElevatedNotesStore(
  local: Local = localStore,
): ElevatedNotesStore {
  async function list(): Promise<string[]> {
    const text = await local.readText(KEY_ELEVATED_NOTES);
    if (text === null) {
      return [];
    }
    try {
      const parsed: unknown = JSON.parse(text);
      return Array.isArray(parsed)
        ? parsed.filter((item): item is string => typeof item === 'string')
        : [];
    } catch {
      return [];
    }
  }

  return {
    list,

    async add(agentNumber, text) {
      const entry = entryOf(agentNumber, text);
      const held = await list();
      if (held.includes(entry)) {
        return;
      }
      await local.writeText(
        KEY_ELEVATED_NOTES,
        JSON.stringify([...held, entry]),
      );
    },

    async isElevated(agentNumber, text) {
      return (await list()).includes(entryOf(agentNumber, text));
    },
  };
}

export const elevatedNotesStore: ElevatedNotesStore =
  createElevatedNotesStore();
