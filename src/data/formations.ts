import type { PitchFormat, PlayerLine, PlayerToken, TeamId } from '../types/tactics';
import { newId } from '../types/tactics';

// Formation presets. Coordinates are normalized 0-100.
// Home attacks up: GK sits near y=92, ATT near y=15-25, x spreads across width.

export interface FormationPreset {
  name: string;
  // One entry per outfield player, in shirt-number order (2..N).
  // [x, y, line]
  slots: [number, number, PlayerLine][];
}

export const FORMATIONS_7V7: Record<string, FormationPreset> = {
  '2-3-1': {
    name: '2-3-1',
    slots: [
      [30, 72, 'DEF'],
      [70, 72, 'DEF'],
      [20, 50, 'MID'],
      [50, 46, 'MID'],
      [80, 50, 'MID'],
      [50, 20, 'ATT'],
    ],
  },
  '3-2-1': {
    name: '3-2-1',
    slots: [
      [22, 70, 'DEF'],
      [50, 74, 'DEF'],
      [78, 70, 'DEF'],
      [32, 46, 'MID'],
      [68, 46, 'MID'],
      [50, 20, 'ATT'],
    ],
  },
  '2-2-2': {
    name: '2-2-2',
    slots: [
      [30, 72, 'DEF'],
      [70, 72, 'DEF'],
      [30, 48, 'MID'],
      [70, 48, 'MID'],
      [32, 20, 'ATT'],
      [68, 20, 'ATT'],
    ],
  },
  '3-1-2': {
    name: '3-1-2',
    slots: [
      [22, 70, 'DEF'],
      [50, 74, 'DEF'],
      [78, 70, 'DEF'],
      [50, 48, 'MID'],
      [32, 20, 'ATT'],
      [68, 20, 'ATT'],
    ],
  },
};

export const FORMATIONS_11V11: Record<string, FormationPreset> = {
  '4-3-3': {
    name: '4-3-3',
    slots: [
      [18, 72, 'DEF'],
      [40, 76, 'DEF'],
      [60, 76, 'DEF'],
      [82, 72, 'DEF'],
      [28, 50, 'MID'],
      [50, 54, 'MID'],
      [72, 50, 'MID'],
      [18, 20, 'ATT'],
      [50, 16, 'ATT'],
      [82, 20, 'ATT'],
    ],
  },
  '4-2-3-1': {
    name: '4-2-3-1',
    slots: [
      [18, 72, 'DEF'],
      [40, 76, 'DEF'],
      [60, 76, 'DEF'],
      [82, 72, 'DEF'],
      [35, 55, 'MID'],
      [65, 55, 'MID'],
      [20, 34, 'MID'],
      [50, 30, 'MID'],
      [80, 34, 'MID'],
      [50, 16, 'ATT'],
    ],
  },
  '4-4-2': {
    name: '4-4-2',
    slots: [
      [18, 72, 'DEF'],
      [40, 76, 'DEF'],
      [60, 76, 'DEF'],
      [82, 72, 'DEF'],
      [18, 48, 'MID'],
      [40, 52, 'MID'],
      [60, 52, 'MID'],
      [82, 48, 'MID'],
      [38, 18, 'ATT'],
      [62, 18, 'ATT'],
    ],
  },
  '3-5-2': {
    name: '3-5-2',
    slots: [
      [25, 72, 'DEF'],
      [50, 76, 'DEF'],
      [75, 72, 'DEF'],
      [15, 44, 'MID'],
      [33, 52, 'MID'],
      [50, 46, 'MID'],
      [67, 52, 'MID'],
      [85, 44, 'MID'],
      [38, 18, 'ATT'],
      [62, 18, 'ATT'],
    ],
  },
};

export function formationNames(format: PitchFormat): string[] {
  return Object.keys(format === '7v7' ? FORMATIONS_7V7 : FORMATIONS_11V11);
}

export function defaultFormation(format: PitchFormat): string {
  return format === '7v7' ? '2-3-1' : '4-3-3';
}

export function playerCount(format: PitchFormat): number {
  return format === '7v7' ? 7 : 11;
}

/**
 * Build the full set of player tokens for one team in a formation.
 * Home attacks up (GK y~92). Away is mirrored (y -> 100-y) so the
 * opponent attacks down. Away numbers continue the same 1..N range.
 */
export function buildPlayers(
  format: PitchFormat,
  presetName: string,
  team: TeamId,
): PlayerToken[] {
  const presets = format === '7v7' ? FORMATIONS_7V7 : FORMATIONS_11V11;
  const preset = presets[presetName] ?? presets[defaultFormation(format)];
  const players: PlayerToken[] = [
    { id: newId(), team, number: 1, line: 'GK', x: 50, y: team === 'home' ? 92 : 8 },
  ];
  preset.slots.forEach(([x, y, line], i) => {
    players.push({
      id: newId(),
      team,
      number: i + 2,
      line,
      x,
      y: team === 'home' ? y : 100 - y,
    });
  });
  return players;
}

/** Mirror a set of players vertically (flip pitch / swap sides). */
export function mirrorPlayers(players: PlayerToken[]): PlayerToken[] {
  return players.map((p) => ({ ...p, y: 100 - p.y }));
}
