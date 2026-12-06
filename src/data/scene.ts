// A small language for writing match situations by hand.
// Players are named by team letter and shirt number: "h6" is Blue 6, "a9" is Red 9.

import type { Annotation, AnnotationType, PitchFormat, Pt, Scene } from '../types/tactics';
import { PITCH } from '../lib/pitch';
import { buildPlayers, defaultFormation } from './formations';

export type XY = [number, number];
/** A player id, or a free point on the pitch. */
export type Ref = string | XY;

export interface ArrowSpec {
  t: Exclude<AnnotationType, 'zone'>;
  from: Ref;
  to: Ref;
  color?: string;
}

export interface StepSpec {
  move?: Record<string, XY>;
  ball?: Ref;
  arrows?: ArrowSpec[];
  /** Rectangles to shade: [x0, y0, x1, y1]. */
  zones?: { rect: [number, number, number, number]; color?: string }[];
}

export interface SetupSpec extends StepSpec {
  /** Defaults to 11v11. */
  format?: PitchFormat;
  /** Defaults to on for 11v11 and off for 7v7. */
  offside?: boolean;
  home?: string;
  away?: string;
  ball: Ref;
}

export const formatOf = (setup?: SetupSpec): PitchFormat => setup?.format ?? '11v11';
export const offsideOf = (setup?: SetupSpec): boolean => setup?.offside ?? formatOf(setup) === '11v11';
const ARROW_COLOR: Record<ArrowSpec['t'], string> = { pass: '#ffffff', run: '#facc15', dribble: '#38bdf8' };

function resolve(scene: Scene, ref: Ref): Pt {
  if (typeof ref !== 'string') return { x: ref[0], y: ref[1] };
  const p = scene.players.find((pl) => pl.id === ref);
  if (!p) throw new Error(`Unknown player ${ref}`);
  return { x: p.x, y: p.y };
}

/** Put the ball at a player's feet, slightly toward the goal they attack. */
function ballAt(scene: Scene, ref: Ref): Pt {
  const p = resolve(scene, ref);
  if (typeof ref !== 'string') return p;
  return { x: p.x + 0.6, y: p.y + (ref.startsWith('h') ? -0.8 : 0.8) };
}

function annotations(scene: Scene, step: StepSpec, key: string, format: PitchFormat): Annotation[] {
  const spec = PITCH[format];
  const k = Math.max(spec.k, 0.7);
  const out: Annotation[] = [];
  (step.zones ?? []).forEach((z, i) => {
    const [x0, y0, x1, y1] = z.rect;
    out.push({
      id: `${key}-z${i}`,
      type: 'zone',
      color: z.color ?? '#facc15',
      points: [{ x: x0, y: y0 }, { x: x1, y: y0 }, { x: x1, y: y1 }, { x: x0, y: y1 }],
    });
  });
  (step.arrows ?? []).forEach((a, i) => {
    const from = resolve(scene, a.from);
    const to = resolve(scene, a.to);
    // Trim the arrow so it starts and ends at the edge of a player token, not its centre.
    const dx = ((to.x - from.x) / 100) * spec.width;
    const dy = ((to.y - from.y) / 100) * spec.length;
    const len = Math.hypot(dx, dy) || 1;
    const cut = (p: Pt, metres: number, sign: number): Pt => ({
      x: p.x + ((sign * metres * dx) / len / spec.width) * 100,
      y: p.y + ((sign * metres * dy) / len / spec.length) * 100,
    });
    out.push({
      id: `${key}-a${i}`,
      type: a.t,
      color: a.color ?? ARROW_COLOR[a.t],
      points: [typeof a.from === 'string' ? cut(from, 2.8 * k, 1) : from, typeof a.to === 'string' ? cut(to, 3.2 * k, -1) : to],
    });
  });
  return out;
}

export function applyStep(scene: Scene, step: StepSpec, key: string, format: PitchFormat = '11v11'): Scene {
  const players = scene.players.map((p) => {
    const m = step.move?.[p.id];
    return m ? { ...p, x: m[0], y: m[1] } : p;
  });
  for (const id of Object.keys(step.move ?? {})) {
    if (!players.some((p) => p.id === id)) throw new Error(`Unknown player ${id}`);
  }
  const next: Scene = { players, ball: scene.ball, annotations: [] };
  if (step.ball !== undefined) next.ball = ballAt(next, step.ball);
  else {
    // The ball stays with whoever had it.
    const holder = scene.players.find((p) => Math.abs(p.x + 0.6 - scene.ball.x) < 0.01 && Math.abs(Math.abs(p.y - scene.ball.y) - 0.8) < 0.01);
    if (holder && step.move?.[holder.id]) next.ball = ballAt(next, holder.id);
  }
  next.annotations = annotations(next, step, key, format);
  return next;
}

export function buildScene(setup: SetupSpec, key: string): Scene {
  const format = formatOf(setup);
  const base: Scene = {
    players: [
      ...buildPlayers(format, setup.home ?? defaultFormation(format, 'home'), 'home'),
      ...buildPlayers(format, setup.away ?? defaultFormation(format, 'away'), 'away'),
    ],
    ball: { x: 50, y: 50 },
    annotations: [],
  };
  return applyStep(base, setup, key, format);
}

/** Build every step of a sequence. Each step starts from the one before it. */
export function buildSequence(setup: SetupSpec, steps: StepSpec[], key: string): Scene[] {
  const scenes: Scene[] = [];
  let cur = buildScene({ ...setup, ...steps[0], move: { ...setup.move, ...steps[0]?.move }, ball: steps[0]?.ball ?? setup.ball }, `${key}-0`);
  scenes.push(cur);
  for (let i = 1; i < steps.length; i++) {
    cur = applyStep(cur, steps[i], `${key}-${i}`, formatOf(setup));
    scenes.push(cur);
  }
  return scenes;
}
