import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, ChevronDown, ClipboardList, FolderOpen, Gauge, HelpCircle, PanelRightClose, PanelRightOpen, Plus, Share2, Target, Trash2 } from 'lucide-react';
import Pitch from './components/Pitch';
import type { Mark } from './components/Pitch';
import ToolDock from './components/ToolDock';
import Timeline from './components/Timeline';
import BoardPanel from './components/BoardPanel';
import LearnPanel from './components/LearnPanel';
import TrainPanel from './components/TrainPanel';
import type { Feedback } from './components/TrainPanel';
import type { Quiz } from './components/BoardPanel';
import HelpSheet from './components/HelpSheet';
import LevelResult from './components/LevelResult';
import PackSheet from './components/PackSheet';
import TourCard from './components/TourCard';
import { TOUR } from './data/tour';
import type { Annotation, LensId, PitchFormat, PlayerToken, Scene, TacticBoard, TacticalPhase, TeamId, ToolId } from './types/tactics';
import { newId } from './types/tactics';
import { buildPlayers, defaultFormation, reshapeTeam } from './data/formations';
import { LESSONS, lessonById } from './data/lessons';
import { CHALLENGES, challengeById } from './data/challenges';
import { PACK, canOpenChallenge, canOpenLesson, levelTestFor, summarizeLevel } from './data/access';
import { applyStep, buildScene, buildSequence, formatOf, offsideOf } from './data/scene';
import { analyze, computeControl, label } from './analysis/engine';
import type { Lane } from './analysis/engine';
import { buildInsights } from './analysis/insights';
import type { Insight } from './analysis/insights';
import { PITCH, dist, toMetres } from './lib/pitch';
import { useTween } from './hooks/useTween';
import { loadProgress, saveProgress } from './utils/progress';
import type { Progress } from './utils/progress';
import {
  decodeBoardFromHash,
  deleteBoard as deleteSavedBoard,
  encodeBoardToHash,
  loadCurrentBoardId,
  loadSavedBoards,
  saveCurrentBoardId,
  upsertBoard,
} from './utils/storage';

type Mode = 'board' | 'learn' | 'train';

/** The level check in progress: which challenges, where we are, and who was right at the first try. */
interface LevelTest {
  ids: string[];
  i: number;
  results: Record<string, boolean>;
}

/** Seconds to answer a pass or pick challenge in timed mode. */
const TIME_LIMIT = 10;

function createDefaultBoard(format: PitchFormat = '11v11'): TacticBoard {
  const hf = defaultFormation(format, 'home');
  const af = defaultFormation(format, 'away');
  const players = [...buildPlayers(format, hf, 'home'), ...buildPlayers(format, af, 'away')];
  const six = players.find((p) => p.team === 'home' && p.line === 'MID' && Math.abs(p.x - 50) < 1) ?? players[1];
  return {
    id: newId(),
    title: 'My tactic',
    format,
    showAwayTeam: true,
    homeFormation: hf,
    awayFormation: af,
    phases: [{ id: newId(), name: 'Start', notes: '', players, ball: { x: six.x + 0.6, y: six.y - 0.8 }, annotations: [] }],
    updatedAt: Date.now(),
  };
}

const sharedBoard = typeof window !== 'undefined' ? decodeBoardFromHash(window.location.hash) : null;

function loadInitialBoard(): TacticBoard {
  if (sharedBoard) return sharedBoard;
  const boards = loadSavedBoards();
  const currentId = loadCurrentBoardId();
  return boards.find((b) => b.id === currentId) ?? boards[0] ?? createDefaultBoard(loadProgress().format);
}

/**
 * "?unlock=1" opens the Coach Pack on this device, "?unlock=0" locks it again.
 * It is a key for testers, not a paywall: everything ships to the browser anyway.
 */
const unlockParam = readUnlockParam();
function readUnlockParam(): boolean | null {
  if (typeof window === 'undefined') return null;
  const q = new URLSearchParams(window.location.search);
  const v = q.get('unlock');
  if (v === null) return null;
  q.delete('unlock');
  const rest = q.toString();
  window.history.replaceState(null, '', `${window.location.pathname}${rest ? `?${rest}` : ''}${window.location.hash}`);
  return v !== '0';
}

function loadInitialProgress(): Progress {
  const p = loadProgress();
  return unlockParam === null ? p : { ...p, unlocked: unlockParam };
}

const lessonScenes = new Map<string, Scene[]>();
function scenesFor(id: string): Scene[] {
  let s = lessonScenes.get(id);
  if (!s) {
    const l = lessonById(id)!;
    s = buildSequence(l.setup, l.steps, id);
    lessonScenes.set(id, s);
  }
  return s;
}

/** A fallback explanation for a pass the challenge author did not describe. */
function describeLane(l: Lane | undefined): string {
  if (!l) return 'That is not a pass option here.';
  if (l.offside) return `Blue ${l.to.number} is in an offside position.`;
  if (l.status === 'blocked') return `Blocked. ${l.blocker ? label(l.blocker) : 'A defender'} would cut this pass out.`;
  if (l.status === 'risky') return l.lofted ? 'A long ball in the air. Possible, but slow and hard to control.' : `Risky. ${l.blocker ? label(l.blocker) : 'A defender'} is close to the lane.`;
  if (l.space < 3) return `Blue ${l.to.number} is tightly marked and would receive under pressure.`;
  return 'A safe pass, but there is a better option.';
}

export default function App() {
  const [board, setBoard] = useState<TacticBoard>(loadInitialBoard);
  const [phaseIndex, setPhaseIndex] = useState(0);
  const [mode, setMode] = useState<Mode>('board');
  const [tool, setTool] = useState<ToolId>('select');
  const [color, setColor] = useState<string>('#facc15');
  const [playing, setPlaying] = useState(false);
  const [loop, setLoop] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [notesOpen, setNotesOpen] = useState(false);
  const [savedOpen, setSavedOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [panelOpen, setPanelOpen] = useState(true);
  const [savedBoards, setSavedBoards] = useState<TacticBoard[]>(() => loadSavedBoards());
  const [toast, setToast] = useState<string | null>(unlockParam === null ? null : unlockParam ? `${PACK.name} unlocked on this device.` : `${PACK.name} locked again.`);
  const [progress, setProgress] = useState<Progress>(loadInitialProgress);
  const [welcome, setWelcome] = useState(() => !loadProgress().welcomed && !sharedBoard);

  const [boardLenses, setBoardLenses] = useState<LensId[]>(['lanes']);
  const [stageLenses, setStageLenses] = useState<LensId[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [focus, setFocus] = useState<string[]>([]);
  const [activeInsight, setActiveInsight] = useState<string | null>(null);

  // Learn / Train share one temporary scene ("stage") that never touches the saved board.
  const [stage, setStage] = useState<Scene | null>(null);
  const [nonce, setNonce] = useState(0);
  const [lessonId, setLessonId] = useState<string | null>(null);
  const [step, setStep] = useState(0);
  const [challengeId, setChallengeId] = useState<string | null>(null);
  const [attempts, setAttempts] = useState(0);
  const [solved, setSolved] = useState(false);
  const [usedAnswer, setUsedAnswer] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [marks, setMarks] = useState<Record<string, Mark>>({});
  const [deadline, setDeadline] = useState<number | null>(null);
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [help, setHelp] = useState(false);
  const [game, setGame] = useState<PitchFormat>(() => loadProgress().format ?? '7v7');
  const [test, setTest] = useState<LevelTest | null>(null);
  const [result, setResult] = useState(false);
  const [pack, setPack] = useState<{ wanted: string | null; weak: boolean } | null>(null);
  const [tour, setTour] = useState<number | null>(null);
  const unlocked = Boolean(progress.unlocked);

  const [, setHistTick] = useState(0);
  const past = useRef<TacticBoard[]>([]);
  const future = useRef<TacticBoard[]>([]);
  const boardRef = useRef(board);
  boardRef.current = board;
  const toastTimer = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  useEffect(() => {
    const boards = upsertBoard({ ...board, updatedAt: Date.now() });
    saveCurrentBoardId(board.id);
    setSavedBoards(boards);
  }, [board]);

  useEffect(() => saveProgress(progress), [progress]);

  // The unlock message is the first toast. It needs its own timer because showToast did not set it.
  useEffect(() => {
    if (unlockParam === null) return;
    toastTimer.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  const lesson = mode === 'learn' && lessonId ? (lessonById(lessonId) ?? null) : null;
  const challenge = mode === 'train' && challengeId ? (challengeById(challengeId) ?? null) : null;
  const staged = (lesson || challenge) && stage ? stage : null;
  const idx = Math.min(phaseIndex, board.phases.length - 1);
  const phase: TacticalPhase = board.phases[idx];
  const activeSetup = lesson?.setup ?? challenge?.setup;
  const format: PitchFormat = staged ? formatOf(activeSetup) : board.format;
  const offsideRule = staged ? offsideOf(activeSetup) : (board.offside ?? board.format === '11v11');
  const showAway = staged ? true : board.showAwayTeam;
  const target: Scene = staged ?? phase;
  const tweenKey = staged
    ? lesson
      ? `l:${lesson.id}:${Math.min(step, lesson.steps.length - 1)}:${nonce}`
      : `t:${challengeId}:${nonce}`
    : `b:${board.id}:${phase.id}`;
  const tween = useTween(target, tweenKey, playing ? 1300 / speed : 650);
  const scene = tween.scene;

  const analysis = useMemo(() => analyze(format, scene, showAway, offsideRule), [format, scene, showAway, offsideRule]);
  const settled = useMemo(() => analyze(format, target, showAway, offsideRule), [format, target, showAway, offsideRule]);
  const control = useMemo(() => computeControl(analysis), [analysis]);
  const insights = useMemo(() => buildInsights(settled), [settled]);

  // ---------- History ----------
  const pushHistory = useCallback(() => {
    past.current.push(boardRef.current);
    if (past.current.length > 80) past.current.shift();
    future.current = [];
    setHistTick((t) => t + 1);
  }, []);

  const undo = useCallback(() => {
    const prev = past.current.pop();
    if (!prev) return;
    future.current.push(boardRef.current);
    setBoard(prev);
    setHistTick((t) => t + 1);
  }, []);

  const redo = useCallback(() => {
    const next = future.current.pop();
    if (!next) return;
    past.current.push(boardRef.current);
    setBoard(next);
    setHistTick((t) => t + 1);
  }, []);

  const resetHistory = () => {
    past.current = [];
    future.current = [];
    setHistTick((t) => t + 1);
  };

  // ---------- Scene edits (board phase or stage) ----------
  const updateScene = (fn: (s: Scene) => Scene) => {
    if (staged) setStage((s) => (s ? fn(s) : s));
    else
      setBoard((b) => {
        const i = Math.min(phaseIndex, b.phases.length - 1);
        return { ...b, phases: b.phases.map((p, j) => (j === i ? { ...p, ...fn(p) } : p)) };
      });
  };

  const spec = PITCH[format];
  const feet = (p: PlayerToken) => ({ x: p.x + 0.6, y: p.y + (p.team === 'home' ? -0.8 : 0.8) });

  const movePlayer = (id: string, x: number, y: number) => {
    if (quiz) endQuiz();
    if (tour === 0 && mode === 'board') setTour(1);
    updateScene((s) => {
      const pl = s.players.find((p) => p.id === id);
      if (!pl) return s;
      // The ball travels with the player who has it.
      const attached = dist(toMetres(spec, pl), toMetres(spec, s.ball)) < 1.6;
      const moved = { ...pl, x, y };
      return { ...s, players: s.players.map((p) => (p.id === id ? moved : p)), ball: attached ? feet(moved) : s.ball };
    });
  };

  const moveBall = (x: number, y: number) => {
    if (quiz) endQuiz();
    updateScene((s) => {
      // Snap to a player's feet when dropped close to one.
      let best: PlayerToken | null = null;
      let bestD = 2.2 * Math.max(spec.k, 0.8);
      for (const p of s.players) {
        if (p.team === 'away' && !showAway) continue;
        const d = dist(toMetres(spec, p), toMetres(spec, { x, y }));
        if (d < bestD) {
          bestD = d;
          best = p;
        }
      }
      return { ...s, ball: best ? feet(best) : { x, y } };
    });
  };

  const gestureStart = () => {
    if (!staged) pushHistory();
    setFocus([]);
    setActiveInsight(null);
  };

  // ---------- Board operations ----------
  const selectPhase = (i: number) => {
    setPlaying(false);
    setPhaseIndex(i);
  };

  const addPhase = () => {
    pushHistory();
    const p: TacticalPhase = {
      id: newId(),
      name: `Phase ${board.phases.length + 1}`,
      notes: '',
      players: phase.players.map((x) => ({ ...x })),
      ball: { ...phase.ball },
      annotations: [],
    };
    setBoard((b) => ({ ...b, phases: [...b.phases.slice(0, idx + 1), p, ...b.phases.slice(idx + 1)] }));
    setPhaseIndex(idx + 1);
    showToast('New phase added. Move the players to where they go next, then press play.');
  };

  const deletePhase = (i: number) => {
    if (board.phases.length <= 1) return;
    pushHistory();
    setBoard((b) => ({ ...b, phases: b.phases.filter((_, j) => j !== i) }));
    setPhaseIndex((c) => Math.max(0, Math.min(c, board.phases.length - 2)));
  };

  const movePhase = (i: number, dir: -1 | 1) => {
    const t = i + dir;
    if (t < 0 || t >= board.phases.length) return;
    pushHistory();
    setBoard((b) => {
      const phases = [...b.phases];
      [phases[i], phases[t]] = [phases[t], phases[i]];
      return { ...b, phases };
    });
    setPhaseIndex(t);
  };

  const patchPhase = (i: number, patch: Partial<TacticalPhase>) =>
    setBoard((b) => ({ ...b, phases: b.phases.map((p, j) => (j === i ? { ...p, ...patch } : p)) }));

  const applyFormation = (team: TeamId, name: string) => {
    pushHistory();
    setBoard((b) => ({
      ...b,
      [team === 'home' ? 'homeFormation' : 'awayFormation']: name,
      phases: b.phases.map((p, j) =>
        j === idx ? { ...p, players: [...p.players.filter((x) => x.team !== team), ...reshapeTeam(b.format, name, team, p.players)] } : p,
      ),
    }));
    setSelectedId(null);
  };

  const changeFormat = (f: PitchFormat) => {
    if (f === board.format) return;
    pushHistory();
    const fresh = createDefaultBoard(f);
    setBoard((b) => ({ ...fresh, id: b.id, title: b.title, showAwayTeam: b.showAwayTeam }));
    setPhaseIndex(0);
    setSelectedId(null);
    showToast(`Switched to ${f}. The board was reset.`);
  };

  const editPlayer = (patch: Partial<PlayerToken>) => {
    if (!selectedId) return;
    // A player keeps the same number and name in every phase.
    setBoard((b) => ({
      ...b,
      phases: b.phases.map((p) => ({ ...p, players: p.players.map((x) => (x.id === selectedId ? { ...x, ...patch } : x)) })),
    }));
  };

  const addAnnotation = (ann: Annotation) => {
    pushHistory();
    updateScene((s) => ({ ...s, annotations: [...s.annotations, ann] }));
  };
  const eraseAnnotation = (id: string) => {
    pushHistory();
    updateScene((s) => ({ ...s, annotations: s.annotations.filter((a) => a.id !== id) }));
  };
  const clearDrawings = () => {
    pushHistory();
    updateScene((s) => ({ ...s, annotations: [] }));
  };

  // ---------- Playback ----------
  useEffect(() => {
    if (!playing) return;
    const n = boardRef.current.phases.length;
    const t = window.setTimeout(
      () => {
        if (phaseIndex >= n - 1) {
          if (loop) setPhaseIndex(0);
          else setPlaying(false);
        } else setPhaseIndex(phaseIndex + 1);
      },
      (1300 + 800) / speed,
    );
    return () => window.clearTimeout(t);
  }, [playing, phaseIndex, loop, speed]);

  const togglePlay = () => {
    if (playing) return setPlaying(false);
    if (board.phases.length < 2) return showToast('Add a second phase first, then play shows the movement.');
    setTool('select');
    setPhaseIndex(idx >= board.phases.length - 1 ? 0 : idx + 1);
    setPlaying(true);
  };

  // ---------- Saved boards and sharing ----------
  const newBoard = () => {
    setBoard(createDefaultBoard(board.format));
    setQuiz(null);
    setPhaseIndex(0);
    setSavedOpen(false);
    setSelectedId(null);
    resetHistory();
  };

  const loadBoard = (b: TacticBoard) => {
    setBoard(b);
    setPhaseIndex(0);
    setSavedOpen(false);
    setSelectedId(null);
    resetHistory();
  };

  const removeBoard = (id: string) => {
    // Two taps instead of a browser dialog: the first arms the button, the second deletes.
    if (confirmDelete !== id) return setConfirmDelete(id);
    setConfirmDelete(null);
    setSavedBoards(deleteSavedBoard(id));
    if (id === board.id) newBoard();
  };

  const shareLink = async () => {
    const hash = encodeBoardToHash(board);
    const url = `${window.location.origin}${window.location.pathname}${hash}`;
    try {
      await navigator.clipboard.writeText(url);
      showToast('Link copied. Anyone who opens it gets a copy of this board.');
    } catch {
      window.history.replaceState(null, '', hash);
      showToast('The link is now in the address bar. Copy it from there.');
    }
  };

  // ---------- Learn ----------
  const loadStep = (id: string, i: number) => {
    const l = lessonById(id)!;
    const s = Math.min(i, l.steps.length - 1);
    setStage(scenesFor(id)[s]);
    setStageLenses(l.steps[s].lenses);
    setFocus(l.steps[s].focus ?? []);
    setNonce((n) => n + 1);
  };

  /** Locked content opens the Coach Pack sheet instead. */
  const askPack = (wanted: string | null, lessonId: string) =>
    setPack({ wanted, weak: summarizeLevel(progress.level ?? {}).rows.some((r) => !r.right && r.lesson.id === lessonId) });

  const openLesson = (id: string, i = 0) => {
    if (!canOpenLesson(id, unlocked)) return askPack(lessonById(id)?.title ?? null, id);
    setResult(false);
    setTest(null);
    setPlaying(false);
    setMode('learn');
    setLessonId(id);
    setStep(i);
    setTool('select');
    setMarks({});
    loadStep(id, i);
    setPanelOpen(true);
  };

  const goStep = (i: number) => {
    if (!lesson) return;
    const s = Math.max(0, Math.min(i, lesson.steps.length));
    setStep(s);
    if (s < lesson.steps.length) loadStep(lesson.id, s);
    else setFocus([]);
  };

  const finishLesson = (id: string) =>
    setProgress((p) => ({ ...p, lessons: { ...p.lessons, [id]: { ...p.lessons[id], done: true } } }));
  const setNote = (id: string, note: string) =>
    setProgress((p) => ({ ...p, lessons: { ...p.lessons, [id]: { done: p.lessons[id]?.done ?? false, note } } }));

  // ---------- Train ----------
  const openChallenge = (id: string, inTest = false) => {
    const c = challengeById(id)!;
    if (!inTest && !canOpenChallenge(id, unlocked)) return askPack(c.title, c.lesson);
    if (!inTest) setTest(null);
    setPlaying(false);
    setMode('train');
    setChallengeId(id);
    setStage(buildScene(c.setup, `c-${id}`));
    setStageLenses(c.lenses);
    setFocus(c.kind === 'move' ? c.movable : []);
    setNonce((n) => n + 1);
    setAttempts(0);
    setSolved(false);
    setUsedAnswer(false);
    setFeedback(null);
    setMarks({});
    setDeadline(progress.timed && c.kind !== 'move' && !welcome && !inTest ? Date.now() + TIME_LIMIT * 1000 + 700 : null);
    setTool('select');
    setPanelOpen(true);
  };

  const completeChallenge = (id: string, firstTry: boolean) => {
    const c = challengeById(id)!;
    setSolved(true);
    setDeadline(null);
    setStageLenses([...new Set([...c.lenses, ...c.reveal])]);
    setFocus([]);
    // In the level check only the first look counts.
    setTest((t) => (t && t.ids[t.i] === id && !(id in t.results) ? { ...t, results: { ...t.results, [id]: firstTry } } : t));
    setProgress((p) => ({
      ...p,
      challenges: { ...p.challenges, [id]: { done: true, firstTry: Boolean(p.challenges[id]?.firstTry) || firstTry } },
    }));
  };

  const answer = (id: string | null) => {
    const c = challenge;
    if (!c || !id || solved || c.kind === 'move') return;
    const player = target.players.find((p) => p.id === id);
    if (!player) return;
    // Level check: one look only. A miss shows the answer straight away and moves on.
    const missInTest = (tone: Feedback['tone'], why: string) => {
      const right = c.kind === 'pass' ? [c.best] : c.answers;
      setMarks({ [id]: tone === 'bad' ? 'bad' : 'good', ...Object.fromEntries(right.map((r) => [r, 'good' as Mark])) });
      setFeedback({ tone, text: `${why} The answer: ${right.map((r) => c.why[r]).join(' ')}` });
      completeChallenge(c.id, false);
    };
    if (c.kind === 'pass') {
      if (player.team !== 'home' || id === settled.carrier?.id) return showToast('Tap a Blue teammate to pass to.');
      const why = c.why[id] ?? describeLane(settled.lanes.find((l) => l.to.id === id));
      if (id === c.best) {
        setMarks((m) => ({ ...m, [id]: 'good' }));
        setFeedback({ tone: 'good', text: `Yes. ${why}` });
        completeChallenge(c.id, attempts === 0);
      } else if (test) {
        missInTest(c.ok?.includes(id) ? 'ok' : 'bad', why);
      } else if (c.ok?.includes(id)) {
        setAttempts((n) => n + 1);
        setDeadline(null);
        setFeedback({ tone: 'ok', text: `${why} There is an even better pass. Try again.` });
      } else {
        setAttempts((n) => n + 1);
        setDeadline(null);
        setMarks((m) => ({ ...m, [id]: 'bad' }));
        setFeedback({ tone: 'bad', text: why });
      }
    } else {
      const why = c.why[id] ?? c.fallback;
      if (c.answers.includes(id)) {
        setMarks((m) => ({ ...m, [id]: 'good' }));
        setFeedback({ tone: 'good', text: `Yes. ${why}` });
        completeChallenge(c.id, attempts === 0);
      } else if (test) {
        missInTest('bad', why);
      } else {
        setAttempts((n) => n + 1);
        setDeadline(null);
        setMarks((m) => ({ ...m, [id]: 'bad' }));
        setFeedback({ tone: 'bad', text: why });
      }
    }
  };

  const showAnswer = () => {
    const c = challenge;
    if (!c || !stage) return;
    setUsedAnswer(true);
    setDeadline(null);
    if (c.kind === 'move') {
      setStage(applyStep(stage, { move: c.solution }, 'sol', format));
      setNonce((n) => n + 1);
    } else {
      const ids = c.kind === 'pass' ? [c.best] : c.answers;
      setMarks(Object.fromEntries(ids.map((i) => [i, 'good' as Mark])));
      setFeedback({ tone: 'ok', text: ids.map((i) => c.why[i]).join(' ') });
      completeChallenge(c.id, false);
    }
  };

  const goals = useMemo(() => (challenge?.kind === 'move' ? challenge.goals.map((g) => g.test(settled)) : []), [challenge, settled]);

  useEffect(() => {
    if (!challenge || challenge.kind !== 'move' || solved || goals.length === 0 || !goals.every(Boolean)) return;
    setFeedback(
      usedAnswer
        ? { tone: 'ok', text: 'This is one solution. Press Reset and try to find it yourself.' }
        : { tone: 'good', text: 'Solved. Every goal is met.' },
    );
    completeChallenge(challenge.id, !usedAnswer);
  }, [goals, challenge, solved, usedAnswer]);

  // Timed mode: when the clock runs out the first-try star is gone, but the challenge stays open.
  useEffect(() => {
    if (!deadline) return;
    const t = window.setTimeout(() => {
      setDeadline(null);
      setAttempts((n) => n + 1);
      setFeedback({ tone: 'bad', text: 'Time is up. In a match that chance is gone. Now take your time and find the answer.' });
    }, Math.max(0, deadline - Date.now()));
    return () => window.clearTimeout(t);
  }, [deadline]);

  // ---------- Board quiz ----------
  const quizLanes = settled.lanes.filter((l) => !l.offside);
  const canQuiz = mode === 'board' && settled.possession === 'home' && quizLanes.length >= 2;

  const startQuiz = () => {
    if (!canQuiz) return showToast('Put the ball at the feet of a Blue player with at least two teammates to pass to.');
    setSelectedId(null);
    setActiveInsight(null);
    setFocus([]);
    setMarks({});
    setTool('select');
    setQuiz({ done: false, tone: 'ok', text: '' });
  };

  const answerQuiz = (id: string) => {
    if (!quiz || quiz.done) return;
    const player = phase.players.find((p) => p.id === id);
    if (!player || player.team !== 'home' || id === settled.carrier?.id) return showToast('Tap a Blue teammate to pass to.');
    const best = quizLanes[0];
    const mine = settled.lanes.find((l) => l.to.id === id);
    if (!best || !mine) return;
    const praise = (l: Lane) =>
      [
        l.breaks ? `it goes through the ${l.breaks} line` : l.packing > 0 ? `it takes ${l.packing} opponent${l.packing === 1 ? '' : 's'} out of the game` : l.progress < -3 ? 'it is a safe way out of pressure' : 'it keeps the ball safely',
        `Blue ${l.to.number} has ${Math.round(l.space)} m of space`,
      ].join(' and ');
    if (mine === best || (mine.status === 'open' && best.score - mine.score < 0.6)) {
      setMarks({ [id]: 'good' });
      const safe = quizLanes.find((l) => l.status === 'open');
      const risk = mine.status === 'risky' ? ` It is a risky pass${mine.blocker ? `: ${label(mine.blocker)} is close to the lane` : ''}.${safe ? ` The safe choice is Blue ${safe.to.number}.` : ''}` : '';
      setQuiz({ done: true, tone: 'good', text: `Yes. The board rates this pass highest: ${praise(mine)}.${risk}` });
    } else {
      const ok = mine.status === 'open' && !mine.offside;
      setMarks({ [id]: ok ? 'good' : 'bad', [best.to.id]: 'good' });
      setQuiz({
        done: true,
        tone: ok ? 'ok' : 'bad',
        text: `${describeLane(mine)} The board prefers Blue ${best.to.number}: ${praise(best)}${best.status === 'risky' ? ', but it is the riskier pass' : ''}.`,
      });
    }
    setFocus([best.to.id]);
  };

  function endQuiz() {
    setQuiz(null);
    setMarks({});
    setFocus([]);
  }

  // ---------- Level check, tour, Coach Pack ----------
  const startLevel = () => {
    const ids = levelTestFor(game);
    setResult(false);
    setHelp(false);
    setTour(null);
    setTest({ ids, i: 0, results: {} });
    openChallenge(ids[0], true);
  };

  const nextInLevel = () => {
    if (!test) return;
    const n = test.i + 1;
    if (n < test.ids.length) {
      setTest({ ...test, i: n });
      openChallenge(test.ids[n], true);
      return;
    }
    setProgress((p) => ({ ...p, level: test.results }));
    setTest(null);
    setChallengeId(null);
    setLessonId(null);
    setMarks({});
    setFocus([]);
    setMode('learn');
    setResult(true);
  };

  const startTour = () => {
    setHelp(false);
    setResult(false);
    switchMode('board');
    setPanelOpen(true);
    setTour(0);
  };

  const endTour = () => {
    setTour(null);
    setProgress((p) => ({ ...p, toured: true }));
  };

  const wantPack = () => {
    setProgress((p) => ({ ...p, wantsPack: true }));
    if (PACK.interestUrl) window.open(PACK.interestUrl, '_blank', 'noopener');
  };

  // ---------- Mode switching ----------
  const switchMode = (m: Mode) => {
    setTest(null);
    setPlaying(false);
    setQuiz(null);
    setDeadline(null);
    setSelectedId(null);
    setFocus([]);
    setActiveInsight(null);
    setMarks({});
    setTool('select');
    setMode(m);
    if (m === 'learn' && lessonId) loadStep(lessonId, Math.min(step, lessonById(lessonId)!.steps.length - 1));
    if (m === 'train' && challengeId) openChallenge(challengeId);
  };

  const dismissWelcome = (m: 'level' | 'board' | 'learn') => {
    setWelcome(false);
    setProgress((p) => ({ ...p, welcomed: true, format: game }));
    if (board.format !== game && board.phases.length === 1 && past.current.length === 0) {
      setBoard((b) => ({ ...createDefaultBoard(game), id: b.id }));
      setPhaseIndex(0);
    }
    if (m === 'learn') openLesson(game === '7v7' ? 'small-pitch' : LESSONS[0].id);
    else if (m === 'level') startLevel();
    else {
      setMode('board');
      setPanelOpen(true);
      if (!progress.toured) setTour(0);
    }
  };

  const onInsight = (ins: Insight) => {
    if (activeInsight === ins.id) {
      setActiveInsight(null);
      setFocus([]);
      return;
    }
    setActiveInsight(ins.id);
    setFocus(ins.focus ?? []);
    if (ins.lens && !boardLenses.includes(ins.lens)) setBoardLenses((l) => [...l, ins.lens!]);
  };

  const toggle = (set: (fn: (l: LensId[]) => LensId[]) => void) => (id: LensId) =>
    set((l) => (l.includes(id) ? l.filter((x) => x !== id) : [...l, id]));

  // ---------- Keyboard ----------
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT')) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' && mode === 'board') {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      } else if (e.key === 'ArrowRight') {
        if (lesson) goStep(step + 1);
        else if (mode === 'board') selectPhase(Math.min(idx + 1, board.phases.length - 1));
      } else if (e.key === 'ArrowLeft') {
        if (lesson) goStep(step - 1);
        else if (mode === 'board') selectPhase(Math.max(idx - 1, 0));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const quizHides = quiz && !quiz.done;
  const lenses: LensId[] = staged ? stageLenses : mode === 'board' ? (quizHides ? boardLenses.filter((l) => l !== 'lanes') : quiz ? [...new Set<LensId>([...boardLenses, 'lanes'])] : boardLenses) : [];
  const movable = challenge ? new Set(challenge.kind === 'move' ? challenge.movable : []) : null;
  const interactive = !playing && !tween.moving && (mode === 'board' || staged !== null);
  const selected = mode === 'board' ? (phase.players.find((p) => p.id === selectedId) ?? null) : null;
  const lessonsDone = LESSONS.filter((l) => progress.lessons[l.id]?.done).length;
  const challengesDone = CHALLENGES.filter((c) => progress.challenges[c.id]?.done).length;

  const TABS: { id: Mode; label: string; icon: typeof BookOpen; badge?: string }[] = [
    { id: 'board', label: 'Board', icon: ClipboardList },
    { id: 'learn', label: 'Learn', icon: BookOpen, badge: `${lessonsDone}/${LESSONS.length}` },
    { id: 'train', label: 'Train', icon: Target, badge: `${challengesDone}/${CHALLENGES.length}` },
  ];
  const headBtn = 'flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:text-white';

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-slate-950 pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] pt-[env(safe-area-inset-top)] text-white">
      {/* ---------- Header ---------- */}
      <header className="flex shrink-0 items-center gap-2 border-b border-slate-700/70 bg-slate-900 px-2 py-1.5">
        <nav className="flex shrink-0 overflow-hidden rounded-xl border border-slate-700" aria-label="Mode">
          {TABS.map(({ id, label: text, icon: Icon, badge }) => (
            <button
              key={id}
              type="button"
              onClick={() => switchMode(id)}
              aria-pressed={mode === id}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold ${mode === id ? 'bg-emerald-500 text-white' : 'bg-slate-800 text-slate-300 hover:text-white'}`}
            >
              <Icon size={15} className="max-sm:hidden" /> {text}
              {badge && <span className={`rounded-full px-1.5 text-[11px] ${mode === id ? 'bg-emerald-700/70' : 'bg-slate-700'} max-sm:hidden`}>{badge}</span>}
            </button>
          ))}
        </nav>

        {mode === 'board' && (
          <>
            <input
              value={board.title}
              onChange={(e) => setBoard((b) => ({ ...b, title: e.target.value }))}
              aria-label="Board title"
              placeholder="Board title"
              className="min-w-0 max-w-48 flex-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-bold outline-none focus:border-emerald-400 max-sm:hidden"
            />
            <div className="relative">
              <button type="button" onClick={() => { setSavedOpen((v) => !v); setConfirmDelete(null); }} aria-expanded={savedOpen} className={headBtn}>
                <FolderOpen size={15} /> <span className="max-sm:hidden">Boards</span>
                <ChevronDown size={13} className={`transition-transform ${savedOpen ? 'rotate-180' : ''}`} />
              </button>
              {savedOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setSavedOpen(false)} />
                  <div className="absolute left-0 top-full z-50 mt-1 max-h-[70vh] w-72 overflow-y-auto rounded-xl border border-slate-700 bg-slate-900 p-2 shadow-2xl">
                    <button type="button" onClick={newBoard} className="mb-1 flex w-full items-center gap-2 rounded-lg bg-emerald-500 px-2.5 py-2 text-xs font-bold text-white hover:bg-emerald-400">
                      <Plus size={15} /> New board
                    </button>
                    {savedBoards.map((b) => (
                      <div key={b.id} className={`flex items-center gap-2 rounded-lg px-2 py-1.5 ${b.id === board.id ? 'bg-slate-800' : 'hover:bg-slate-800/60'}`}>
                        <button type="button" onClick={() => loadBoard(b)} className="min-w-0 flex-1 text-left">
                          <span className="block truncate text-xs font-semibold">{b.title || 'Untitled'}</span>
                          <span className="block text-[11px] text-slate-400">
                            {b.format} · {b.phases.length} phase{b.phases.length === 1 ? '' : 's'} · {new Date(b.updatedAt).toLocaleDateString()}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => removeBoard(b.id)}
                          aria-label={confirmDelete === b.id ? `Confirm delete ${b.title}` : `Delete ${b.title}`}
                          className={`flex items-center gap-1 rounded p-1 text-[12px] font-bold ${confirmDelete === b.id ? 'bg-red-500/20 text-red-300' : 'text-slate-400 hover:text-red-300'}`}
                        >
                          <Trash2 size={14} /> {confirmDelete === b.id ? 'Delete?' : null}
                        </button>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </>
        )}

        <div className="flex-1" />

        {mode === 'board' && (
          <button type="button" onClick={shareLink} className={headBtn} title="Copy a link to this board">
            <Share2 size={15} /> <span className="max-sm:hidden">Share</span>
          </button>
        )}
        <button type="button" onClick={() => setHelp(true)} className={headBtn} title="How to use the board" aria-label="Help">
          <HelpCircle size={15} />
        </button>
        <button
          type="button"
          onClick={() => setPanelOpen((v) => !v)}
          aria-pressed={panelOpen}
          title={panelOpen ? 'Hide the coach panel' : 'Show the coach panel'}
          aria-label={panelOpen ? 'Hide the coach panel' : 'Show the coach panel'}
          className={headBtn}
        >
          {panelOpen ? <PanelRightClose size={15} /> : <PanelRightOpen size={15} />}
        </button>
      </header>

      {/* ---------- Body ---------- */}
      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        {mode === 'board' && (
          <ToolDock
            tool={tool}
            onToolChange={setTool}
            color={color}
            onColorChange={setColor}
            onUndo={undo}
            onRedo={redo}
            canUndo={past.current.length > 0}
            canRedo={future.current.length > 0}
            onClearDrawings={clearDrawings}
            hasDrawings={phase.annotations.length > 0}
          />
        )}

        <main className="flex min-h-0 min-w-0 flex-col max-md:flex-none md:flex-1">
          <div className="min-h-0 p-1.5 max-md:aspect-[3/2] max-md:max-h-[50dvh] max-md:w-full sm:p-2 md:flex-1">
            <div className="h-full w-full overflow-hidden rounded-2xl bg-[#14532d] shadow-lg shadow-black/30 ring-1 ring-white/10">
              <Pitch
                format={format}
                scene={scene}
                analysis={analysis}
                control={lenses.includes('control') ? control : null}
                lenses={lenses}
                tool={mode === 'board' ? tool : 'select'}
                color={color}
                showAwayTeam={showAway}
                interactive={interactive}
                movable={movable}
                ballMovable={!challenge}
                highlight={focus}
                selectedId={selected?.id ?? null}
                marks={staged || quiz ? marks : {}}
                annotationOpacity={tween.progress}
                onGestureStart={gestureStart}
                onMovePlayer={movePlayer}
                onMoveBall={moveBall}
                onAddAnnotation={addAnnotation}
                onEraseAnnotation={eraseAnnotation}
                onTapPlayer={(id) => {
                  if (challenge) answer(id);
                  else if (quiz) { if (id) answerQuiz(id); }
                  else if (mode === 'board') setSelectedId(id);
                }}
              />
            </div>
          </div>
          {mode === 'board' && (
            <Timeline
              phases={board.phases}
              current={idx}
              onSelect={selectPhase}
              onAdd={addPhase}
              onDelete={deletePhase}
              onMove={movePhase}
              onRename={(i, name) => patchPhase(i, { name })}
              onNotes={(i, notes) => patchPhase(i, { notes })}
              playing={playing}
              onTogglePlay={togglePlay}
              loop={loop}
              onToggleLoop={() => setLoop((v) => !v)}
              speed={speed}
              onSpeed={setSpeed}
              notesOpen={notesOpen}
              onToggleNotes={() => setNotesOpen((v) => !v)}
            />
          )}
        </main>

        {panelOpen && (
          <aside className="min-h-0 flex-1 overflow-y-auto border-slate-700/70 bg-slate-900 max-md:border-t md:w-80 md:flex-none md:border-l lg:w-96">
            {mode === 'board' && tour !== null && (
              <TourCard
                step={tour}
                onNext={() => setTour((t) => (t === null ? t : Math.min(t + 1, TOUR.length - 1)))}
                onSkip={endTour}
                onLevel={
                  progress.level
                    ? undefined
                    : () => {
                        endTour();
                        startLevel();
                      }
                }
              />
            )}
            {mode === 'board' && (
              <BoardPanel
                analysis={settled}
                control={control}
                insights={insights}
                activeInsight={activeInsight}
                onInsight={onInsight}
                lenses={boardLenses}
                onToggleLens={(id) => {
                  toggle(setBoardLenses)(id);
                  if (tour === 1) setTour(2);
                }}
                selected={selected}
                onEditPlayer={editPlayer}
                onDeselect={() => setSelectedId(null)}
                format={board.format}
                onFormat={changeFormat}
                homeFormation={board.homeFormation ?? defaultFormation(board.format, 'home')}
                awayFormation={board.awayFormation ?? defaultFormation(board.format, 'away')}
                onFormation={applyFormation}
                showAway={board.showAwayTeam}
                onToggleAway={() => setBoard((b) => ({ ...b, showAwayTeam: !b.showAwayTeam }))}
                offside={offsideRule}
                onToggleOffside={() => setBoard((b) => ({ ...b, offside: !(b.offside ?? b.format === '11v11') }))}
                quiz={quiz}
                canQuiz={canQuiz}
                onStartQuiz={startQuiz}
                onEndQuiz={endQuiz}
              />
            )}
            {mode === 'learn' && (
              <LearnPanel
                progress={progress}
                lesson={lesson}
                step={step}
                onOpen={(id) => openLesson(id)}
                onClose={() => setLessonId(null)}
                onStep={goStep}
                onNote={setNote}
                onFinish={finishLesson}
                onChallenge={(id) => openChallenge(id)}
                onLevel={startLevel}
                unlocked={unlocked}
                lenses={stageLenses}
                onToggleLens={toggle(setStageLenses)}
                offsideRule={offsideRule}
              />
            )}
            {mode === 'train' && (
              <TrainPanel
                progress={progress}
                challenge={challenge}
                solved={solved}
                attempts={attempts}
                feedback={feedback}
                goals={goals}
                onOpen={(id) => openChallenge(id)}
                onClose={() => {
                  setTest(null);
                  setChallengeId(null);
                }}
                onReset={() => challenge && openChallenge(challenge.id)}
                unlocked={unlocked}
                test={test ? { index: test.i, total: test.ids.length } : null}
                onTestNext={nextInLevel}
                onShowAnswer={showAnswer}
                onLesson={(id) => openLesson(id)}
                timed={Boolean(progress.timed)}
                onToggleTimed={() => setProgress((p) => ({ ...p, timed: !p.timed }))}
                deadline={deadline}
                timeLimit={TIME_LIMIT}
              />
            )}
          </aside>
        )}
      </div>

      {/* ---------- Welcome ---------- */}
      {welcome && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-5 shadow-2xl" role="dialog" aria-label="Welcome">
            <h1 className="text-lg font-bold">A tactic board that coaches you back</h1>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-300">
              Move players and the board tells you what a coach would see: open passes, gaps, who is free.
            </p>
            <p className="mt-4 text-xs font-bold uppercase tracking-wider text-slate-400">Which game do you play?</p>
            <div className="mt-1.5 grid grid-cols-2 gap-2">
              {(
                [
                  ['7v7', 'Small pitch', 'Often no offside'],
                  ['11v11', 'Full pitch', 'With offside'],
                ] as const
              ).map(([f, a, b]) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setGame(f)}
                  aria-pressed={game === f}
                  className={`rounded-xl border p-2.5 text-left ${game === f ? 'border-emerald-400 bg-emerald-500/15' : 'border-slate-700 hover:border-slate-500'}`}
                >
                  <span className="block text-sm font-bold">{f}</span>
                  <span className="block text-[12px] text-slate-400">
                    {a} · {b}
                  </span>
                </button>
              ))}
            </div>
            <p className="mt-4 text-xs font-bold uppercase tracking-wider text-slate-400">Where do you want to start?</p>
            <div className="mt-1.5 space-y-2">
              {(
                [
                  ['level', Gauge, 'Find my level', 'Four quick situations, about a minute. Then the app tells you which lessons fit you.'],
                  ['board', ClipboardList, 'Go to the board', 'A free board with live feedback, with a short tour. Build and animate your own ideas.'],
                  ['learn', BookOpen, 'Browse the lessons', `${LESSONS.length} short lessons, from the basics to pressing, with a part for 7v7.`],
                ] as const
              ).map(([m, Icon, title, text], i) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => dismissWelcome(m)}
                  className={`flex w-full items-start gap-3 rounded-xl border p-3 text-left ${i === 0 ? 'border-emerald-400 bg-emerald-500/15 hover:bg-emerald-500/25' : 'border-slate-700 hover:border-slate-500'}`}
                >
                  <Icon size={20} className={`mt-0.5 shrink-0 ${i === 0 ? 'text-emerald-300' : 'text-slate-300'}`} />
                  <span>
                    <span className="block text-sm font-bold">{title}</span>
                    <span className="block text-xs leading-relaxed text-slate-400">{text}</span>
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {result && (
        <LevelResult
          progress={progress}
          onLesson={(id) => openLesson(id)}
          onBoard={() => {
            setResult(false);
            switchMode('board');
            setPanelOpen(true);
            if (!progress.toured) setTour(0);
          }}
        />
      )}

      {help && <HelpSheet onClose={() => setHelp(false)} onTour={startTour} onLevel={startLevel} />}

      {pack && <PackSheet wanted={pack.wanted} weak={pack.weak} asked={Boolean(progress.wantsPack)} onWant={wantPack} onClose={() => setPack(null)} />}

      {toast && (
        <div className="pointer-events-none fixed bottom-20 left-1/2 z-50 max-w-[90vw] -translate-x-1/2 rounded-full bg-slate-950 px-4 py-2 text-center text-xs font-semibold text-white shadow-2xl ring-1 ring-slate-600" role="status">
          {toast}
        </div>
      )}
    </div>
  );
}
