// Core data model for the Soccer Tactic Board.
// All coordinates are normalized 0-100 percentages of the pitch.
// x: across the pitch. 0 = Blue's left touchline, 100 = Blue's right touchline.
// y: along the pitch. 0 = the goal Blue attacks, 100 = Blue's own goal.
// Blue (home) always attacks toward y = 0. Red (away) attacks toward y = 100.

export type PitchFormat = '7v7' | '11v11';

export type TeamId = 'home' | 'away';

export type PlayerLine = 'GK' | 'DEF' | 'MID' | 'ATT';

export interface Pt {
  x: number;
  y: number;
}

export interface PlayerToken {
  id: string;
  team: TeamId;
  number: number;
  name?: string;
  role?: string;
  line: PlayerLine;
  x: number;
  y: number;
}

export type AnnotationType = 'pass' | 'run' | 'dribble' | 'zone';

export interface Annotation {
  id: string;
  type: AnnotationType;
  points: Pt[];
  color: string;
}

/** Everything the pitch needs to draw one moment of play. */
export interface Scene {
  players: PlayerToken[];
  ball: Pt;
  annotations: Annotation[];
}

export interface TacticalPhase extends Scene {
  id: string;
  name: string;
  notes: string;
}

export interface TacticBoard {
  id: string;
  title: string;
  format: PitchFormat;
  showAwayTeam: boolean;
  /** Offside rule. When missing: on for 11v11, off for 7v7. */
  offside?: boolean;
  homeFormation?: string;
  awayFormation?: string;
  phases: TacticalPhase[];
  updatedAt: number;
}

export type ToolId = 'select' | 'pass' | 'run' | 'dribble' | 'zone' | 'erase';

/** Analysis overlays ("lenses") drawn on top of the pitch. */
export type LensId = 'lanes' | 'control' | 'shape' | 'zones' | 'offside';

export const ANNOTATION_COLORS = [
  { label: 'White', value: '#ffffff' },
  { label: 'Yellow', value: '#facc15' },
  { label: 'Cyan', value: '#38bdf8' },
  { label: 'Red', value: '#f87171' },
] as const;

export function newId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}
