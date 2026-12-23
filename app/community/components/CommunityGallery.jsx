"use client";
import { Children, useRef, useState } from "react";

import "./CommunityGallery.css";

export function GradientCarousel({ children, covers, lang, renderDiscussion }) {
  const cards = Children.toArray(children);
  const [index, setIndex] = useState(0);
  const start = useRef(null);
  const dragged = useRef(false);
  const count = cards.length;
  const active = index % count;
  const move = (step) => setIndex((i) => (i + step + count) % count);
  const ru = lang === "ru";
  return (
    <>
      <section
        className="bx-carousel"
        aria-label={ru ? "Витрина" : "Showcase"}
        onKeyDown={(e) => {
          if (["ArrowLeft", "ArrowRight"].includes(e.key)) {
            e.preventDefault();
            e.currentTarget.focus({ preventScroll: true });
            move(e.key === "ArrowLeft" ? -1 : 1);
          }
        }}
        tabIndex={0}
      >
        <div
          className="bx-stage"
          onDragStart={(e) => e.preventDefault()}
          onPointerDown={(e) => {
            dragged.current = false;
            start.current = e.button === 0 ? e.clientX : null;
          }}
          onPointerCancel={() => (start.current = null)}
          onPointerUp={(e) => {
            if (
              start.current !== null &&
              Math.abs(e.clientX - start.current) > 45
            ) {
              dragged.current = true;
              move(e.clientX < start.current ? 1 : -1);
            }
            start.current = null;
          }}
          onClickCapture={(e) => {
            if (dragged.current && e.detail) {
              e.preventDefault();
              e.stopPropagation();
            }
          }}
        >
          {covers[active] && (
            <div
              key={active}
              className="bx-tint"
              style={{
                backgroundImage: 'url("' + encodeURI(covers[active]) + '")',
              }}
            />
          )}
          {cards.map((card, i) => {
            let offset = (i - active + count) % count;
            if (offset > count / 2) offset -= count;
            if (Math.abs(offset) > 2) return null;
            return (
              <div
                key={card.key}
                className="bx-slide"
                style={{
                  "--side": offset,
                  "--depth": Math.abs(offset),
                  zIndex: 3 - Math.abs(offset),
                }}
              >
                <div inert={i !== active}>{card}</div>
                {i !== active && (
                  <button
                    type="button"
                    tabIndex={-1}
                    aria-label={String(i + 1)}
                    className="absolute inset-0 w-full"
                    onClick={() => setIndex(i)}
                  />
                )}
              </div>
            );
          })}
        </div>
        {count > 1 && (
          <div className="flex items-center justify-center gap-5 py-3">
            <span aria-live="polite" className="text-sm tabular-nums">
              {active + 1} / {count}
            </span>
          </div>
        )}
      </section>
      {renderDiscussion(active)}
    </>
  );
}
