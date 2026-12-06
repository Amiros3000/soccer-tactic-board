import { useLayoutEffect, useRef, useState } from 'react';
import type { PlayerToken, Scene } from '../types/tactics';

const ease = (t: number): number => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

/**
 * Shows `target`, but whenever `key` changes it glides there from whatever
 * was on screen before. Edits that keep the same key (dragging) are instant.
 */
export function useTween(target: Scene, key: string, duration: number): { scene: Scene; progress: number; moving: boolean } {
  const [frame, setFrame] = useState<{ scene: Scene; e: number } | null>(null);
  const shown = useRef<Scene>(target);
  const targetRef = useRef(target);
  const lastKey = useRef(key);
  targetRef.current = target;

  useLayoutEffect(() => {
    if (lastKey.current === key) return;
    lastKey.current = key;
    const from = shown.current;
    const byId = new Map(from.players.map((p) => [p.id, p]));
    const byNum = new Map(from.players.map((p) => [`${p.team}-${p.number}`, p]));
    const start = performance.now();
    let raf = 0;
    const step = (now: number) => {
      const raw = Math.min(1, (now - start) / duration);
      const e = ease(raw);
      const to = targetRef.current;
      if (raw >= 1) {
        setFrame(null);
        return;
      }
      const players: PlayerToken[] = to.players.map((p) => {
        const src = byId.get(p.id) ?? byNum.get(`${p.team}-${p.number}`);
        return src ? { ...p, x: src.x + (p.x - src.x) * e, y: src.y + (p.y - src.y) * e } : p;
      });
      setFrame({
        scene: {
          players,
          ball: { x: from.ball.x + (to.ball.x - from.ball.x) * e, y: from.ball.y + (to.ball.y - from.ball.y) * e },
          annotations: to.annotations,
        },
        e,
      });
      raf = requestAnimationFrame(step);
    };
    step(start);
    return () => cancelAnimationFrame(raf);
  }, [key, duration]);

  const scene = frame && lastKey.current === key ? frame.scene : target;
  // Skip the one render between a key change and the start of its glide.
  if (lastKey.current === key) shown.current = scene;
  return { scene, progress: frame ? frame.e : 1, moving: frame !== null };
}
