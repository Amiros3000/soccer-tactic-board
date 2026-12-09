import { describe, expect, it } from 'vitest';
import { analyze } from '../analysis/engine';
import { buildInsights } from '../analysis/insights';
import { CHALLENGES } from '../data/challenges';
import { canOpenChallenge, canOpenLesson, isChallengeFree, isLessonFree, levelTestFor, packChallenges, packLessons, recommend, summarizeLevel } from '../data/access';
import { LESSONS } from '../data/lessons';
import { applyStep, buildScene, buildSequence, formatOf, offsideOf } from '../data/scene';
import type { SetupSpec } from '../data/scene';
import { PITCH, dist, toMetres } from '../lib/pitch';
import type { Scene } from '../types/tactics';

const A = (scene: Scene, setup?: SetupSpec) => analyze(formatOf(setup), scene, true, offsideOf(setup));
const lane = (scene: Scene, to: string) => A(scene).lanes.find((l) => l.to.id === to)!;
const scenesOf = (id: string) => {
  const l = LESSONS.find((x) => x.id === id)!;
  return buildSequence(l.setup, l.steps, id);
};

function sane(scene: Scene, name: string, setup?: SetupSpec) {
  const spec = PITCH[formatOf(setup)];
  for (const p of scene.players) {
    expect(p.x, `${name} ${p.id} x`).toBeGreaterThanOrEqual(1);
    expect(p.x, `${name} ${p.id} x`).toBeLessThanOrEqual(99);
    expect(p.y, `${name} ${p.id} y`).toBeGreaterThanOrEqual(1);
    expect(p.y, `${name} ${p.id} y`).toBeLessThanOrEqual(99);
  }
  for (let i = 0; i < scene.players.length; i++)
    for (let j = i + 1; j < scene.players.length; j++) {
      const d = dist(toMetres(spec, scene.players[i]), toMetres(spec, scene.players[j]));
      expect(d, `${name}: ${scene.players[i].id} overlaps ${scene.players[j].id}`).toBeGreaterThan(3.1 * spec.k);
    }
}

describe('lessons', () => {
  for (const l of LESSONS) {
    it(`${l.id}: scenes are valid`, () => {
      const scenes = buildSequence(l.setup, l.steps, l.id);
      scenes.forEach((s, i) => {
        sane(s, `${l.id}[${i}]`, l.setup);
        expect(A(s, l.setup).carrier, `${l.id}[${i}] has a ball carrier`).not.toBeNull();
        for (const f of l.steps[i].focus ?? []) expect(s.players.some((p) => p.id === f)).toBe(true);
      });
      for (const c of l.challenges) expect(CHALLENGES.some((x) => x.id === c), c).toBe(true);
    });
  }

  it('big-pitch: narrow then wide, lane to the striker opens', () => {
    const s = scenesOf('big-pitch');
    expect(A(s[0]).shape.home.width).toBeLessThan(30);
    expect(A(s[0]).lanes.filter((l) => l.status === 'open' && l.progress > 4).length).toBe(0);
    expect(A(s[1]).shape.home.width).toBeGreaterThan(58);
    expect(lane(s[2], 'h9').status).toBe('open');
  });

  it('small-pitch: stretched then compact then shifted', () => {
    const s = scenesOf('small-pitch');
    expect(A(s[0]).shape.home.depth).toBeGreaterThan(40);
    expect(buildInsights(A(s[0])).some((i) => i.id === 'gap')).toBe(true);
    expect(A(s[1]).shape.home.depth).toBeLessThan(26);
    expect(buildInsights(A(s[2])).some((i) => i.id === 'shift')).toBe(false);
  });

  it('lanes: blocked, open, blocked again', () => {
    const s = scenesOf('lanes');
    expect(lane(s[0], 'h6').status).toBe('blocked');
    expect(lane(s[0], 'h6').blocker?.id).toBe('a10');
    expect(lane(s[1], 'h6').status).toBe('open');
    expect(lane(s[2], 'h6').status).toBe('blocked');
  });

  it('between-lines: U-shape has no forward pass, pocket pass breaks the midfield', () => {
    const s = scenesOf('between-lines');
    expect(buildInsights(A(s[0])).some((i) => i.id === 'no-forward')).toBe(true);
    expect(lane(s[0], 'h9').status).toBe('blocked');
    const l = lane(s[1], 'h10');
    expect(l.status).toBe('open');
    expect(l.packing).toBe(6);
    expect(l.breaks).toBe('midfield');
  });

  it('third-man: direct blocked, wall open, lay-off open', () => {
    const s = scenesOf('third-man');
    expect(lane(s[0], 'h8').status).toBe('blocked');
    expect(lane(s[0], 'h6').status).toBe('open');
    expect(lane(s[1], 'h8').status).toBe('open');
  });

  it('two-v-one: overlap and underlap are open and onside', () => {
    const s = scenesOf('two-v-one');
    for (const i of [1, 2]) {
      expect(lane(s[i], 'h2').status, `step ${i}`).toBe('open');
      expect(lane(s[i], 'h2').offside, `step ${i}`).toBe(false);
    }
  });

  it('pressing: no pressure, then every short pass closed', () => {
    const s = scenesOf('pressing');
    expect(A(s[0]).pressure.dist).toBeGreaterThan(8);
    const a = A(s[1]);
    expect(a.pressure.dist).toBeLessThan(4);
    // The long pass back to the goalkeeper stays on: a press forces play backward, it cannot close everything.
    expect(a.lanes.filter((l) => l.status === 'open' && l.progress > -10).map((l) => l.to.id)).toEqual([]);
  });

  it('offside-line: onside, offside, onside', () => {
    const s = scenesOf('offside-line');
    const off = (i: number) => A(s[i]).offside.away.players.map((p) => p.id);
    expect(off(0)).toEqual([]);
    expect(buildInsights(A(s[0])).some((i) => i.id === 'stagger')).toBe(true);
    expect(off(1)).toEqual(['a9']);
    expect(off(2)).toEqual([]);
  });

  it('no-offside: striker high stretches Red and opens the pocket pass', () => {
    const l = LESSONS.find((x) => x.id === 'no-offside')!;
    const s = scenesOf('no-offside').map((x) => A(x, l.setup));
    expect(s[1].shape.away.depth).toBeGreaterThan(s[0].shape.away.depth + 6);
    expect(s[1].offside.home.players).toEqual([]);
    const pass = s[2].lanes.find((x) => x.to.id === 'h4')!;
    expect(pass.status).toBe('open');
    expect(pass.packing).toBe(3);
    expect(buildInsights(s[1]).some((i) => i.id === 'depth-used')).toBe(true);
  });

  it('goal-hanger: flagged, then marked', () => {
    const l = LESSONS.find((x) => x.id === 'goal-hanger')!;
    const s = scenesOf('goal-hanger').map((x) => A(x, l.setup));
    expect(buildInsights(s[0]).some((i) => i.id === 'goal-hanger')).toBe(true);
    expect(buildInsights(s[1]).some((i) => i.id === 'goal-hanger')).toBe(false);
    expect(s[2].pressure.dist).toBeLessThan(2.5);
    expect(s[2].carrier?.id).toBe('a6');
  });

  it('swarm: outnumbered at the ball, outlet open, far side free', () => {
    const l = LESSONS.find((x) => x.id === 'swarm')!;
    const s = scenesOf('swarm').map((x) => A(x, l.setup));
    expect(s[0].around.away.length).toBe(5);
    expect(s[0].around.home.length).toBe(3);
    expect(s[0].lanes.find((x) => x.to.id === 'h2')!.status).toBe('open');
    expect(s[2].carrier?.id).toBe('h5');
    expect(s[2].pressure.dist).toBeGreaterThan(8);
  });

  it('hold-shape: chasing leaves the wings free, shape covers them', () => {
    const l = LESSONS.find((x) => x.id === 'hold-shape')!;
    const s = scenesOf('hold-shape').map((x) => A(x, l.setup));
    const open = (i: number) => s[i].lanes.filter((x) => x.status === 'open' && ['a5', 'a6'].includes(x.to.id)).length;
    expect(open(0)).toBe(2);
    expect(open(1)).toBe(0);
    expect(s[2].carrier?.id).toBe('h6');
  });

  it('rest-defence: counter-press closes forward passes', () => {
    const s = scenesOf('rest-defence');
    expect(A(s[0]).offside.home.players).toEqual([]);
    const a = A(s[1]);
    expect(a.pressure.dist).toBeLessThan(4);
    expect(a.lanes.filter((l) => l.status === 'open' && l.progress > 3).map((l) => l.to.id)).toEqual([]);
  });
});

describe('challenges', () => {
  for (const c of CHALLENGES) {
    it(`${c.id}`, () => {
      const scene = buildScene(c.setup, c.id);
      sane(scene, c.id, c.setup);
      const a = A(scene, c.setup);
      expect(LESSONS.some((l) => l.id === c.lesson)).toBe(true);
      expect(a.carrier, 'carrier').not.toBeNull();
      if (c.kind === 'pass') {
        expect(a.carrier!.team).toBe('home');
        const best = a.lanes.find((l) => l.to.id === c.best)!;
        expect(best.status, 'best pass').toBe('open');
        for (const [id, text] of Object.entries(c.why)) {
          const l = a.lanes.find((x) => x.to.id === id)!;
          expect(l, id).toBeDefined();
          if (text.startsWith('Blocked')) expect(l.status, `${id} should be blocked`).toBe('blocked');
          else if (text.startsWith('Safe')) expect(l.status, `${id} should be open`).toBe('open');
        }
        // Nothing the engine rates clearly higher than the intended answer.
        const top = a.lanes[0];
        expect(top.to.id === c.best || top.score - best.score < 1.5, `engine prefers ${top.to.id} (${top.score.toFixed(1)} v ${best.score.toFixed(1)})`).toBe(true);
      } else if (c.kind === 'pick') {
        for (const id of [...c.answers, ...Object.keys(c.why)]) expect(scene.players.some((p) => p.id === id), id).toBe(true);
        if (c.id === 'spot-offside') expect(a.offside.away.players.map((p) => p.id)).toEqual(c.answers);
      } else {
        expect(c.goals.every((g) => g.test(a)), 'start must not already be solved').toBe(false);
        const solved = applyStep(scene, { move: c.solution }, 'sol');
        sane(solved, `${c.id} solution`, c.setup);
        for (const g of c.goals) expect(g.test(A(solved, c.setup)), g.label).toBe(true);
        for (const id of Object.keys(c.solution)) expect(c.movable).toContain(id);
      }
    });
  }
});

describe('free content and the level check', () => {
  const blank = { lessons: {}, challenges: {}, welcomed: true };

  it('Foundations and one 7v7 lesson are free, the rest is in the pack', () => {
    for (const l of LESSONS.filter((x) => x.group === 'Foundations')) expect(isLessonFree(l), l.id).toBe(true);
    expect(LESSONS.some((l) => l.group === '7v7 and messy games' && isLessonFree(l))).toBe(true);
    expect(packLessons().length).toBeGreaterThan(0);
    expect(packLessons().length + LESSONS.filter(isLessonFree).length).toBe(LESSONS.length);
  });

  it('every challenge a free lesson links to is free', () => {
    for (const l of LESSONS.filter(isLessonFree))
      for (const id of l.challenges) expect(canOpenChallenge(id, false), `${l.id} -> ${id}`).toBe(true);
  });

  it('the pack opens everything', () => {
    for (const l of LESSONS) expect(canOpenLesson(l.id, true)).toBe(true);
    for (const c of CHALLENGES) expect(canOpenChallenge(c.id, true)).toBe(true);
    expect(packChallenges().every((c) => !canOpenChallenge(c.id, false))).toBe(true);
  });

  for (const format of ['7v7', '11v11'] as const) {
    it(`${format} level check: free challenges, one per lesson, and at most one that needs dragging`, () => {
      const cs = levelTestFor(format).map((id) => CHALLENGES.find((c) => c.id === id)!);
      expect(cs.every(Boolean)).toBe(true);
      expect(cs.every(isChallengeFree)).toBe(true);
      expect(new Set(cs.map((c) => c.lesson)).size).toBe(cs.length);
      expect(cs.filter((c) => c.kind === 'move').length).toBeLessThanOrEqual(1);
      if (format === '11v11') for (const c of cs) expect(formatOf(c.setup), c.id).toBe('11v11');
    });
  }

  it('recommends the missed topics first and always something free', () => {
    const level = { compact: true, 'escape-swarm': true, 'line-breaker': false, 'who-covers': false };
    const recs = recommend({ ...blank, level });
    expect(recs.slice(0, 2).map((r) => r.lesson.id)).toEqual(['between-lines', 'cover']);
    expect(recs.slice(0, 2).every((r) => r.weak)).toBe(true);
    expect(recs.some((r) => isLessonFree(r.lesson))).toBe(true);
    expect(summarizeLevel(level).score).toBe(2);
  });

  it('a perfect level check still gets a next step, and finished lessons are skipped', () => {
    const level = { compact: true, 'escape-swarm': true, 'line-breaker': true, 'who-covers': true };
    const recs = recommend({ ...blank, level, lessons: { map: { done: true } } });
    expect(recs.length).toBe(3);
    expect(recs.some((r) => r.lesson.id === 'map')).toBe(false);
    expect(recs.every((r) => !r.weak)).toBe(true);
  });
});
