import { ArrowRight, X } from 'lucide-react';
import { TOUR } from '../data/tour';

interface TourCardProps {
  step: number;
  onNext: () => void;
  onSkip: () => void;
  /** Last step: start the level check. Left out when the user has already done it. */
  onLevel?: () => void;
}

/** A short walk through the board. It sits in the side panel so it never covers the pitch. */
export default function TourCard({ step, onNext, onSkip, onLevel }: TourCardProps) {
  const s = TOUR[step];
  const last = step === TOUR.length - 1;
  return (
    <div className="m-3 mb-0 rounded-xl border border-sky-500/40 bg-sky-500/10 p-3" role="status">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-bold uppercase tracking-wider text-sky-300">
          Quick tour · {step + 1} of {TOUR.length}
        </p>
        <button type="button" onClick={onSkip} aria-label="Skip the tour" className="-m-1 rounded p-1 text-slate-400 hover:text-white">
          <X size={16} />
        </button>
      </div>
      <h3 className="mt-1 text-sm font-bold text-white">{s.title}</h3>
      <p className="mt-1 text-[13px] leading-relaxed text-slate-200">{s.text}</p>
      <div className="mt-2.5 flex flex-wrap gap-2">
        {last && onLevel && (
          <button type="button" onClick={onLevel} className="flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-400">
            Find my level <ArrowRight size={14} />
          </button>
        )}
        <button type="button" onClick={last ? onSkip : onNext} className="rounded-lg border border-slate-600 px-3 py-2 text-xs font-semibold text-slate-200 hover:border-slate-400">
          {last ? 'Done' : s.auto ? 'Skip this step' : 'Next'}
        </button>
      </div>
    </div>
  );
}
