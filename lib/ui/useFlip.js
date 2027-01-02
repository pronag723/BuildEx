"use client";

import { useCallback, useLayoutEffect, useRef } from "react";

export const FLIP_EASING = "cubic-bezier(0.2, 0.8, 0.2, 1)";

export function useFlip(containerRef, { disabled = false, duration = 340, easing = FLIP_EASING } = {}) {
  const pending = useRef(null);

  const capture = useCallback(
    (skipId = null) => {
      const root = containerRef.current;
      if (disabled || !root) return;
      const rects = new Map();
      root.querySelectorAll("[data-flip-id]").forEach((node) => {
        rects.set(node.dataset.flipId, node.getBoundingClientRect());
      });
      pending.current = { rects, skipId: skipId == null ? null : String(skipId) };
    },
    [containerRef, disabled]
  );

  useLayoutEffect(() => {
    const root = containerRef.current;
    const job = pending.current;
    pending.current = null;
    if (!root || !job) return;
    root.querySelectorAll("[data-flip-id]").forEach((node) => {
      const id = node.dataset.flipId;
      const first = job.rects.get(id);
      if (!first || id === job.skipId) return;
      node._flip?.cancel();
      const last = node.getBoundingClientRect();
      if (!last.width || !last.height) return;
      const dx = first.left - last.left;
      const dy = first.top - last.top;
      const sx = first.width / last.width;
      const sy = first.height / last.height;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1 && Math.abs(sx - 1) < 0.01 && Math.abs(sy - 1) < 0.01) return;
      node.style.transformOrigin = "0 0";
      node._flip = node.animate(
        [{ transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})` }, { transform: "none" }],
        { duration, easing }
      );
    });
  });

  return capture;
}
