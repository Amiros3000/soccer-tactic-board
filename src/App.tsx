import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  ChevronDown,
  Eye,
  EyeOff,
  FolderOpen,
  Plus,
  Share2,
  Trash2,
  X,
} from 'lucide-react';
import PitchCanvas from './components/PitchCanvas';
import Toolbar from './components/Toolbar';
import PhaseTimeline from './components/PhaseTimeline';
import type {
  Annotation,
  PitchFormat,
  PlayerLine,
  PlayerToken,
  TacticBoard,
  TacticalPhase,
  ToolId,
} from './types/tactics';
import { newId } from './types/tactics';
import { buildPlayers, defaultFormation, formationNames, mirrorPlayers } from './data/formations';
import {
  decodeBoardFromHash,
  deleteBoard as deleteSavedBoard,
  encodeBoardToHash,
  loadCurrentBoardId,
  loadSavedBoards,
  saveCurrentBoardId,
  upsertBoard,
} from './utils/storage';

interface AnimState {
  players: PlayerToken[];
  ball: { x: number; y: number };
  fromAnns: Annotation[];
  toAnns: Annotation[];
  e: number;
}

const easeInOutCubic = (t: number): number =>
  t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;

function createDefaultBoard(): TacticBoard {
  const home = buildPlayers('11v11', '4-3-3', 'home');
  const away = buildPlayers('11v11', '4-4-2', 'away');
  return {
    id: newId(),
    title: 'Untitled Tactic',
    format: '11v11',
    showTacticalLines: true,
    showAwayTeam: true,
    phases: [
      {
        id: newId(),
        name: 'Phase 1: Shape',
        notes: '',
        players: [...home, ...away],
        ball: { x: 50, y: 55 },
        annotations: [],
      },
    ],
    updatedAt: Date.now(),
  };
}

function loadInitialBoard(): TacticBoard {
  if (typeof window !== 'undefined') {
    const fromHash = decodeBoardFromHash(window.location.hash);
    if (fromHash) return fromHash;
    const boards = loadSavedBoards();
    const currentId = loadCurrentBoardId();
    const found = boards.find((b) => b.id === currentId) ?? boards[0];
    if (found) return found;
  }
  return createDefaultBoard();
}

export default function App() {
  const [board, setBoard] = useState<TacticBoard>(loadInitialBoard);
  const [currentPhaseIndex, setCurrentPhaseIndex] = useState(0);
  const [tool, setTool] = useState<ToolId>('select');
  const [color, setColor] = useState<string>('#facc15');
  const [playing, setPlaying] = useState(false);
  const [loop, setLoop] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [notesOpen, setNotesOpen] = useState(false);
  const [savedOpen, setSavedOpen] = useState(false);
  const [savedBoards, setSavedBoards] = useState<TacticBoard[]>(() => loadSavedBoards());
  const [toast, setToast] = useState<string | null>(null);
  const [editingPlayer, setEditingPlayer] = useState<PlayerToken | null>(null);
  const [editNumber, setEditNumber] = useState('1');
  const [editName, setEditName] = useState('');
  const [editLine, setEditLine] = useState<PlayerLine>('MID');
  const [homeFormation, setHomeFormation] = useState('4-3-3');
  const [awayFormation, setAwayFormation] = useState('4-4-2');
  const [anim, setAnim] = useState<AnimState | null>(null);

  const boardRef = useRef(board);
  boardRef.current = board;
  const phaseIndexRef = useRef(currentPhaseIndex);
  phaseIndexRef.current = currentPhaseIndex;
  const toastTimer = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  // Autosave current board to localStorage.
  useEffect(() => {
    const boards = upsertBoard({ ...board, updatedAt: Date.now() });
    saveCurrentBoardId(board.id);
    setSavedBoards(boards);
  }, [board]);

  const currentPhase: TacticalPhase = board.phases[currentPhaseIndex] ?? board.phases[0];
  const displayPlayers = anim?.players ?? currentPhase.players;
  const displayBall = anim?.ball ?? currentPhase.ball;

  const updateCurrentPhase = useCallback((patch: Partial<TacticalPhase>) => {
    setBoard((b) => ({
      ...b,
      phases: b.phases.map((p, i) => (i === phaseIndexRef.current ? { ...p, ...patch } : p)),
    }));
  }, []);

  // ---------- Playback ----------
  useEffect(() => {
    if (!playing) return;
    const phases = boardRef.current.phases;
    if (phases.length < 2) {
      setPlaying(false);
      showToast('Add a second phase to play the sequence');
      return;
    }
    let raf = 0;
    let from = phaseIndexRef.current;
    let to = (from + 1) % phases.length;
    let start = performance.now();
    let stopped = false;

    const lerpPlayers = (a: PlayerToken[], b: PlayerToken[], e: number): PlayerToken[] => {
      const aById = new Map(a.map((p) => [p.id, p]));
      const aByNum = new Map(a.map((p) => [`${p.team}-${p.number}`, p]));
      return b.map((target) => {
        const src = aById.get(target.id) ?? aByNum.get(`${target.team}-${target.number}`);
        if (!src) return target;
        return { ...target, x: src.x + (target.x - src.x) * e, y: src.y + (target.y - src.y) * e };
      });
    };

    const tick = (now: number) => {
      if (stopped) return;
      const cur = boardRef.current;
      const duration = 1400 / speed;
      const raw = Math.min(1, (now - start) / duration);
      const e = easeInOutCubic(raw);
      const fromPhase = cur.phases[from];
      const toPhase = cur.phases[to];
      if (!fromPhase || !toPhase) {
        setPlaying(false);
        return;
      }
      setAnim({
        players: lerpPlayers(fromPhase.players, toPhase.players, e),
        ball: {
          x: fromPhase.ball.x + (toPhase.ball.x - fromPhase.ball.x) * e,
          y: fromPhase.ball.y + (toPhase.ball.y - fromPhase.ball.y) * e,
        },
        fromAnns: fromPhase.annotations,
        toAnns: toPhase.annotations,
        e,
      });
      if (raw >= 1) {
        // Arrived at target phase.
        setCurrentPhaseIndex(to);
        setAnim(null);
        const isLast = to === cur.phases.length - 1;
        if (isLast && !loop) {
          setPlaying(false);
          return;
        }
        from = to;
        to = (to + 1) % cur.phases.length;
        start = performance.now();
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      stopped = true;
      cancelAnimationFrame(raf);
    };
  }, [playing, speed, loop, showToast]);

  const togglePlay = () => {
    if (playing) {
      setPlaying(false);
      setAnim(null);
      return;
    }
    if (board.phases.length < 2) {
      showToast('Add a second phase to play the sequence');
      return;
    }
    // Restart from the first phase if we finished at the end.
    if (currentPhaseIndex >= board.phases.length - 1) {
      setCurrentPhaseIndex(0);
    }
    setPlaying(true);
  };

  // ---------- Phase ops ----------
  const addPhase = (duplicate: boolean) => {
    const src = currentPhase;
    const idx = board.phases.length + 1;
    const phase: TacticalPhase = {
      id: newId(),
      name: `Phase ${idx}`,
      notes: duplicate ? src.notes : '',
      players: src.players.map((p) => ({ ...p })),
      ball: { ...src.ball },
      annotations: duplicate ? src.annotations.map((a) => ({ ...a, id: newId() })) : [],
    };
    setBoard((b) => ({ ...b, phases: [...b.phases, phase] }));
    setCurrentPhaseIndex(board.phases.length);
    showToast(duplicate ? `Duplicated as ${phase.name}` : `${phase.name} added`);
  };

  const deletePhase = (index: number) => {
    if (board.phases.length <= 1) return;
    setBoard((b) => ({ ...b, phases: b.phases.filter((_, i) => i !== index) }));
    setCurrentPhaseIndex((i) => Math.min(i, board.phases.length - 2));
    showToast('Phase deleted');
  };

  const movePhase = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= board.phases.length) return;
    setBoard((b) => {
      const phases = [...b.phases];
      [phases[index], phases[target]] = [phases[target], phases[index]];
      return { ...b, phases };
    });
    setCurrentPhaseIndex(target);
  };

  // ---------- Player / ball / annotation edits ----------
  const movePlayer = (id: string, x: number, y: number) => {
    updateCurrentPhase({
      players: currentPhase.players.map((p) => (p.id === id ? { ...p, x, y } : p)),
    });
  };

  const moveBall = (x: number, y: number) => {
    updateCurrentPhase({ ball: { x, y } });
  };

  const addAnnotation = (ann: Annotation) => {
    updateCurrentPhase({ annotations: [...currentPhase.annotations, ann] });
  };

  const undoAnnotation = () => {
    updateCurrentPhase({ annotations: currentPhase.annotations.slice(0, -1) });
  };

  const clearDrawings = () => {
    updateCurrentPhase({ annotations: [] });
    showToast('Drawings cleared on this phase');
  };

  const openEditPlayer = (p: PlayerToken) => {
    setEditingPlayer(p);
    setEditNumber(String(p.number));
    setEditName(p.name ?? '');
    setEditLine(p.line);
  };

  const saveEditPlayer = () => {
    if (!editingPlayer) return;
    const num = Math.min(99, Math.max(1, parseInt(editNumber, 10) || editingPlayer.number));
    updateCurrentPhase({
      players: currentPhase.players.map((p) =>
        p.id === editingPlayer.id
          ? { ...p, number: num, name: editName.trim() || undefined, line: editLine }
          : p,
      ),
    });
    setEditingPlayer(null);
    showToast('Player updated');
  };

  // ---------- Formations / format / flip ----------
  const applyFormation = (team: 'home' | 'away', preset: string) => {
    const built = buildPlayers(board.format, preset, team);
    updateCurrentPhase({
      players: [...currentPhase.players.filter((p) => p.team !== team), ...built],
    });
    if (team === 'home') setHomeFormation(preset);
    else setAwayFormation(preset);
    showToast(`${team === 'home' ? 'Home' : 'Away'} formation: ${preset}`);
  };

  const changeFormat = (format: PitchFormat) => {
    if (format === board.format) return;
    const def = defaultFormation(format);
    setHomeFormation(def);
    setAwayFormation(def);
    setBoard((b) => ({
      ...b,
      format,
      phases: b.phases.map((p) => ({
        ...p,
        players: [...buildPlayers(format, def, 'home'), ...buildPlayers(format, def, 'away')],
        annotations: [],
      })),
    }));
    setCurrentPhaseIndex(0);
    showToast(`Switched to ${format} — formations reset to ${def}`);
  };

  const flipPitch = () => {
    setBoard((b) => ({
      ...b,
      phases: b.phases.map((p) => ({
        ...p,
        players: mirrorPlayers(p.players),
        ball: { x: p.ball.x, y: 100 - p.ball.y },
      })),
    }));
    showToast('Pitch flipped — sides swapped');
  };

  // ---------- Share ----------
  const shareLink = async () => {
    const hash = encodeBoardToHash(board);
    const url = `${window.location.origin}${window.location.pathname}${hash}`;
    try {
      window.history.replaceState(null, '', hash);
      await navigator.clipboard.writeText(url);
      showToast('Share link copied to clipboard');
    } catch {
      showToast('Link is in the address bar — copy it manually');
    }
  };

  // ---------- Saved boards ----------
  const newBoard = () => {
    const b = createDefaultBoard();
    setBoard(b);
    setCurrentPhaseIndex(0);
    setHomeFormation('4-3-3');
    setAwayFormation('4-4-2');
    setSavedOpen(false);
    showToast('New board created');
  };

  const loadBoard = (b: TacticBoard) => {
    setBoard(b);
    setCurrentPhaseIndex(0);
    setSavedOpen(false);
    showToast(`Loaded “${b.title}”`);
  };

  const removeBoard = (id: string) => {
    const boards = deleteSavedBoard(id);
    setSavedBoards(boards);
    if (id === board.id) newBoard();
    showToast('Board deleted');
  };

  const homeNames = formationNames(board.format);
  const awayNames = formationNames(board.format);

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-[#0f172a] text-white">
      {/* ---------- Header ---------- */}
      <header className="flex shrink-0 flex-wrap items-center gap-2 border-b border-slate-700/70 bg-slate-900/80 px-3 py-2">
        <input
          value={board.title}
          onChange={(e) => setBoard((b) => ({ ...b, title: e.target.value }))}
          aria-label="Tactic title"
          placeholder="Tactic title"
          className="w-44 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-sm font-bold outline-none focus:border-emerald-400"
        />

        {/* Saved tactics */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setSavedOpen((v) => !v)}
            aria-expanded={savedOpen}
            className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:text-white"
          >
            <FolderOpen size={15} /> Saved
            <ChevronDown size={13} className={`transition-transform ${savedOpen ? 'rotate-180' : ''}`} />
          </button>
          {savedOpen && (
            <div className="absolute left-0 top-full z-50 mt-1 w-72 rounded-xl border border-slate-700 bg-slate-900 p-2 shadow-2xl">
              <button
                type="button"
                onClick={newBoard}
                className="mb-1 flex w-full items-center gap-2 rounded-lg bg-emerald-500 px-2.5 py-2 text-xs font-bold text-white hover:bg-emerald-400"
              >
                <Plus size={15} /> New Board
              </button>
              {savedBoards.length === 0 && (
                <p className="px-2 py-2 text-xs text-slate-400">No saved boards yet.</p>
              )}
              {savedBoards.map((b) => (
                <div
                  key={b.id}
                  className={`flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 ${
                    b.id === board.id ? 'bg-slate-800' : 'hover:bg-slate-800/60'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => loadBoard(b)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <span className="block truncate text-xs font-semibold">{b.title}</span>
                    <span className="block text-[10px] text-slate-400">
                      {b.format} · {b.phases.length} phase{b.phases.length === 1 ? '' : 's'} ·{' '}
                      {new Date(b.updatedAt).toLocaleDateString()}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => removeBoard(b.id)}
                    aria-label={`Delete ${b.title}`}
                    className="rounded p-1 text-slate-400 hover:text-red-300"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Format toggle */}
        <div className="flex items-center overflow-hidden rounded-lg border border-slate-700" role="group" aria-label="Pitch format">
          {(['7v7', '11v11'] as PitchFormat[]).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => changeFormat(f)}
              aria-pressed={board.format === f}
              className={`px-3 py-1.5 text-xs font-bold ${
                board.format === f ? 'bg-emerald-500 text-white' : 'bg-slate-800 text-slate-300 hover:text-white'
              }`}
            >
              {f}
            </button>
          ))}
        </div>

        {/* Home formation */}
        <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-300">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-blue-500" />
          Home
          <select
            value={homeFormation}
            onChange={(e) => applyFormation('home', e.target.value)}
            aria-label="Home formation"
            className="rounded-lg border border-slate-700 bg-slate-800 px-2 py-1.5 text-xs font-semibold text-white outline-none focus:border-emerald-400"
          >
            {homeNames.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>

        {/* Away toggle + formation */}
        <button
          type="button"
          onClick={() => setBoard((b) => ({ ...b, showAwayTeam: !b.showAwayTeam }))}
          aria-pressed={board.showAwayTeam}
          title={board.showAwayTeam ? 'Hide opponent' : 'Show opponent'}
          className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${
            board.showAwayTeam
              ? 'border-slate-700 bg-slate-800 text-slate-200'
              : 'border-slate-700 bg-slate-800/50 text-slate-500'
          }`}
        >
          {board.showAwayTeam ? <Eye size={15} /> : <EyeOff size={15} />}
          Opponent
        </button>
        {board.showAwayTeam && (
          <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-300">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-red-500" />
            Away
            <select
              value={awayFormation}
              onChange={(e) => applyFormation('away', e.target.value)}
              aria-label="Away formation"
              className="rounded-lg border border-slate-700 bg-slate-800 px-2 py-1.5 text-xs font-semibold text-white outline-none focus:border-emerald-400"
            >
              {awayNames.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
        )}

        <button
          type="button"
          onClick={flipPitch}
          title="Flip pitch / swap sides"
          className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:text-white"
        >
          <ArrowLeftRight size={15} /> Flip Pitch
        </button>

        <div className="flex-1" />

        <button
          type="button"
          onClick={shareLink}
          className="flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-bold text-white shadow hover:bg-emerald-400"
        >
          <Share2 size={15} /> Share Link
        </button>
      </header>

      {/* ---------- Pitch ---------- */}
      <main className="relative min-h-0 flex-1 p-2 sm:p-3">
        <div className="h-full w-full overflow-hidden rounded-2xl shadow-2xl ring-1 ring-slate-700/60">
          <PitchCanvas
            format={board.format}
            players={displayPlayers}
            ball={displayBall}
            annotations={anim ? anim.toAnns : currentPhase.annotations}
            annotationOpacity={anim ? anim.e : 1}
            underlayAnnotations={anim ? anim.fromAnns : undefined}
            underlayOpacity={anim ? 1 - anim.e : 0}
            tool={tool}
            color={color}
            showTacticalLines={board.showTacticalLines}
            showAwayTeam={board.showAwayTeam}
            interactive={!playing}
            onMovePlayer={movePlayer}
            onMoveBall={moveBall}
            onAddAnnotation={addAnnotation}
            onEditPlayer={openEditPlayer}
          />
        </div>

        {/* Floating tool dock */}
        <div className="pointer-events-none absolute left-5 top-1/2 z-20 -translate-y-1/2">
          <Toolbar
            tool={tool}
            onToolChange={setTool}
            color={color}
            onColorChange={setColor}
            showTacticalLines={board.showTacticalLines}
            onToggleTacticalLines={() =>
              setBoard((b) => ({ ...b, showTacticalLines: !b.showTacticalLines }))
            }
            onUndo={undoAnnotation}
            onClearDrawings={clearDrawings}
            canUndo={currentPhase.annotations.length > 0}
          />
        </div>
      </main>

      {/* ---------- Phase timeline ---------- */}
      <footer className="shrink-0 px-2 pb-2 sm:px-3 sm:pb-3">
        <PhaseTimeline
          phases={board.phases}
          currentPhaseIndex={currentPhaseIndex}
          onSelectPhase={(i) => {
            if (playing) return;
            setAnim(null);
            setCurrentPhaseIndex(i);
          }}
          onAddPhase={() => addPhase(false)}
          onDuplicatePhase={() => addPhase(true)}
          onDeletePhase={deletePhase}
          onMovePhase={movePhase}
          onRenamePhase={(i, name) =>
            setBoard((b) => ({
              ...b,
              phases: b.phases.map((p, j) => (j === i ? { ...p, name } : p)),
            }))
          }
          onNotesChange={(i, notes) =>
            setBoard((b) => ({
              ...b,
              phases: b.phases.map((p, j) => (j === i ? { ...p, notes } : p)),
            }))
          }
          playing={playing}
          onTogglePlay={togglePlay}
          loop={loop}
          onToggleLoop={() => setLoop((v) => !v)}
          speed={speed}
          onSpeedChange={setSpeed}
          notesOpen={notesOpen}
          onToggleNotes={() => setNotesOpen((v) => !v)}
        />
      </footer>

      {/* ---------- Edit player modal ---------- */}
      {editingPlayer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={() => setEditingPlayer(null)}>
          <div
            className="w-full max-w-xs rounded-2xl border border-slate-700 bg-slate-900 p-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-label="Edit player"
          >
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-bold">Edit Player</h2>
              <button type="button" onClick={() => setEditingPlayer(null)} aria-label="Close" className="rounded p-1 text-slate-400 hover:text-white">
                <X size={16} />
              </button>
            </div>
            <label className="mb-2 block text-xs font-semibold text-slate-300">
              Jersey number
              <input
                type="number"
                min={1}
                max={99}
                value={editNumber}
                onChange={(e) => setEditNumber(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-800 px-2 py-1.5 text-sm text-white outline-none focus:border-emerald-400"
              />
            </label>
            <label className="mb-2 block text-xs font-semibold text-slate-300">
              Player name (optional)
              <input
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                placeholder="e.g. Amir"
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-800 px-2 py-1.5 text-sm text-white outline-none focus:border-emerald-400"
              />
            </label>
            <label className="mb-3 block text-xs font-semibold text-slate-300">
              Line group
              <select
                value={editLine}
                onChange={(e) => setEditLine(e.target.value as PlayerLine)}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-800 px-2 py-1.5 text-sm text-white outline-none focus:border-emerald-400"
              >
                {(['GK', 'DEF', 'MID', 'ATT'] as PlayerLine[]).map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              onClick={saveEditPlayer}
              className="w-full rounded-lg bg-emerald-500 py-2 text-sm font-bold text-white hover:bg-emerald-400"
            >
              Save
            </button>
          </div>
        </div>
      )}

      {/* ---------- Toast ---------- */}
      {toast && (
        <div className="pointer-events-none fixed bottom-24 left-1/2 z-50 -translate-x-1/2 rounded-full bg-slate-900 px-4 py-2 text-xs font-semibold text-white shadow-2xl ring-1 ring-slate-600">
          {toast}
        </div>
      )}
    </div>
  );
}
