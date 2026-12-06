import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  Pause,
  Play,
  Plus,
  Repeat,
  Trash2,
} from 'lucide-react';
import type { TacticalPhase } from '../types/tactics';

interface PhaseTimelineProps {
  phases: TacticalPhase[];
  currentPhaseIndex: number;
  onSelectPhase: (index: number) => void;
  onAddPhase: () => void;
  onDuplicatePhase: () => void;
  onDeletePhase: (index: number) => void;
  onMovePhase: (index: number, direction: -1 | 1) => void;
  onRenamePhase: (index: number, name: string) => void;
  onNotesChange: (index: number, notes: string) => void;
  playing: boolean;
  onTogglePlay: () => void;
  loop: boolean;
  onToggleLoop: () => void;
  speed: number;
  onSpeedChange: (speed: number) => void;
  notesOpen: boolean;
  onToggleNotes: () => void;
}

const SPEEDS = [0.75, 1, 1.5];

export default function PhaseTimeline({
  phases,
  currentPhaseIndex,
  onSelectPhase,
  onAddPhase,
  onDuplicatePhase,
  onDeletePhase,
  onMovePhase,
  onRenamePhase,
  onNotesChange,
  playing,
  onTogglePlay,
  loop,
  onToggleLoop,
  speed,
  onSpeedChange,
  notesOpen,
  onToggleNotes,
}: PhaseTimelineProps) {
  const current = phases[currentPhaseIndex];

  return (
    <div className="flex w-full flex-col gap-1.5 rounded-2xl border border-slate-700 bg-slate-900/95 px-3 py-2 shadow-xl">
      <div className="flex items-center gap-2">
        {/* Playback controls */}
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={playing ? 'Pause playback' : 'Play phases'}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-500 text-white shadow transition-colors hover:bg-emerald-400"
          >
            {playing ? <Pause size={18} /> : <Play size={18} className="ml-0.5" />}
          </button>
          <button
            type="button"
            onClick={onToggleLoop}
            title="Loop playback"
            aria-label="Toggle loop"
            aria-pressed={loop}
            className={`flex h-9 w-9 items-center justify-center rounded-full transition-colors ${
              loop ? 'bg-emerald-500/20 text-emerald-300' : 'text-slate-400 hover:bg-slate-700 hover:text-white'
            }`}
          >
            <Repeat size={17} />
          </button>
          <div className="flex items-center overflow-hidden rounded-full border border-slate-700" role="group" aria-label="Playback speed">
            {SPEEDS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => onSpeedChange(s)}
                aria-pressed={speed === s}
                className={`px-2 py-1.5 text-xs font-semibold ${
                  speed === s ? 'bg-slate-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                {s}x
              </button>
            ))}
          </div>
        </div>

        <div className="h-6 w-px shrink-0 bg-slate-700" />

        {/* Phase pills */}
        <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto">
          {phases.map((phase, i) => {
            const active = i === currentPhaseIndex;
            return (
              <div
                key={phase.id}
                className={`group flex shrink-0 items-center gap-1 rounded-full border px-2 py-1 ${
                  active ? 'border-emerald-400 bg-emerald-500/20' : 'border-slate-700 bg-slate-800'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectPhase(i)}
                  className={`max-w-28 truncate text-xs font-semibold ${
                    active ? 'text-emerald-200' : 'text-slate-300'
                  }`}
                  title={phase.name}
                >
                  {phase.name}
                </button>
                {active && (
                  <span className="flex items-center">
                    <button
                      type="button"
                      onClick={() => onMovePhase(i, -1)}
                      disabled={i === 0}
                      aria-label="Move phase earlier"
                      className="rounded p-0.5 text-slate-400 hover:text-white disabled:opacity-25"
                    >
                      <ChevronLeft size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onMovePhase(i, 1)}
                      disabled={i === phases.length - 1}
                      aria-label="Move phase later"
                      className="rounded p-0.5 text-slate-400 hover:text-white disabled:opacity-25"
                    >
                      <ChevronRight size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeletePhase(i)}
                      disabled={phases.length <= 1}
                      aria-label="Delete phase"
                      className="rounded p-0.5 text-slate-400 hover:text-red-300 disabled:opacity-25"
                    >
                      <Trash2 size={13} />
                    </button>
                  </span>
                )}
              </div>
            );
          })}
          <button
            type="button"
            onClick={onAddPhase}
            title="Add phase"
            aria-label="Add phase"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-dashed border-slate-600 text-slate-300 hover:border-emerald-400 hover:text-emerald-300"
          >
            <Plus size={16} />
          </button>
          <button
            type="button"
            onClick={onDuplicatePhase}
            title="Duplicate current phase"
            className="flex shrink-0 items-center gap-1 rounded-full border border-slate-700 bg-slate-800 px-2 py-1 text-xs font-semibold text-slate-300 hover:text-white"
          >
            <Copy size={13} /> Duplicate
          </button>
        </div>

        <button
          type="button"
          onClick={onToggleNotes}
          aria-expanded={notesOpen}
          className="flex shrink-0 items-center gap-1 rounded-full border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-semibold text-slate-300 hover:text-white"
        >
          Notes
          <ChevronDown size={14} className={`transition-transform ${notesOpen ? 'rotate-180' : ''}`} />
        </button>
      </div>

      {notesOpen && current && (
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={current.name}
            onChange={(e) => onRenamePhase(currentPhaseIndex, e.target.value)}
            aria-label="Phase name"
            className="w-40 shrink-0 rounded-lg border border-slate-700 bg-slate-800 px-2 py-1.5 text-xs font-semibold text-white outline-none focus:border-emerald-400"
          />
          <textarea
            value={current.notes}
            onChange={(e) => onNotesChange(currentPhaseIndex, e.target.value)}
            placeholder="Phase coaching notes — what should players do here?"
            aria-label="Phase coaching notes"
            rows={1}
            className="min-w-0 flex-1 resize-none rounded-lg border border-slate-700 bg-slate-800 px-2 py-1.5 text-xs text-slate-200 outline-none placeholder:text-slate-500 focus:border-emerald-400"
          />
        </div>
      )}
    </div>
  );
}
