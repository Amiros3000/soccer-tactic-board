import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from 'lz-string';
import type { TacticBoard } from '../types/tactics';

const BOARDS_KEY = 'tactic-boards-v1';
const CURRENT_KEY = 'tactic-board-current-v1';
const HASH_PREFIX = '#tactic=';

// ---------- localStorage CRUD ----------

export function loadSavedBoards(): TacticBoard[] {
  try {
    const raw = localStorage.getItem(BOARDS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return (parsed as TacticBoard[]).filter((b) => b && Array.isArray(b.phases) && b.phases.length > 0);
  } catch {
    return [];
  }
}

export function saveBoards(boards: TacticBoard[]): void {
  try {
    localStorage.setItem(BOARDS_KEY, JSON.stringify(boards));
  } catch {
    // Storage full / unavailable (private mode): fail silently.
  }
}

export function upsertBoard(board: TacticBoard): TacticBoard[] {
  const boards = loadSavedBoards();
  const idx = boards.findIndex((b) => b.id === board.id);
  if (idx >= 0) boards[idx] = board;
  else boards.unshift(board);
  saveBoards(boards);
  return boards;
}

export function deleteBoard(id: string): TacticBoard[] {
  const boards = loadSavedBoards().filter((b) => b.id !== id);
  saveBoards(boards);
  return boards;
}

export function loadCurrentBoardId(): string | null {
  try {
    return localStorage.getItem(CURRENT_KEY);
  } catch {
    return null;
  }
}

export function saveCurrentBoardId(id: string): void {
  try {
    localStorage.setItem(CURRENT_KEY, id);
  } catch {
    // ignore
  }
}

// ---------- URL hash share (lz-string) ----------

export function encodeBoardToHash(board: TacticBoard): string {
  return `${HASH_PREFIX}${compressToEncodedURIComponent(JSON.stringify(board))}`;
}

export function decodeBoardFromHash(hash: string): TacticBoard | null {
  try {
    if (!hash.startsWith(HASH_PREFIX)) return null;
    const payload = hash.slice(HASH_PREFIX.length);
    if (!payload) return null;
    const json = decompressFromEncodedURIComponent(payload);
    if (!json) return null;
    const parsed: unknown = JSON.parse(json);
    const b = parsed as TacticBoard;
    const ok =
      typeof parsed === 'object' &&
      parsed !== null &&
      typeof b.title === 'string' &&
      (b.format === '11v11' || b.format === '7v7') &&
      Array.isArray(b.phases) &&
      b.phases.length > 0 &&
      b.phases.every((p) => Array.isArray(p.players) && Array.isArray(p.annotations) && typeof p.ball?.x === 'number');
    if (!ok) return null;
    return parsed as TacticBoard;
  } catch {
    return null;
  }
}
