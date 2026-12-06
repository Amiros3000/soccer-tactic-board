import type { LensId } from '../types/tactics';

export interface LensInfo {
  id: LensId;
  label: string;
  /** How to read the overlay, in plain words. */
  simple: string;
  /** The proper term for what it shows. */
  precise: string;
}

export const LENSES: LensInfo[] = [
  {
    id: 'lanes',
    label: 'Passing',
    simple: 'Lines from the player on the ball to each teammate. Green is an open pass, yellow is risky, red is blocked. The dark shapes are the areas each defender blocks. A green +3 means the pass beats three opponents.',
    precise: 'Passing lanes, cover shadows and packing (opponents bypassed by a pass).',
  },
  {
    id: 'control',
    label: 'Space',
    simple: 'Blue grass is closer to a Blue player, red grass is closer to a Red player. A big patch of your colour means room to play in.',
    precise: 'Pitch control, using a nearest-player (Voronoi) model. It ignores speed and direction.',
  },
  {
    id: 'shape',
    label: 'Shape',
    simple: 'The outline around each team with its width and depth in metres. Dashed lines join the defenders, midfielders and forwards.',
    precise: 'Team shape: convex hull, team width and depth, and the defensive, midfield and attacking lines.',
  },
  {
    id: 'zones',
    label: 'Zones',
    simple: 'The pitch cut into thirds and five lanes. The yellow lanes are the half-spaces and the pink box is Zone 14.',
    precise: 'Thirds, vertical lanes (wings, half-spaces, centre) and Zone 14.',
  },
  {
    id: 'offside',
    label: 'Offside',
    simple: 'The yellow line is the offside line for the team with the ball. Attackers in the dark area are offside.',
    precise: 'Offside line: the second-last defender, the ball or the halfway line, whichever is nearest the goal line.',
  },
];
