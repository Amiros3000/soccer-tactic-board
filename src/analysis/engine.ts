// The tactical engine. Pure functions: a scene goes in, measurements come out.
// Everything here works in metres so the numbers mean something on a real pitch.

import type { PitchFormat, PlayerLine, PlayerToken, Pt, Scene, TeamId } from '../types/tactics';
import { PITCH, dist, laneIndex, toMetres } from '../lib/pitch';
import type { PitchSpec } from '../lib/pitch';

export interface AP {
  id: string;
  team: TeamId;
  number: number;
  name?: string;
  role?: string;
  line: PlayerLine;
  /** Position in metres. */
  x: number;
  y: number;
  /** How far this player is from their own goal line (metres). */
  adv: number;
}

export type LaneStatus = 'open' | 'risky' | 'blocked';

export interface Lane {
  from: AP;
  to: AP;
  dist: number;
  status: LaneStatus;
  /** Opponent who cuts (or nearly cuts) the pass. */
  blocker?: AP;
  /** Long pass that would have to go in the air. */
  lofted: boolean;
  /** Opponents taken out of the game by this pass. */
  packing: number;
  /** Metres gained toward the opponent goal. */
  progress: number;
  /** Distance from the receiver to the nearest opponent. */
  space: number;
  /** Deepest opponent line the pass goes through. */
  breaks: 'midfield' | 'defence' | null;
  offside: boolean;
  /** Rough value of the pass. Higher is better. */
  score: number;
}

export interface TeamShape {
  outfield: AP[];
  /** Convex hull of the outfield players, in metres. */
  hull: Pt[];
  width: number;
  depth: number;
  area: number;
  centroid: Pt;
  /** Average distance from own goal for each line, where the line has players. */
  lineAdv: Partial<Record<'DEF' | 'MID' | 'ATT', number>>;
  gapDefMid: number | null;
  gapMidAtt: number | null;
  /** Distance from own goal line to the deepest outfield player. */
  lineHeight: number;
  /** How uneven the back line is: deepest defender to highest defender. */
  backLineStagger: number;
}

export interface OffsideInfo {
  /** The offside line this team attacks against, as a y coordinate in metres. */
  lineY: number;
  players: AP[];
}

export interface ControlRun {
  x: number;
  y: number;
  w: number;
  h: number;
  team: TeamId;
}

export interface Control {
  runs: ControlRun[];
  /** Share of the whole pitch closest to each team, 0-100. */
  share: Record<TeamId, number>;
  /** Blue's share of each third, from Blue's own third to the attacking third. */
  homeByThird: [number, number, number];
}

export interface Analysis {
  spec: PitchSpec;
  /** False for small-sided games played without offside. */
  offsideRule: boolean;
  players: AP[];
  ball: Pt;
  carrier: AP | null;
  possession: TeamId | null;
  lanes: Lane[];
  /** Pressure on the ball carrier. */
  pressure: { nearest: AP | null; dist: number; close: number };
  shape: Record<TeamId, TeamShape>;
  offside: Record<TeamId, OffsideInfo>;
  /** Players of each team within 15 m of the ball. */
  around: Record<TeamId, AP[]>;
  /** Player counts per lane (0-4) and third (0-2, from Blue's own third). */
  zones: Record<TeamId, number[][]>;
}

const other = (t: TeamId): TeamId => (t === 'home' ? 'away' : 'home');

/** Distance from a team's own goal line for a y coordinate in metres. */
export function advOf(spec: PitchSpec, team: TeamId, y: number): number {
  return team === 'home' ? spec.length - y : y;
}

function convexHull(points: Pt[]): Pt[] {
  if (points.length < 3) return points.slice();
  const pts = points.slice().sort((a, b) => a.x - b.x || a.y - b.y);
  const cross = (o: Pt, a: Pt, b: Pt) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  const lower: Pt[] = [];
  for (const p of pts) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop();
    lower.push(p);
  }
  const upper: Pt[] = [];
  for (let i = pts.length - 1; i >= 0; i--) {
    const p = pts[i];
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop();
    upper.push(p);
  }
  return lower.slice(0, -1).concat(upper.slice(0, -1));
}

function polygonArea(poly: Pt[]): number {
  let a = 0;
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i];
    const q = poly[(i + 1) % poly.length];
    a += p.x * q.y - q.x * p.y;
  }
  return Math.abs(a) / 2;
}

const mean = (xs: number[]) => xs.reduce((s, v) => s + v, 0) / xs.length;

function shapeOf(team: AP[]): TeamShape {
  const outfield = team.filter((p) => p.line !== 'GK');
  const empty: TeamShape = {
    outfield,
    hull: [],
    width: 0,
    depth: 0,
    area: 0,
    centroid: { x: 0, y: 0 },
    lineAdv: {},
    gapDefMid: null,
    gapMidAtt: null,
    lineHeight: 0,
    backLineStagger: 0,
  };
  if (outfield.length === 0) return empty;
  const xs = outfield.map((p) => p.x);
  const advs = outfield.map((p) => p.adv);
  const hull = convexHull(outfield.map((p) => ({ x: p.x, y: p.y })));
  const lineAdv: TeamShape['lineAdv'] = {};
  for (const line of ['DEF', 'MID', 'ATT'] as const) {
    const ps = outfield.filter((p) => p.line === line);
    if (ps.length) lineAdv[line] = mean(ps.map((p) => p.adv));
  }
  const defs = outfield.filter((p) => p.line === 'DEF').map((p) => p.adv);
  return {
    outfield,
    hull,
    width: Math.max(...xs) - Math.min(...xs),
    depth: Math.max(...advs) - Math.min(...advs),
    area: polygonArea(hull),
    centroid: { x: mean(xs), y: mean(outfield.map((p) => p.y)) },
    lineAdv,
    gapDefMid: lineAdv.DEF !== undefined && lineAdv.MID !== undefined ? lineAdv.MID - lineAdv.DEF : null,
    gapMidAtt: lineAdv.MID !== undefined && lineAdv.ATT !== undefined ? lineAdv.ATT - lineAdv.MID : null,
    lineHeight: Math.min(...advs),
    backLineStagger: defs.length >= 2 ? Math.max(...defs) - Math.min(...defs) : 0,
  };
}

/**
 * How far a defender can move sideways to cut out a ground pass
 * by the time the ball has travelled `s` metres. The ball is fast,
 * so near the passer a defender covers almost nothing, and far away a lot.
 */
export function reach(s: number): number {
  return 0.8 + 0.15 * s;
}

function laneBetween(spec: PitchSpec, from: AP, to: AP, opponents: AP[], offsideIds: Set<string>): Lane {
  const d = dist(from, to);
  // Long forward passes have to go in the air. A long pass back toward your own goal can stay on the ground.
  const lofted = d > 34 * spec.k && to.adv - from.adv > -10 * spec.k;
  let status: LaneStatus = 'open';
  let blocker: AP | undefined;
  let worst = Infinity;
  let space = Infinity;
  for (const o of opponents) {
    const dr = dist(o, to);
    if (dr < space) space = dr;
    if (d < 0.5) continue;
    const t = ((o.x - from.x) * (to.x - from.x) + (o.y - from.y) * (to.y - from.y)) / (d * d);
    if (t <= 0.04 || t > 1) continue;
    // A long ball flies over everyone except defenders waiting near the landing spot.
    if (lofted && t < 0.75) continue;
    const px = from.x + (to.x - from.x) * t;
    const py = from.y + (to.y - from.y) * t;
    const ratio = Math.hypot(o.x - px, o.y - py) / reach(lofted ? (t - 0.75) * d * 2 : t * d);
    if (ratio < worst) {
      worst = ratio;
      blocker = o;
    }
  }
  if (worst < 1) status = 'blocked';
  else if (worst < 1.5) status = 'risky';
  else blocker = undefined;
  if (lofted && status === 'open') status = 'risky';

  const progress = to.adv - from.adv;
  // An opponent is "packed" when they were between the ball and their goal before
  // the pass and are not after it.
  const oppDepth = (o: AP) => spec.length - o.adv;
  const outplayed = opponents.filter((o) => o.line !== 'GK' && oppDepth(o) > from.adv + 0.5 && oppDepth(o) < to.adv - 0.5);
  const packing = outplayed.length;
  const linesOf = (line: PlayerLine) => {
    const ps = opponents.filter((o) => o.line === line);
    return ps.length ? mean(ps.map(oppDepth)) : null;
  };
  const crosses = (v: number | null) => v !== null && from.adv < v - 1 && to.adv > v + 1;
  const breaks = crosses(linesOf('DEF')) ? 'defence' : crosses(linesOf('MID')) ? 'midfield' : null;
  const offside = offsideIds.has(to.id);

  let score: number;
  if (status === 'blocked' || offside) score = -5;
  else {
    score =
      1 +
      packing * (lofted ? 0.5 : 1.2) -
      (lofted ? 2 : 0) +
      Math.max(0, progress) * 0.06 +
      Math.min(space, 10 * spec.k) * (0.15 / spec.k) -
      (status === 'risky' ? 1.5 : 0) -
      (space < 2.5 * spec.k ? 1.5 : 0) -
      (progress < -5 ? 0.3 : 0);
  }
  return { from, to, dist: d, status, blocker, lofted, packing, progress, space, breaks, offside, score };
}

function offsideFor(spec: PitchSpec, attackers: AP[], defenders: AP[], ball: Pt, team: TeamId, carrierId?: string): OffsideInfo {
  // Work in "advance" from the attacking team's own goal.
  const defAdv = defenders.map((d) => spec.length - d.adv).sort((a, b) => b - a);
  const secondLast = defAdv.length >= 2 ? defAdv[1] : (defAdv[0] ?? spec.length);
  const ballAdv = advOf(spec, team, ball.y);
  const lineAdv = Math.max(secondLast, ballAdv, spec.length / 2);
  const players = attackers.filter((p) => p.id !== carrierId && p.adv > lineAdv + 0.4);
  return { lineY: team === 'home' ? spec.length - lineAdv : lineAdv, players };
}

export function analyze(format: PitchFormat, scene: Pick<Scene, 'players' | 'ball'>, showAway = true, offsideRule = true): Analysis {
  const spec = PITCH[format];
  const players: AP[] = scene.players
    .filter((p) => showAway || p.team === 'home')
    .map((p: PlayerToken) => {
      const m = toMetres(spec, p);
      return { id: p.id, team: p.team, number: p.number, name: p.name, role: p.role, line: p.line, x: m.x, y: m.y, adv: advOf(spec, p.team, m.y) };
    });
  const ball = toMetres(spec, scene.ball);
  const byTeam: Record<TeamId, AP[]> = {
    home: players.filter((p) => p.team === 'home'),
    away: players.filter((p) => p.team === 'away'),
  };

  // Who has the ball: the nearest player, if close enough to be touching it.
  let carrier: AP | null = null;
  let best = 3.2 * Math.max(spec.k, 0.75);
  for (const p of players) {
    const d = dist(p, ball);
    if (d < best) {
      best = d;
      carrier = p;
    }
  }
  const possession = carrier ? carrier.team : null;

  const offside: Record<TeamId, OffsideInfo> = {
    home: offsideFor(spec, byTeam.home, byTeam.away, ball, 'home', carrier?.id),
    away: offsideFor(spec, byTeam.away, byTeam.home, ball, 'away', carrier?.id),
  };
  if (!offsideRule) {
    offside.home.players = [];
    offside.away.players = [];
  }

  let lanes: Lane[] = [];
  let pressure: Analysis['pressure'] = { nearest: null, dist: Infinity, close: 0 };
  if (carrier) {
    const c = carrier;
    const opponents = byTeam[other(c.team)];
    const offIds = new Set(offside[c.team].players.map((p) => p.id));
    lanes = byTeam[c.team]
      .filter((p) => p.id !== c.id)
      .map((p) => laneBetween(spec, c, p, opponents, offIds))
      .sort((a, b) => b.score - a.score);
    for (const o of opponents) {
      const d = dist(o, c);
      if (d < pressure.dist) pressure = { ...pressure, nearest: o, dist: d };
      if (d < 5 * spec.k) pressure.close++;
    }
  }

  const zones: Record<TeamId, number[][]> = {
    home: Array.from({ length: 5 }, () => [0, 0, 0]),
    away: Array.from({ length: 5 }, () => [0, 0, 0]),
  };
  for (const p of players) {
    if (p.line === 'GK') continue;
    const third = Math.min(2, Math.floor(((spec.length - p.y) / spec.length) * 3));
    zones[p.team][laneIndex(spec, p.x)][third]++;
  }

  const near = (team: TeamId) => byTeam[team].filter((p) => p.line !== 'GK' && dist(p, ball) < 15 * spec.k);

  return {
    spec,
    offsideRule,
    players,
    ball,
    carrier,
    possession,
    lanes,
    pressure,
    shape: { home: shapeOf(byTeam.home), away: shapeOf(byTeam.away) },
    offside,
    around: { home: near('home'), away: near('away') },
    zones,
  };
}

/**
 * Space control: every patch of grass belongs to whoever is closest to it.
 * Simple (it ignores speed and direction) but it shows clearly where a team
 * has room and where it is crowded.
 */
export function computeControl(a: Analysis): Control {
  const { spec, players } = a;
  const cols = 30;
  const cell = spec.width / cols;
  const rows = Math.round(spec.length / cell);
  const ch = spec.length / rows;
  const runs: ControlRun[] = [];
  const count: Record<TeamId, number> = { home: 0, away: 0 };
  const third = [0, 0, 0];
  const thirdTotal = [0, 0, 0];
  if (players.length === 0) return { runs, share: { home: 50, away: 50 }, homeByThird: [50, 50, 50] };
  for (let c = 0; c < cols; c++) {
    const x = (c + 0.5) * cell;
    let run: ControlRun | null = null;
    for (let r = 0; r < rows; r++) {
      const y = (r + 0.5) * ch;
      let bestD = Infinity;
      let owner: TeamId = 'home';
      for (const p of players) {
        const d = (p.x - x) ** 2 + (p.y - y) ** 2;
        if (d < bestD) {
          bestD = d;
          owner = p.team;
        }
      }
      count[owner]++;
      const t = Math.min(2, Math.floor(((spec.length - y) / spec.length) * 3));
      thirdTotal[t]++;
      if (owner === 'home') third[t]++;
      if (run && run.team === owner) run.h += ch;
      else {
        run = { x: c * cell, y: r * ch, w: cell, h: ch, team: owner };
        runs.push(run);
      }
    }
  }
  const total = count.home + count.away;
  const pct = (n: number, d: number) => Math.round((n / Math.max(1, d)) * 100);
  return {
    runs,
    share: { home: pct(count.home, total), away: pct(count.away, total) },
    homeByThird: [pct(third[0], thirdTotal[0]), pct(third[1], thirdTotal[1]), pct(third[2], thirdTotal[2])],
  };
}

/** Short label for a player: "Blue 8" or "Red 4". */
export function label(p: { team: TeamId; number: number; name?: string }): string {
  return `${p.team === 'home' ? 'Blue' : 'Red'} ${p.number}${p.name ? ` (${p.name})` : ''}`;
}
