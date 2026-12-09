import { useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, CheckCircle2, Circle, Lightbulb, Lock, RotateCcw, Star, Timer, XCircle } from 'lucide-react';
import { CHALLENGES } from '../data/challenges';
import type { Challenge } from '../data/challenges';
import { lessonById } from '../data/lessons';
import { PACK, isChallengeFree } from '../data/access';
import type { Progress } from '../utils/progress';

export interface Feedback {
  tone: 'good' | 'ok' | 'bad';
  text: string;
}

interface TrainPanelProps {
  progress: Progress;
  challenge: Challenge | null;
  solved: boolean;
  attempts: number;
  feedback: Feedback | null;
  /** For "move" challenges: which goals are met right now. */
  goals: boolean[];
  onOpen: (id: string) => void;
  onClose: () => void;
  onReset: () => void;
  onShowAnswer: () => void;
  onLesson: (id: string) => void;
  timed: boolean;
  onToggleTimed: () => void;
  /** Timestamp when the clock runs out, or null when no clock is running. */
  deadline: number | null;
  timeLimit: number;
  /** The Coach Pack is open on this device. */
  unlocked: boolean;
  /** Set while the level check runs: one look per situation, no hints. */
  test: { index: number; total: number } | null;
  onTestNext: () => void;
}

const KIND: Record<Challenge['kind'], string> = { pass: 'Choose the pass', pick: 'Spot the player', move: 'Fix the position' };
const primary = 'flex items-center justify-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-400';
const ghost = 'flex items-center justify-center gap-1.5 rounded-lg border border-slate-600 px-3 py-2 text-xs font-semibold text-slate-200 hover:border-slate-400';

export default function TrainPanel(p: TrainPanelProps) {
  const [hintFor, setHintFor] = useState<string | null>(null);
  const locked = (c: Challenge) => !p.unlocked && !isChallengeFree(c);

  if (!p.challenge) {
    const done = CHALLENGES.filter((c) => p.progress.challenges[c.id]?.done).length;
    const next = CHALLENGES.find((c) => !p.progress.challenges[c.id]?.done && !locked(c));
    const freeCount = CHALLENGES.filter((c) => !locked(c)).length;
    return (
      <div className="space-y-4 p-3">
        <div>
          <h2 className="text-sm font-bold text-white">Train your eye</h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-400">
            Short situations with one decision each. You answer first, then the board shows you why. A star means you got it on the first try.
            {freeCount < CHALLENGES.length ? ` ${freeCount} are free, the rest are in the ${PACK.name}.` : ''}
          </p>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-700">
            <div className="h-full rounded-full bg-emerald-400 transition-all" style={{ width: `${(done / CHALLENGES.length) * 100}%` }} />
          </div>
          <p className="mt-1 text-[12px] text-slate-500">
            {done} of {CHALLENGES.length} solved
          </p>
        </div>
        <button
          type="button"
          onClick={p.onToggleTimed}
          aria-pressed={p.timed}
          className={`flex w-full items-start gap-2 rounded-xl border p-2.5 text-left ${p.timed ? 'border-amber-400/60 bg-amber-500/10' : 'border-slate-700 hover:border-slate-500'}`}
        >
          <Timer size={16} className={`mt-0.5 shrink-0 ${p.timed ? 'text-amber-300' : 'text-slate-400'}`} />
          <span>
            <span className="block text-xs font-bold text-white">Match speed: {p.timed ? 'on' : 'off'}</span>
            <span className="block text-[12px] leading-relaxed text-slate-400">
              {p.timeLimit} seconds for pass and spot challenges. In a match you have even less. Turn it on once the untimed version feels easy.
            </span>
          </span>
        </button>
        {next && (
          <button type="button" onClick={() => p.onOpen(next.id)} className={`${primary} w-full`}>
            {done === 0 ? 'Start the first challenge' : `Next: ${next.title}`} <ArrowRight size={14} />
          </button>
        )}
        <div className="space-y-1">
          {CHALLENGES.map((c) => {
            const pr = p.progress.challenges[c.id];
            return (
              <button key={c.id} type="button" onClick={() => p.onOpen(c.id)} className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left hover:bg-slate-800">
                {pr?.done ? (
                  <CheckCircle2 size={16} className="shrink-0 text-emerald-400" />
                ) : locked(c) ? (
                  <Lock size={16} className="shrink-0 text-amber-300/80" aria-label={`In the ${PACK.name}`} />
                ) : (
                  <Circle size={16} className="shrink-0 text-slate-600" />
                )}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs font-semibold text-white">{c.title}</span>
                  <span className="block text-[12px] text-slate-400">
                    {KIND[c.kind]} · {'●'.repeat(c.level)}
                    <span className="text-slate-600">{'●'.repeat(3 - c.level)}</span>
                  </span>
                </span>
                {pr?.firstTry && <Star size={14} className="shrink-0 fill-amber-300 text-amber-300" />}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  const c = p.challenge;
  const idx = CHALLENGES.indexOf(c);
  const next = CHALLENGES[idx + 1];
  const lesson = lessonById(c.lesson);
  const showHint = hintFor === c.id;
  const fb = p.feedback;
  const fbStyle = fb ? { good: 'border-emerald-500/50 bg-emerald-500/10', ok: 'border-amber-500/50 bg-amber-500/10', bad: 'border-red-500/50 bg-red-500/10' }[fb.tone] : '';

  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-slate-700/70 p-3">
        <button type="button" onClick={p.onClose} className="mb-1.5 flex items-center gap-1 text-[12px] font-semibold text-slate-400 hover:text-white">
          <ArrowLeft size={13} /> {p.test ? 'Leave the level check' : 'All challenges'}
        </button>
        <p className="text-[12px] font-bold uppercase tracking-wider text-emerald-300">
          {p.test ? `Level check · ${p.test.index + 1} of ${p.test.total}` : `${idx + 1} of ${CHALLENGES.length}`} · {KIND[c.kind]}
        </p>
        <h2 className="mt-0.5 text-sm font-bold text-white">{c.title}</h2>
        {p.deadline && !p.solved && (
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-700" role="timer" aria-label={`${p.timeLimit} seconds to answer`}>
            <div key={p.deadline} className="countdown h-full rounded-full bg-amber-400" style={{ animationDuration: `${p.timeLimit}s` }} />
          </div>
        )}
      </div>

      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-3">
        <p className="text-[13px] font-medium leading-relaxed text-slate-100">{c.prompt}</p>
        {p.test && !p.solved && <p className="text-[12px] text-slate-500">{c.kind === 'move' ? 'No hints here. If you do not see it, say so.' : 'You get one look, like in a match.'}</p>}

        {c.kind === 'move' && (
          <ul className="space-y-1.5">
            {c.goals.map((g, i) => (
              <li key={g.label} className={`flex items-start gap-2 text-xs ${p.goals[i] ? 'text-emerald-300' : 'text-slate-300'}`}>
                {p.goals[i] ? <CheckCircle2 size={15} className="mt-px shrink-0" /> : <Circle size={15} className="mt-px shrink-0 text-slate-500" />}
                {g.label}
              </li>
            ))}
          </ul>
        )}
        {c.kind === 'move' && !p.solved && <p className="text-[12px] text-slate-500">The players with a yellow ring can be dragged.</p>}

        {fb && (
          <div className={`rounded-xl border p-3 ${fbStyle}`} role="status">
            <p className="flex items-start gap-2 text-xs leading-relaxed text-slate-100">
              {fb.tone === 'bad' ? <XCircle size={15} className="mt-0.5 shrink-0 text-red-400" /> : <CheckCircle2 size={15} className={`mt-0.5 shrink-0 ${fb.tone === 'good' ? 'text-emerald-400' : 'text-amber-400'}`} />}
              <span>{fb.text}</span>
            </p>
          </div>
        )}

        {p.solved && (
          <div className="rounded-xl border border-slate-700 p-3">
            <p className="text-[12px] font-bold uppercase tracking-wider text-sky-300">Why</p>
            <p className="mt-1 text-xs leading-relaxed text-slate-200">{c.explain}</p>
          </div>
        )}

        {!p.solved && showHint && !p.test && (
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs leading-relaxed text-amber-100">{c.hint}</div>
        )}

        {!p.solved && p.test && (
          <button type="button" onClick={p.onShowAnswer} className={ghost}>
            I do not know
          </button>
        )}

        {!p.solved && !p.test && (
          <div className="flex flex-wrap gap-2">
            {!showHint && (
              <button type="button" onClick={() => setHintFor(c.id)} className={ghost}>
                <Lightbulb size={14} /> Hint
              </button>
            )}
            {(p.attempts > 0 || showHint) && (
              <button type="button" onClick={p.onShowAnswer} className={ghost}>
                Show me the answer
              </button>
            )}
          </div>
        )}
      </div>

      {p.test && p.solved && (
        <div className="border-t border-slate-700/70 p-3">
          <button type="button" onClick={p.onTestNext} className={`${primary} w-full`}>
            {p.test.index + 1 < p.test.total ? 'Next situation' : 'See my level'} <ArrowRight size={14} />
          </button>
        </div>
      )}
      <div className={`flex flex-wrap gap-2 border-t border-slate-700/70 p-3 ${p.test ? 'hidden' : ''}`}>
        <button type="button" onClick={p.onReset} className={ghost} title="Start this challenge again">
          <RotateCcw size={14} /> Reset
        </button>
        {p.solved && lesson && (
          <button type="button" onClick={() => p.onLesson(lesson.id)} className={ghost}>
            <BookOpen size={14} /> Lesson
          </button>
        )}
        {p.solved && next && (
          <button type="button" onClick={() => p.onOpen(next.id)} className={`${primary} flex-1`}>
            {locked(next) && <Lock size={14} />} Next <ArrowRight size={14} />
          </button>
        )}
        {p.solved && !next && (
          <button type="button" onClick={p.onClose} className={`${primary} flex-1`}>
            Done
          </button>
        )}
      </div>
    </div>
  );
}
