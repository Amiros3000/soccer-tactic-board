import type { LensId } from '../types/tactics';
import type { SetupSpec, StepSpec } from './scene';

export interface LessonStep extends StepSpec {
  title: string;
  text: string;
  lenses: LensId[];
  focus?: string[];
}

export type LessonGroup = 'Foundations' | '7v7 and messy games' | 'Attacking' | 'Defending' | 'Transitions';

export interface Lesson {
  id: string;
  group: LessonGroup;
  title: string;
  /** The idea in plain words. */
  simple: string;
  /** The same idea in the words coaches and analysts use. */
  precise: string;
  setup: SetupSpec;
  steps: LessonStep[];
  takeaway: string;
  /** Something to look for in the next real match you watch. */
  watch: string;
  /** Short label shown in the lesson list, for example the format it is played in. */
  tag?: string;
  /** A question to answer in your own words. */
  recall: string;
  challenges: string[];
  /** Open to everyone. Lessons without this flag belong to the Coach Pack. */
  free?: boolean;
}

export const LESSON_GROUPS: LessonGroup[] = ['Foundations', '7v7 and messy games', 'Attacking', 'Defending', 'Transitions'];

export const LESSONS: Lesson[] = [
  // ------------------------------------------------------------------
  {
    id: 'map',
    free: true,
    group: 'Foundations',
    title: 'The map of the pitch',
    simple: 'Coaches cut the pitch into pieces so they can say exactly where something happens. Three pieces from goal to goal, five from side to side.',
    precise: 'The pitch is divided into thirds (defensive, middle, attacking) and five vertical lanes: two wings, two half-spaces and the centre. The central area in front of the opponent\'s box is called Zone 14.',
    setup: { ball: 'h6' },
    steps: [
      {
        title: 'Three thirds',
        text: 'From your goal to theirs: the defensive third, the middle third and the attacking third. Each one has a different job. In your own third, safety comes first. In the last third, you can take risks, because losing the ball there is far from your goal.',
        lenses: ['zones'],
      },
      {
        title: 'Five lanes',
        text: 'From side to side there are five lanes. The two wings are next to the touchlines. The centre is the lane in front of goal. The yellow lanes in between are the half-spaces. A good team in possession has a player in every lane, so the opponent has to defend the whole width.',
        lenses: ['zones'],
      },
      {
        title: 'Why the half-space is special',
        text: 'Look at Blue 10. On the wing, the touchline takes away half of your options. In the centre, you are surrounded. In the half-space you can see the goal, pass in every direction, and defenders are not sure who should mark you: the centre-back or the full-back.',
        lenses: ['zones'],
        move: { h10: [71, 37] },
        focus: ['h10'],
      },
    ],
    takeaway: 'Thirds tell you how much risk to take. Lanes tell you where the space is. The half-spaces and Zone 14 are where most goals are created.',
    watch: 'Pause a match when one team has the ball in midfield. Count how many of the five lanes that team has a player in.',
    recall: 'What is a half-space, and why is it a good place to receive the ball?',
    challenges: [],
  },
  // ------------------------------------------------------------------
  {
    id: 'big-pitch',
    free: true,
    group: 'Foundations',
    title: 'With the ball: make the pitch big',
    simple: 'When your team has the ball, spread out. The more grass the other team has to cover, the more gaps appear between their players.',
    precise: 'Attacking width and depth stretch the defensive block horizontally and vertically. This increases the distances between defenders and opens passing lanes through the block.',
    setup: {
      ball: 'h6',
      move: {
        h6: [50, 62], h3: [30, 66], h2: [70, 66], h4: [42, 72], h5: [58, 72], h8: [40, 54], h10: [60, 54], h11: [34, 40], h7: [66, 40], h9: [50, 36],
        a2: [32, 33], a5: [44, 29], a4: [56, 29], a3: [68, 33], a7: [30, 47], a8: [43, 45], a6: [57, 45], a11: [70, 47], a10: [44, 57], a9: [56, 57],
      },
    },
    steps: [
      {
        title: 'Everyone close together',
        text: 'Blue is only about 27 m wide. Red can stay tight too, and now every Blue player has a Red player close by. Look at the passing lanes: almost nothing goes forward. Blue is easy to defend.',
        lenses: ['shape', 'lanes'],
      },
      {
        title: 'Blue spreads out',
        text: 'The wingers go to the touchlines and the full-backs go wide. The striker stays high to push Red\'s defence back. Blue is now more than 60 m wide. Red has not moved yet, so both wings are completely free.',
        lenses: ['shape', 'control'],
        move: { h3: [6, 62], h2: [94, 62], h11: [5, 36], h7: [95, 36], h4: [32, 72], h5: [68, 72], h8: [30, 50], h10: [70, 50], h9: [50, 33] },
      },
      {
        title: 'Red must choose',
        text: 'If Red spreads out to cover the wings, the players in the middle are far apart. Now there is a clear lane through the centre to Blue 9. If Red stays narrow instead, the wingers are free. Either way, Blue gets something.',
        lenses: ['lanes', 'shape'],
        move: { a2: [12, 34], a3: [88, 34], a7: [14, 47], a11: [86, 47], a5: [40, 29], a4: [60, 29], a8: [38, 45], a6: [62, 45] },
        arrows: [{ t: 'pass', from: 'h6', to: 'h9' }],
        focus: ['h9'],
      },
    ],
    takeaway: 'Width and depth do not create a chance by themselves. They create a problem for the defence: cover the wings or cover the middle. You attack whatever they leave.',
    watch: 'When a team wins the ball, watch the wingers and full-backs. Do they run wide immediately, or stay narrow?',
    recall: 'Why does spreading out help the player who has the ball, even if the wide players never touch it?',
    challenges: ['line-breaker'],
  },
  // ------------------------------------------------------------------
  {
    id: 'small-pitch',
    free: true,
    group: 'Foundations',
    title: 'Without the ball: make the pitch small',
    simple: 'When the other team has the ball, stay close together. A tight group is hard to pass through.',
    precise: 'Defensive compactness means short horizontal and vertical distances between players and lines. A compact block moves as one unit toward the ball and leaves the far side free.',
    setup: {
      ball: 'a6',
      move: {
        a5: [38, 30], a4: [62, 30], a2: [10, 38], a3: [90, 38], a8: [40, 46], a6: [58, 48], a7: [12, 56], a11: [88, 56], a10: [46, 68], a9: [56, 72],
        h9: [50, 38], h11: [16, 42], h7: [84, 42], h8: [34, 56], h10: [66, 56], h6: [50, 58], h3: [14, 80], h4: [38, 82], h5: [62, 82], h2: [86, 80],
      },
    },
    steps: [
      {
        title: 'A stretched team',
        text: 'Red has the ball. Blue\'s forwards are high, but the defenders stayed deep. There are more than 40 m between Blue\'s first and last player. Red 10 and Red 9 stand in the big gap between Blue\'s midfield and defence, and nobody can reach them.',
        lenses: ['shape'],
        focus: ['a10', 'a9'],
      },
      {
        title: 'Squeeze together',
        text: 'The defence steps up and the forwards drop back. Now Blue is about 23 m from front to back. The gap has disappeared. Red\'s strikers have a Blue player within a few metres in every direction.',
        lenses: ['shape'],
        move: { h3: [14, 70], h4: [38, 72], h5: [62, 72], h2: [86, 70], h8: [34, 60], h10: [66, 60], h6: [50, 63], h9: [52, 50], h11: [18, 52], h7: [82, 52], a9: [56, 70] },
      },
      {
        title: 'Slide to the ball',
        text: 'Red passes wide. The whole Blue block slides across together, like players joined by a rope. Look at the far side: Blue leaves it empty on purpose. The ball needs the most time to get there, so Blue can slide back before it arrives.',
        lenses: ['shape', 'control'],
        ball: 'a7',
        move: { h3: [10, 66], h4: [28, 72], h5: [46, 73], h2: [64, 70], h8: [22, 60], h6: [38, 63], h10: [54, 60], h11: [12, 50], h9: [38, 50], h7: [62, 52] },
        focus: ['a11', 'a3'],
      },
    ],
    takeaway: 'A good block is about 30 m deep or less and slides as one unit. You cannot cover the whole pitch, so cover the part near the ball and give up the part that is far away.',
    watch: 'When the ball goes to one wing, look at the far-side winger of the defending team. A well-coached one comes inside to the centre.',
    recall: 'Why is it okay to leave the far side of the pitch empty when you defend?',
    challenges: ['compact'],
  },
  // ------------------------------------------------------------------
  // 7v7 without offside, and opponents who play without a plan.
  // Blue is a 2-3-1: 2 and 3 are the defenders, 4 and 5 the wide midfielders,
  // 6 the central midfielder, 7 the striker.
  {
    id: 'no-offside',
    group: '7v7 and messy games',
    tag: '7v7 · no offside',
    title: 'No offside: use the whole length',
    simple: 'Without offside, your striker can stand as far forward as he likes. If he stays high, their defenders must stay back with him, and the middle of the pitch opens up.',
    precise: 'Without an offside line the defending team cannot compress the pitch vertically by stepping up. A high striker pins the last defender and creates depth, which opens space between the opponent\'s lines.',
    setup: {
      format: '7v7',
      ball: 'h6',
      move: {
        h6: [50, 62], h7: [50, 44], h4: [14, 54], h5: [86, 54], h2: [30, 74], h3: [68, 74],
        a2: [80, 36], a3: [50, 34], a4: [20, 36], a5: [62, 48], a6: [38, 48], a7: [56, 57],
      },
    },
    steps: [
      {
        title: 'The striker comes short',
        text: 'Blue 7 wants the ball, so he comes toward it. Red\'s defenders follow him up the pitch. Now 12 outfield players stand in a strip about 20 m long. Nobody has room, and every pass is into a crowd. This is the most common mistake in 7v7.',
        lenses: ['shape'],
        focus: ['h7'],
      },
      {
        title: 'Stay high instead',
        text: 'Blue 7 goes and stands next to Red\'s last defender, far from the ball. With no offside that is allowed. Red 3 cannot leave him alone in front of the goal, so he drops. Look at Red\'s shape: it is now much longer, with a big hole in the middle.',
        lenses: ['shape'],
        move: { h7: [50, 12], a3: [50, 17], a2: [80, 32], a4: [20, 32] },
        focus: ['h7', 'a3'],
      },
      {
        title: 'Play into the hole',
        text: 'Blue 4 comes inside into the space Blue 7 created. The pass from Blue 6 is open and it beats three Red players. Blue 7 did not touch the ball, but he made this pass possible. That is what "stretching the pitch" means.',
        lenses: ['lanes'],
        move: { h4: [46, 32] },
        arrows: [{ t: 'pass', from: 'h6', to: 'h4' }],
        focus: ['h4'],
      },
    ],
    takeaway: 'In a no-offside game, one player high and one player wide on each side makes the pitch as big as possible. The striker\'s job is often to stay away from the ball.',
    watch: 'In your next game, count how many seconds your striker spends within 10 m of the ball. If it is most of the game, your team is making the pitch small for itself.',
    recall: 'Why does it help your midfielders when the striker stands far away from the ball?',
    challenges: [],
  },
  {
    id: 'goal-hanger',
    group: '7v7 and messy games',
    tag: '7v7 · no offside',
    title: 'Defending the goal-hanger',
    simple: 'Without offside, an attacker can wait next to your goalkeeper. You cannot catch him offside, so one defender has to stay with him. Your real protection is pressure on the player who has the ball.',
    precise: 'Without offside the back line cannot hold a high line. One defender marks the deepest attacker goal-side, a second provides cover, and pressure on the ball carrier prevents the long pass.',
    setup: {
      format: '7v7',
      ball: 'a6',
      move: {
        a6: [36, 46], a7: [52, 86], a5: [64, 44], a2: [82, 30], a3: [50, 24], a4: [18, 30],
        h2: [32, 68], h3: [66, 68], h6: [44, 55], h4: [16, 52], h5: [84, 54], h7: [50, 34],
      },
    },
    steps: [
      {
        title: 'He is allowed to stand there',
        text: 'Red 7 waits behind both Blue defenders. In 11-a-side he would be offside and you could ignore him. Here he is in the game. Nobody is pressing Red 6, so one long ball puts Red 7 alone against your keeper.',
        lenses: ['lanes'],
        focus: ['a7'],
      },
      {
        title: 'One marks, one covers',
        text: 'Blue 3 drops and stands on the goal side of Red 7, close enough to touch him. Blue 2 does not drop as well. He moves to the middle, in front, to cut the pass and cover the space. If both defenders drop, the middle of the pitch is empty.',
        lenses: ['shape'],
        move: { h3: [54, 89.5], h2: [44, 72] },
        focus: ['h3', 'h2'],
      },
      {
        title: 'Pressure is your offside trap',
        text: 'Blue is now long, which is a weakness. So the rest of the team fixes it at the other end: Blue 6 presses the ball, and the wide players come inside. A player under pressure cannot look up and hit a good long pass. That protects Blue 3 better than anything else.',
        lenses: ['lanes', 'shape'],
        move: { h6: [38, 49.5], h4: [24, 54], h5: [70, 56], h7: [48, 40] },
        focus: ['h6'],
      },
    ],
    takeaway: 'No offside means you defend the long pass at its start, not at its end. One defender goal-side of the hanger, one covering in front, and immediate pressure on the ball.',
    watch: 'When the other team leaves a player near your goal, check two things: is one defender goal-side of him, and is anyone pressing the ball?',
    recall: 'Why should only one defender drop back with the goal-hanger, and not both?',
    challenges: ['mark-hanger'],
  },
  {
    id: 'swarm',
    free: true,
    group: '7v7 and messy games',
    tag: '7v7 · no plan',
    title: 'Beating the swarm',
    simple: 'Teams without a plan all run to the ball. Near the ball they have more players than you. Everywhere else they have nobody. So do not fight in the crowd. Move the ball to where they are not.',
    precise: 'Ball-oriented, unstructured pressure creates a numerical overload around the ball and leaves the far side and the space behind unprotected. A backward pass to a free outlet followed by a quick switch exploits it.',
    setup: {
      format: '7v7',
      ball: 'h4',
      move: {
        h4: [16, 50], h6: [30, 56], h7: [30, 38], h2: [30, 72], h3: [66, 72], h5: [86, 52],
        a4: [12, 44], a6: [22, 46], a5: [26, 53], a7: [14, 57], a2: [36, 44], a3: [44, 30],
      },
    },
    steps: [
      {
        title: 'Five around the ball',
        text: 'Blue 4 has the ball and five Red players are within a few metres. It feels like Red is everywhere. Blue 6 and Blue 7 came close to help, and both are blocked. Dribbling here means beating three players in a row. Do not try.',
        lenses: ['lanes'],
      },
      {
        title: 'Look where they are not',
        text: 'Turn on the space view. Half of the pitch is completely Blue. Blue 5 stayed wide on the far side and Blue 2 stayed behind the ball. They look like they are doing nothing. They are the two most important players in this picture.',
        lenses: ['control'],
        arrows: [
          { t: 'pass', from: 'h4', to: 'h2' },
          { t: 'pass', from: 'h2', to: 'h3' },
          { t: 'pass', from: 'h3', to: 'h5' },
        ],
        focus: ['h2', 'h5'],
      },
      {
        title: 'Back, across, forward',
        text: 'Three simple passes and the ball is on the other side. The swarm is still running. A pass travels much faster than a player can run, so they arrive late and tired. Blue 5 and Blue 7 attack one defender, two against one.',
        lenses: ['control'],
        ball: 'h5',
        move: {
          h5: [86, 40], h7: [58, 26], h3: [64, 60], h6: [46, 57],
          a4: [22, 46], a6: [34, 46], a5: [40, 52], a7: [28, 60], a2: [50, 44], a3: [56, 22],
        },
        arrows: [{ t: 'dribble', from: 'h5', to: [84, 26] }],
        focus: ['h5', 'h7'],
      },
    ],
    takeaway: 'Against a swarm, the pass backward is the attacking pass. It needs two players with discipline: one behind the ball and one wide on the far side, who stay there even when they want to help.',
    watch: 'When your team is stuck on one side, look at the far side. Is a teammate standing there, free and waiting? If nobody is, that is the first thing to fix.',
    recall: 'Why is a backward pass a good idea when many opponents are around the ball?',
    challenges: ['escape-swarm'],
  },
  {
    id: 'hold-shape',
    group: '7v7 and messy games',
    tag: '7v7 · no plan',
    title: 'Keep your shape when they have none',
    simple: 'When the other team runs everywhere, do not follow them everywhere. One player goes to the ball. The others stay in their places. When you win the ball, their team is out of position, so attack immediately.',
    precise: 'Against an unstructured opponent, defend zonally: the nearest player presses and the rest hold a compact shape, instead of man-marking roaming players. An unstructured team has no rest defence, so the moment of regaining the ball is the best moment to attack.',
    setup: {
      format: '7v7',
      ball: 'a3',
      move: {
        a3: [48, 40], a5: [70, 50], a6: [28, 58], a7: [56, 66], a2: [84, 36], a4: [14, 40],
        h7: [50, 33], h6: [50, 45.5], h4: [43, 37], h5: [57, 37], h2: [52, 50], h3: [62, 70],
      },
    },
    steps: [
      {
        title: 'Everybody chases',
        text: 'Red\'s defender dribbles forward. That is unusual, so Blue gets nervous and five Blue players move toward him. Five players are doing one job. Look at the wings: Red 6 and Red 5 are completely free, and one pass takes five Blue players out of the game.',
        lenses: ['lanes'],
        focus: ['a6', 'a5'],
      },
      {
        title: 'One presses, the rest hold',
        text: 'Same situation, but Blue stays in its 2-3-1. Only Blue 6, the nearest player in front of the ball, goes to press. The wide players stay on their own sides and the defenders stay behind. Now every Red player has a Blue player nearby, and Blue did less running.',
        lenses: ['lanes'],
        move: { h7: [52, 33], h6: [47, 45], h4: [24, 52], h5: [65, 48], h2: [36, 66], h3: [60, 70] },
        focus: ['h6'],
      },
      {
        title: 'Win it and go',
        text: 'Blue 6 wins the ball. Now look at Red: their defender is in midfield and the middle of their half is empty. A team without a plan never thinks about what happens if it loses the ball. Blue 7 runs into the empty space at once. The first three seconds after winning the ball are your best chance.',
        lenses: ['control'],
        ball: 'h6',
        move: { a3: [51, 41], h7: [54, 22], h5: [78, 40] },
        arrows: [
          { t: 'run', from: 'h7', to: [52, 10] },
          { t: 'pass', from: 'h6', to: [52, 12] },
        ],
        focus: ['h7'],
      },
    ],
    takeaway: 'Chaos only works if you join it. Stay in your shape, send one player to the ball, and attack the space they leave the moment you win it.',
    watch: 'When the opponent does something strange, like a defender dribbling forward, count how many of your players move toward the ball. The right number is one, sometimes two.',
    recall: 'What should the players who are not closest to the ball do when a messy team attacks?',
    challenges: ['who-presses'],
  },
  // ------------------------------------------------------------------
  {
    id: 'lanes',
    group: 'Attacking',
    title: 'Passing lanes and cover shadows',
    simple: 'A defender blocks more than the place where they stand. They also block everything directly behind them, like a shadow. If you stand in that shadow, your teammate cannot pass to you.',
    precise: 'The cover shadow is the area behind a defender, seen from the ball, that cannot be reached with a ground pass. Players offer a passing option by moving out of the shadow so the passing lane is open.',
    setup: {
      ball: 'h4',
      move: { h4: [37, 74], h5: [63, 74], h6: [47, 58], h8: [30, 56], a10: [41, 66], a9: [64, 66], a8: [33, 51] },
    },
    steps: [
      {
        title: 'Hidden behind a defender',
        text: 'Blue 4 has the ball. Blue 6 is free, nobody is marking him. But Red 10 stands exactly between them. The dark shape behind Red 10 is his cover shadow. Blue 6 is inside it, so the pass is blocked.',
        lenses: ['lanes'],
        focus: ['h6', 'a10'],
      },
      {
        title: 'Step out of the shadow',
        text: 'Blue 6 moves a few metres to the side. Nothing else changed, but now the lane is open. A simple rule for the player without the ball: if you cannot see the ball, the passer cannot see you. Move until you can.',
        lenses: ['lanes'],
        move: { h6: [58, 62] },
        arrows: [{ t: 'pass', from: 'h4', to: 'h6' }],
        focus: ['h6'],
      },
      {
        title: 'The defender\'s answer',
        text: 'Now think like Red 10. He moves so Blue 6 is in his shadow again while he still presses Blue 4. One defender stops two players. This is why good pressers run in a curve, not in a straight line.',
        lenses: ['lanes'],
        move: { a10: [43, 70.5] },
        focus: ['a10'],
      },
    ],
    takeaway: 'In attack, keep moving out of shadows. In defence, use your shadow to block one player while you press another.',
    watch: 'Watch the defensive midfielder when his centre-backs have the ball. He moves a little left and right all the time. He is leaving cover shadows.',
    recall: 'What is a cover shadow, and what should you do if you are standing in one?',
    challenges: ['out-of-shadow'],
  },
  // ------------------------------------------------------------------
  {
    id: 'between-lines',
    group: 'Attacking',
    title: 'Playing between the lines',
    simple: 'Defending teams stand in rows. The space between two rows is hard for them to cover. A player who receives the ball there causes big problems.',
    precise: 'Receiving between the opponent\'s midfield and defensive lines forces a defender to step out of the back line. A pass that goes through a line is a line-breaking pass. "Packing" counts how many opponents such a pass takes out of the game.',
    setup: {
      ball: 'h6',
      move: {
        h6: [56, 62], h8: [30, 60], h10: [70, 60], h3: [8, 59], h2: [92, 59], h11: [8, 36], h7: [92, 36], h9: [50, 31], h4: [36, 72], h5: [64, 72],
        a9: [54, 56], a10: [46, 56], a7: [16, 47], a8: [44, 47], a6: [56, 47], a11: [84, 47], a2: [16, 31], a5: [46, 28], a4: [62, 29], a3: [84, 31],
      },
    },
    steps: [
      {
        title: 'Passing around the block',
        text: 'Blue has the ball but everybody stands outside Red\'s shape, like the letter U. Blue can pass from side to side all day. It is safe, and it does not hurt Red at all. The only forward pass, to Blue 9, is blocked.',
        lenses: ['lanes', 'shape'],
      },
      {
        title: 'Into the pocket',
        text: 'Blue 10 walks into the space between Red\'s midfield and defence. Check the lane from Blue 6: it is open. The green number shows this pass takes six Red players out of the game. That is a line-breaking pass.',
        lenses: ['lanes', 'shape'],
        move: { h10: [70, 38] },
        arrows: [{ t: 'pass', from: 'h6', to: 'h10' }],
        focus: ['h10'],
      },
      {
        title: 'The defender\'s dilemma',
        text: 'Blue 10 receives and turns. Red 4 has two bad options. If he steps out to stop Blue 10, he leaves a hole behind him and Blue 9 runs into it. If he stays, Blue 10 can run at the defence or shoot.',
        lenses: ['shape'],
        ball: 'h10',
        move: { a4: [66, 33] },
        arrows: [
          { t: 'run', from: 'h9', to: [60, 20] },
          { t: 'pass', from: 'h10', to: [60, 21] },
        ],
        focus: ['a4', 'h9'],
      },
    ],
    takeaway: 'Possession around the block is safe but harmless. To hurt a defence, someone must show between the lines, and someone must see the pass.',
    watch: 'Find the attacking midfielder (the number 10). Count how often he receives the ball behind the opponent\'s midfield.',
    recall: 'Why does a player between the lines create a problem for a centre-back?',
    challenges: ['line-breaker'],
  },
  // ------------------------------------------------------------------
  {
    id: 'third-man',
    group: 'Attacking',
    title: 'The third man',
    simple: 'Sometimes you cannot pass to the free player directly. So you pass to a second player, and they pass it on to the free player. Two short passes do what one pass could not.',
    precise: 'A third-man combination uses a wall player to reach a teammate whose direct passing lane is blocked. The third man receives facing forward and usually unmarked, because defenders follow the ball.',
    setup: {
      ball: 'h4',
      move: { h4: [38, 74], h6: [50, 62], h8: [30, 52], h5: [64, 73], a10: [36, 66], a9: [60, 66], a8: [50, 58.5], a6: [62, 48], a7: [14, 47] },
    },
    steps: [
      {
        title: 'The free player is blocked',
        text: 'Blue 8 is free and already behind Red\'s strikers. But Red 10 blocks the lane from Blue 4. Blue 6 can receive, but Red 8 is on his back, so he cannot turn.',
        lenses: ['lanes'],
        focus: ['h8'],
      },
      {
        title: 'Pass to the wall',
        text: 'Blue 4 plays to Blue 6 anyway. Red 8 and Red 10 both look at the ball and move toward it. Now look at the lane from Blue 6 to Blue 8: it is open. Blue 6 does not need to turn. He just lays the ball off with one touch.',
        lenses: ['lanes'],
        ball: 'h6',
        move: { a10: [41, 65] },
        arrows: [
          { t: 'pass', from: 'h6', to: 'h8' },
          { t: 'run', from: 'h8', to: [30, 46] },
        ],
        focus: ['h6', 'h8'],
      },
      {
        title: 'The third man is free',
        text: 'Blue 8 receives while moving forward, facing the goal. Three Red players are now behind the ball. Blue 4 could never play this pass directly, but with the help of Blue 6 it took two easy passes.',
        lenses: ['lanes'],
        ball: 'h8',
        move: { h8: [30, 48] },
        arrows: [{ t: 'dribble', from: 'h8', to: [32, 38] }],
        focus: ['h8'],
      },
    ],
    takeaway: 'When the direct pass is blocked, look for a teammate who can see both of you. The player who runs before the first pass is played is the one who ends up free.',
    watch: 'Watch for "up, back, through": a pass forward to a marked player, a lay-off, then a pass to a runner. Top teams do it many times per match.',
    recall: 'In a third-man move, why is the third player usually free?',
    challenges: ['wall-pass'],
  },
  // ------------------------------------------------------------------
  {
    id: 'switch',
    group: 'Attacking',
    title: 'Overload one side, attack the other',
    simple: 'Bring many players to one side. The defenders follow. Then move the ball quickly to the other side, where your teammate has lots of room.',
    precise: 'An overload creates numerical superiority in one zone to draw the defensive block across. A fast switch of play then isolates a wide player 1v1 on the weak side. The ball moves faster than the block can shift.',
    setup: {
      ball: 'h8',
      move: {
        h3: [8, 52], h11: [6, 36], h8: [22, 50], h6: [36, 58], h4: [30, 68], h9: [40, 34], h10: [52, 46], h5: [60, 70], h2: [88, 56], h7: [94, 36],
        a2: [11, 33], a5: [30, 29], a4: [46, 28], a3: [64, 31], a7: [14, 45], a8: [26, 45], a6: [42, 46], a11: [60, 48], a10: [26, 60], a9: [46, 60],
      },
    },
    steps: [
      {
        title: 'Blue crowds the left',
        text: 'Blue has five players close to the ball on the left side. Red slides over to help, which is correct defending. Look how the whole Red team is now in one half of the width.',
        lenses: ['shape'],
      },
      {
        title: 'Look at the far side',
        text: 'Blue 7 stays wide on the right, alone. That takes discipline: he is far from the ball and wants to come closer. But because he stays, there are 20 m between him and the nearest Red defender. Blue 6 is the key: he can receive facing the whole pitch.',
        lenses: ['control'],
        arrows: [
          { t: 'pass', from: 'h8', to: 'h6' },
          { t: 'pass', from: 'h6', to: 'h7' },
        ],
        focus: ['h7', 'h6'],
      },
      {
        title: 'Switch',
        text: 'Two passes later the ball is with Blue 7. Red is still running across. Blue 7 has a 1v1 with space to run into, and Blue 2 arrives to make it 2v1. The speed of the switch matters most: a slow, high ball gives Red time to slide over.',
        lenses: ['control'],
        ball: 'h7',
        move: {
          h2: [92, 46], h6: [40, 56], h10: [62, 40], h9: [50, 30],
          a2: [20, 33], a5: [40, 29], a4: [56, 28], a3: [78, 32], a7: [24, 46], a8: [38, 45], a6: [54, 46], a11: [72, 47], a10: [36, 60], a9: [56, 60],
        },
        arrows: [{ t: 'dribble', from: 'h7', to: [90, 24] }],
        focus: ['h7', 'a3'],
      },
    ],
    takeaway: 'An overload is bait. The real attack is on the other side. It only works if someone stays wide on the far side and the ball gets there quickly.',
    watch: 'When a team keeps the ball on one wing for a long time, look at the opposite winger. Is he waiting wide, and does the ball reach him in two or three passes?',
    recall: 'Why should the far-side winger stay wide instead of coming to help near the ball?',
    challenges: ['switch-it'],
  },
  // ------------------------------------------------------------------
  {
    id: 'two-v-one',
    group: 'Attacking',
    title: '2v1: overlap and underlap',
    simple: 'Two attackers against one defender should always win. The defender can only stop one of you. The trick is to make him choose.',
    precise: 'An overlap is a run around the outside of the ball carrier. An underlap is a run on the inside. Both create a 2v1 against the nearest defender and force him to commit to the ball or to the runner.',
    setup: {
      ball: 'h7',
      move: { h7: [88, 38], h2: [86, 56], h10: [70, 46], h9: [52, 31], a3: [85, 33], a11: [78, 47], a4: [64, 28], a5: [44, 28], a6: [62, 42] },
    },
    steps: [
      {
        title: 'One against one',
        text: 'Blue 7 has the ball on the wing. Red 3 is in front of him. In a 1v1 the defender has a fair chance: he can use the touchline as a second defender and wait.',
        lenses: ['lanes'],
        focus: ['h7', 'a3'],
      },
      {
        title: 'The overlap',
        text: 'Blue 2 sprints around the outside. Now it is 2v1. If Red 3 stays with Blue 7, the pass down the line is open. If Red 3 moves to cover the runner, Blue 7 goes inside. Red 3 cannot do both.',
        lenses: ['lanes'],
        move: { h2: [95, 32] },
        arrows: [
          { t: 'pass', from: 'h7', to: 'h2' },
          { t: 'dribble', from: 'h7', to: [78, 30] },
        ],
        focus: ['h2'],
      },
      {
        title: 'The underlap',
        text: 'Same idea, other side. If Red 3 expects the overlap and stays wide, Blue 2 runs inside him instead, into the channel between full-back and centre-back. This run is harder to see and it goes straight toward the goal.',
        lenses: ['lanes'],
        move: { h2: [76, 31], a3: [88, 33] },
        arrows: [{ t: 'pass', from: 'h7', to: 'h2' }],
        focus: ['h2'],
      },
    ],
    takeaway: 'A 2v1 works when the runner goes past the defender at speed and the player on the ball waits until the defender commits. Then you use the option he left.',
    watch: 'When a winger receives the ball, watch his full-back. Does he run outside, inside, or stay behind? Each choice asks the defender a different question.',
    recall: 'What is the difference between an overlap and an underlap?',
    challenges: ['make-2v1'],
  },
  // ------------------------------------------------------------------
  {
    id: 'pressing',
    group: 'Defending',
    title: 'Pressing triggers',
    simple: 'Do not chase the ball all the time. Wait for a signal, then everybody goes together. One player chasing alone is just running.',
    precise: 'A pressing trigger is a cue that starts a coordinated press: a pass to the full-back, a bad first touch, a receiver facing his own goal, a slow or bouncing pass, or a backward pass. The presser closes the ball while teammates close the nearest options.',
    setup: {
      ball: 'a5',
      move: {
        a1: [50, 6], a5: [36, 20], a4: [64, 20], a2: [10, 28], a3: [90, 28], a8: [40, 34], a6: [60, 36], a7: [14, 44], a11: [86, 44], a9: [56, 60], a10: [44, 58],
        h9: [50, 30], h11: [20, 36], h7: [80, 36], h8: [36, 42], h10: [62, 44], h6: [50, 50], h3: [16, 58], h4: [40, 64], h5: [60, 64], h2: [84, 58],
      },
    },
    steps: [
      {
        title: 'Be patient',
        text: 'Red\'s centre-back has the ball and plenty of time. If Blue 9 sprints at him alone, Red just passes around him. So Blue stays compact and waits. The team is looking for a trigger.',
        lenses: ['lanes'],
      },
      {
        title: 'The trigger',
        text: 'The ball goes to Red\'s full-back near the touchline. That is the trigger: the line takes away half of his options. Blue 11 presses the ball. Blue 9 blocks the pass back to the centre-back. Blue 8 and Blue 3 close the two nearest Red players. Everybody moves at the same moment.',
        lenses: ['lanes'],
        ball: 'a2',
        move: { h11: [12, 31], h9: [30, 23], h8: [34, 34], h3: [14, 41], h6: [42, 44], h10: [54, 42], h7: [66, 36], h4: [34, 60], h5: [52, 62], h2: [72, 58] },
        focus: ['h11', 'h9', 'h8', 'h3'],
      },
      {
        title: 'The trap closes',
        text: 'Every short pass was blocked, so Red 2 had to kick the ball long under pressure. Blue 4 was waiting for it. A press is not about the first player winning the ball. It is about leaving the ball carrier with no good pass.',
        lenses: ['shape'],
        ball: 'h4',
        focus: ['h4'],
      },
    ],
    takeaway: 'Press on a trigger, not on a feeling. The first player closes the ball, the next players close the passes, and the rest of the team moves up behind them.',
    watch: 'When a pass goes to a full-back, watch the nearest winger of the other team. Does he sprint, and do his teammates move at the same moment?',
    recall: 'Name three pressing triggers.',
    challenges: ['close-trap'],
  },
  // ------------------------------------------------------------------
  {
    id: 'cover',
    group: 'Defending',
    title: 'Pressure, cover, balance',
    simple: 'The nearest defender goes to the ball. The next one stands behind him to help. Everyone else comes closer to the middle and protects the goal.',
    precise: 'The first defender applies pressure and delays. The second defender provides cover at a diagonal angle behind. The remaining defenders provide balance by shifting toward the ball and protecting the central space.',
    setup: {
      ball: 'a7',
      move: {
        a7: [10, 62], a10: [40, 62], a9: [58, 63], a8: [28, 54], a11: [88, 56], a2: [8, 46], a6: [54, 50],
        h3: [14, 67], h4: [36, 66], h5: [60, 66], h2: [84, 66], h8: [28, 59], h6: [46, 57], h10: [66, 55], h11: [16, 48], h9: [50, 42], h7: [84, 46],
      },
    },
    steps: [
      {
        title: 'Pressure',
        text: 'Red 7 has the ball on the wing. Blue 3 is the first defender. His job is not to win the ball immediately. He gets close, slows the attacker down, and stands slightly inside so the attacker is pushed toward the touchline.',
        lenses: ['shape'],
        move: { h3: [12.5, 65] },
        focus: ['h3'],
      },
      {
        title: 'Cover',
        text: 'Blue 4 is the second defender. He does not stand next to Blue 3 in a flat line. He drops behind him at an angle, about 8 m away. If Red 7 beats Blue 3, Blue 4 is already there.',
        lenses: ['shape'],
        move: { h4: [24, 71] },
        arrows: [{ t: 'run', from: [35, 66.5], to: [26.5, 70.2] }],
        focus: ['h4'],
      },
      {
        title: 'Balance',
        text: 'The other defenders slide toward the ball and protect the middle of the goal. Blue 8 comes back to help Blue 3, so it is 2v1 against the ball. Red 11 is free on the far side, and that is fine: a pass to him is long and slow, and Blue has time to slide back.',
        lenses: ['shape', 'control'],
        move: { h5: [42, 72], h2: [60, 70], h8: [18, 60.5], h6: [35, 62.5], h10: [54, 58], h7: [70, 52] },
        focus: ['h5', 'h2', 'h8'],
      },
    ],
    takeaway: 'Pressure without cover is a gamble. The shape to remember is a diagonal: one player on the ball, one behind on the inside, the rest closing the centre.',
    watch: 'In a 1v1 on the wing, look behind the full-back. Is a centre-back coming across to cover, and does the far-side full-back tuck in?',
    recall: 'Where should the second defender stand, and why not in a flat line with the first?',
    challenges: ['who-covers'],
  },
  // ------------------------------------------------------------------
  {
    id: 'offside-line',
    group: 'Defending',
    tag: '11-a-side rule',
    title: 'The offside line',
    simple: 'An attacker cannot receive the ball if he is behind all your defenders when the pass is played. So your deepest defender decides how much space the attackers get.',
    precise: 'The offside line is set by the second-last defender (usually the deepest outfield player), the ball, or the halfway line, whichever is closest to the goal line. A back line that holds a level line and steps up together compresses the space the attackers can use.',
    setup: {
      ball: 'a8',
      move: {
        a8: [44, 50], a6: [60, 48], a7: [12, 52], a11: [88, 52], a9: [58, 68.5], a10: [42, 64], a2: [12, 36], a5: [38, 32], a4: [62, 32], a3: [88, 36],
        h3: [14, 66], h4: [38, 66], h5: [62, 71], h2: [86, 66], h6: [48, 57], h8: [30, 56], h10: [66, 56], h9: [50, 44], h11: [16, 48], h7: [84, 48],
      },
    },
    steps: [
      {
        title: 'One defender too deep',
        text: 'Three Blue defenders are level, but Blue 5 is 5 m deeper. The yellow offside line goes through him. Red 9 stands behind three defenders and is still onside. Blue 5 gives him that space for free.',
        lenses: ['offside'],
        focus: ['h5', 'a9'],
      },
      {
        title: 'Step up together',
        text: 'Blue 5 steps up level with the others, at the same moment as Blue 6 presses the ball. The line moves forward and Red 9 is now offside. Blue did not tackle anybody, but Red 9 is out of the game.',
        lenses: ['offside'],
        move: { h5: [62, 66], h6: [46, 53] },
        focus: ['a9'],
      },
      {
        title: 'When to drop instead',
        text: 'A high line only works with pressure on the ball. Here nobody presses Red 8. He has time to look up and play the ball over the top, and Red 9 starts his run from an onside position. In this situation the defenders must drop early and run with him.',
        lenses: ['offside', 'lanes'],
        move: { h6: [50, 60], a9: [58, 65], h3: [14, 70], h4: [38, 71], h5: [62, 71], h2: [86, 70] },
        arrows: [
          { t: 'run', from: 'a9', to: [56, 82] },
          { t: 'pass', from: 'a8', to: [54, 80] },
        ],
        focus: ['a8'],
      },
    ],
    takeaway: 'The whole back line is only as high as its deepest player. Pressure on the ball: step up. No pressure on the ball: drop.',
    watch: 'Pause when a through ball is played. Find the deepest defender. Was he level with the others, or did he play the striker onside?',
    recall: 'Who sets the offside line, and when is it dangerous to hold a high line?',
    challenges: ['spot-offside', 'step-up'],
  },
  // ------------------------------------------------------------------
  {
    id: 'rest-defence',
    group: 'Transitions',
    title: 'Rest defence and the counter-press',
    simple: 'Even when you attack, some players must stay ready behind the ball. And when you lose the ball, the closest players try to win it back immediately, before the other team can start running.',
    precise: 'Rest defence is the structure a team keeps behind the ball while attacking, normally one player more than the opponent leaves forward. Counter-pressing is the immediate collective pressure on the ball after losing it, usually for about five seconds.',
    setup: {
      ball: 'h7',
      move: {
        h7: [88, 22], h2: [80, 34], h10: [70, 26], h9: [52, 14], h11: [30, 16], h8: [40, 30], h6: [52, 42], h3: [22, 44], h4: [44, 50], h5: [58, 54],
        a3: [86, 17], a4: [62, 12], a5: [44, 11], a2: [24, 13], a11: [80, 24], a6: [62, 24], a8: [44, 24], a7: [22, 26], a10: [46, 45], a9: [58, 49],
      },
    },
    steps: [
      {
        title: 'Attacking, but protected',
        text: 'Blue attacks with many players. Red leaves two strikers forward, waiting for a counter-attack. Blue 4 and Blue 5 stay close to them, and Blue 6 stands in front. Three against two. This safety net is called the rest defence.',
        lenses: ['shape'],
        focus: ['h4', 'h5', 'h6', 'a9', 'a10'],
      },
      {
        title: 'Ball lost: go now',
        text: 'Red 11 wins the ball. This is the most dangerous second, because Blue is spread out for attacking. The three nearest Blue players do not run back. They attack the ball immediately, from three sides. Blue 6 steps into the lane to the strikers.',
        lenses: ['lanes'],
        ball: 'a11',
        move: { h7: [85, 22.5], h2: [80.5, 28.5], h10: [75, 24], h6: [66, 39] },
        focus: ['h7', 'h2', 'h10'],
      },
      {
        title: 'Why it works',
        text: 'The player who just won the ball needs a moment to look up. In that moment he has no open pass forward. Blue either wins the ball back near Red\'s goal, or forces a long kick that the rest defence collects. If the first five seconds fail, Blue stops pressing and drops back into its block.',
        lenses: ['lanes', 'shape'],
        focus: ['a11'],
      },
    ],
    takeaway: 'Good attacking teams think about defending before they lose the ball. Keep one more at the back than they leave forward, and press for five seconds after losing it.',
    watch: 'When a team loses the ball in the attacking third, count how many of its players run toward the ball and how many run back.',
    recall: 'What is rest defence, and how many players should be in it?',
    challenges: ['rest-defence'],
  },
];

export function lessonById(id: string): Lesson | undefined {
  return LESSONS.find((l) => l.id === id);
}
