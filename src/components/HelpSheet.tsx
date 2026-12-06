import { X } from 'lucide-react';

const ROWS: [string, string][] = [
  ['Move a player', 'Drag the player. If they have the ball, the ball goes with them.'],
  ['Pass the ball', 'Drag the ball and drop it near a player. It snaps to their feet.'],
  ['Edit a player', 'Tap a player on the Board to change number, name or line.'],
  ['Draw', 'Pick Pass, Run, Dribble or Zone on the left, then drag on the pitch. Erase removes one drawing with a tap.'],
  ['Lenses', 'Switch on what you want to see: pass lanes, space, team shape, zones, offside line.'],
  ['Coach\'s read', 'Tap a remark in the panel to see the players it talks about.'],
  ['Quiz me', 'On the Board, hides the pass lanes. You choose the pass, then the board answers.'],
  ['Phases', 'Add a phase at the bottom to make the next picture, then press Play to animate.'],
  ['Undo', 'Arrows on the left, or Ctrl/Cmd + Z on a keyboard.'],
  ['Pass colours', 'Green is open. Amber and dashed is risky. Red and dotted is blocked.'],
];

export default function HelpSheet({ onClose }: { onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={onClose}>
      <div
        className="max-h-[85dvh] w-full max-w-md overflow-y-auto rounded-2xl border border-slate-700 bg-slate-900 p-5 shadow-2xl"
        role="dialog"
        aria-label="How to use the board"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold">How to use the board</h2>
          <button type="button" onClick={onClose} aria-label="Close help" className="rounded p-1 text-slate-400 hover:text-white">
            <X size={18} />
          </button>
        </div>
        <dl className="mt-3 space-y-2.5">
          {ROWS.map(([k, v]) => (
            <div key={k}>
              <dt className="text-xs font-bold text-white">{k}</dt>
              <dd className="text-xs leading-relaxed text-slate-300">{v}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 text-[11px] leading-relaxed text-slate-500">
          Blue is your team and always attacks the same goal. Everything is saved on this device only.
        </p>
      </div>
    </div>
  );
}
