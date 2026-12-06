// Turns the engine's numbers into short coaching remarks about Blue.
// Each remark says what is happening, why it matters, and which lens shows it.

import type { LensId } from '../types/tactics';
import { LANE_NAMES, dist, laneIndex } from '../lib/pitch';
import type { Analysis, AP } from './engine';
import { label } from './engine';

export type Tone = 'good' | 'warn' | 'info';

export interface Insight {
  id: string;
  tone: Tone;
  title: string;
  text: string;
  lens?: LensId;
  /** Players to highlight on the pitch when this remark is tapped. */
  focus?: string[];
}

const m = (v: number) => `${Math.round(v)} m`;
const names = (ps: AP[]) => ps.map((p) => `#${p.number}`).join(', ');

export function buildInsights(a: Analysis): Insight[] {
  const out: Insight[] = [];
  const { spec, carrier } = a;
  const k = spec.k;
  const blue = a.shape.home;
  const red = a.shape.away;
  const hasRed = red.outfield.length > 0;

  if (!carrier) {
    out.push({
      id: 'no-carrier',
      tone: 'info',
      title: 'Nobody has the ball',
      text: 'Drop the ball on a player. Then the coach can read passing options, pressure and offside.',
    });
  }

  // ---------- Blue has the ball ----------
  if (carrier && carrier.team === 'home' && hasRed) {
    const open = a.lanes.filter((l) => l.status === 'open');
    const forward = open.filter((l) => l.progress > 4 * k);
    const best = a.lanes.find((l) => !l.lofted);

    if (a.pressure.dist < 4 * k) {
      out.push({
        id: 'pressed',
        tone: 'warn',
        title: `#${carrier.number} is under pressure`,
        text: `${label(a.pressure.nearest!)} is ${m(a.pressure.dist)} away. The next pass must be quick and simple, so teammates should come closer and show for the ball.`,
        lens: 'lanes',
        focus: [carrier.id, a.pressure.nearest!.id],
      });
    } else if (a.pressure.dist > 8 * k) {
      out.push({
        id: 'time',
        tone: 'good',
        title: `#${carrier.number} has time on the ball`,
        text: `The nearest opponent is ${m(a.pressure.dist)} away. With no pressure the carrier can drive forward or wait for a run. Teammates should move away to make space, not come short.`,
        focus: [carrier.id],
      });
    }

    if (open.length === 0) {
      out.push({
        id: 'no-options',
        tone: 'warn',
        title: 'No safe pass',
        text: 'Every passing lane is blocked or risky. Someone has to move sideways out of a defender\'s shadow to give the carrier a way out.',
        lens: 'lanes',
        focus: [carrier.id],
      });
    } else if (forward.length === 0) {
      out.push({
        id: 'no-forward',
        tone: 'warn',
        title: 'Only sideways and backward passes',
        text: `${open.length} safe ${open.length === 1 ? 'pass' : 'passes'}, but none goes forward. Blue keeps the ball without hurting Red. A player needs to show between or behind the Red lines.`,
        lens: 'lanes',
        focus: open.map((l) => l.to.id),
      });
    }

    if (best && best.status !== 'blocked' && best.packing >= 3) {
      out.push({
        id: 'line-breaker',
        tone: 'good',
        title: `Line-breaking pass to #${best.to.number}`,
        text: `This pass takes ${best.packing} Red players out of the game${best.breaks ? ` and goes through their ${best.breaks} line` : ''}. ${best.status === 'risky' ? (best.blocker ? `It is tight: ${label(best.blocker)} is close to the lane.` : 'It is a long ball, so it needs a very good pass.') : `#${best.to.number} has ${m(best.space)} of space to receive.`}`,
        lens: 'lanes',
        focus: [carrier.id, best.to.id],
      });
    }

    if (blue.width < 38 * k && blue.outfield.length >= 5) {
      out.push({
        id: 'narrow',
        tone: 'warn',
        title: `Blue is narrow: ${m(blue.width)} wide`,
        text: 'In possession you want to make the pitch big. If nobody stands wide, Red can stay tight and cover every lane with few players.',
        lens: 'shape',
      });
    } else if (blue.width > 52 * k) {
      out.push({
        id: 'wide',
        tone: 'good',
        title: `Good width: ${m(blue.width)}`,
        text: 'Blue uses almost the full width. Red must choose: stay narrow and leave the wings free, or spread out and open gaps in the middle.',
        lens: 'shape',
      });
    }

    // Players between Red's midfield and defence lines.
    const rDef = red.lineAdv.DEF;
    const rMid = red.lineAdv.MID;
    if (rDef !== undefined && rMid !== undefined && rMid - rDef > 6 * k) {
      const lo = spec.length - rMid + 1.5;
      const hi = spec.length - rDef - 1.5;
      const between = blue.outfield.filter((p) => p.id !== carrier.id && p.adv > lo && p.adv < hi);
      const free = between.filter((p) => nearestDist(p, red.outfield) > 4 * k);
      if (free.length) {
        out.push({
          id: 'between',
          tone: 'good',
          title: `${names(free)} between the lines`,
          text: 'Standing in the gap between Red\'s midfield and defence is the most dangerous place to receive. A defender must step out to stop you, and that leaves a hole behind.',
          lens: 'shape',
          focus: free.map((p) => p.id),
        });
      } else if (between.length === 0 && carrier.adv < lo) {
        out.push({
          id: 'nobody-between',
          tone: 'info',
          title: 'Nobody between the lines',
          text: `There is a ${m(rMid - rDef)} gap between Red's midfield and defence and no Blue player in it. All of Blue is either in front of the block or on the last line.`,
          lens: 'shape',
        });
      }
    }

    const off = a.offside.home.players;
    if (off.length) {
      out.push({
        id: 'offside',
        tone: 'warn',
        title: `${names(off)} offside`,
        text: 'A pass to this player right now would be flagged. Hold the run level with the last defender and go when the ball is played.',
        lens: 'offside',
        focus: off.map((p) => p.id),
      });
    }

    if (!a.offsideRule && red.outfield.length > 0) {
      const lastRed = spec.length - red.lineHeight; // Red's deepest outfield player, in Blue's attacking direction
      const high = blue.outfield.filter((p) => p.id !== carrier.id && p.adv > lastRed - 3 * k);
      if (high.length) {
        out.push({
          id: 'depth-used',
          tone: 'good',
          title: `${names(high)} pins their defence`,
          text: 'There is no offside, so standing on or behind Red\'s last defender is legal. It forces a defender to stay deep, and that opens space in midfield for everyone else.',
          lens: 'shape',
          focus: high.map((p) => p.id),
        });
      } else if (carrier.adv < lastRed - 12 * k) {
        out.push({
          id: 'depth-unused',
          tone: 'info',
          title: 'Nobody uses the depth',
          text: 'There is no offside in this game. One Blue player can stand right next to Red\'s last defender, or behind them. Then Red cannot push up, and the pitch gets longer for you.',
          lens: 'shape',
        });
      }
    }

    // Rest defence: Blue players behind the ball against Red players waiting to counter.
    if (carrier.adv > spec.length * 0.55) {
      const behind = blue.outfield.filter((p) => p.adv < carrier.adv - 8 * k);
      const waiting = red.outfield.filter((p) => spec.length - p.adv < carrier.adv - 8 * k);
      if (waiting.length > 0) {
        const diff = behind.length - waiting.length;
        out.push({
          id: 'rest-defence',
          tone: diff >= 1 ? 'good' : 'warn',
          title: `Rest defence: ${behind.length} v ${waiting.length}`,
          text:
            diff >= 1
              ? 'Blue has one more player behind the ball than Red leaves forward. If the ball is lost, the counter-attack is covered.'
              : 'Blue does not have a spare player behind the ball. If the ball is lost here, Red can counter with equal numbers. Keep one more defender than they have attackers.',
          lens: 'shape',
          focus: [...behind, ...waiting].map((p) => p.id),
        });
      }
    }
  }

  // ---------- Red has the ball ----------
  if (carrier && carrier.team === 'away') {
    if (a.pressure.dist > 6 * k) {
      out.push({
        id: 'no-pressure',
        tone: 'warn',
        title: 'No pressure on the ball',
        text: `The closest Blue player is ${m(a.pressure.dist)} from ${label(carrier)}. A carrier with time can pick any pass, so a high defensive line behind is dangerous. Either press or drop.`,
        lens: 'lanes',
        focus: [carrier.id, ...(a.pressure.nearest ? [a.pressure.nearest.id] : [])],
      });
    } else if (a.pressure.dist < 4 * k) {
      out.push({
        id: 'pressure-on',
        tone: 'good',
        title: `#${a.pressure.nearest!.number} is pressing the ball`,
        text: 'The carrier has little time. Now the players behind the presser must close the nearest passes, or the press is beaten with one ball.',
        lens: 'lanes',
        focus: [a.pressure.nearest!.id],
      });
    }

    const danger = a.lanes.filter((l) => l.status === 'open' && l.packing >= 3 && !l.lofted);
    if (danger.length) {
      const l = danger[0];
      out.push({
        id: 'open-lane',
        tone: 'warn',
        title: `Open lane to Red #${l.to.number}`,
        text: `Red can play through Blue: this pass would take ${l.packing} Blue players out of the game. A Blue midfielder should step into the lane, so the receiver is in their shadow.`,
        lens: 'lanes',
        focus: [l.from.id, l.to.id],
      });
    } else if (a.lanes.length && a.pressure.dist < 6 * k && a.lanes.every((l) => l.status !== 'open' || l.progress < 3 * k)) {
      out.push({
        id: 'forward-closed',
        tone: 'good',
        title: 'Every forward pass is closed',
        text: 'Red can only go sideways, backward or long. This is what a good press looks like: the ball carrier is pressed and the options are covered.',
        lens: 'lanes',
      });
    }

    if (blue.depth > 36 * k && blue.outfield.length >= 5) {
      out.push({
        id: 'stretched',
        tone: 'warn',
        title: `Blue is stretched: ${m(blue.depth)} deep`,
        text: 'Without the ball you want to make the pitch small. Aim for about 30 m or less from your striker to your last defender, so there is no room between your lines.',
        lens: 'shape',
      });
    } else if (blue.depth <= 30 * k && blue.width <= 45 * k && blue.outfield.length >= 5) {
      out.push({
        id: 'compact',
        tone: 'good',
        title: `Compact block: ${m(blue.width)} wide, ${m(blue.depth)} deep`,
        text: 'Blue players are close enough to help each other. Red has to go around the block or play over it.',
        lens: 'shape',
      });
    }

    const gap = blue.gapDefMid;
    if (gap !== null && gap > 14 * k) {
      const bDef = blue.lineAdv.DEF!;
      const bMid = blue.lineAdv.MID!;
      const inGap = red.outfield.filter((p) => {
        const d = spec.length - p.adv;
        return d > bDef + 2 && d < bMid - 2;
      });
      out.push({
        id: 'gap',
        tone: 'warn',
        title: `${m(gap)} between defence and midfield`,
        text: `That is a big pocket of space.${inGap.length ? ` Red ${names(inGap)} ${inGap.length === 1 ? 'is' : 'are'} standing in it.` : ''} Either the defence steps up or the midfield drops, so the gap is closer to 10 m.`,
        lens: 'shape',
        focus: inGap.map((p) => p.id),
      });
    }

    // Is the block shifted toward the ball?
    const ballLane = laneIndex(spec, a.ball.x);
    const offset = Math.abs(blue.centroid.x - a.ball.x);
    if (ballLane !== 2 && offset > 22 * k && blue.outfield.length >= 5) {
      out.push({
        id: 'shift',
        tone: 'warn',
        title: 'Block has not shifted to the ball',
        text: `The ball is in the ${LANE_NAMES[ballLane].toLowerCase()} but the middle of Blue's shape is ${m(offset)} away. The whole team should slide across together. The far wing can stay empty, because the ball takes longest to get there.`,
        lens: 'shape',
      });
    }

    if (a.offsideRule && blue.backLineStagger > 5 * k) {
      const defs = blue.outfield.filter((p) => p.line === 'DEF');
      const deepest = defs.reduce((x, y) => (x.adv < y.adv ? x : y));
      out.push({
        id: 'stagger',
        tone: 'warn',
        title: 'Back line is not level',
        text: `#${deepest.number} is ${m(blue.backLineStagger)} deeper than the highest defender. The deepest defender sets the offside line, so right now Red's forwards get all that space for free.`,
        lens: 'offside',
        focus: [deepest.id],
      });
    }

    const off = a.offside.away.players;
    if (off.length) {
      out.push({
        id: 'caught',
        tone: 'good',
        title: `Red ${names(off)} caught offside`,
        text: 'Blue\'s back line is high enough to leave this player in an offside position. Red cannot pass to them right now.',
        lens: 'offside',
        focus: off.map((p) => p.id),
      });
    }

    if (!a.offsideRule && blue.outfield.length > 0) {
      const hangers = red.outfield.filter(
        (p) => p.id !== carrier.id && spec.length - p.adv < blue.lineHeight + 1 && !blue.outfield.some((b) => dist(b, p) < 4 * Math.max(k, 0.7) && b.adv <= spec.length - p.adv + 0.5),
      );
      if (hangers.length) {
        out.push({
          id: 'goal-hanger',
          tone: 'warn',
          title: `Red ${names(hangers)} is behind your defence`,
          text: 'With no offside this is legal, and one long pass puts them alone in front of your keeper. One Blue defender must stay on the goal side of this player. The other defender covers in front.',
          focus: hangers.map((p) => p.id),
        });
      }
    }

    // Unmarked opponents close to Blue's goal.
    const free = red.outfield.filter(
      (p) => p.id !== carrier.id && spec.length - p.adv < spec.length / 3 && nearestDist(p, blue.outfield) > 6 * k,
    );
    if (free.length) {
      out.push({
        id: 'free-man',
        tone: 'warn',
        title: `Red ${names(free)} free in your third`,
        text: 'No Blue player is within 6 m. Near your own goal every attacker needs a defender close enough to challenge.',
        focus: free.map((p) => p.id),
      });
    }
  }

  // ---------- Numbers around the ball (both cases) ----------
  if (carrier && hasRed) {
    const b = a.around.home.length;
    const r = a.around.away.length;
    if (Math.abs(b - r) >= 2 && b + r >= 4) {
      const blueMore = b > r;
      out.push({
        id: 'numbers',
        tone: blueMore ? 'good' : 'warn',
        title: `${b} v ${r} around the ball`,
        text: blueMore
          ? carrier.team === 'home'
            ? 'Blue has an overload near the ball. Use it to combine with short passes, or to pull Red over and then switch to the free side.'
            : 'Blue has more players near the ball than Red. This is the moment to press hard and win it.'
          : carrier.team === 'home'
            ? 'Blue is outnumbered near the ball. Either bring support closer or move the ball away from this crowd quickly.'
            : 'Red has more players near the ball. Do not dive in. Slow them down and wait for help.',
        focus: [...a.around.home, ...a.around.away].map((p) => p.id),
      });
    }
  }

  const order: Record<Tone, number> = { warn: 0, good: 1, info: 2 };
  return out.sort((x, y) => order[x.tone] - order[y.tone]);
}

function nearestDist(p: AP, others: AP[]): number {
  let best = Infinity;
  for (const o of others) {
    const d = dist(p, o);
    if (d < best) best = d;
  }
  return best;
}
