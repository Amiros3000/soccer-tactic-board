import type { PitchFormat, Pt } from '../types/tactics';

/** Real pitch measurements in metres. `length` runs goal to goal. */
export interface PitchSpec {
  length: number;
  width: number;
  boxW: number;
  boxD: number;
  sixW: number;
  sixD: number;
  spot: number;
  arcR: number;
  centerR: number;
  goalW: number;
  /** Scale of every distance threshold relative to a full-size pitch. */
  k: number;
}

export const PITCH: Record<PitchFormat, PitchSpec> = {
  '11v11': {
    length: 105,
    width: 68,
    boxW: 40.32,
    boxD: 16.5,
    sixW: 18.32,
    sixD: 5.5,
    spot: 11,
    arcR: 9.15,
    centerR: 9.15,
    goalW: 7.32,
    k: 1,
  },
  '7v7': {
    length: 55,
    width: 37,
    boxW: 22,
    boxD: 9,
    sixW: 10,
    sixD: 3.5,
    spot: 7,
    arcR: 5,
    centerR: 5.5,
    goalW: 4,
    k: 0.58,
  },
};

/** Percent coordinates -> metres (x across, y along). */
export function toMetres(spec: PitchSpec, p: Pt): Pt {
  return { x: (p.x / 100) * spec.width, y: (p.y / 100) * spec.length };
}

export function toPercent(spec: PitchSpec, m: Pt): Pt {
  return { x: (m.x / spec.width) * 100, y: (m.y / spec.length) * 100 };
}

/**
 * The five vertical lanes, as x boundaries in metres:
 * wing | half-space | centre | half-space | wing.
 * The lines sit on the edges of the penalty area and of the goal area.
 */
export function laneBounds(spec: PitchSpec): number[] {
  const c = spec.width / 2;
  return [0, c - spec.boxW / 2, c - spec.sixW / 2, c + spec.sixW / 2, c + spec.boxW / 2, spec.width];
}

export const LANE_NAMES = ['Left wing', 'Left half-space', 'Centre', 'Right half-space', 'Right wing'];

export function laneIndex(spec: PitchSpec, xm: number): number {
  const b = laneBounds(spec);
  for (let i = 0; i < 5; i++) if (xm < b[i + 1]) return i;
  return 4;
}

export const dist = (a: Pt, b: Pt): number => Math.hypot(a.x - b.x, a.y - b.y);
export const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
