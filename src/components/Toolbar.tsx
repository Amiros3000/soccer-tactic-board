import {
  ArrowRight,
  MousePointer2,
  MoveRight,
  RotateCcw,
  SlidersHorizontal,
  SquareDashed,
  Trash2,
  Waypoints,
} from 'lucide-react';
import type { ToolId } from '../types/tactics';
import { ANNOTATION_COLORS } from '../types/tactics';

interface ToolbarProps {
  tool: ToolId;
  onToolChange: (tool: ToolId) => void;
  color: string;
  onColorChange: (color: string) => void;
  showTacticalLines: boolean;
  onToggleTacticalLines: () => void;
  onUndo: () => void;
  onClearDrawings: () => void;
  canUndo: boolean;
}

const TOOLS: { id: ToolId; label: string; icon: typeof MousePointer2; hint: string }[] = [
  { id: 'select', label: 'Select / Move', icon: MousePointer2, hint: 'Drag players & ball' },
  { id: 'pass', label: 'Pass Arrow', icon: ArrowRight, hint: 'Solid arrow' },
  { id: 'run', label: 'Off-Ball Run', icon: MoveRight, hint: 'Dashed arrow' },
  { id: 'dribble', label: 'Dribble', icon: Waypoints, hint: 'Wavy path' },
  { id: 'zone', label: 'Zone / Press', icon: SquareDashed, hint: 'Drag a rectangle' },
];

export default function Toolbar({
  tool,
  onToolChange,
  color,
  onColorChange,
  showTacticalLines,
  onToggleTacticalLines,
  onUndo,
  onClearDrawings,
  canUndo,
}: ToolbarProps) {
  return (
    <div className="pointer-events-auto flex flex-col items-center gap-1 rounded-2xl border border-slate-700 bg-slate-900/90 p-2 shadow-xl backdrop-blur">
      {TOOLS.map(({ id, label, icon: Icon, hint }) => (
        <button
          key={id}
          type="button"
          title={`${label} — ${hint}`}
          aria-label={label}
          aria-pressed={tool === id}
          onClick={() => onToolChange(id)}
          className={`flex h-11 w-11 items-center justify-center rounded-xl transition-colors ${
            tool === id
              ? 'bg-emerald-500 text-white shadow'
              : 'text-slate-300 hover:bg-slate-700 hover:text-white'
          }`}
        >
          <Icon size={22} strokeWidth={2.2} />
        </button>
      ))}

      <div className="my-1 h-px w-8 bg-slate-700" />

      {/* Color picker */}
      <div className="flex flex-col items-center gap-1.5 py-1" role="group" aria-label="Annotation color">
        {ANNOTATION_COLORS.map((c) => (
          <button
            key={c.value}
            type="button"
            title={c.label}
            aria-label={`Color ${c.label}`}
            aria-pressed={color === c.value}
            onClick={() => onColorChange(c.value)}
            className={`h-6 w-6 rounded-full border-2 transition-transform ${
              color === c.value ? 'scale-110 border-white' : 'border-slate-500 hover:scale-105'
            }`}
            style={{ backgroundColor: c.value }}
          />
        ))}
      </div>

      <div className="my-1 h-px w-8 bg-slate-700" />

      {/* Tactical lines toggle */}
      <button
        type="button"
        title="Tactical Lines — connect same-line players"
        aria-label="Toggle tactical lines"
        aria-pressed={showTacticalLines}
        onClick={onToggleTacticalLines}
        className={`flex h-11 w-11 items-center justify-center rounded-xl transition-colors ${
          showTacticalLines
            ? 'bg-emerald-500 text-white shadow'
            : 'text-slate-300 hover:bg-slate-700 hover:text-white'
        }`}
      >
        <SlidersHorizontal size={22} strokeWidth={2.2} />
      </button>

      <button
        type="button"
        title="Undo last drawing"
        aria-label="Undo last drawing"
        onClick={onUndo}
        disabled={!canUndo}
        className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-300 transition-colors hover:bg-slate-700 hover:text-white disabled:opacity-30"
      >
        <RotateCcw size={22} strokeWidth={2.2} />
      </button>

      <button
        type="button"
        title="Clear drawings on this phase"
        aria-label="Clear drawings on this phase"
        onClick={onClearDrawings}
        disabled={!canUndo}
        className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-300 transition-colors hover:bg-red-900/60 hover:text-red-300 disabled:opacity-30"
      >
        <Trash2 size={22} strokeWidth={2.2} />
      </button>
    </div>
  );
}
