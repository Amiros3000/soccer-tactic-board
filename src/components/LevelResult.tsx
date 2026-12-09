import { ArrowRight, CheckCircle2, ClipboardList, Lock, XCircle } from 'lucide-react';
import { isLessonFree, recommend, summarizeLevel } from '../data/access';
import type { Progress } from '../utils/progress';

interface LevelResultProps {
  progress: Progress;
  onLesson: (id: string) => void;
  onBoard: () => void;
}

/** The end of the level check: what you saw, what you missed, and where to go next. */
export default function LevelResult({ progress, onLesson, onBoard }: LevelResultProps) {
  const sum = summarizeLevel(progress.level ?? {});
  const recs = recommend(progress);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-2xl border border-slate-700 bg-slate-900 p-5 shadow-2xl" role="dialog" aria-label="Your level">
        <p className="text-xs font-bold uppercase tracking-wider text-emerald-300">
          Level check · {sum.score} of {sum.rows.length} at first look
        </p>
        <h2 className="mt-1 text-lg font-bold">{sum.title}</h2>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-300">{sum.text}</p>

        <ul className="mt-4 space-y-1.5">
          {sum.rows.map((r) => (
            <li key={r.challenge.id} className="flex items-start gap-2 text-sm">
              {r.right ? <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-emerald-400" /> : <XCircle size={17} className="mt-0.5 shrink-0 text-red-400" />}
              <span>
                <span className="block font-semibold text-white">{r.lesson.title}</span>
                <span className="block text-xs text-slate-400">{r.lesson.group}</span>
              </span>
            </li>
          ))}
        </ul>

        {recs.length > 0 && (
          <>
            <p className="mt-5 text-xs font-bold uppercase tracking-wider text-slate-400">What to do next</p>
            <div className="mt-1.5 space-y-2">
              {recs.map(({ lesson, weak }, i) => {
                const locked = !progress.unlocked && !isLessonFree(lesson);
                return (
                  <button
                    key={lesson.id}
                    type="button"
                    onClick={() => onLesson(lesson.id)}
                    className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left ${i === 0 ? 'border-emerald-400 bg-emerald-500/15 hover:bg-emerald-500/25' : 'border-slate-700 hover:border-slate-500'}`}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-bold text-white">{lesson.title}</span>
                      <span className="block text-xs text-slate-400">
                        {weak ? 'You missed this one' : 'Next in order'} · {locked ? 'Coach Pack' : 'Free'}
                      </span>
                    </span>
                    {locked ? <Lock size={16} className="shrink-0 text-amber-300" /> : <ArrowRight size={16} className="shrink-0 text-slate-300" />}
                  </button>
                );
              })}
            </div>
          </>
        )}

        <button type="button" onClick={onBoard} className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700 p-3 text-sm font-semibold text-slate-200 hover:border-slate-500">
          <ClipboardList size={16} /> Just take me to the board
        </button>
      </div>
    </div>
  );
}
