import { ChevronLeft, ChevronRight, NotebookPen, Pause, Play, Plus, Repeat, Trash2 } from 'lucide-react';
import type { TacticalPhase } from '../types/tactics';

interface TimelineProps {
  phases: TacticalPhase[];
  current: number;
  onSelect: (index: number) => void;
  onAdd: () => void;
  onDelete: (index: number) => void;
  onMove: (index: number, direction: -1 | 1) => void;
  onRename: (index: number, name: string) => void;
  onNotes: (index: number, notes: string) => void;
  playing: boolean;
  onTogglePlay: () => void;
  loop: boolean;
  onToggleLoop: () => void;
  speed: number;
  onSpeed: (speed: number) => void;
  notesOpen: boolean;
  onToggleNotes: () => void;
}

const SPEEDS = [0.5, 1, 2];

export default function Timeline(p: TimelineProps) {
  const cur = p.phases[p.current];
  return (
    <div className="flex w-full flex-col gap-1.5 border-t border-slate-700/70 bg-slate-900/90 px-2 py-1.5">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={p.onTogglePlay}
          aria-label={p.playing ? 'Stop' : 'Play all phases'}
          title={p.playing ? 'Stop' : 'Play all phases'}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white shadow hover:bg-emerald-400"
        >
          {p.playing ? <Pause size={17} /> : <Play size={17} className="ml-0.5" />}
        </button>
        <button
          type="button"
          onClick={p.onToggleLoop}
          title="Repeat"
          aria-label="Repeat"
          aria-pressed={p.loop}
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${p.loop ? 'bg-emerald-500/20 text-emerald-300' : 'text-slate-400 hover:text-white'}`}
        >
          <Repeat size={16} />
        </button>
        <div className="flex shrink-0 overflow-hidden rounded-full border border-slate-700 max-sm:hidden" role="group" aria-label="Playback speed">
          {SPEEDS.map((s) => (
            <button key={s} type="button" onClick={() => p.onSpeed(s)} aria-pressed={p.speed === s} className={`px-2 py-1 text-[11px] font-semibold ${p.speed === s ? 'bg-slate-600 text-white' : 'text-slate-400 hover:text-white'}`}>
              {s}x
            </button>
          ))}
        </div>

        <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto py-0.5">
          {p.phases.map((phase, i) => {
            const active = i === p.current;
            return (
              <div key={phase.id} className={`flex shrink-0 items-center gap-0.5 rounded-full border px-2.5 py-1 ${active ? 'border-emerald-400 bg-emerald-500/20' : 'border-slate-700 bg-slate-800'}`}>
                <button type="button" onClick={() => p.onSelect(i)} title={phase.name} className={`max-w-32 truncate text-xs font-semibold ${active ? 'text-emerald-200' : 'text-slate-300'}`}>
                  <span className="mr-1 opacity-60">{i + 1}</span>
                  {phase.name}
                </button>
                {active && p.phases.length > 1 && (
                  <span className="ml-1 flex items-center">
                    <button type="button" onClick={() => p.onMove(i, -1)} disabled={i === 0} aria-label="Move phase earlier" className="rounded p-0.5 text-slate-400 hover:text-white disabled:opacity-25">
                      <ChevronLeft size={13} />
                    </button>
                    <button type="button" onClick={() => p.onMove(i, 1)} disabled={i === p.phases.length - 1} aria-label="Move phase later" className="rounded p-0.5 text-slate-400 hover:text-white disabled:opacity-25">
                      <ChevronRight size={13} />
                    </button>
                    <button type="button" onClick={() => p.onDelete(i)} aria-label="Delete phase" className="rounded p-0.5 text-slate-400 hover:text-red-300">
                      <Trash2 size={13} />
                    </button>
                  </span>
                )}
              </div>
            );
          })}
          <button
            type="button"
            onClick={p.onAdd}
            title="Add the next phase. It starts as a copy of this one: move the players to where they go next."
            className="flex shrink-0 items-center gap-1 rounded-full border border-dashed border-slate-500 px-2.5 py-1 text-xs font-semibold text-slate-300 hover:border-emerald-400 hover:text-emerald-300"
          >
            <Plus size={14} /> Next phase
          </button>
        </div>

        <button
          type="button"
          onClick={p.onToggleNotes}
          aria-expanded={p.notesOpen}
          title="Phase name and notes"
          className={`flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1.5 text-xs font-semibold ${p.notesOpen ? 'border-emerald-400 text-emerald-200' : 'border-slate-700 text-slate-300 hover:text-white'}`}
        >
          <NotebookPen size={14} /> <span className="max-sm:hidden">Notes</span>
        </button>
      </div>

      {p.notesOpen && cur && (
        <div className="flex items-start gap-2 pb-0.5">
          <input
            type="text"
            value={cur.name}
            onChange={(e) => p.onRename(p.current, e.target.value)}
            aria-label="Phase name"
            className="w-36 shrink-0 rounded-lg border border-slate-700 bg-slate-800 px-2 py-1.5 text-xs font-semibold text-white outline-none focus:border-emerald-400"
          />
          <textarea
            value={cur.notes}
            onChange={(e) => p.onNotes(p.current, e.target.value)}
            placeholder="What should the players do in this phase?"
            aria-label="Phase notes"
            rows={2}
            className="min-w-0 flex-1 resize-none rounded-lg border border-slate-700 bg-slate-800 px-2 py-1.5 text-xs text-slate-200 outline-none placeholder:text-slate-500 focus:border-emerald-400"
          />
        </div>
      )}
    </div>
  );
}
