import type { PitchFormat, PlayerLine, PlayerToken, TeamId } from '../types/tactics';

// Formation presets, written from Blue's point of view (attacking toward y = 0).
// Each slot: [shirt number, role, line, x, y]. The goalkeeper is added automatically.
// The shapes are a compact "ball in midfield" picture, not a kick-off picture,
// so two teams placed on the board together look like a real match.

type Slot = [number, string, PlayerLine, number, number];

export interface FormationPreset {
  name: string;
  /** One plain sentence: what this shape is good at and where it is weak. */
  note: string;
  slots: Slot[];
}

const BACK4: Slot[] = [
  [3, 'LB', 'DEF', 14, 68],
  [4, 'CB', 'DEF', 37, 72],
  [5, 'CB', 'DEF', 63, 72],
  [2, 'RB', 'DEF', 86, 68],
];

export const FORMATIONS_11V11: Record<string, FormationPreset> = {
  '4-3-3': {
    name: '4-3-3',
    note: 'Wide forwards stretch the pitch and the midfield three makes triangles everywhere. Weak spot: the space behind the full-backs when they push up.',
    slots: [
      ...BACK4,
      [6, 'DM', 'MID', 50, 60],
      [8, 'CM', 'MID', 32, 53],
      [10, 'CM', 'MID', 68, 53],
      [11, 'LW', 'ATT', 14, 40],
      [9, 'ST', 'ATT', 50, 36],
      [7, 'RW', 'ATT', 86, 40],
    ],
  },
  '4-4-2': {
    name: '4-4-2',
    note: 'Two flat lines of four are easy to keep compact, and two strikers can press both centre-backs. Weak spot: only two central midfielders, so it can be outnumbered in the middle.',
    slots: [
      ...BACK4,
      [11, 'LM', 'MID', 14, 54],
      [6, 'CM', 'MID', 39, 56],
      [8, 'CM', 'MID', 61, 56],
      [7, 'RM', 'MID', 86, 54],
      [9, 'ST', 'ATT', 40, 38],
      [10, 'ST', 'ATT', 60, 38],
    ],
  },
  '4-2-3-1': {
    name: '4-2-3-1',
    note: 'Two holding midfielders protect the defence and the number 10 plays between the lines. Weak spot: the lone striker can be isolated if the three behind are slow to support.',
    slots: [
      ...BACK4,
      [6, 'DM', 'MID', 39, 60],
      [8, 'DM', 'MID', 61, 60],
      [11, 'LAM', 'MID', 16, 46],
      [10, 'CAM', 'MID', 50, 47],
      [7, 'RAM', 'MID', 84, 46],
      [9, 'ST', 'ATT', 50, 35],
    ],
  },
  '3-5-2': {
    name: '3-5-2',
    note: 'Three centre-backs plus five in midfield control the centre. Weak spot: each wing has only one player, so the wing-backs must run the whole touchline.',
    slots: [
      [4, 'CB', 'DEF', 28, 72],
      [5, 'CB', 'DEF', 50, 74],
      [6, 'CB', 'DEF', 72, 72],
      [3, 'LWB', 'MID', 10, 56],
      [8, 'DM', 'MID', 50, 61],
      [7, 'CM', 'MID', 34, 52],
      [10, 'CM', 'MID', 66, 52],
      [2, 'RWB', 'MID', 90, 56],
      [9, 'ST', 'ATT', 40, 37],
      [11, 'ST', 'ATT', 60, 37],
    ],
  },
  '3-4-3': {
    name: '3-4-3',
    note: 'Five players high up the pitch pin back a back four and create wide overloads. Weak spot: only two central midfielders and big spaces beside the three centre-backs.',
    slots: [
      [4, 'CB', 'DEF', 28, 72],
      [5, 'CB', 'DEF', 50, 74],
      [6, 'CB', 'DEF', 72, 72],
      [3, 'LWB', 'MID', 10, 55],
      [8, 'CM', 'MID', 40, 57],
      [10, 'CM', 'MID', 60, 57],
      [2, 'RWB', 'MID', 90, 55],
      [11, 'LW', 'ATT', 22, 40],
      [9, 'ST', 'ATT', 50, 36],
      [7, 'RW', 'ATT', 78, 40],
    ],
  },
  '5-3-2': {
    name: '5-3-2',
    note: 'Five defenders cover the whole width, which is very hard to break down. Weak spot: few players forward, so attacks depend on quick counters and the wing-backs.',
    slots: [
      [3, 'LWB', 'DEF', 10, 67],
      [4, 'CB', 'DEF', 30, 73],
      [5, 'CB', 'DEF', 50, 75],
      [6, 'CB', 'DEF', 70, 73],
      [2, 'RWB', 'DEF', 90, 67],
      [8, 'CM', 'MID', 30, 56],
      [10, 'CM', 'MID', 50, 58],
      [7, 'CM', 'MID', 70, 56],
      [9, 'ST', 'ATT', 40, 39],
      [11, 'ST', 'ATT', 60, 39],
    ],
  },
};

export const FORMATIONS_7V7: Record<string, FormationPreset> = {
  '2-3-1': {
    name: '2-3-1',
    note: 'The standard 7v7 shape: balanced, with wide midfielders giving width in attack and help in defence. Weak spot: the striker is alone up front.',
    slots: [
      [2, 'CB', 'DEF', 32, 74],
      [3, 'CB', 'DEF', 68, 74],
      [4, 'LM', 'MID', 14, 55],
      [6, 'CM', 'MID', 50, 58],
      [5, 'RM', 'MID', 86, 55],
      [7, 'ST', 'ATT', 50, 36],
    ],
  },
  '3-2-1': {
    name: '3-2-1',
    note: 'Three defenders make it very safe at the back. Weak spot: little natural width in midfield.',
    slots: [
      [2, 'LB', 'DEF', 18, 72],
      [3, 'CB', 'DEF', 50, 76],
      [4, 'RB', 'DEF', 82, 72],
      [5, 'CM', 'MID', 34, 55],
      [6, 'CM', 'MID', 66, 55],
      [7, 'ST', 'ATT', 50, 36],
    ],
  },
  '2-2-2': {
    name: '2-2-2',
    note: 'Pairs everywhere, so every player has a partner close by. Weak spot: no natural width, the wings are empty.',
    slots: [
      [2, 'CB', 'DEF', 32, 74],
      [3, 'CB', 'DEF', 68, 74],
      [4, 'CM', 'MID', 32, 56],
      [5, 'CM', 'MID', 68, 56],
      [6, 'ST', 'ATT', 34, 38],
      [7, 'ST', 'ATT', 66, 38],
    ],
  },
  '3-1-2': {
    name: '3-1-2',
    note: 'A solid back three with two strikers to press and combine. Weak spot: one midfielder has a lot of ground to cover.',
    slots: [
      [2, 'LB', 'DEF', 18, 72],
      [3, 'CB', 'DEF', 50, 76],
      [4, 'RB', 'DEF', 82, 72],
      [5, 'CM', 'MID', 50, 56],
      [6, 'ST', 'ATT', 34, 38],
      [7, 'ST', 'ATT', 66, 38],
    ],
  },
};

export function formationsFor(format: PitchFormat): Record<string, FormationPreset> {
  return format === '7v7' ? FORMATIONS_7V7 : FORMATIONS_11V11;
}

export function formationNames(format: PitchFormat): string[] {
  return Object.keys(formationsFor(format));
}

export function defaultFormation(format: PitchFormat, team: TeamId = 'home'): string {
  if (format === '7v7') return team === 'home' ? '2-3-1' : '3-2-1';
  return team === 'home' ? '4-3-3' : '4-4-2';
}

/**
 * Build one team's tokens. Ids are stable ("h7", "a4") so the same player
 * can be followed from phase to phase and referenced by lessons.
 * Red is the same shape rotated 180 degrees: its left-back faces Blue's right-winger.
 */
export function buildPlayers(format: PitchFormat, presetName: string, team: TeamId): PlayerToken[] {
  const presets = formationsFor(format);
  const preset = presets[presetName] ?? presets[defaultFormation(format, team)];
  const tag = team === 'home' ? 'h' : 'a';
  const place = (x: number, y: number) => (team === 'home' ? { x, y } : { x: 100 - x, y: 100 - y });
  const players: PlayerToken[] = [
    { id: `${tag}1`, team, number: 1, role: 'GK', line: 'GK', ...place(50, 95) },
  ];
  for (const [number, role, line, x, y] of preset.slots) {
    players.push({ id: `${tag}${number}`, team, number, role, line, ...place(x, y) });
  }
  return players;
}

/** Swap a team to a new formation but keep names the user typed, matched by shirt number. */
export function reshapeTeam(
  format: PitchFormat,
  presetName: string,
  team: TeamId,
  existing: PlayerToken[],
): PlayerToken[] {
  const names = new Map(existing.filter((p) => p.team === team).map((p) => [p.number, p.name]));
  return buildPlayers(format, presetName, team).map((p) => ({ ...p, name: names.get(p.number) }));
}
