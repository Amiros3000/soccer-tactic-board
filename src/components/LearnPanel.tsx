import { useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, ChevronDown, Circle, Eye, PencilLine, Target } from 'lucide-react';
import type { LensId } from '../types/tactics';
import { LESSON_GROUPS, LESSONS } from '../data/lessons';
import type { Lesson } from '../data/lessons';
import { challengeById } from '../data/challenges';
import type { Progress } from '../utils/progress';
import LensBar from './LensBar';

interface LearnPanelProps {
  progress: Progress;
  lesson: Lesson | null;
  step: number;
  onOpen: (id: string) => void;
  onClose: () => void;
  onStep: (step: number) => void;
  onNote: (id: string, note: string) => void;
  onFinish: (id: string) => void;
  onChallenge: (id: string) => void;
  lenses: LensId[];
  onToggleLens: (id: LensId) => void;
  offsideRule: boolean;
}

const primary = 'flex items-center justify-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-400 disabled:opacity-40';
const ghost = 'flex items-center justify-center gap-1.5 rounded-lg border border-slate-600 px-3 py-2 text-xs font-semibold text-slate-200 hover:border-slate-400 disabled:opacity-30';

export default function LearnPanel(p: LearnPanelProps) {
  const [precise, setPrecise] = useState(false);

  if (!p.lesson) {
    const done = LESSONS.filter((l) => p.progress.lessons[l.id]?.done).length;
    const next = LESSONS.find((l) => !p.progress.lessons[l.id]?.done);
    return (
      <div className="space-y-4 p-3">
        <div>
          <h2 className="text-sm font-bold text-white">Learn to read the game</h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-400">
            {LESSONS.length} short lessons. Each one shows a real situation on the pitch, step by step, and most end with a challenge. About three minutes each. If you play 7v7, do Foundations and then the 7v7 part.
          </p>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-700">
            <div className="h-full rounded-full bg-emerald-400 transition-all" style={{ width: `${(done / LESSONS.length) * 100}%` }} />
          </div>
          <p className="mt-1 text-[12px] text-slate-500">
            {done} of {LESSONS.length} done
          </p>
        </div>
        {next && (
          <button type="button" onClick={() => p.onOpen(next.id)} className={`${primary} w-full`}>
            {done === 0 ? 'Start with lesson 1' : `Continue: ${next.title}`} <ArrowRight size={14} />
          </button>
        )}
        {LESSON_GROUPS.map((g) => (
          <section key={g}>
            <h3 className="mb-1.5 text-[12px] font-bold uppercase tracking-wider text-slate-400">{g}</h3>
            <div className="space-y-1">
              {LESSONS.filter((l) => l.group === g).map((l) => {
                const isDone = p.progress.lessons[l.id]?.done;
                return (
                  <button key={l.id} type="button" onClick={() => p.onOpen(l.id)} className="flex w-full items-start gap-2 rounded-lg px-2 py-2 text-left hover:bg-slate-800">
                    {isDone ? <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-emerald-400" /> : <Circle size={16} className="mt-0.5 shrink-0 text-slate-600" />}
                    <span>
                      <span className="block text-xs font-semibold text-white">
                        {LESSONS.indexOf(l) + 1}. {l.title}
                        {l.tag && <span className="ml-1.5 inline-block whitespace-nowrap rounded-full bg-slate-700 px-1.5 align-middle text-[11px] font-semibold text-slate-300">{l.tag}</span>}
                      </span>
                      <span className="mt-0.5 line-clamp-2 block text-[12px] leading-relaxed text-slate-400">{l.simple}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    );
  }

  const l = p.lesson;
  const total = l.steps.length;
  const wrap = p.step >= total;
  const s = l.steps[Math.min(p.step, total - 1)];
  const note = p.progress.lessons[l.id]?.note ?? '';
  const idx = LESSONS.indexOf(l);
  const nextLesson = LESSONS[idx + 1];

  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-slate-700/70 p-3">
        <button type="button" onClick={p.onClose} className="mb-1.5 flex items-center gap-1 text-[12px] font-semibold text-slate-400 hover:text-white">
          <ArrowLeft size={13} /> All lessons
        </button>
        <h2 className="text-sm font-bold text-white">
          {idx + 1}. {l.title}
        </h2>
        <div className="mt-2 flex gap-1" aria-label={`Step ${Math.min(p.step + 1, total + 1)} of ${total + 1}`}>
          {Array.from({ length: total + 1 }, (_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => p.onStep(i)}
              aria-label={i < total ? `Step ${i + 1}` : 'Summary'}
              className={`h-1.5 flex-1 rounded-full ${i <= p.step ? 'bg-emerald-400' : 'bg-slate-700 hover:bg-slate-600'}`}
            />
          ))}
        </div>
      </div>

      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-3">
        {!wrap && p.step === 0 && (
          <div className="rounded-xl border border-sky-500/30 bg-sky-500/10 p-3">
            <p className="text-[12px] font-bold uppercase tracking-wider text-sky-300">The idea</p>
            <p className="mt-1 text-xs leading-relaxed text-slate-100">{l.simple}</p>
            <button type="button" onClick={() => setPrecise((v) => !v)} aria-expanded={precise} className="mt-2 flex items-center gap-1 text-[12px] font-semibold text-sky-300 hover:text-sky-200">
              Precise version <ChevronDown size={12} className={`transition-transform ${precise ? 'rotate-180' : ''}`} />
            </button>
            {precise && <p className="mt-1 text-xs leading-relaxed text-slate-300">{l.precise}</p>}
          </div>
        )}

        {!wrap && (
          <div>
            <p className="text-[12px] font-bold uppercase tracking-wider text-emerald-300">
              Step {p.step + 1} of {total}
            </p>
            <h3 className="mt-0.5 text-sm font-bold text-white">{s.title}</h3>
            <p className="mt-1.5 text-[13px] leading-relaxed text-slate-200">{s.text}</p>
            <p className="mt-3 text-[12px] leading-relaxed text-slate-500">You can drag the players to test the idea. The lenses update live.</p>
          </div>
        )}

        {wrap && (
          <>
            <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3">
              <p className="text-[12px] font-bold uppercase tracking-wider text-emerald-300">Take away</p>
              <p className="mt-1 text-[13px] leading-relaxed text-slate-100">{l.takeaway}</p>
              <p className="mt-2 text-[12px] font-bold uppercase tracking-wider text-slate-400">Precise version</p>
              <p className="mt-1 text-xs leading-relaxed text-slate-300">{l.precise}</p>
            </div>
            <div className="rounded-xl border border-slate-700 p-3">
              <p className="flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-wider text-amber-300">
                <PencilLine size={13} /> In your own words
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-200">{l.recall}</p>
              <textarea
                value={note}
                onChange={(e) => p.onNote(l.id, e.target.value)}
                rows={3}
                placeholder="Write your answer. Explaining it yourself is what makes it stick."
                aria-label="Your answer"
                className="mt-2 w-full resize-none rounded-lg border border-slate-700 bg-slate-800 px-2 py-1.5 text-xs text-slate-100 outline-none placeholder:text-slate-500 focus:border-emerald-400"
              />
            </div>
            <div className="rounded-xl border border-slate-700 p-3">
              <p className="flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-wider text-violet-300">
                <Eye size={13} /> In your next match
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-200">{l.watch}</p>
            </div>
            {l.challenges.map((id) => {
              const c = challengeById(id);
              if (!c) return null;
              return (
                <button key={id} type="button" onClick={() => p.onChallenge(id)} className={`${primary} w-full`}>
                  <Target size={14} /> Try it: {c.title}
                  {p.progress.challenges[id]?.done ? <CheckCircle2 size={14} /> : null}
                </button>
              );
            })}
            {nextLesson && (
              <button type="button" onClick={() => p.onOpen(nextLesson.id)} className={`${ghost} w-full`}>
                Next lesson: {nextLesson.title} <ArrowRight size={14} />
              </button>
            )}
          </>
        )}

        <div className="border-t border-slate-700/70 pt-3">
          <p className="mb-1.5 text-[12px] font-bold uppercase tracking-wider text-slate-500">Lenses</p>
          <LensBar active={p.lenses} onToggle={p.onToggleLens} offsideRule={p.offsideRule} />
        </div>
      </div>

      <div className="flex gap-2 border-t border-slate-700/70 p-3">
        <button type="button" onClick={() => p.onStep(p.step - 1)} disabled={p.step === 0} className={ghost}>
          <ArrowLeft size={14} /> Back
        </button>
        {!wrap ? (
          <button
            type="button"
            onClick={() => {
              if (p.step === total - 1) p.onFinish(l.id);
              p.onStep(p.step + 1);
            }}
            className={`${primary} flex-1`}
          >
            {p.step === total - 1 ? 'Finish' : 'Next'} <ArrowRight size={14} />
          </button>
        ) : (
          <button type="button" onClick={() => p.onStep(0)} className={`${ghost} flex-1`}>
            Watch again
          </button>
        )}
      </div>
    </div>
  );
}
