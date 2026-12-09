# Soccer Tactic Board

A tactic board that coaches you back. Move the players and it tells you what a coach would see: which passes are open, where the gaps are, who is offside, who is free.

It has three modes.

| Mode | What it is for |
| --- | --- |
| **Board** | A free board. Drag players and the ball, draw passes and runs, build a move in phases and play it as an animation. A coach panel reads the position live. |
| **Learn** | Sixteen short lessons, from the map of the pitch to pressing and rest defence, including four for 7v7 without offside and for opponents who play without a plan. Each one plays a real situation step by step, with the idea first in plain words and then in the precise terms. |
| **Train** | Fourteen challenges with one decision each: pick the pass, fix the shape, spot the offside. You answer first, then the board shows why. |

## The lenses

Lenses are overlays that draw the analysis on the pitch. They work in every mode and update while you drag.

| Lens | Shows |
| --- | --- |
| Passing | Lanes from the ball carrier to every teammate (open, risky, blocked), each defender's cover shadow, and how many opponents a pass takes out ("packing"). |
| Space | Which team is closer to each patch of grass. |
| Shape | Each team's outline, width and depth in metres, and its defensive, midfield and attacking lines. |
| Zones | Thirds, the five vertical lanes, half-spaces and Zone 14. |
| Offside | The offside line for the team in possession and who is beyond it. |

## How the analysis works

Positions are stored as percentages of the pitch and converted to metres (105 x 68 for 11v11, 55 x 37 for 7v7), so every number on screen is a real distance. Blue always attacks to the right.

The models are simple on purpose, so you can understand and question them:

- **Passing lanes.** A defender can cut out a ground pass if they are within `0.8 + 0.15 x distance` metres of the line of the pass. Near the passer a defender covers almost nothing, far away a lot. Forward passes over about 34 m count as long balls in the air.
- **Space.** Nearest player wins. It ignores speed and direction.
- **Offside.** Second-last defender, the ball or the halfway line, whichever is closest to the goal line. The rule can be switched off (it is off by default in 7v7). The coach then stops flagging offside and watches for unmarked goal-hangers instead.
- **Coach's read.** A set of rules on top of these numbers (`src/analysis/insights.ts`), for example "more than 14 m between defence and midfield".

These are teaching tools, not match-grade tracking models.

## Development

```bash
npm install
npm run dev      # start the dev server
npm test         # check every lesson and challenge against the engine
npm run build    # type-check and build to dist/
npm run lint
```

Stack: Vite, React 19, TypeScript, Tailwind v4. It is a PWA, so it works offline once loaded. Boards and progress are saved in the browser (localStorage). "Share" packs a board into the link itself, so there is no server.

### Where things are

| Path | Contents |
| --- | --- |
| `src/analysis/engine.ts` | The tactical engine: lanes, shape, offside, space. Pure functions. |
| `src/analysis/insights.ts` | The rules behind the coach's remarks. |
| `src/data/lessons.ts` | Lesson text and scenes. |
| `src/data/challenges.ts` | Challenges, their goals and solutions. |
| `src/data/access.ts` | What is free, the level check, and the lesson recommendations. |
| `src/data/scene.ts` | The small language used to write a match situation by hand. |
| `src/components/Pitch.tsx` | Pitch drawing, lenses and all pointer interaction. |
| `src/test/content.test.ts` | Tests that every claim a lesson makes is true in the engine and every challenge is solvable. |

### Adding a lesson or challenge

Players are named by team and shirt number: `h6` is Blue 6, `a9` is Red 9. Coordinates are `[x, y]` in percent: `x` runs from Blue's left touchline (0) to the right (100), `y` from the goal Blue attacks (0) to Blue's own goal (100). Add `format: '7v7'` to the setup for a small-sided scene. Add an entry to `lessons.ts` or `challenges.ts`, then run `npm test`. The tests fail if players overlap, if a pass you call "blocked" is open in the engine, or if a challenge cannot be solved by its own solution.

## First visit, level check and the Coach Pack

- **Welcome.** The first screen asks 7v7 or 11v11, then offers three ways in: find your level, go to the board, or browse the lessons.
- **Level check.** Four quick situations, one per topic, with one look each. The result screen shows what you saw and what you missed, and recommends lessons: the missed topics first. You can take it again from Learn or from Help.
- **Board tour.** Four short steps in the side panel. The first two move on by themselves when you drag a player and switch a lens. Help can show it again.
- **Free and paid.** The board, every lens and the coach's read are free. So are the lessons marked `free: true` in `src/data/lessons.ts` (Foundations and "Beating the swarm") and their challenges, plus the challenges used in the level check. Everything else is the Coach Pack and shows a lock.
- **The pack is not on sale.** Tapping locked content opens a sheet that asks "would you want it?". Set `price` and `interestUrl` in `src/data/access.ts` to show a price and to open a form that counts the answers. Without a form link nothing is counted, because the app has no server.
- **Tester key.** Open the app with `?unlock=1` to open the pack on that device, `?unlock=0` to lock it again. This is not a paywall: all content ships to the browser. Real purchases need a store or a server.

## Extras

- **Which game do you play?** New boards start in the format chosen on the first screen.
- **Quiz me** (Board): hides the pass lanes, you pick the pass, the engine answers. It is a simple model, not a coach.
- **Match speed** (Train): an optional 10 second clock for pass and spot challenges.
- **Help**: the "?" button lists every gesture.

## CI and hosting

`.github/workflows/ci.yml` runs the tests and the build on every pull request and on `master`.
To publish with GitHub Pages: Settings > Pages > Source = "GitHub Actions", then add a repository variable `DEPLOY_PAGES` = `true`.
Share links and "install as app" only work on real hosting like this.
