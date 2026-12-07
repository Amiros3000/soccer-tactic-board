import { useState } from 'react';
import { AlertTriangle, CheckCircle2, ChevronDown, Eye, EyeOff, HelpCircle, Info, X, XCircle } from 'lucide-react';
import type { LensId, PitchFormat, PlayerLine, PlayerToken, TeamId } from '../types/tactics';
import type { Analysis, Control } from '../analysis/engine';
import { label } from '../analysis/engine';
import type { Insight } from '../analysis/insights';
import { formationNames, formationsFor } from '../data/formations';
import LensBar from './LensBar';

/** "Quiz me": the lanes are hidden, the user picks a pass, the engine answers. */
export interface Quiz {
  done: boolean;
  tone: 'good' | 'ok' | 'bad';
  text: string;
}

interface BoardPanelProps {
  analysis: Analysis;
  control: Control;
  insights: Insight[];
  activeInsight: string | null;
  onInsight: (insight: Insight) => void;
  lenses: LensId[];
  onToggleLens: (id: LensId) => void;
  selected: PlayerToken | null;
  onEditPlayer: (patch: Partial<PlayerToken>) => void;
  onDeselect: () => void;
  format: PitchFormat;
  onFormat: (f: PitchFormat) => void;
  homeFormation: string;
  awayFormation: string;
  onFormation: (team: TeamId, name: string) => void;
  showAway: boolean;
  onToggleAway: () => void;
  offside: boolean;
  onToggleOffside: () => void;
  quiz: Quiz | null;
  canQuiz: boolean;
  onStartQuiz: () => void;
  onEndQuiz: () => void;
}

const TONE = {
  warn: { icon: AlertTriangle, cls: 'border-amber-500/40 bg-amber-500/10', ic: 'text-amber-400' },
  good: { icon: CheckCircle2, cls: 'border-emerald-500/40 bg-emerald-500/10', ic: 'text-emerald-400' },
  info: { icon: Info, cls: 'border-slate-600 bg-slate-800/60', ic: 'text-sky-400' },
} as const;

const input = 'rounded-lg border border-slate-700 bg-slate-800 px-2 py-1.5 text-xs font-semibold text-white outline-none focus:border-emerald-400';
const h3 = 'mb-2 text-[12px] font-bold uppercase tracking-wider text-slate-400';

export default function BoardPanel(p: BoardPanelProps) {
  const [setupOpen, setSetupOpen] = useState(false);
  const a = p.analysis;
  const open = a.lanes.filter((l) => l.status === 'open').length;
  const stats: [string, string][] = [
    ['On the ball', a.carrier ? label(a.carrier) : 'Nobody'],
    ['Open passes', a.carrier ? `${open} of ${a.lanes.length}` : '-'],
    ['Blue shape', a.shape.home.outfield.length ? `${Math.round(a.shape.home.width)} m wide, ${Math.round(a.shape.home.depth)} m deep` : '-'],
    ['Near the ball', `${a.around.home.length} Blue v ${a.around.away.length} Red`],
    ['Space', `Blue ${p.control.share.home}% · Red ${p.control.share.away}%`],
  ];
  const note = (name: string) => formationsFor(p.format)[name]?.note;

  return (
    <div className="flex flex-col gap-5 p-3.5">
      {p.selected && (
        <section className="rounded-xl border border-slate-600 bg-slate-800/70 p-3">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-xs font-bold text-white">
              {label(p.selected)} {p.selected.role ? <span className="font-normal text-slate-400">· {p.selected.role}</span> : null}
            </h3>
            <button type="button" onClick={p.onDeselect} aria-label="Close player editor" className="rounded p-0.5 text-slate-400 hover:text-white">
              <X size={15} />
            </button>
          </div>
          <div className="flex gap-2">
            <input
              type="number"
              min={1}
              max={99}
              value={p.selected.number}
              onChange={(e) => p.onEditPlayer({ number: Math.min(99, Math.max(1, parseInt(e.target.value, 10) || 1)) })}
              aria-label="Shirt number"
              className={`${input} w-14`}
            />
            <input
              type="text"
              value={p.selected.name ?? ''}
              onChange={(e) => p.onEditPlayer({ name: e.target.value || undefined })}
              placeholder="Name"
              aria-label="Player name"
              maxLength={14}
              className={`${input} min-w-0 flex-1`}
            />
            <select value={p.selected.line} onChange={(e) => p.onEditPlayer({ line: e.target.value as PlayerLine })} aria-label="Line" className={input}>
              {(['GK', 'DEF', 'MID', 'ATT'] as PlayerLine[]).map((l) => (
                <option key={l}>{l}</option>
              ))}
            </select>
          </div>
        </section>
      )}

      <section className={p.quiz ? 'rounded-xl border border-emerald-400/40 bg-slate-800/70 p-3' : 'order-2'}>
        {!p.quiz && (
          <>
            <button
              type="button"
              onClick={p.onStartQuiz}
              className={`flex w-full items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-bold ${p.canQuiz ? 'border-emerald-400/60 text-emerald-200 hover:bg-emerald-500/15' : 'border-slate-700 text-slate-500'}`}
            >
              <HelpCircle size={14} /> Quiz me on this position
            </button>
            <p className="mt-1.5 text-[12px] leading-relaxed text-slate-400">
              {p.canQuiz ? 'The pass lanes hide. You pick the pass, then the board shows what it would play.' : 'Works when a Blue player has the ball and at least two teammates to pass to.'}
            </p>
          </>
        )}
        {p.quiz && !p.quiz.done && (
          <>
            <p className="text-xs font-bold text-white">{a.carrier ? label(a.carrier) : 'Blue'} has the ball. Where should the pass go?</p>
            <p className="mt-1 text-[12px] leading-relaxed text-slate-300">Tap a Blue teammate on the pitch. The coach's read is hidden until you answer.</p>
            <button type="button" onClick={p.onEndQuiz} className="mt-2 text-[12px] font-semibold text-slate-400 underline hover:text-white">
              Cancel
            </button>
          </>
        )}
        {p.quiz?.done && (
          <div role="status">
            <p className="flex items-start gap-2 text-xs leading-relaxed text-slate-100">
              {p.quiz.tone === 'bad' ? (
                <XCircle size={15} className="mt-0.5 shrink-0 text-red-400" />
              ) : (
                <CheckCircle2 size={15} className={`mt-0.5 shrink-0 ${p.quiz.tone === 'good' ? 'text-emerald-400' : 'text-amber-400'}`} />
              )}
              <span>{p.quiz.text}</span>
            </p>
            <p className="mt-2 text-[12px] leading-relaxed text-slate-400">
              This is a simple model. It knows distance, lanes and space. It does not know speed, weak feet or who is tired. If you disagree, ask yourself why.
            </p>
            <button type="button" onClick={p.onEndQuiz} className="mt-2 rounded-lg border border-slate-600 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-slate-400">
              Done
            </button>
          </div>
        )}
      </section>

      <section className="order-3">
        <h3 className={h3}>What to show on the pitch</h3>
        <LensBar active={p.lenses} onToggle={p.onToggleLens} offsideRule={p.offside} />
      </section>

      {!(p.quiz && !p.quiz.done) && (
      <section className="order-1">
        <h3 className={h3}>Coach's read of Blue</h3>
        <div className="space-y-2">
          {p.insights.length === 0 && <p className="text-xs text-slate-400">Nothing unusual. Move a player or the ball and this updates live.</p>}
          {p.insights.map((ins) => {
            const t = TONE[ins.tone];
            const Icon = t.icon;
            const active = p.activeInsight === ins.id;
            return (
              <button
                key={ins.id}
                type="button"
                onClick={() => p.onInsight(ins)}
                aria-pressed={active}
                className={`block w-full rounded-xl border p-2.5 text-left transition-colors ${t.cls} ${active ? 'ring-2 ring-yellow-300/70' : 'hover:brightness-125'}`}
              >
                <span className="flex items-start gap-2">
                  <Icon size={15} className={`mt-0.5 shrink-0 ${t.ic}`} />
                  <span>
                    <span className="block text-xs font-bold text-white">{ins.title}</span>
                    <span className="mt-0.5 block text-xs leading-relaxed text-slate-300">{ins.text}</span>
                  </span>
                </span>
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-[12px] text-slate-500">Tap a remark to see it on the pitch.</p>
      </section>
      )}

      <section className="order-4">
        <h3 className={h3}>Numbers</h3>
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
          {stats.map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="text-slate-400">{k}</dt>
              <dd className="text-right font-semibold text-slate-100">{v}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="order-5 rounded-xl border border-slate-700">
        <button type="button" onClick={() => setSetupOpen((v) => !v)} aria-expanded={setupOpen} className="flex w-full items-center justify-between px-3 py-2 text-xs font-bold text-slate-200">
          <span>
            Teams and rules{' '}
            <span className="font-normal text-slate-400">
              · {p.format} · {p.homeFormation}
              {p.showAway ? ` v ${p.awayFormation}` : ''}
              {p.offside ? '' : ' · no offside'}
            </span>
          </span>
          <ChevronDown size={15} className={`transition-transform ${setupOpen ? 'rotate-180' : ''}`} />
        </button>
        {setupOpen && (
          <div className="space-y-3 border-t border-slate-700 p-3">
            <div className="flex overflow-hidden rounded-lg border border-slate-700" role="group" aria-label="Pitch format">
              {(['11v11', '7v7'] as PitchFormat[]).map((f) => (
                <button key={f} type="button" onClick={() => p.onFormat(f)} aria-pressed={p.format === f} className={`flex-1 py-1.5 text-xs font-bold ${p.format === f ? 'bg-emerald-500 text-white' : 'bg-slate-800 text-slate-300'}`}>
                  {f}
                </button>
              ))}
            </div>
            <div className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-300">
              <span>
                Offside rule
                <span className="block font-normal text-slate-500">{p.offside ? 'The coach checks offside.' : 'The coach watches for goal-hangers instead.'}</span>
              </span>
              <span className="flex shrink-0 overflow-hidden rounded-lg border border-slate-700" role="group" aria-label="Offside rule">
                {[true, false].map((v) => (
                  <button key={String(v)} type="button" onClick={() => p.offside !== v && p.onToggleOffside()} aria-pressed={p.offside === v} className={`px-3 py-1.5 text-xs font-bold ${p.offside === v ? 'bg-emerald-500 text-white' : 'bg-slate-800 text-slate-300'}`}>
                    {v ? 'On' : 'Off'}
                  </button>
                ))}
              </span>
            </div>
            <label className="block text-xs font-semibold text-slate-300">
              <span className="mb-1 flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-full bg-blue-500" /> Blue (your team)
              </span>
              <select value={p.homeFormation} onChange={(e) => p.onFormation('home', e.target.value)} className={`${input} w-full`}>
                {formationNames(p.format).map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
              {note(p.homeFormation) && <span className="mt-1 block font-normal leading-relaxed text-slate-400">{note(p.homeFormation)}</span>}
            </label>
            <div className="text-xs font-semibold text-slate-300">
              <span className="mb-1 flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <span className="inline-block h-2.5 w-2.5 rounded-full bg-red-500" /> Red (opponent)
                </span>
                <button type="button" onClick={p.onToggleAway} aria-pressed={p.showAway} className="flex items-center gap-1 rounded px-1.5 py-0.5 text-slate-400 hover:text-white">
                  {p.showAway ? <Eye size={13} /> : <EyeOff size={13} />} {p.showAway ? 'Shown' : 'Hidden'}
                </button>
              </span>
              {p.showAway && (
                <>
                  <select value={p.awayFormation} onChange={(e) => p.onFormation('away', e.target.value)} aria-label="Red formation" className={`${input} w-full`}>
                    {formationNames(p.format).map((n) => (
                      <option key={n}>{n}</option>
                    ))}
                  </select>
                  {note(p.awayFormation) && <span className="mt-1 block font-normal leading-relaxed text-slate-400">{note(p.awayFormation)}</span>}
                </>
              )}
            </div>
            <p className="text-[12px] leading-relaxed text-slate-500">Choosing a formation resets that team's positions in this phase.</p>
          </div>
        )}
      </section>
    </div>
  );
}
