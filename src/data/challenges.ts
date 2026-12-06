import type { LensId } from '../types/tactics';
import { dist } from '../lib/pitch';
import type { Analysis, AP } from '../analysis/engine';
import type { SetupSpec, XY } from './scene';
import { LESSONS } from './lessons';

interface Base {
  id: string;
  title: string;
  lesson: string;
  level: 1 | 2 | 3;
  /** What the player is asked to do. */
  prompt: string;
  setup: SetupSpec;
  /** Lenses shown while solving. Keep this small: the point is to read the picture yourself. */
  lenses: LensId[];
  /** Lenses switched on after answering, to show why. */
  reveal: LensId[];
  hint: string;
  /** The lesson behind the answer. */
  explain: string;
}

/** Tap the teammate you would pass to. */
export interface PassChallenge extends Base {
  kind: 'pass';
  best: string;
  /** Other answers that are fine, but not the best. */
  ok?: string[];
  why: Record<string, string>;
}

/** Tap the player who answers the question. */
export interface PickChallenge extends Base {
  kind: 'pick';
  answers: string[];
  why: Record<string, string>;
  fallback: string;
}

export interface Goal {
  label: string;
  test: (a: Analysis) => boolean;
}

/** Drag players until every goal is met. */
export interface MoveChallenge extends Base {
  kind: 'move';
  movable: string[];
  goals: Goal[];
  solution: Record<string, XY>;
}

export type Challenge = PassChallenge | PickChallenge | MoveChallenge;

const P = (a: Analysis, id: string): AP => {
  const p = a.players.find((x) => x.id === id);
  if (!p) throw new Error(`Unknown player ${id}`);
  return p;
};
const lane = (a: Analysis, to: string) => a.lanes.find((l) => l.to.id === to);
const nearestOpp = (a: Analysis, p: AP) => Math.min(...a.players.filter((o) => o.team !== p.team).map((o) => dist(o, p)));

const setupOf = (lessonId: string, step: number): SetupSpec => {
  const lesson = LESSONS.find((l) => l.id === lessonId)!;
  let move = { ...lesson.setup.move };
  let ball = lesson.setup.ball;
  for (let i = 0; i <= step; i++) {
    move = { ...move, ...lesson.steps[i].move };
    ball = lesson.steps[i].ball ?? ball;
  }
  return { ...lesson.setup, move, ball };
};

export const CHALLENGES: Challenge[] = [
  {
    id: 'line-breaker',
    kind: 'pass',
    title: 'Find the line-breaker',
    lesson: 'between-lines',
    level: 1,
    prompt: 'You are Blue 6 and you have the ball. Tap the teammate you would pass to.',
    setup: setupOf('between-lines', 1),
    lenses: [],
    reveal: ['lanes'],
    hint: 'Which teammate is standing behind Red\'s midfield, with a clear line from the ball?',
    best: 'h10',
    ok: [],
    why: {
      h10: 'Blue 10 is between Red\'s midfield and defence and the lane is open. One pass takes six Red players out of the game.',
      h9: 'Blocked. Red 9 stands right in the lane, and Blue 9 has a centre-back on his back.',
      h8: 'Safe, but Blue 8 is still in front of Red\'s whole block. Nothing changes.',
      h2: 'Safe, but the ball stays outside Red\'s shape. Red just slides across.',
      h3: 'Safe, but the ball stays outside Red\'s shape. Red just slides across.',
      h4: 'A back pass keeps the ball, and sometimes that is right. Here a much better pass is available.',
      h5: 'A back pass keeps the ball, and sometimes that is right. Here a much better pass is available.',
      h7: 'A long ball to the winger is possible, but it is in the air for a long time and Red\'s full-back is close.',
      h11: 'Too far. A 40 m pass in the air gives Red time to get there first.',
      h1: 'Going back to the goalkeeper gives up all the ground Blue has won.',
    },
    explain: 'Before you pass sideways or backward, check between the lines first. A line-breaking pass is worth more than five safe ones.',
  },
  {
    id: 'escape-swarm',
    kind: 'pass',
    title: 'Escape the swarm',
    lesson: 'swarm',
    level: 1,
    prompt: 'You are Blue 4 and five Red players are closing in. Tap the teammate you would pass to.',
    setup: setupOf('swarm', 0),
    lenses: [],
    reveal: ['lanes', 'control'],
    hint: 'The crowd is in front of you and beside you. Where is it empty?',
    best: 'h2',
    why: {
      h2: 'Blue 2 is behind the ball and free. From there the ball goes across to the empty side in two passes. Going backward is how you get out.',
      h6: 'Blocked. Red 5 stands in the lane. Blue 6 came close to help, and that put him inside the crowd.',
      h7: 'Blocked. Red 6 is in the way, and Blue 7 has two Red players next to him.',
      h1: 'Safe, but your keeper is a long way back. Blue 2 does the same job and is closer to the free side.',
      h5: 'The right idea: Blue 5 is completely free. But it is a 26 m pass over five players while you are under pressure. Go through Blue 2 and it arrives safely.',
      h3: 'Blue 3 is free, but the pass has to fly over the crowd. Blue 2 is the simple first step.',
    },
    explain: 'Under pressure, the free player is almost always behind you or on the far side. Play back first, then the whole pitch opens.',
  },
  {
    id: 'mark-hanger',
    kind: 'move',
    title: 'Deal with the goal-hanger',
    lesson: 'goal-hanger',
    level: 2,
    prompt: 'No offside. Red 7 is waiting behind your defence. Drag Blue 2 and Blue 3 so he is marked and the middle is still covered.',
    setup: setupOf('goal-hanger', 0),
    lenses: [],
    reveal: ['shape', 'lanes'],
    hint: 'One defender goes to Red 7 and stands between him and the goal. The other stays in front, in the middle.',
    movable: ['h2', 'h3'],
    goals: [
      {
        label: 'A Blue defender is within 3 m of Red 7, on the goal side',
        test: (a) => {
          const s = P(a, 'a7');
          return ['h2', 'h3'].some((id) => dist(P(a, id), s) <= 3 && P(a, id).y >= s.y);
        },
      },
      {
        label: 'The other defender covers in front of him, in the middle (5 to 12 m away)',
        test: (a) => {
          const s = P(a, 'a7');
          return ['h2', 'h3'].some((id) => {
            const p = P(a, id);
            const d = dist(p, s);
            return p.y < s.y - 3 && d >= 5 && d <= 12 && Math.abs(p.x - a.spec.width / 2) <= 6;
          });
        },
      },
    ],
    solution: { h3: [54, 89.5], h2: [44, 72] },
    explain: 'One marks and one covers. If both had dropped, Red would have the whole middle of the pitch. The third part of the answer is not on this board: someone must press the ball.',
  },
  {
    id: 'who-presses',
    kind: 'pick',
    title: 'Who goes to the ball?',
    lesson: 'hold-shape',
    level: 1,
    prompt: 'Red\'s defender dribbles forward with the ball. Tap the one Blue player who should go and press him.',
    setup: { ...setupOf('hold-shape', 1), move: { ...setupOf('hold-shape', 1).move, h6: [50, 51] } },
    lenses: [],
    reveal: ['lanes', 'shape'],
    hint: 'The nearest player who is between the ball and your goal.',
    answers: ['h6'],
    why: {
      h6: 'Blue 6 is the nearest player in front of the ball. He presses, and everyone else stays in position behind him.',
      h7: 'Blue 7 is behind the ball. He can chase and put pressure from behind, which helps, but he cannot stop the dribble. The stop has to come from in front.',
      h4: 'If Blue 4 leaves the wing, Red 6 is free behind him. One pass and Blue is in trouble.',
      h5: 'If Blue 5 leaves the wing, Red 5 is free behind him. One pass and Blue is in trouble.',
      h2: 'A defender who steps out this early leaves Red 7 alone near your goal.',
      h3: 'A defender who steps out this early leaves Red 7 alone near your goal.',
    },
    fallback: 'Tap a Blue player.',
    explain: 'One player to the ball, the nearest one in front of it. Everybody else holds the shape. That rule alone beats most teams that play without a plan.',
  },
  {
    id: 'out-of-shadow',
    kind: 'move',
    title: 'Step out of the shadow',
    lesson: 'lanes',
    level: 1,
    prompt: 'Blue 4 has the ball but cannot find Blue 6. Drag Blue 6 to a place where he can receive.',
    setup: setupOf('lanes', 0),
    lenses: ['lanes'],
    reveal: ['lanes'],
    hint: 'The dark shape behind Red 10 is his shadow. Move Blue 6 sideways until he is out of it. Do not move next to another Red player.',
    movable: ['h6'],
    goals: [
      { label: 'The pass from Blue 4 to Blue 6 is open', test: (a) => lane(a, 'h6')?.status === 'open' },
      { label: 'Blue 6 has at least 4 m of space', test: (a) => nearestOpp(a, P(a, 'h6')) >= 4 },
      { label: 'Blue 6 is still ahead of the ball', test: (a) => (lane(a, 'h6')?.progress ?? 0) >= 6 },
    ],
    solution: { h6: [58, 62] },
    explain: 'You did not need to run far. A few metres sideways changed a blocked pass into an open one. Small movements off the ball are what make a team easy to play with.',
  },
  {
    id: 'wall-pass',
    kind: 'pass',
    title: 'Reach the free man',
    lesson: 'third-man',
    level: 2,
    prompt: 'You are Blue 4. You want the ball to reach Blue 8, who is free. Tap the player you pass to first.',
    setup: setupOf('third-man', 0),
    lenses: ['lanes'],
    reveal: ['lanes'],
    hint: 'The direct lane is blocked. Who can see both you and Blue 8?',
    best: 'h6',
    why: {
      h6: 'Blue 6 is the wall. He cannot turn, but he does not need to. One touch to Blue 8 and Blue is through.',
      h8: 'Blocked. Red 10 stands in the lane and would intercept this pass.',
      h5: 'Safe, but it moves the ball away from Blue 8. The chance is gone.',
      h3: 'Safe, but the full-back has the touchline behind him and Red\'s winger close. You have moved the problem, not solved it.',
      h1: 'Safe, but going backward gives Red time to get organised.',
    },
    explain: 'When the pass you want is blocked, do not force it and do not give up on it. Look for a third player who connects you.',
  },
  {
    id: 'compact',
    kind: 'move',
    title: 'Close the gap',
    lesson: 'small-pitch',
    level: 1,
    prompt: 'Red has the ball and Blue\'s defence is too deep. Drag the four defenders to make Blue compact.',
    setup: { ...setupOf('small-pitch', 0), move: { ...setupOf('small-pitch', 0).move, h9: [50, 46], h11: [16, 48], h7: [84, 48] } },
    lenses: ['shape'],
    reveal: ['shape', 'offside'],
    hint: 'Move all four defenders forward, toward your midfield, and keep them in a level line.',
    movable: ['h3', 'h4', 'h5', 'h2'],
    goals: [
      { label: 'Blue is 30 m deep or less', test: (a) => a.shape.home.depth <= 30 },
      { label: 'Gap between defence and midfield is 14 m or less', test: (a) => (a.shape.home.gapDefMid ?? 99) <= 14 },
      { label: 'The back line is level (within 3 m)', test: (a) => a.shape.home.backLineStagger <= 3 },
    ],
    solution: { h3: [14, 69], h4: [38, 70], h5: [62, 70], h2: [86, 69] },
    explain: 'Stepping up did two things. The gap where Red\'s strikers were standing is gone, and one of them is now offside. The defence moved forward and the pitch got smaller for Red.',
  },
  {
    id: 'switch-it',
    kind: 'pass',
    title: 'Get out of the crowd',
    lesson: 'switch',
    level: 2,
    prompt: 'You are Blue 8. Red has moved across to your side. Tap the teammate you would pass to.',
    setup: setupOf('switch', 0),
    lenses: [],
    reveal: ['lanes', 'control'],
    hint: 'The space is on the other side. Who can receive facing the whole pitch and send the ball there?',
    best: 'h6',
    ok: ['h4'],
    why: {
      h6: 'Blue 6 receives facing forward with the whole pitch in front of him. From there the ball reaches the free side with one more pass.',
      h4: 'This works. The centre-back can also switch the play. It is one pass slower than going through Blue 6.',
      h3: 'Safe, but the ball stays in the crowd near the touchline.',
      h11: 'Blocked. Red 7 is in the lane, and the pass goes deeper into the crowd where Red has more players.',
      h7: 'The right idea, but the wrong pass. A 50 m ball in the air is slow, and Red slides over while it flies. Two fast passes on the ground get there sooner.',
      h9: 'Blue 9 is tightly marked between two centre-backs. A risky pass into the busiest area.',
      h10: 'Blue 10 is surrounded by Red midfielders and the lane is tight.',
      h5: 'The lane across is long and close to Red 9. If it is cut out, Red is through on goal.',
      h2: 'Too far for a pass on the ground. Find a teammate in between first.',
      h1: 'It keeps the ball, but it is slow. Red has time to move back.',
    },
    explain: 'When your side is crowded, the answer is usually behind you or inside you: a player who faces the pitch and can change the direction of the attack.',
  },
  {
    id: 'make-2v1',
    kind: 'move',
    title: 'Make it 2v1',
    lesson: 'two-v-one',
    level: 2,
    prompt: 'Blue 7 is alone against Red 3. Drag Blue 2 into a run that gives Blue 7 a second option.',
    setup: setupOf('two-v-one', 0),
    lenses: ['lanes'],
    reveal: ['lanes', 'offside'],
    hint: 'Run past the ball, outside or inside Red 3. Stay level with the last defender or you are offside.',
    movable: ['h2'],
    goals: [
      { label: 'Blue 2 is ahead of the ball', test: (a) => (lane(a, 'h2')?.progress ?? 0) >= 3 },
      { label: 'The pass from Blue 7 to Blue 2 is open', test: (a) => lane(a, 'h2')?.status === 'open' },
      { label: 'Blue 2 is onside', test: (a) => !a.offside.home.players.some((p) => p.id === 'h2') },
    ],
    solution: { h2: [95, 32] },
    explain: 'Now Red 3 has to choose between the ball and the runner. Whichever he picks, Blue uses the other one.',
  },
  {
    id: 'close-trap',
    kind: 'move',
    title: 'Close the trap',
    lesson: 'pressing',
    level: 3,
    prompt: 'The ball goes to Red\'s full-back: that is the trigger. Drag Blue 11, 9, 8 and 3 so Red 2 has no short pass.',
    setup: { ...setupOf('pressing', 0), ball: 'a2' },
    lenses: ['lanes'],
    reveal: ['lanes'],
    hint: 'One player goes to the ball. The others do not mark a man from behind. They step into the lane between the ball and the nearest Red players.',
    movable: ['h11', 'h9', 'h8', 'h3'],
    goals: [
      { label: 'A Blue player is within 4 m of the ball carrier', test: (a) => a.carrier?.id === 'a2' && a.pressure.dist <= 4 },
      { label: 'No open pass for Red within 25 m', test: (a) => a.lanes.every((l) => l.dist > 25 || l.status !== 'open') },
    ],
    solution: { h11: [12, 31], h9: [30, 23], h8: [34, 34], h3: [14, 41] },
    explain: 'Four players moved at the same moment, and each one took away one option. That is what pressing as a unit means.',
  },
  {
    id: 'who-covers',
    kind: 'pick',
    title: 'Who gives cover?',
    lesson: 'cover',
    level: 1,
    prompt: 'Blue 3 is pressing the ball. Tap the Blue player who should drop behind him to give cover.',
    setup: setupOf('cover', 0),
    lenses: [],
    reveal: ['shape'],
    hint: 'Cover comes from the nearest teammate on the inside, behind the first defender.',
    answers: ['h4'],
    why: {
      h4: 'Blue 4 is the nearest defender on the inside. He drops diagonally behind Blue 3, so he can stop Red 7 if the first duel is lost.',
      h8: 'Blue 8 helps from the front and can make it 2v1 on the ball. But cover means behind the first defender, and Blue 8 is in front.',
      h5: 'Blue 5 is too far away to cover. His job is balance: slide across and protect the middle of the goal.',
      h3: 'Blue 3 is already the first defender. He cannot cover himself.',
      h2: 'Blue 2 is on the far side. He tucks in toward the centre, but he is far too far to cover.',
      h11: 'Blue 11 can track back and press from behind, which helps. Cover has to come from behind the ball, on the goal side.',
    },
    fallback: 'This player is too far from the ball to give cover. Look for the nearest teammate on the inside.',
    explain: 'First defender: pressure. Second defender: cover, diagonally behind. Everyone else: balance. Say it until it is automatic.',
  },
  {
    id: 'spot-offside',
    kind: 'pick',
    title: 'Spot the offside',
    lesson: 'offside-line',
    level: 1,
    prompt: 'Red 8 is about to pass. One Red player is in an offside position. Tap him.',
    setup: {
      ...setupOf('offside-line', 0),
      move: { ...setupOf('offside-line', 0).move, h5: [62, 66], a9: [56, 64.6], a10: [42, 62], a11: [92, 66], a7: [10, 68.4] },
    },
    lenses: [],
    reveal: ['offside'],
    hint: 'Find Blue\'s deepest defender (not the goalkeeper). Anyone closer to Blue\'s goal than him is offside.',
    answers: ['a7'],
    why: {
      a7: 'Red 7 is about 2.5 m behind Blue\'s back line. It is easy to miss him because he is far from the ball, but an assistant referee would flag it.',
      a9: 'Close, but Red 9 is still about 1.5 m in front of the last defender. He has timed it well.',
      a11: 'Red 11 is level with the back line. Level is onside.',
      a10: 'Red 10 is clearly in front of Blue\'s defenders.',
    },
    fallback: 'This player is well in front of Blue\'s back line.',
    explain: 'Offside is judged against the second-last defender, across the whole width of the pitch. The player far from the ball is the one people forget.',
  },
  {
    id: 'step-up',
    kind: 'move',
    title: 'Step up',
    lesson: 'offside-line',
    level: 2,
    prompt: 'Red 9 is being played onside. Drag one Blue defender to catch him offside.',
    setup: setupOf('offside-line', 0),
    lenses: [],
    reveal: ['offside'],
    hint: 'Which Blue defender is deeper than the other three?',
    movable: ['h3', 'h4', 'h5', 'h2'],
    goals: [
      { label: 'Red 9 is offside', test: (a) => a.offside.away.players.some((p) => p.id === 'a9') },
      { label: 'The back line is level (within 2 m)', test: (a) => a.shape.home.backLineStagger <= 2 },
    ],
    solution: { h5: [62, 66] },
    explain: 'One defender moving 5 m took Red\'s striker out of the game. This is why defenders watch each other as much as they watch the ball.',
  },
  {
    id: 'rest-defence',
    kind: 'move',
    title: 'Build the safety net',
    lesson: 'rest-defence',
    level: 3,
    prompt: 'Blue is attacking, but too many players went forward. Drag Blue 4, 5 and 6 so a counter-attack is covered.',
    setup: { ...setupOf('rest-defence', 0), move: { ...setupOf('rest-defence', 0).move, h5: [64, 34], h6: [52, 30], h4: [42, 60] } },
    lenses: [],
    reveal: ['shape'],
    hint: 'Red left two strikers forward. Put one Blue player close to each, on the side of your own goal, and a third player near them.',
    movable: ['h4', 'h5', 'h6'],
    goals: [
      { label: 'Red 10 is marked: a Blue player within 6 m, goal-side', test: (a) => marked(a, 'a10') },
      { label: 'Red 9 is marked: a Blue player within 6 m, goal-side', test: (a) => marked(a, 'a9') },
      {
        label: 'Three Blue players are within 10 m of the strikers',
        test: (a) => {
          const s1 = P(a, 'a10');
          const s2 = P(a, 'a9');
          return a.players.filter((p) => p.team === 'home' && p.line !== 'GK' && Math.min(dist(p, s1), dist(p, s2)) <= 10).length >= 3;
        },
      },
    ],
    solution: { h4: [46, 50], h5: [58, 54], h6: [52, 42] },
    explain: 'Two markers plus one spare player: three against two. Blue can keep attacking with seven players, because the three behind the ball can handle a counter.',
  },
];

function marked(a: Analysis, id: string): boolean {
  const s = P(a, id);
  return a.players.some((p) => p.team === 'home' && p.line !== 'GK' && dist(p, s) <= 6 && p.y >= s.y);
}

export function challengeById(id: string): Challenge | undefined {
  return CHALLENGES.find((c) => c.id === id);
}
