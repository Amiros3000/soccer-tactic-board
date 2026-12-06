import { useState } from 'react';
import { Activity, Flag, Grid3x3, Hexagon, Info, Layers } from 'lucide-react';
import type { LensId } from '../types/tactics';
import { LENSES } from '../data/lenses';

const ICONS: Record<LensId, typeof Activity> = { lanes: Activity, control: Layers, shape: Hexagon, zones: Grid3x3, offside: Flag };

interface LensBarProps {
  active: LensId[];
  onToggle: (id: LensId) => void;
  /** Hide the offside lens when the game is played without offside. */
  offsideRule?: boolean;
}

/** Toggle chips for the analysis overlays, with a "how to read this" line for each. */
export default function LensBar({ active, onToggle, offsideRule = true }: LensBarProps) {
  const all = LENSES.filter((l) => offsideRule || l.id !== 'offside');
  const [help, setHelp] = useState(false);
  const shown = all.filter((l) => active.includes(l.id));
  return (
    <div>
      <div className="flex flex-wrap items-center gap-1.5">
        {all.map((l) => {
          const Icon = ICONS[l.id];
          const on = active.includes(l.id);
          return (
            <button
              key={l.id}
              type="button"
              onClick={() => onToggle(l.id)}
              aria-pressed={on}
              title={l.simple}
              className={`flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold transition-colors ${
                on ? 'border-emerald-400 bg-emerald-500/20 text-emerald-100' : 'border-slate-600 bg-slate-800 text-slate-300 hover:text-white'
              }`}
            >
              <Icon size={13} /> {l.label}
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setHelp((v) => !v)}
          aria-pressed={help}
          aria-label="How to read the lenses"
          title="How to read the lenses"
          className={`rounded-full p-1 ${help ? 'text-emerald-300' : 'text-slate-400 hover:text-white'}`}
        >
          <Info size={16} />
        </button>
      </div>
      {help && (
        <div className="mt-2 space-y-2 rounded-lg bg-slate-800/70 p-2.5 text-xs leading-relaxed text-slate-300">
          {(shown.length ? shown : all).map((l) => (
            <p key={l.id}>
              <span className="font-bold text-white">{l.label}.</span> {l.simple} <span className="text-slate-400">Precise term: {l.precise}</span>
            </p>
          ))}
          {!shown.length && <p className="text-slate-400">Lenses are overlays that show what a coach sees. Turn one on to try it.</p>}
        </div>
      )}
    </div>
  );
}
