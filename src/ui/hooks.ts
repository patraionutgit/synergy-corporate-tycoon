import { useCallback, useEffect, useRef, useState, type MouseEvent, type PointerEvent } from 'react';

/** Wall clock that refreshes every `ms` (for countdowns). */
export function useNow(ms = 1000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(id);
  }, [ms]);
  return now;
}

/**
 * Button handlers that act the moment a finger touches down, so several buttons
 * can be pressed at once with different fingers. With `repeatMs` the action
 * keeps firing while the button is held. Keyboard activation still works.
 */
export function usePress(action: () => void, repeatMs?: number) {
  const ref = useRef(action);
  ref.current = action;
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const stop = useCallback(() => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
  }, []);
  useEffect(() => stop, [stop]);
  return {
    onPointerDown: (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      stop();
      ref.current();
      if (repeatMs) timer.current = setInterval(() => ref.current(), repeatMs);
    },
    onPointerUp: stop,
    onPointerCancel: stop,
    onLostPointerCapture: stop,
    // detail 0 = keyboard (Enter / Space); pointer presses were handled on touch-down.
    onClick: (e: MouseEvent) => {
      if (e.detail === 0) ref.current();
    },
    onContextMenu: (e: MouseEvent) => e.preventDefault(),
  };
}
