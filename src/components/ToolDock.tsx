import { ArrowRight, Eraser, MousePointer2, MoveRight, Redo2, SquareDashed, Trash2, Undo2, Waypoints } from 'lucide-react';
import type { ToolId } from '../types/tactics';
import { ANNOTATION_COLORS } from '../types/tactics';

interface ToolDockProps {
  tool: ToolId;
  onToolChange: (tool: ToolId) => void;
  color: string;
  onColorChange: (color: string) => void;
  onUndo: () => void;
  onRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onClearDrawings: () => void;
  hasDrawings: boolean;
}

const TOOLS: { id: ToolId; label: string; icon: typeof MousePointer2 }[] = [
  { id: 'select', label: 'Move players and ball', icon: MousePointer2 },
  { id: 'pass', label: 'Draw a pass (solid arrow)', icon: ArrowRight },
  { id: 'run', label: 'Draw a run without the ball (dashed arrow)', icon: MoveRight },
  { id: 'dribble', label: 'Draw a dribble (wavy arrow)', icon: Waypoints },
  { id: 'zone', label: 'Mark a zone (drag a rectangle)', icon: SquareDashed },
  { id: 'erase', label: 'Erase a drawing (tap it)', icon: Eraser },
];

const btn = 'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors';
const idle = 'text-slate-300 hover:bg-slate-700 hover:text-white disabled:opacity-30 disabled:hover:bg-transparent';

export default function ToolDock(p: ToolDockProps) {
  const drawing = p.tool !== 'select' && p.tool !== 'erase';
  return (
    <div className="flex shrink-0 items-center gap-1 overflow-x-auto border-slate-700/70 bg-slate-900/80 p-1.5 max-md:border-b md:flex-col md:overflow-y-auto md:border-r">
      {TOOLS.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          type="button"
          title={label}
          aria-label={label}
          aria-pressed={p.tool === id}
          onClick={() => p.onToolChange(id)}
          className={`${btn} ${p.tool === id ? 'bg-emerald-500 text-white shadow' : idle}`}
        >
          <Icon size={20} strokeWidth={2.2} />
        </button>
      ))}

      <div className="mx-1 h-6 w-px shrink-0 bg-slate-700 md:mx-0 md:my-1 md:h-px md:w-7" />

      <div className={`flex items-center gap-1.5 px-1 md:flex-col md:px-0 md:py-1 ${drawing ? '' : 'opacity-40'}`} role="group" aria-label="Drawing colour">
        {ANNOTATION_COLORS.map((c) => (
          <button
            key={c.value}
            type="button"
            title={c.label}
            aria-label={`Colour ${c.label}`}
            aria-pressed={p.color === c.value}
            onClick={() => p.onColorChange(c.value)}
            className={`h-5 w-5 shrink-0 rounded-full border-2 ${p.color === c.value ? 'scale-110 border-white' : 'border-slate-500'}`}
            style={{ backgroundColor: c.value }}
          />
        ))}
      </div>

      <div className="mx-1 h-6 w-px shrink-0 bg-slate-700 md:mx-0 md:my-1 md:h-px md:w-7" />

      <button type="button" title="Undo" aria-label="Undo" onClick={p.onUndo} disabled={!p.canUndo} className={`${btn} ${idle}`}>
        <Undo2 size={20} strokeWidth={2.2} />
      </button>
      <button type="button" title="Redo" aria-label="Redo" onClick={p.onRedo} disabled={!p.canRedo} className={`${btn} ${idle}`}>
        <Redo2 size={20} strokeWidth={2.2} />
      </button>
      <button
        type="button"
        title="Clear all drawings in this phase"
        aria-label="Clear all drawings in this phase"
        onClick={p.onClearDrawings}
        disabled={!p.hasDrawings}
        className={`${btn} text-slate-300 hover:bg-red-900/60 hover:text-red-300 disabled:opacity-30 disabled:hover:bg-transparent`}
      >
        <Trash2 size={20} strokeWidth={2.2} />
      </button>
    </div>
  );
}
