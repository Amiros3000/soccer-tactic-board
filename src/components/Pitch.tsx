import { useEffect, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent, ReactNode } from 'react';
import type { Annotation, AnnotationType, LensId, PitchFormat, PlayerToken, Pt, Scene, TeamId, ToolId } from '../types/tactics';
import { newId } from '../types/tactics';
import { LANE_NAMES, PITCH, clamp, laneBounds } from '../lib/pitch';
import { reach } from '../analysis/engine';
import type { Analysis, Control, Lane } from '../analysis/engine';

export type Mark = 'good' | 'bad';

interface PitchProps {
  format: PitchFormat;
  scene: Scene;
  analysis: Analysis;
  control: Control | null;
  lenses: LensId[];
  tool: ToolId;
  color: string;
  showAwayTeam: boolean;
  interactive: boolean;
  /** null = every player can be dragged. Otherwise only these ids. */
  movable: Set<string> | null;
  ballMovable: boolean;
  highlight: string[];
  selectedId: string | null;
  marks: Record<string, Mark>;
  annotationOpacity: number;
  onGestureStart: () => void;
  onMovePlayer: (id: string, x: number, y: number) => void;
  onMoveBall: (x: number, y: number) => void;
  onAddAnnotation: (ann: Annotation) => void;
  onEraseAnnotation: (id: string) => void;
  onTapPlayer: (id: string | null) => void;
}

const TEAM_COLOR: Record<TeamId, string> = { home: '#2563eb', away: '#dc2626' };
const GK_COLOR: Record<TeamId, string> = { home: '#0891b2', away: '#ea580c' };
const LANE_COLOR = { open: '#4ade80', risky: '#fbbf24', blocked: '#f87171' } as const;
const MARKER_COLORS = ['#ffffff', '#facc15', '#38bdf8', '#f87171', '#4ade80', '#fbbf24'];
const markerId = (c: string) => `arrow-${c.replace('#', '')}`;

const pts = (ps: Pt[]) => ps.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

/** Turn a path into a wavy line (dribble). */
function zigzag(path: Pt[], amp: number, step: number): Pt[] {
  if (path.length < 2) return path;
  const out: Pt[] = [path[0]];
  let flip = 1;
  for (let i = 0; i < path.length - 1; i++) {
    const a = path[i];
    const b = path[i + 1];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy);
    if (len < 1) continue;
    const segs = Math.max(1, Math.floor(len / step));
    for (let s = 1; s <= segs; s++) {
      const t = s / segs;
      const off = s === segs ? 0 : amp * flip;
      flip *= -1;
      out.push({ x: a.x + dx * t + (-dy / len) * off, y: a.y + dy * t + (dx / len) * off });
    }
  }
  return out;
}

function distToSegment(p: Pt, a: Pt, b: Pt): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const l2 = dx * dx + dy * dy;
  const t = l2 === 0 ? 0 : clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / l2, 0, 1);
  return Math.hypot(p.x - (a.x + dx * t), p.y - (a.y + dy * t));
}

export default function Pitch(props: PitchProps) {
  const {
    format, scene, analysis, control, lenses, tool, color, showAwayTeam, interactive, movable, ballMovable,
    highlight, selectedId, marks, annotationOpacity,
    onGestureStart, onMovePlayer, onMoveBall, onAddAnnotation, onEraseAnnotation, onTapPlayer,
  } = props;
  const spec = PITCH[format];
  const U = 10; // drawing units per metre
  const L = spec.length * U;
  const W = spec.width * U;
  const s = spec.length / 105; // scale tokens and strokes with the pitch size
  const M = 30 * s;

  const wrapRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [vertical, setVertical] = useState(false);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [drag, setDrag] = useState<{ kind: 'player'; id: string } | { kind: 'ball' } | null>(null);
  const [draft, setDraft] = useState<{ type: AnnotationType; points: Pt[] } | null>(null);
  const tap = useRef<{ id: string | null; x: number; y: number; moved: boolean } | null>(null);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      setVertical(el.clientHeight > el.clientWidth * 1.05);
      setBox({ w: el.clientWidth, h: el.clientHeight });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Percent -> drawing units. Horizontal: Blue attacks to the right.
  const S = (p: Pt): Pt =>
    vertical ? { x: (p.x / 100) * W, y: (p.y / 100) * L } : { x: ((100 - p.y) / 100) * L, y: (p.x / 100) * W };
  // Metres -> drawing units.
  const SM = (p: Pt): Pt => (vertical ? { x: p.x * U, y: p.y * U } : { x: (spec.length - p.y) * U, y: p.x * U });
  const vbW = vertical ? W : L;
  const vbH = vertical ? L : W;

  const toNorm = (e: ReactPointerEvent): Pt => {
    const svg = svgRef.current;
    const ctm = svg?.getScreenCTM();
    if (!svg || !ctm) return { x: 50, y: 50 };
    const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse());
    return vertical
      ? { x: clamp((pt.x / W) * 100, 0, 100), y: clamp((pt.y / L) * 100, 0, 100) }
      : { x: clamp((pt.y / W) * 100, 0, 100), y: clamp(100 - (pt.x / L) * 100, 0, 100) };
  };

  const visible = scene.players.filter((p) => p.team === 'home' || showAwayTeam);
  // On a small screen the tokens grow so a finger can hit them and the numbers stay readable.
  const pxPerUnit = box.w ? Math.min(box.w / (vbW + 2 * M), box.h / (vbH + 2 * M)) : 1;
  const boost = clamp(8.5 / (17.5 * s * pxPerUnit), 1, 1.45);
  const tokenR = 17.5 * s * boost;

  const handleDown = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (!interactive) return;
    e.preventDefault();
    svgRef.current?.setPointerCapture(e.pointerId);
    const p = toNorm(e);
    const sp = S(p);
    const grab = tokenR * (e.pointerType === 'touch' ? 2.2 : 1.6);

    if (tool === 'erase') {
      let best: string | null = null;
      let bestD = 14 * s;
      for (const ann of scene.annotations) {
        const v = ann.points.map(S);
        const n = ann.type === 'zone' ? v.length : v.length - 1;
        for (let i = 0; i < n; i++) {
          const d = distToSegment(sp, v[i], v[(i + 1) % v.length]);
          if (d < bestD) {
            bestD = d;
            best = ann.id;
          }
        }
      }
      if (best) onEraseAnnotation(best);
      return;
    }

    if (tool === 'select') {
      const b = S(scene.ball);
      let target: PlayerToken | null = null;
      let bestD = grab;
      for (const pl of visible) {
        const v = S(pl);
        const d = Math.hypot(sp.x - v.x, sp.y - v.y);
        if (d < bestD) {
          bestD = d;
          target = pl;
        }
      }
      const ballD = Math.hypot(sp.x - b.x, sp.y - b.y);
      // The ball is small and usually sits on a player: it wins when the press is right on it.
      if (ballMovable && ballD < 11 * s + (e.pointerType === 'touch' ? 8 * s : 2 * s) && ballD <= bestD + 4 * s) {
        onGestureStart();
        setDrag({ kind: 'ball' });
        tap.current = null;
        return;
      }
      tap.current = { id: target?.id ?? null, x: e.clientX, y: e.clientY, moved: false };
      if (target && (movable === null || movable.has(target.id))) {
        onGestureStart();
        setDrag({ kind: 'player', id: target.id });
      }
      return;
    }

    setDraft({ type: tool, points: [p] });
  };

  const handleMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (!interactive) return;
    if (tap.current && Math.hypot(e.clientX - tap.current.x, e.clientY - tap.current.y) > 6) tap.current.moved = true;
    if (!drag && !draft) return;
    const p = toNorm(e);
    if (drag?.kind === 'player') {
      if (tap.current && !tap.current.moved) return;
      onMovePlayer(drag.id, clamp(p.x, 1, 99), clamp(p.y, 1, 99));
    } else if (drag?.kind === 'ball') {
      onMoveBall(clamp(p.x, 0.5, 99.5), clamp(p.y, 0.5, 99.5));
    } else if (draft) {
      const last = draft.points[draft.points.length - 1];
      if (Math.hypot(p.x - last.x, p.y - last.y) < 0.6) return;
      if (draft.type === 'zone') setDraft({ type: 'zone', points: [draft.points[0], p] });
      else setDraft({ ...draft, points: [...draft.points, p] });
    }
  };

  const handleUp = () => {
    if (tap.current && !tap.current.moved) onTapPlayer(tap.current.id);
    tap.current = null;
    if (drag) {
      setDrag(null);
      return;
    }
    if (draft) {
      const d = draft.points;
      if (draft.type === 'zone') {
        if (d.length === 2 && Math.hypot(d[1].x - d[0].x, d[1].y - d[0].y) > 3) {
          const [a, b] = d;
          onAddAnnotation({
            id: newId(),
            type: 'zone',
            color,
            points: [a, { x: b.x, y: a.y }, b, { x: a.x, y: b.y }],
          });
        }
      } else if (d.length >= 2) {
        // Keep freehand lines light: drop points that add no shape.
        const slim = d.filter((_, i) => i === 0 || i === d.length - 1 || i % 2 === 0);
        onAddAnnotation({ id: newId(), type: draft.type, color, points: slim });
      }
      setDraft(null);
    }
  };

  // ---------- Drawing helpers ----------
  const renderAnnotation = (ann: Pick<Annotation, 'type' | 'points' | 'color'>, key: string) => {
    const v = ann.points.map(S);
    if (ann.type === 'zone') {
      return (
        <polygon key={key} points={pts(v)} fill={ann.color} fillOpacity={0.2} stroke={ann.color} strokeWidth={2.5 * s} strokeDasharray={`${8 * s} ${5 * s}`} />
      );
    }
    const path = ann.type === 'dribble' ? zigzag(v, 6 * s, 14 * s) : v;
    return (
      <polyline
        key={key}
        points={pts(path)}
        fill="none"
        stroke={ann.color}
        strokeWidth={(ann.type === 'dribble' ? 3.5 : 4.5) * s}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={ann.type === 'run' ? `${12 * s} ${9 * s}` : undefined}
        markerEnd={`url(#${markerId(ann.color)})`}
      />
    );
  };

  const pill = (at: Pt, text: string, fill: string, key: string, fg = '#ffffff') => {
    const w = (text.length * 7.4 + 14) * s;
    const h = 20 * s;
    return (
      <g key={key} transform={`translate(${at.x}, ${at.y})`} style={{ pointerEvents: 'none' }}>
        <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={h / 2} fill={fill} opacity={0.92} />
        <text textAnchor="middle" dominantBaseline="central" fontSize={12.5 * s} fontWeight={700} fill={fg}>
          {text}
        </text>
      </g>
    );
  };

  const has = (l: LensId) => lenses.includes(l);
  const overlays: ReactNode[] = [];
  const topOverlays: ReactNode[] = [];

  // --- Lens: space control ---
  if (has('control') && control) {
    overlays.push(
      <g key="control" opacity={0.3}>
        {control.runs.map((r, i) => {
          const a = SM({ x: r.x, y: vertical ? r.y : r.y + r.h });
          return (
            <rect key={i} x={a.x} y={a.y} width={(vertical ? r.w : r.h) * U + 0.6} height={(vertical ? r.h : r.w) * U + 0.6} fill={r.team === 'home' ? '#3b82f6' : '#ef4444'} />
          );
        })}
      </g>,
    );
  }

  // --- Lens: zones ---
  if (has('zones')) {
    const b = laneBounds(spec);
    const els: ReactNode[] = [];
    for (const i of [1, 3]) {
      const a = SM({ x: b[i], y: vertical ? 0 : spec.length });
      els.push(
        <rect key={`hs${i}`} x={a.x} y={a.y} width={vertical ? (b[i + 1] - b[i]) * U : L} height={vertical ? L : (b[i + 1] - b[i]) * U} fill="#fbbf24" opacity={0.13} />,
      );
    }
    for (let i = 1; i < 5; i++) {
      const a = SM({ x: b[i], y: 0 });
      const c = SM({ x: b[i], y: spec.length });
      els.push(<line key={`l${i}`} x1={a.x} y1={a.y} x2={c.x} y2={c.y} stroke="#fde68a" strokeWidth={2 * s} strokeDasharray={`${10 * s} ${8 * s}`} opacity={0.8} />);
    }
    for (const f of [1 / 3, 2 / 3]) {
      const a = SM({ x: 0, y: spec.length * f });
      const c = SM({ x: spec.width, y: spec.length * f });
      els.push(<line key={`t${f}`} x1={a.x} y1={a.y} x2={c.x} y2={c.y} stroke="#ffffff" strokeWidth={2 * s} strokeDasharray={`${4 * s} ${8 * s}`} opacity={0.75} />);
    }
    // Zone 14: the central area just outside the box Blue attacks.
    const z0 = SM({ x: b[2], y: spec.boxD });
    const z1 = SM({ x: b[3], y: spec.length / 3 });
    els.push(
      <rect key="z14" x={Math.min(z0.x, z1.x)} y={Math.min(z0.y, z1.y)} width={Math.abs(z1.x - z0.x)} height={Math.abs(z1.y - z0.y)} fill="#f472b6" opacity={0.22} stroke="#f472b6" strokeWidth={2 * s} />,
    );
    overlays.push(<g key="zones" style={{ pointerEvents: 'none' }}>{els}</g>);
    const labels: ReactNode[] = [];
    LANE_NAMES.forEach((name, i) => {
      labels.push(pill(SM({ x: (b[i] + b[i + 1]) / 2, y: spec.length * 0.84 }), name, '#0f172a', `ln${i}`, i === 1 || i === 3 ? '#fde68a' : '#e2e8f0'));
    });
    ['Attacking third', 'Middle third', 'Defensive third'].forEach((name, i) => {
      // Keep the label inside the pitch: in the vertical layout it lies across the width.
      const inset = vertical ? ((name.length * 7.4 + 14) * s) / 2 / U + 1 : 2.2;
      labels.push(pill(SM({ x: spec.width - inset, y: spec.length * (i / 3 + 1 / 6) }), name, '#0f172a', `th${i}`, '#e2e8f0'));
    });
    labels.push(pill(SM({ x: spec.width / 2, y: (spec.boxD + spec.length / 3) / 2 }), 'Zone 14', '#9d174d', 'z14l'));
    topOverlays.push(<g key="zone-labels">{labels}</g>);
  }

  // --- Lens: shape ---
  if (has('shape')) {
    const teams: TeamId[] = showAwayTeam ? ['away', 'home'] : ['home'];
    for (const team of teams) {
      const sh = analysis.shape[team];
      if (sh.outfield.length < 2) continue;
      const c = TEAM_COLOR[team];
      const light = team === 'home' ? '#93c5fd' : '#fca5a5';
      const els: ReactNode[] = [];
      if (sh.hull.length >= 3) {
        els.push(<polygon key="hull" points={pts(sh.hull.map(SM))} fill={c} fillOpacity={0.16} stroke={light} strokeWidth={2 * s} strokeOpacity={0.7} strokeLinejoin="round" />);
      }
      for (const line of ['DEF', 'MID', 'ATT'] as const) {
        const chain = sh.outfield.filter((p) => p.line === line).sort((p, q) => p.x - q.x);
        if (chain.length >= 2) {
          els.push(<polyline key={line} points={pts(chain.map(SM))} fill="none" stroke={light} strokeWidth={3 * s} strokeDasharray={`${9 * s} ${7 * s}`} strokeLinecap="round" opacity={0.9} />);
        }
      }
      overlays.push(<g key={`shape-${team}`} style={{ pointerEvents: 'none' }}>{els}</g>);

      // Dimension lines: width behind the team, depth beside it.
      const xs = sh.outfield.map((p) => p.x);
      const ys = sh.outfield.map((p) => p.y);
      const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
      const backY = clamp(team === 'home' ? y1 + 3.5 * spec.k : y0 - 3.5 * spec.k, 1, spec.length - 1);
      const sideX = clamp(team === 'home' ? x1 + 3.5 * spec.k : x0 - 3.5 * spec.k, 1, spec.width - 1);
      const dim = (a: Pt, b: Pt, text: string, key: string) => {
        const A = SM(a), B = SM(b);
        return (
          <g key={key} style={{ pointerEvents: 'none' }}>
            <line x1={A.x} y1={A.y} x2={B.x} y2={B.y} stroke={light} strokeWidth={2 * s} />
            <circle cx={A.x} cy={A.y} r={3.5 * s} fill={light} />
            <circle cx={B.x} cy={B.y} r={3.5 * s} fill={light} />
            {pill({ x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 }, text, team === 'home' ? '#1e3a8a' : '#7f1d1d', `${key}-p`)}
          </g>
        );
      };
      topOverlays.push(dim({ x: x0, y: backY }, { x: x1, y: backY }, `${Math.round(sh.width)} m wide`, `w-${team}`));
      topOverlays.push(dim({ x: sideX, y: y0 }, { x: sideX, y: y1 }, `${Math.round(sh.depth)} m deep`, `d-${team}`));
    }
  }

  // --- Lens: offside ---
  if (has('offside') && showAwayTeam && analysis.offsideRule) {
    const teams: TeamId[] = analysis.possession ? [analysis.possession] : ['home', 'away'];
    for (const team of teams) {
      const info = analysis.offside[team];
      const a = SM({ x: 0, y: info.lineY });
      const b = SM({ x: spec.width, y: info.lineY });
      const goalY = team === 'home' ? 0 : spec.length;
      const g = SM({ x: spec.width, y: goalY });
      overlays.push(
        <g key={`off-${team}`} style={{ pointerEvents: 'none' }}>
          <rect x={Math.min(a.x, g.x)} y={Math.min(a.y, g.y)} width={Math.abs(g.x - a.x)} height={Math.abs(g.y - a.y)} fill="#0f172a" opacity={0.3} />
          <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#fde047" strokeWidth={3.5 * s} strokeDasharray={`${14 * s} ${8 * s}`} />
        </g>,
      );
      topOverlays.push(pill(SM({ x: 4.5 * spec.k + 1, y: info.lineY }), 'Offside line', '#a16207', `offl-${team}`));
      for (const p of info.players) {
        topOverlays.push(pill({ x: SM(p).x, y: SM(p).y - tokenR - 13 * s }, 'OFFSIDE', '#ca8a04', `offp-${p.id}`));
      }
    }
  }

  // --- Lens: passing lanes and cover shadows ---
  if (has('lanes') && analysis.carrier) {
    const c = analysis.carrier;
    const k = spec.k;
    const shadows: ReactNode[] = [];
    for (const o of analysis.players) {
      if (o.team === c.team || o.line === 'GK') continue;
      const dx = o.x - c.x, dy = o.y - c.y;
      const d = Math.hypot(dx, dy);
      if (d < 2 * k || d > 32 * k) continue;
      const r = reach(d);
      const far = d + 15 * k;
      const rf = reach(far);
      const ux = dx / d, uy = dy / d;
      const nx = -uy, ny = ux;
      const poly = [
        { x: o.x + nx * r, y: o.y + ny * r },
        { x: c.x + ux * far + nx * rf, y: c.y + uy * far + ny * rf },
        { x: c.x + ux * far - nx * rf, y: c.y + uy * far - ny * rf },
        { x: o.x - nx * r, y: o.y - ny * r },
      ].map(SM);
      shadows.push(<polygon key={o.id} points={pts(poly)} fill="#020617" />);
    }
    overlays.push(<g key="shadows" opacity={0.28} style={{ pointerEvents: 'none' }}>{shadows}</g>);

    const lines: ReactNode[] = [];
    const drawLane = (l: Lane) => {
      const A = SM(l.from), B = SM(l.to);
      const len = Math.hypot(B.x - A.x, B.y - A.y);
      if (len < tokenR * 2.4) return;
      const ux = (B.x - A.x) / len, uy = (B.y - A.y) / len;
      const a = { x: A.x + ux * tokenR * 1.15, y: A.y + uy * tokenR * 1.15 };
      const b = { x: B.x - ux * tokenR * 1.35, y: B.y - uy * tokenR * 1.35 };
      const col = LANE_COLOR[l.status];
      lines.push(
        <line
          key={l.to.id}
          x1={a.x} y1={a.y} x2={b.x} y2={b.y}
          stroke={col}
          strokeWidth={(l.lofted ? 2.2 : l.status === 'open' ? 4 : 3) * s}
          strokeLinecap="round"
          strokeDasharray={l.status === 'open' ? undefined : l.status === 'risky' ? `${10 * s} ${7 * s}` : `${2 * s} ${8 * s}`}
          opacity={l.lofted ? 0.5 : l.status === 'blocked' ? 0.6 : 0.95}
          markerEnd={l.status === 'blocked' ? undefined : `url(#${markerId(col)})`}
        />,
      );
      if (l.status === 'blocked' && l.blocker) {
        const O = SM(l.blocker);
        const t = clamp(((O.x - A.x) * ux + (O.y - A.y) * uy) / len, 0, 1) * len;
        const X = { x: A.x + ux * t, y: A.y + uy * t };
        const q = 7 * s;
        lines.push(
          <g key={`x-${l.to.id}`} stroke="#f87171" strokeWidth={3.5 * s} strokeLinecap="round">
            <line x1={X.x - q} y1={X.y - q} x2={X.x + q} y2={X.y + q} />
            <line x1={X.x - q} y1={X.y + q} x2={X.x + q} y2={X.y - q} />
          </g>,
        );
      }
      if (l.status !== 'blocked' && l.packing >= 2) {
        topOverlays.push(pill({ x: B.x + tokenR * 1.1, y: B.y - tokenR * 1.1 }, `+${l.packing}`, '#15803d', `pk-${l.to.id}`));
      }
    };
    analysis.lanes.forEach(drawLane);
    overlays.push(<g key="lanes" style={{ pointerEvents: 'none' }}>{lines}</g>);
  }

  // ---------- Pitch markings (drawn horizontally, rotated for vertical) ----------
  const cy = W / 2;
  const bw = spec.boxW * U, bd = spec.boxD * U, sw = spec.sixW * U, sd = spec.sixD * U;
  const spot = spec.spot * U, ar = spec.arcR * U, gw = spec.goalW * U;
  const arcDy = Math.sqrt(Math.max(0, ar * ar - (bd - spot) ** 2));
  const cr = 10 * s;
  const stripes = 12;

  const carrierId = analysis.carrier?.id;
  let ball = S(scene.ball);
  // A ball at a player's feet is drawn on the edge of the token, so the shirt number stays readable.
  const holder = carrierId ? visible.find((p) => p.id === carrierId) : undefined;
  if (holder) {
    const h = S(holder);
    const d = Math.hypot(ball.x - h.x, ball.y - h.y);
    if (d > 0.01 && d < tokenR * 1.1) ball = { x: h.x + ((ball.x - h.x) / d) * tokenR * 1.05, y: h.y + ((ball.y - h.y) / d) * tokenR * 1.05 };
  }

  return (
    <div ref={wrapRef} className="pitch-container relative h-full w-full select-none">
      <svg
        ref={svgRef}
        viewBox={`${-M} ${-M} ${vbW + 2 * M} ${vbH + 2 * M}`}
        className="h-full w-full"
        onPointerDown={handleDown}
        onPointerMove={handleMove}
        onPointerUp={handleUp}
        onPointerCancel={handleUp}
        role="application"
        aria-label="Soccer tactic board pitch"
        style={{ cursor: tool === 'select' ? 'default' : 'crosshair' }}
      >
        <defs>
          {MARKER_COLORS.map((c) => (
            <marker key={c} id={markerId(c)} markerWidth="9" markerHeight="9" refX="6.5" refY="4.5" orient="auto-start-reverse">
              <path d="M 0 0 L 9 4.5 L 0 9 z" fill={c} />
            </marker>
          ))}
          <clipPath id="pitch-clip">
            <rect x={0} y={0} width={vbW} height={vbH} />
          </clipPath>
        </defs>

        <rect x={-M} y={-M} width={vbW + 2 * M} height={vbH + 2 * M} fill="#14532d" />

        <g transform={vertical ? `matrix(0 -1 1 0 0 ${L})` : undefined}>
          <rect x={0} y={0} width={L} height={W} fill="#15803d" />
          {Array.from({ length: stripes }, (_, i) =>
            i % 2 ? <rect key={i} x={(L / stripes) * i} y={0} width={L / stripes} height={W} fill="#16a34a" opacity={0.35} /> : null,
          )}
        </g>

        <g clipPath="url(#pitch-clip)">{overlays}</g>

        <g transform={vertical ? `matrix(0 -1 1 0 0 ${L})` : undefined} stroke="#ffffff" strokeWidth={2.6 * s} fill="none" opacity={0.92} style={{ pointerEvents: 'none' }}>
          <rect x={0} y={0} width={L} height={W} />
          <line x1={L / 2} y1={0} x2={L / 2} y2={W} />
          <circle cx={L / 2} cy={cy} r={spec.centerR * U} />
          <rect x={0} y={cy - bw / 2} width={bd} height={bw} />
          <rect x={L - bd} y={cy - bw / 2} width={bd} height={bw} />
          <rect x={0} y={cy - sw / 2} width={sd} height={sw} />
          <rect x={L - sd} y={cy - sw / 2} width={sd} height={sw} />
          <path d={`M ${bd} ${cy - arcDy} A ${ar} ${ar} 0 0 1 ${bd} ${cy + arcDy}`} />
          <path d={`M ${L - bd} ${cy - arcDy} A ${ar} ${ar} 0 0 0 ${L - bd} ${cy + arcDy}`} />
          <path d={`M ${cr} 0 A ${cr} ${cr} 0 0 1 0 ${cr}`} />
          <path d={`M 0 ${W - cr} A ${cr} ${cr} 0 0 1 ${cr} ${W}`} />
          <path d={`M ${L - cr} 0 A ${cr} ${cr} 0 0 0 ${L} ${cr}`} />
          <path d={`M ${L} ${W - cr} A ${cr} ${cr} 0 0 0 ${L - cr} ${W}`} />
          {/* Goals */}
          <rect x={-16 * s} y={cy - gw / 2} width={16 * s} height={gw} strokeWidth={3 * s} fill="#ffffff" fillOpacity={0.12} />
          <rect x={L} y={cy - gw / 2} width={16 * s} height={gw} strokeWidth={3 * s} fill="#ffffff" fillOpacity={0.12} />
          <g fill="#ffffff" stroke="none">
            <circle cx={L / 2} cy={cy} r={3.5 * s} />
            <circle cx={spot} cy={cy} r={3.5 * s} />
            <circle cx={L - spot} cy={cy} r={3.5 * s} />
          </g>
        </g>

        {/* Attack direction hint */}
        <g style={{ pointerEvents: 'none' }} opacity={0.55}>
          {vertical ? (
            <text x={W / 2} y={-M / 2 + 4 * s} textAnchor="middle" fontSize={12 * s} fontWeight={700} fill="#bfdbfe">
              ▲ BLUE ATTACKS
            </text>
          ) : (
            <text x={L / 2} y={-M / 2 + 4 * s} textAnchor="middle" fontSize={12 * s} fontWeight={700} fill="#bfdbfe">
              BLUE ATTACKS ▶
            </text>
          )}
        </g>

        <g style={{ opacity: annotationOpacity, pointerEvents: 'none' }}>
          {scene.annotations.map((ann) => renderAnnotation(ann, ann.id))}
        </g>
        {draft && renderAnnotation({ type: draft.type, color, points: draft.type === 'zone' && draft.points.length === 2 ? [draft.points[0], { x: draft.points[1].x, y: draft.points[0].y }, draft.points[1], { x: draft.points[0].x, y: draft.points[1].y }] : draft.points }, 'draft')}

        {/* Players */}
        {visible.map((p) => {
          const pos = S(p);
          const fill = p.line === 'GK' ? GK_COLOR[p.team] : TEAM_COLOR[p.team];
          const canMove = interactive && tool === 'select' && (movable === null || movable.has(p.id));
          const mark = marks[p.id];
          const hot = highlight.includes(p.id);
          const dim = movable !== null && !movable.has(p.id) && tool === 'select' && interactive && !hot && !mark;
          return (
            <g key={p.id} transform={`translate(${pos.x}, ${pos.y})`} style={{ cursor: canMove ? 'grab' : 'default' }} opacity={dim ? 0.82 : 1}>
              {hot && <circle r={tokenR + 9 * s} fill="none" stroke="#fde047" strokeWidth={4 * s} className="pulse-ring" />}
              {mark && <circle r={tokenR + 8 * s} fill="none" stroke={mark === 'good' ? '#4ade80' : '#f87171'} strokeWidth={5 * s} />}
              {p.id === selectedId && <circle r={tokenR + 6 * s} fill="none" stroke="#ffffff" strokeWidth={2.5 * s} strokeDasharray={`${5 * s} ${4 * s}`} />}
              {p.id === carrierId && <circle r={tokenR + 4 * s} fill="none" stroke="#ffffff" strokeWidth={3 * s} opacity={0.9} />}
              <circle r={tokenR} fill={fill} stroke="#ffffff" strokeWidth={2.2 * s} />
              <text textAnchor="middle" dominantBaseline="central" fontSize={17 * s * boost} fontWeight={700} fill="#ffffff" style={{ pointerEvents: 'none' }}>
                {p.number}
              </text>
              {p.name ? (
                <text y={tokenR + 14 * s} textAnchor="middle" fontSize={12.5 * s} fontWeight={600} fill="#ffffff" stroke="#0f172a" strokeWidth={3 * s} paintOrder="stroke" style={{ pointerEvents: 'none' }}>
                  {p.name}
                </text>
              ) : null}
            </g>
          );
        })}

        {/* Ball */}
        <g transform={`translate(${ball.x}, ${ball.y})`} style={{ cursor: interactive && ballMovable && tool === 'select' ? 'grab' : 'default' }}>
          <circle r={9 * s} fill="#ffffff" stroke="#0f172a" strokeWidth={2 * s} />
          <circle r={3.4 * s} fill="#0f172a" />
          <circle r={1.4 * s} cx={-5 * s} cy={-4 * s} fill="#0f172a" />
          <circle r={1.4 * s} cx={5 * s} cy={-4 * s} fill="#0f172a" />
          <circle r={1.4 * s} cx={0} cy={6.5 * s} fill="#0f172a" />
        </g>

        {topOverlays}
      </svg>
    </div>
  );
}
