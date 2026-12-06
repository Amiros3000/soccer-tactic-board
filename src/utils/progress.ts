const KEY = 'tactic-progress-v1';

export interface Progress {
  lessons: Record<string, { done: boolean; note?: string }>;
  challenges: Record<string, { done: boolean; firstTry: boolean }>;
  welcomed: boolean;
}

const EMPTY: Progress = { lessons: {}, challenges: {}, welcomed: false };

export function loadProgress(): Progress {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return EMPTY;
    const p = JSON.parse(raw) as Partial<Progress>;
    return { lessons: p.lessons ?? {}, challenges: p.challenges ?? {}, welcomed: Boolean(p.welcomed) };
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
