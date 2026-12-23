"use client";

import { useLayoutEffect, useRef } from "react";
import "./PillNav.css";

export default function PillNav({
  items,
  value,
  onChange,
  navigation,
  ariaLabel,
  className,
}) {
  const selected = Math.max(
    0,
    items.findIndex((item) => item.value === value),
  );
  const buttons = useRef([]);

  useLayoutEffect(() => {
    if (navigation.current.focus)
      buttons.current[selected]?.focus({ preventScroll: true });
    navigation.current = { index: selected, focus: false };
  }, [selected, navigation]);

  function choose(index, keyboard) {
    if (index === selected) return;
    navigation.current = { index: selected, focus: keyboard };
    onChange(items[index].value);
  }
  function navigate(event, i) {
    const n = items.length;
    const next = {
      ArrowLeft: (i + n - 1) % n,
      ArrowRight: (i + 1) % n,
      Home: 0,
      End: n - 1,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    choose(next, true);
  }
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={"account-pills " + className}
    >
      {items.map(({ value: key, label }, i) => {
        return (
          <button
            key={key}
            type="button"
            role="tab"
            ref={(el) => {
              buttons.current[i] = el;
            }}
            aria-selected={i === selected}
            tabIndex={i === selected ? 0 : -1}
            onClick={(e) => choose(i, e.detail === 0)}
            onKeyDown={(e) => navigate(e, i)}
          >
            <span className="account-pills__skin">{label}</span>
            <span aria-hidden="true" className="pill-fill">
              {label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
