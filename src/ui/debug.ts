import { useCallback, useEffect, useRef, useState } from 'react';
import { BALANCE } from '../content/balance';
import { useGameStore } from '../store/gameStore';

/**
 * Hidden debug tools. Only compiled in when VITE_DEBUG_TOOLS=1 (set by `npm run dev`
 * via .env.development and by `npm run android`); release builds never include them.
 */
export const DEBUG_TOOLS = import.meta.env.VITE_DEBUG_TOOLS === '1';

/** VIS per second while holding: starts at debugVisStart, ramps linearly to the max after debugVisRampSec. */
export function debugVisRate(heldSec: number): number {
  const f = Math.min(1, heldSec / BALANCE.debugVisRampSec);
  return BALANCE.debugVisStart + (BALANCE.debugVisMaxPerSec - BALANCE.debugVisStart) * f;
}

/**
 * Long-press handlers for the profile picture: after debugHoldMs it adds 1M VIS,
 * then keeps adding at a rate that ramps up to 10M VIS per second. A normal tap
 * still runs `onTap`.
 */
export function useDebugHold(onTap: () => void) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const raf = useRef(0);
  const fired = useRef(false);
  const [rate, setRate] = useState(0);

  const stop = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    cancelAnimationFrame(raf.current);
    setRate(0);
  }, []);

  useEffect(() => stop, [stop]);

  const start = () => {
    if (!DEBUG_TOOLS) return;
    fired.current = false;
    timer.current = setTimeout(() => {
      fired.current = true;
      const add = useGameStore.getState().debugAddVis;
      add(BALANCE.debugVisStart);
      const t0 = performance.now();
      let last = t0;
      const loop = (now: number) => {
        const r = debugVisRate((now - t0) / 1000);
        add((r * (now - last)) / 1000);
        last = now;
        setRate(r);
        raf.current = requestAnimationFrame(loop);
      };
      raf.current = requestAnimationFrame(loop);
    }, BALANCE.debugHoldMs);
  };

  const handlers = {
    onPointerDown: start,
    onPointerUp: stop,
    onPointerLeave: stop,
    onPointerCancel: stop,
    onContextMenu: (e: { preventDefault(): void }) => {
      if (DEBUG_TOOLS) e.preventDefault();
    },
    onClick: () => {
      if (fired.current) {
        fired.current = false;
        return;
      }
      onTap();
    },
  };
  return { handlers, rate };
}
