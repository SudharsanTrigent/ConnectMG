/** Rank display (functional-spec W6 step 6). */

export type RankBadgeValue = 'A' | 'B' | 'C';

export type RankDisplay =
  | { kind: 'badge'; letter: RankBadgeValue }
  | { kind: 'text'; text: string }
  | { kind: 'none' };

/** A, B or C (trimmed, any case) is a badge; any other value is plain text; blank shows nothing. */
export function rankDisplay(rank: string): RankDisplay {
  const trimmed = rank.trim();
  if (trimmed === '') {
    return { kind: 'none' };
  }
  const upper = trimmed.toUpperCase();
  if (upper === 'A' || upper === 'B' || upper === 'C') {
    return { kind: 'badge', letter: upper };
  }
  return { kind: 'text', text: rank };
}
