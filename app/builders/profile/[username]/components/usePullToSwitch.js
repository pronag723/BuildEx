"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { haptic } from "../../../../../lib/haptics";

export const PULL_MAX = 150;
export const PULL_GO = 72;
export const LEAVE_MS = 200;

export function usePullToSwitch(ref, { canPrev, canNext, onSwitch, onPull }) {
  const [state, setState] = useState({ phase: "idle", dir: null, armed: false });
  const live = useRef(state);
  const opts = useRef({ canPrev, canNext, onSwitch, onPull });
  opts.current = { canPrev, canNext, onSwitch, onPull };
  const timer = useRef(null);

  const update = useCallback((next) => {
    const merged = { ...live.current, ...next };
    if (merged.phase === live.current.phase && merged.dir === live.current.dir && merged.armed === live.current.armed) {
      return;
    }
    live.current = merged;
    setState(merged);
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    let track = null;
    let pull = 0;

    const atTop = () => el.scrollTop <= 0;
    const atBottom = () => el.scrollTop + el.clientHeight >= el.scrollHeight - 2;
    const setPull = (px, dir) => {
      pull = px;
      opts.current.onPull?.(px, dir);
    };

    const onStart = (event) => {
      track = null;
      if (event.touches.length !== 1 || live.current.phase === "leave") return;
      const p = event.touches[0];
      track = { x: p.clientX, y: p.clientY, lastY: p.clientY, axis: null, origin: null, dir: null };
    };

    const onMove = (event) => {
      if (!track) return;
      const p = event.touches[0];
      if (!track.axis) {
        const dx = Math.abs(p.clientX - track.x);
        const dy = Math.abs(p.clientY - track.y);
        if (dx < 6 && dy < 6) return;
        track.axis = dx > dy ? "x" : "y";
      }
      if (track.axis === "x") return;

      const step = p.clientY - track.lastY;
      track.lastY = p.clientY;

      if (track.origin == null) {
        const { canNext, canPrev } = opts.current;
        if (step < 0 && canNext && atBottom()) track.dir = "next";
        else if (step > 0 && canPrev && atTop()) track.dir = "prev";
        else return;
        track.origin = p.clientY;
      }

      const raw = p.clientY - track.origin;
      const signed = track.dir === "next" ? Math.min(0, raw) : Math.max(0, raw);
      if (signed === 0 && raw !== 0) {
        track.origin = null;
        setPull(0, track.dir);
        update({ phase: "idle", armed: false });
        return;
      }

      event.preventDefault();
      const dist = PULL_MAX * (1 - Math.exp(-Math.abs(signed) / PULL_MAX));
      const armed = dist >= PULL_GO;
      if (armed && !live.current.armed) haptic("tick");
      update({ phase: "drag", dir: track.dir, armed });
      setPull(track.dir === "next" ? -dist : dist, track.dir);
    };

    const onEnd = () => {
      const ended = track;
      track = null;
      if (!ended || ended.origin == null) return;
      if (Math.abs(pull) >= PULL_GO) {
        haptic("confirm");
        update({ phase: "leave", dir: ended.dir, armed: true });
        timer.current = window.setTimeout(() => {
          opts.current.onSwitch(ended.dir);
          setPull(0, ended.dir);
          update({ phase: "enter", dir: ended.dir, armed: false });
        }, LEAVE_MS);
      } else {
        setPull(0, ended.dir);
        update({ phase: "settle", armed: false });
      }
    };

    el.addEventListener("touchstart", onStart, { passive: true });
    el.addEventListener("touchmove", onMove, { passive: false });
    el.addEventListener("touchend", onEnd);
    el.addEventListener("touchcancel", onEnd);
    return () => {
      el.removeEventListener("touchstart", onStart);
      el.removeEventListener("touchmove", onMove);
      el.removeEventListener("touchend", onEnd);
      el.removeEventListener("touchcancel", onEnd);
      window.clearTimeout(timer.current);
    };
  }, [ref, update]);

  const done = useCallback(() => {
    if (live.current.phase === "enter" || live.current.phase === "settle") update({ phase: "idle" });
  }, [update]);

  return { ...state, done };
}
