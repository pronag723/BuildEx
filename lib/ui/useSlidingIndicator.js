"use client";

import { useLayoutEffect, useRef } from "react";


const remembered = new Map();

const SETTLE_MS = 400;

export function useSlidingIndicator(activeSelector, { rememberAs } = {}) {
  const containerRef = useRef(null);
  const barRef = useRef(null);

  useLayoutEffect(() => {
    const container = containerRef.current;
    const bar = barRef.current;
    if (!container || !bar) return undefined;

    const start = rememberAs ? remembered.get(rememberAs) : null;
    const settleUntil = start ? 0 : performance.now() + SETTLE_MS;
    let shown = null;
    let shownItem = null;
    let wasHidden = false;
    let frame = 0;
    let alive = true;

    const measure = () => {
      const row = container.getBoundingClientRect();
      if (!row.width) return null;
      const item = container.querySelector(activeSelector);
      const rect = item?.getBoundingClientRect();
      if (!rect?.width) {
        return { item: null, x: shown?.x ?? 0, width: shown?.width ?? 0, visible: false };
      }
      const style = getComputedStyle(item);
      const padLeft = parseFloat(style.paddingLeft) || 0;
      const padRight = parseFloat(style.paddingRight) || 0;
      return {
        item,
        x: rect.left - row.left - container.clientLeft + padLeft,
        width: Math.max(0, rect.width - padLeft - padRight),
        visible: true,
      };
    };

    const apply = ({ x, width, visible }, mode) => {
      if (mode !== "slide") bar.style.transitionProperty = mode === "fade" ? "opacity" : "none";
      bar.style.transform = `translateX(${x}px)`;
      bar.style.width = `${width}px`;
      bar.style.opacity = visible ? "1" : "0";
      if (mode !== "slide") {
        void bar.offsetWidth;
        bar.style.transitionProperty = "";
      }
      shown = { x, width, visible };
      if (rememberAs) remembered.set(rememberAs, shown);
    };

    const update = () => {
      frame = 0;
      const next = measure();
      if (!next) {
        wasHidden = true;
        return;
      }
      const same =
        shown && next.x === shown.x && next.width === shown.width && next.visible === shown.visible;
      if (!same) {
        let mode;
        if (!shown || wasHidden || performance.now() < settleUntil) mode = "jump";
        else if (!next.visible) mode = "slide";
        else if (!shown.visible) mode = "fade";
        else if (next.item !== shownItem) mode = "slide";
        else mode = "jump";
        apply(next, mode);
      }
      shownItem = next.item;
      wasHidden = false;
    };

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    if (start) {
      apply(start, "jump");
      schedule();
    } else {
      update();
    }

    const resize = new ResizeObserver(schedule);
    const watchItems = () => {
      resize.disconnect();
      resize.observe(container);
      for (const child of container.children) if (child !== bar) resize.observe(child);
    };
    watchItems();

    const attributeFilter = [...activeSelector.matchAll(/\[([\w-]+)/g)].map((m) => m[1]);
    const mutations = new MutationObserver((records) => {
      if (records.some((r) => r.type === "childList" && r.target === container)) watchItems();
      schedule();
    });
    mutations.observe(container, { subtree: true, childList: true, attributes: true, attributeFilter });

    document.fonts?.ready.then(() => {
      if (alive) schedule();
    });
    window.addEventListener("resize", schedule);

    return () => {
      alive = false;
      cancelAnimationFrame(frame);
      resize.disconnect();
      mutations.disconnect();
      window.removeEventListener("resize", schedule);
    };
  }, [activeSelector, rememberAs]);

  return { containerRef, barRef };
}
