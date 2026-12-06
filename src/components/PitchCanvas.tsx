import { useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import type { Annotation, AnnotationType, PitchFormat, PlayerToken, ToolId } from '../types/tactics';
import { newId } from '../types/tactics';

interface PitchCanvasProps {
  format: PitchFormat;
  players: PlayerToken[];
  ball: { x: number; y: number };
  annotations: Annotation[];
  annotationOpacity?: number;
  underlayAnnotations?: Annotation[];
  underlayOpacity?: number;
  tool: ToolId;
  color: string;
  showTacticalLines: boolean;
  showAwayTeam: boolean;
  interactive: boolean;
  onMovePlayer: (id: string, x: number, y: number) => void;
  onMoveBall: (x: number, y: number) => void;
  onAddAnnotation: (ann: Annotation) => void;
  onEditPlayer: (player: PlayerToken) => void;
}

const MARKER_COLORS = ['#ffffff', '#facc15', '#38bdf8', '#f87171'];

function markerId(color: string): string {
  return `arrow-${color.replace('#', '')}`;
}

interface PitchDims {
  w: number;
  h: number;
  boxW: number;
  boxD: number;
  sixW: number;
  sixD: number;
  spotDist: number;
  arcR: number;
  centerR: number;
}

function dimsFor(format: PitchFormat): PitchDims {
  return format === '11v11'
    ? { w: 1050, h: 680, boxW: 400, boxD: 150, sixW: 220, sixD: 55, spotDist: 105, arcR: 90, centerR: 90 }
    : { w: 800, h: 540, boxW: 300, boxD: 110, sixW: 170, sixD: 40, spotDist: 75, arcR: 65, centerR: 70 };
}

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/** Convert a polyline into a zigzag (dribble) path in viewBox space. */
function zigzagPoints(pts: { x: number; y: number }[]): { x: number; y: number }[] {
  const out: { x: number; y: number }[] = [];
  if (pts.length < 2) return pts;
  out.push(pts[0]);
  let flip = 1;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy);
    if (len < 1) continue;
    const segs = Math.max(1, Math.floor(len / 14));
    const nx = -dy / len;
    const ny = dx / len;
    for (let s = 1; s <= segs; s++) {
      const t = s / segs;
      const off = s === segs ? 0 : 6 * flip;
      flip *= -1;
      out.push({ x: a.x + dx * t + nx * off, y: a.y + dy * t + ny * off });
    }
  }
  return out;
}

function pointsToString(pts: { x: number; y: number }[]): string {
  return pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
}

export default function PitchCanvas({
  format,
  players,
  ball,
  annotations,
  annotationOpacity = 1,
  underlayAnnotations,
  underlayOpacity = 0,
  tool,
  color,
  showTacticalLines,
  showAwayTeam,
  interactive,
  onMovePlayer,
  onMoveBall,
  onAddAnnotation,
  onEditPlayer,
}: PitchCanvasProps) {
  const dims = dimsFor(format);
  const { w: W, h: H } = dims;
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [drag, setDrag] = useState<
    | { kind: 'player'; id: string }
    | { kind: 'ball' }
    | null
  >(null);
  const [draft, setDraft] = useState<{ type: AnnotationType; points: { x: number; y: number }[] } | null>(null);

  // The SVG uses preserveAspectRatio="meet" (default), so when the container
  // aspect differs from the viewBox aspect the pitch is letterboxed: the
  // rendered pitch is scaled by min(rect.w/W, rect.h/H) and centered.
  // Mapping client coords straight from rect.width/height therefore drifts
  // horizontally (up to ~6 normalized units at the wings on a wide iPad
  // landscape container) — enough that tapping a winger/defender misses the
  // 5-unit grab radius entirely. Account for the letterbox offset/scale.
  const toNorm = (e: ReactPointerEvent): { x: number; y: number } => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return { x: 50, y: 50 };
    const scale = Math.min(rect.width / W, rect.height / H);
    const offsetX = rect.left + (rect.width - W * scale) / 2;
    const offsetY = rect.top + (rect.height - H * scale) / 2;
    return {
      x: clamp(((e.clientX - offsetX) / (W * scale)) * 100, 0, 100),
      y: clamp(((e.clientY - offsetY) / (H * scale)) * 100, 0, 100),
    };
  };

  const toVb = (p: { x: number; y: number }) => ({ x: (p.x / 100) * W, y: (p.y / 100) * H });

  const handlePointerDown = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (!interactive) return;
    e.preventDefault();
    svgRef.current?.setPointerCapture(e.pointerId);
    const p = toNorm(e);

    if (tool === 'select') {
      // Ball first (small target), then nearest player within reach.
      const ballDist = Math.hypot(p.x - ball.x, (p.y - ball.y) * (W / H));
      if (ballDist < 4) {
        setDrag({ kind: 'ball' });
        return;
      }
      let best: PlayerToken | null = null;
      let bestDist = 5;
      for (const pl of players) {
        if (pl.team === 'away' && !showAwayTeam) continue;
        const d = Math.hypot(p.x - pl.x, (p.y - pl.y) * (W / H));
        if (d < bestDist) {
          bestDist = d;
          best = pl;
        }
      }
      if (best) setDrag({ kind: 'player', id: best.id });
      return;
    }

    // Drawing tools: start a draft annotation.
    setDraft({ type: tool, points: [p] });
  };

  const handlePointerMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (!interactive) return;
    const p = toNorm(e);
    if (drag?.kind === 'player') {
      onMovePlayer(drag.id, clamp(p.x, 2, 98), clamp(p.y, 2, 98));
      return;
    }
    if (drag?.kind === 'ball') {
      onMoveBall(clamp(p.x, 2, 98), clamp(p.y, 2, 98));
      return;
    }
    if (draft) {
      const last = draft.points[draft.points.length - 1];
      if (Math.hypot(p.x - last.x, p.y - last.y) < 0.6) return;
      if (draft.type === 'zone') {
        // Zone is a drag rectangle: keep exactly two corner points.
        setDraft({ type: 'zone', points: [draft.points[0], p] });
      } else {
        setDraft({ ...draft, points: [...draft.points, p] });
      }
    }
  };

  const handlePointerUp = () => {
    if (drag) {
      setDrag(null);
      return;
    }
    if (draft) {
      const pts = draft.points;
      if (draft.type === 'zone') {
        if (pts.length === 2 && Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y) > 3) {
          const [a, b] = pts;
          onAddAnnotation({
            id: newId(),
            type: 'zone',
            color,
            points: [
              { x: a.x, y: a.y },
              { x: b.x, y: a.y },
              { x: b.x, y: b.y },
              { x: a.x, y: b.y },
            ],
          });
        }
      } else if (pts.length >= 2) {
        onAddAnnotation({ id: newId(), type: draft.type, color, points: pts });
      }
      setDraft(null);
    }
  };

  const visiblePlayers = players.filter((p) => p.team === 'home' || showAwayTeam);

  // Tactical lines: same-line home chains sorted left-to-right.
  const lineChains: { x: number; y: number }[][] = [];
  if (showTacticalLines) {
    for (const line of ['DEF', 'MID', 'ATT'] as const) {
      const chain = visiblePlayers
        .filter((p) => p.team === 'home' && p.line === line)
        .sort((a, b) => a.x - b.x || a.y - b.y)
        .map(toVb);
      if (chain.length >= 2) lineChains.push(chain);
    }
  }

  const renderAnnotation = (ann: Annotation, key: string, opacity: number) => {
    const vb = ann.points.map(toVb);
    if (ann.type === 'zone') {
      return (
        <polygon
          key={key}
          points={pointsToString(vb)}
          fill={ann.color}
          fillOpacity={0.22}
          stroke={ann.color}
          strokeWidth={2.5}
          strokeDasharray="8 5"
          opacity={opacity}
        />
      );
    }
    const pts = ann.type === 'dribble' ? zigzagPoints(vb) : vb;
    return (
      <polyline
        key={key}
        points={pointsToString(pts)}
        fill="none"
        stroke={ann.color}
        strokeWidth={ann.type === 'dribble' ? 3.5 : 4.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={ann.type === 'run' ? '12 9' : undefined}
        markerEnd={`url(#${markerId(ann.color)})`}
        opacity={opacity}
      />
    );
  };

  const renderDraft = () => {
    if (!draft) return null;
    const vb = draft.points.map(toVb);
    if (draft.type === 'zone' && vb.length === 2) {
      const [a, b] = vb;
      const rectPts = [
        { x: a.x, y: a.y },
        { x: b.x, y: a.y },
        { x: b.x, y: b.y },
        { x: a.x, y: b.y },
      ];
      return (
        <polygon
          points={pointsToString(rectPts)}
          fill={color}
          fillOpacity={0.22}
          stroke={color}
          strokeWidth={2.5}
          strokeDasharray="8 5"
        />
      );
    }
    const pts = draft.type === 'dribble' ? zigzagPoints(vb) : vb;
    return (
      <polyline
        points={pointsToString(pts)}
        fill="none"
        stroke={color}
        strokeWidth={4.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={draft.type === 'run' ? '12 9' : undefined}
        markerEnd={`url(#${markerId(color)})`}
      />
    );
  };

  // Pitch marking geometry (viewBox units, margin 20).
  const m = 20;
  const cx = W / 2;
  const midY = H / 2;
  const boxX = cx - dims.boxW / 2;
  const sixX = cx - dims.sixW / 2;
  const spotTop = m + dims.spotDist;
  const spotBottom = H - m - dims.spotDist;
  const arcDx = Math.sqrt(Math.max(0, dims.arcR * dims.arcR - (dims.boxD - dims.spotDist) ** 2));
  const arcTopY = m + dims.boxD;
  const arcBottomY = H - m - dims.boxD;
  const cornerR = 15;

  return (
    <div
      className="pitch-container relative h-full w-full select-none"
      style={{ touchAction: 'none', userSelect: 'none' }}
    >
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        className="h-full w-full"
        style={{ touchAction: 'none' }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        role="application"
        aria-label="Soccer tactic board pitch"
      >
        <defs>
          {MARKER_COLORS.map((c) => (
            <marker
              key={c}
              id={markerId(c)}
              markerWidth="10"
              markerHeight="10"
              refX="7"
              refY="5"
              orient="auto-start-reverse"
            >
              <path d="M 0 0 L 10 5 L 0 10 z" fill={c} />
            </marker>
          ))}
        </defs>

        {/* Turf */}
        <rect x={0} y={0} width={W} height={H} fill="#15803d" />
        {/* Mowing stripes */}
        {Array.from({ length: 10 }, (_, i) => (
          <rect
            key={i}
            x={(W / 10) * i}
            y={0}
            width={W / 10}
            height={H}
            fill={i % 2 === 0 ? '#15803d' : '#16a34a'}
            opacity={0.25}
          />
        ))}

        {/* Markings */}
        <g stroke="#ffffff" strokeWidth={3} fill="none" opacity={0.95}>
          <rect x={m} y={m} width={W - 2 * m} height={H - 2 * m} />
          <line x1={m} y1={midY} x2={W - m} y2={midY} />
          <circle cx={cx} cy={midY} r={dims.centerR} />
          {/* Penalty boxes */}
          <rect x={boxX} y={m} width={dims.boxW} height={dims.boxD} />
          <rect x={boxX} y={H - m - dims.boxD} width={dims.boxW} height={dims.boxD} />
          {/* 6-yard boxes */}
          <rect x={sixX} y={m} width={dims.sixW} height={dims.sixD} />
          <rect x={sixX} y={H - m - dims.sixD} width={dims.sixW} height={dims.sixD} />
          {/* Penalty arcs */}
          <path
            d={`M ${cx - arcDx} ${arcTopY} A ${dims.arcR} ${dims.arcR} 0 0 0 ${cx + arcDx} ${arcTopY}`}
          />
          <path
            d={`M ${cx - arcDx} ${arcBottomY} A ${dims.arcR} ${dims.arcR} 0 0 1 ${cx + arcDx} ${arcBottomY}`}
          />
          {/* Corner arcs */}
          <path d={`M ${m + cornerR} ${m} A ${cornerR} ${cornerR} 0 0 0 ${m} ${m + cornerR}`} />
          <path d={`M ${W - m - cornerR} ${m} A ${cornerR} ${cornerR} 0 0 1 ${W - m} ${m + cornerR}`} />
          <path d={`M ${m + cornerR} ${H - m} A ${cornerR} ${cornerR} 0 0 1 ${m} ${H - m - cornerR}`} />
          <path d={`M ${W - m - cornerR} ${H - m} A ${cornerR} ${cornerR} 0 0 0 ${W - m} ${H - m - cornerR}`} />
        </g>
        {/* Spots */}
        <g fill="#ffffff">
          <circle cx={cx} cy={midY} r={4} />
          <circle cx={cx} cy={spotTop} r={4} />
          <circle cx={cx} cy={spotBottom} r={4} />
        </g>

        {/* Tactical lines */}
        {lineChains.map((chain, i) => (
          <polyline
            key={i}
            points={pointsToString(chain)}
            fill="none"
            stroke="#ffffff"
            strokeOpacity={0.55}
            strokeWidth={2.5}
            strokeDasharray="10 8"
            strokeLinecap="round"
          />
        ))}

        {/* Annotations (underlay = fading-out previous phase) */}
        {underlayAnnotations && underlayOpacity > 0 && (
          <g style={{ opacity: underlayOpacity }}>
            {underlayAnnotations.map((ann) => renderAnnotation(ann, `u-${ann.id}`, 1))}
          </g>
        )}
        <g style={{ opacity: annotationOpacity }}>
          {annotations.map((ann) => renderAnnotation(ann, ann.id, 1))}
        </g>
        {renderDraft()}

        {/* Ball */}
        <g
          transform={`translate(${(ball.x / 100) * W}, ${(ball.y / 100) * H})`}
          style={{ cursor: interactive ? 'grab' : 'default' }}
        >
          <circle r={13} fill="#ffffff" stroke="#0f172a" strokeWidth={2} />
          <circle r={4} fill="#0f172a" />
          <circle r={1.6} cx={-6} cy={-5} fill="#0f172a" />
          <circle r={1.6} cx={6} cy={-5} fill="#0f172a" />
          <circle r={1.6} cx={0} cy={8} fill="#0f172a" />
        </g>

        {/* Players */}
        {visiblePlayers.map((p) => {
          const pos = toVb(p);
          const fill = p.line === 'GK' ? '#f59e0b' : p.team === 'home' ? '#2563eb' : '#dc2626';
          return (
            <g
              key={p.id}
              transform={`translate(${pos.x}, ${pos.y})`}
              style={{ cursor: interactive ? 'grab' : 'default' }}
              onDoubleClick={() => interactive && onEditPlayer(p)}
            >
              <circle r={22} fill={fill} stroke="#ffffff" strokeWidth={2.5} />
              <text
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={21}
                fontWeight={700}
                fill="#ffffff"
                style={{ pointerEvents: 'none', userSelect: 'none' }}
              >
                {p.number}
              </text>
              {p.name ? (
                <text
                  y={36}
                  textAnchor="middle"
                  fontSize={13}
                  fontWeight={600}
                  fill="#ffffff"
                  stroke="#0f172a"
                  strokeWidth={3}
                  paintOrder="stroke"
                  style={{ pointerEvents: 'none', userSelect: 'none' }}
                >
                  {p.name}
                </text>
              ) : null}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
