"use client";
import { Children, useEffect, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import "./ReelGallery.css";

function Reel({ cards, index, paused }) {
  const ref = useRef(null);
  const freeze = useRef(paused);
  useEffect(() => { freeze.current = paused; }, [paused]);
  const staticRow = cards.length < 4;
  useEffect(() => {
    const el = ref.current;
    if (staticRow) return;
    let width = 0,
      position = 0,
      pending = 0,
      velocity = 0,
      frame,
      last = 0,
      drag = null,
      moved = false;
    function draw() {
      if (!width) return;
      position = ((position % width) + width) % width;
      el.scrollLeft = width + position;
    }
    const resize = new ResizeObserver(() => {
      const next = el.firstElementChild.offsetWidth;
      position = width ? (position * next) / width : index * next * 0.115;
      width = next;
      draw();
    });
    resize.observe(el.firstElementChild);
    function tick(time) {
      const dt = Math.min(48, time - last) / 1000;
      last = time;
      if (!drag && !el.querySelector(":focus-visible")) {
        const step = pending * (1 - Math.pow(0.9, dt * 60));
        pending -= step;
        position +=
          step +
          dt *
            (velocity +
              (freeze.current
                ? 0
                : [23, 36, 17][index] * (el.matches(":hover") ? 0.4 : 1)));
        velocity *= Math.pow(0.92, dt * 60);
        draw();
      }
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    function wheel(e) {
      if (e.ctrlKey) return;
      const horizontal = Math.abs(e.deltaX) > Math.abs(e.deltaY);
      if (horizontal) e.preventDefault();
      pending +=
        (horizontal ? e.deltaX : e.deltaY) * (e.deltaMode === 1 ? 16 : 1);
    }
    function down(e) {
      if (e.button !== 0) return;
      moved = false;
      pending = velocity = 0;
      drag = { x: e.clientX, time: e.timeStamp, id: e.pointerId };
    }
    function move(e) {
      if (!drag || drag.id !== e.pointerId) return;
      const dx = drag.x - e.clientX;
      if (!moved && Math.abs(dx) < 5) return;
      if (!moved) { el.setPointerCapture(e.pointerId); if (el.contains(document.activeElement)) document.activeElement.blur(); }
      moved = true;
      velocity = Math.max(
        -1800,
        Math.min(1800, (dx * 1000) / Math.max(8, e.timeStamp - drag.time)),
      );
      drag.x = e.clientX;
      drag.time = e.timeStamp;
      position += dx;
      draw();
    }
    function up(e) {
      if (!drag) return;
      if (e.timeStamp - drag.time > 90 || e.type === "pointercancel")
        velocity = 0;
      drag = null;
    }
    function click(e) {
      if (moved && e.detail) {
        e.preventDefault();
        e.stopPropagation();
      }
    }
    function key(e) {
      if (!["ArrowRight", "ArrowLeft"].includes(e.key)) return;
      e.preventDefault();
      position =
        el.scrollLeft -
        width +
        (e.key === "ArrowRight" ? 1 : -1) *
          el.firstElementChild.firstElementChild.offsetWidth;
      draw();
    }
    el.addEventListener("wheel", wheel, { passive: false });
    el.addEventListener("click", click, true);
    el.addEventListener("keydown", key);
    el.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      resize.disconnect();
      cancelAnimationFrame(frame);
      el.removeEventListener("wheel", wheel);
      el.removeEventListener("click", click, true);
      el.removeEventListener("keydown", key);
      el.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, [index, staticRow, cards.length]);
  return (
    <div
      ref={ref}
      className={staticRow ? "library-strip still" : "library-strip"}
      onDragStart={(e) => e.preventDefault()}
    >
      {(staticRow ? [0] : [-1, 0, 1]).map((copy) => (
        <div key={copy} className="library-track">
          {cards.map((card) => (
            <div key={card.key} className="library-frame">
              {card}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
export default function ReelGallery({ children, label }) {
  const cards = Children.toArray(children);
  const rows = Math.max(1, Math.min(3, Math.floor(cards.length / 4)));
  const reduced = useReducedMotion();
  const [paused, setPaused] = useState(false);
  return (
    <section className="library-reels" aria-label={label}>
      {!reduced && cards.length >= 4 && (
        <button
          type="button"
          className="btn btn-secondary btn-sm ml-auto"
          aria-pressed={paused}
          aria-label={label + " · " + (paused ? "▶" : "Ⅱ")}
          onClick={() => setPaused(!paused)}
        >
          {paused ? "▶" : "Ⅱ"}
        </button>
      )}
      {Array.from({ length: rows }, (_, i) => (
        <Reel
          key={i}
          index={i}
          paused={paused || reduced}
          cards={cards.filter((_, k) => k % rows === i)}
        />
      ))}
    </section>
  );
}
