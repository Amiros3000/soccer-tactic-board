import { CheckCircle2, Lock, X } from 'lucide-react';
import { PACK, packChallenges, packLessons } from '../data/access';
import { LESSON_GROUPS } from '../data/lessons';

interface PackSheetProps {
  /** What the user tried to open, for example a lesson title. */
  wanted: string | null;
  /** The level check pointed at this topic. */
  weak: boolean;
  asked: boolean;
  onWant: () => void;
  onClose: () => void;
}

/** Shown when someone taps locked content. The pack is not on sale yet, so this only measures interest. */
export default function PackSheet(p: PackSheetProps) {
  const lessons = packLessons();
  const challenges = packChallenges();
  const groups = LESSON_GROUPS.map((g) => [g, lessons.filter((l) => l.group === g).length] as const).filter(([, n]) => n > 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={p.onClose}>
      <div
        className="max-h-[85dvh] w-full max-w-md overflow-y-auto rounded-2xl border border-slate-700 bg-slate-900 p-5 shadow-2xl"
        role="dialog"
        aria-label={PACK.name}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <h2 className="flex items-center gap-2 text-base font-bold">
            <Lock size={17} className="text-amber-300" /> {PACK.name}
          </h2>
          <button type="button" onClick={p.onClose} aria-label="Close" className="rounded p-1 text-slate-400 hover:text-white">
            <X size={18} />
          </button>
        </div>

        {p.wanted && (
          <p className="mt-2 text-sm leading-relaxed text-slate-200">
            <span className="font-bold text-white">{p.wanted}</span> is part of the {PACK.name}.
            {p.weak ? ' Your level check pointed at this topic.' : ''}
          </p>
        )}

        <p className="mt-3 text-xs font-bold uppercase tracking-wider text-slate-400">What is inside</p>
        <ul className="mt-1.5 space-y-1 text-sm text-slate-200">
          {groups.map(([g, n]) => (
            <li key={g} className="flex justify-between gap-3">
              <span>{g}</span>
              <span className="text-slate-400">
                {n} lesson{n === 1 ? '' : 's'}
              </span>
            </li>
          ))}
          <li className="flex justify-between gap-3">
            <span>Challenges</span>
            <span className="text-slate-400">{challenges.length} more</span>
          </li>
        </ul>
        <p className="mt-3 text-xs leading-relaxed text-slate-400">The board, every lens, the coach's read and the first lessons stay free.</p>

        {p.asked ? (
          <p className="mt-4 flex items-start gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-sm leading-relaxed text-slate-100" role="status">
            <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-emerald-400" />
            Thanks, noted. The {PACK.name} is not on sale yet.
          </p>
        ) : (
          <>
            <p className="mt-4 text-sm leading-relaxed text-slate-200">
              The {PACK.name} is not on sale yet{PACK.price ? `. Planned price: ${PACK.price}` : ''}. Would you want it?
            </p>
            <div className="mt-3 flex gap-2">
              <button type="button" onClick={p.onWant} className="flex-1 rounded-lg bg-emerald-500 px-3 py-2.5 text-sm font-bold text-white hover:bg-emerald-400">
                Yes, I want this
              </button>
              <button type="button" onClick={p.onClose} className="rounded-lg border border-slate-600 px-3 py-2.5 text-sm font-semibold text-slate-200 hover:border-slate-400">
                Not now
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
