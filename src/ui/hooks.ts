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

/**
 * Button that acts when the finger lifts, so a scroll that starts on it does nothing.
 * Holding it still for `holdMs` starts repeating the action every `repeatMs`.
 * Moving the finger more than a few pixels (a scroll) cancels the press.
 */
export function useReleasePress(action: () => void, holdMs = 500, repeatMs = 400) {
  const ref = useRef(action);
  ref.current = action;
  const hold = useRef<ReturnType<typeof setTimeout> | null>(null);
  const repeat = useRef<ReturnType<typeof setInterval> | null>(null);
  const start = useRef<{ x: number; y: number; id: number } | null>(null);
  const fired = useRef(false);
  const stop = useCallback(() => {
    if (hold.current) clearTimeout(hold.current);
    if (repeat.current) clearInterval(repeat.current);
    hold.current = null;
    repeat.current = null;
    start.current = null;
  }, []);
  useEffect(() => stop, [stop]);
  return {
    onPointerDown: (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      stop();
      fired.current = false;
      start.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
      hold.current = setTimeout(() => {
        fired.current = true;
        ref.current();
        repeat.current = setInterval(() => ref.current(), repeatMs);
      }, holdMs);
    },
    onPointerMove: (e: PointerEvent) => {
      const s = start.current;
      if (s && s.id === e.pointerId && Math.hypot(e.clientX - s.x, e.clientY - s.y) > 10) stop();
    },
    onPointerUp: (e: PointerEvent) => {
      const s = start.current;
      const tapped = s !== null && s.id === e.pointerId && !fired.current;
      stop();
      if (tapped) ref.current();
    },
    onPointerCancel: stop,
    onPointerLeave: stop,
    onClick: (e: MouseEvent) => {
      if (e.detail === 0) ref.current();
    },
    onContextMenu: (e: MouseEvent) => e.preventDefault(),
  };
}
