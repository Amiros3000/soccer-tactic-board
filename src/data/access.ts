// What is free, what belongs to the Coach Pack, and the level check that recommends lessons.
import type { PitchFormat } from '../types/tactics';
import type { Progress } from '../utils/progress';
import { CHALLENGES, challengeById } from './challenges';
import type { Challenge } from './challenges';
import { LESSONS, lessonById } from './lessons';
import type { Lesson } from './lessons';

/**
 * The paid part. It is not on sale yet: "I want this" only records interest.
 * `price` is shown on the unlock sheet when set, for example '$4.99 once'.
 * `interestUrl` is a form (Tally, Google Forms...) opened when someone says they want the pack.
 * Without it you cannot count how many people asked, because the app has no server.
 */
export const PACK = {
  name: 'Coach Pack',
  price: '$4.99, paid once',
  interestUrl: '',
};

/**
 * The level check: one quick situation per topic, so every miss points at one lesson.
 * The taps come first and the one that needs dragging comes last.
 * 11v11 players get an offside question instead of the 7v7 swarm.
 */
const LEVEL_TEST: Record<PitchFormat, string[]> = {
  '7v7': ['escape-swarm', 'line-breaker', 'who-covers', 'compact'],
  '11v11': ['spot-offside', 'line-breaker', 'who-covers', 'compact'],
};

export const levelTestFor = (format: PitchFormat): string[] => LEVEL_TEST[format];

const TEST_IDS = new Set(Object.values(LEVEL_TEST).flat());

export const isLessonFree = (l: Lesson): boolean => Boolean(l.free);

/** A challenge is free when its lesson is free, or when it is part of the level check. */
export const isChallengeFree = (c: Challenge): boolean => TEST_IDS.has(c.id) || Boolean(lessonById(c.lesson)?.free);

export const canOpenLesson = (id: string, unlocked: boolean): boolean => {
  const l = lessonById(id);
  return Boolean(l) && (unlocked || isLessonFree(l!));
};

export const canOpenChallenge = (id: string, unlocked: boolean): boolean => {
  const c = challengeById(id);
  return Boolean(c) && (unlocked || isChallengeFree(c!));
};

export const packLessons = (): Lesson[] => LESSONS.filter((l) => !isLessonFree(l));
export const packChallenges = (): Challenge[] => CHALLENGES.filter((c) => !isChallengeFree(c));

export interface LevelRow {
  challenge: Challenge;
  lesson: Lesson;
  right: boolean;
}

export interface LevelSummary {
  rows: LevelRow[];
  score: number;
  title: string;
  text: string;
}

export function summarizeLevel(results: Record<string, boolean>): LevelSummary {
  const rows: LevelRow[] = [];
  for (const [id, right] of Object.entries(results)) {
    const challenge = challengeById(id);
    const lesson = challenge && lessonById(challenge.lesson);
    if (challenge && lesson) rows.push({ challenge, lesson, right });
  }
  const score = rows.filter((r) => r.right).length;
  const share = rows.length ? score / rows.length : 0;
  const [title, text] =
    share === 1
      ? ['You read the game well', 'You saw every picture at the first look. Go for the harder ideas: the third man, pressing, rest defence.']
      : share >= 0.5
        ? ['You see the basics', 'You have the main ideas. The lessons below close the gaps the check found.']
        : ['A good place to start', 'These ideas are new to you, and that is fine. Start with the first lesson below and go in order.'];
  return { rows, score, title, text };
}

export interface Recommendation {
  lesson: Lesson;
  /** The level check missed on this topic. */
  weak: boolean;
}

/**
 * Up to `max` lessons to do next: the topics missed in the level check first, then the next
 * lessons in order. There is always one free lesson in the list while one is left to do.
 */
export function recommend(progress: Progress, max = 3): Recommendation[] {
  const done = (l: Lesson) => Boolean(progress.lessons[l.id]?.done);
  const weakIds = new Set(
    summarizeLevel(progress.level ?? {})
      .rows.filter((r) => !r.right)
      .map((r) => r.lesson.id),
  );
  const open = LESSONS.filter((l) => !done(l));
  const weak = open.filter((l) => weakIds.has(l.id));
  const rest = open.filter((l) => !weakIds.has(l.id));
  const picked = [...weak, ...rest].slice(0, max);
  const usable = (l: Lesson) => progress.unlocked || isLessonFree(l);
  if (picked.length > 0 && !picked.some(usable)) {
    const free = open.find(usable);
    if (free) picked[picked.length - 1] = free;
  }
  return picked.map((lesson) => ({ lesson, weak: weakIds.has(lesson.id) }));
}
