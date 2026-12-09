import type { PitchFormat } from '../types/tactics';

const KEY = 'tactic-progress-v1';

export interface Progress {
  lessons: Record<string, { done: boolean; note?: string }>;
  challenges: Record<string, { done: boolean; firstTry: boolean }>;
  welcomed: boolean;
  /** The game the user said they play. Used for new boards. */
  format?: PitchFormat;
  /** Train against a clock. */
  timed?: boolean;
  /** Result of the level check: challenge id -> answered right at the first try. */
  level?: Record<string, boolean>;
  /** The board tour was finished or skipped. */
  toured?: boolean;
  /** The Coach Pack is open on this device. */
  unlocked?: boolean;
  /** The user said they want the Coach Pack. */
  wantsPack?: boolean;
}

const EMPTY: Progress = { lessons: {}, challenges: {}, welcomed: false };

export function loadProgress(): Progress {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return EMPTY;
    const p = JSON.parse(raw) as Partial<Progress>;
    return {
      lessons: p.lessons ?? {},
      challenges: p.challenges ?? {},
      welcomed: Boolean(p.welcomed),
      format: p.format === '7v7' || p.format === '11v11' ? p.format : undefined,
      timed: Boolean(p.timed),
      level: p.level && typeof p.level === 'object' ? p.level : undefined,
      toured: Boolean(p.toured),
      unlocked: Boolean(p.unlocked),
      wantsPack: Boolean(p.wantsPack),
    };
  } catch {
    return EMPTY;
  }
}

export function saveProgress(p: Progress): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    // Storage unavailable: progress just lasts for this visit.
  }
}
