// Core data model for the Soccer Tactic Board.
// All coordinates are normalized 0-100 percentages so layouts scale
// identically across iPad landscape and phone screens.
// x: 0 = left touchline, 100 = right touchline (as seen on screen)
// y: 0 = top (opponent goal / attacking end), 100 = bottom (home goal).
// Home attacks up (toward y=0).

export type PitchFormat = '7v7' | '11v11';

export type TeamId = 'home' | 'away';

export type PlayerLine = 'GK' | 'DEF' | 'MID' | 'ATT';

export interface PlayerToken {
  id: string;
  team: TeamId;
  number: number;
  name?: string;
  line: PlayerLine;
  x: number;
  y: number;
}

export type AnnotationType = 'pass' | 'run' | 'dribble' | 'zone';

export interface Annotation {
  id: string;
  type: AnnotationType;
  points: { x: number; y: number }[];
  color: string;
}

export interface TacticalPhase {
  id: string;
  name: string;
  notes: string;
  players: PlayerToken[];
  ball: { x: number; y: number };
  annotations: Annotation[];
}

export interface TacticBoard {
  id: string;
  title: string;
  format: PitchFormat;
  showTacticalLines: boolean;
  showAwayTeam: boolean;
  phases: TacticalPhase[];
  updatedAt: number;
}

export type ToolId = 'select' | 'pass' | 'run' | 'dribble' | 'zone';

export const ANNOTATION_COLORS = [
  { label: 'White', value: '#ffffff' },
  { label: 'Yellow', value: '#facc15' },
  { label: 'Cyan', value: '#38bdf8' },
  { label: 'Red', value: '#f87171' },
] as const;

export function newId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}
