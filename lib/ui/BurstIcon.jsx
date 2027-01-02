"use client";

import { useCallback, useState } from "react";
import { Icon } from "../icons";

const PARTICLES = [
  { a: 0, d: 19 },
  { a: 47, d: 15 },
  { a: 88, d: 20 },
  { a: 136, d: 16 },
  { a: 180, d: 19 },
  { a: 223, d: 14 },
  { a: 271, d: 20 },
  { a: 314, d: 16 },
];

export function useBurst() {
  const [fx, setFx] = useState(null);
  const play = useCallback((kind) => setFx((prev) => ({ id: (prev?.id || 0) + 1, kind })), []);
  const cancel = useCallback(() => setFx(null), []);
  const end = useCallback(() => setFx((f) => f && { ...f, kind: null }), []);
  return { fx, play, cancel, end };
}

export default function BurstIcon({ name, on, fx, onBurstEnd, size = 18, tone = "heart", className = "" }) {
  return (
    <span className={`burst ${className}`} data-on={on ? "on" : "off"} data-tone={tone}>
      <span key={`icon-${fx?.id ?? 0}`} className="burst-icon" data-fx={fx?.kind || undefined}>
        <Icon name={name} size={size} filled={on} />
      </span>
      {fx?.kind === "on" && (
        <span key={`burst-${fx.id}`} className="burst-fx" aria-hidden="true">

          <span className="burst-ring" onAnimationEnd={onBurstEnd} />
          {PARTICLES.map((p, i) => (
            <span key={i} className="burst-particle" style={{ "--a": `${p.a}deg`, "--d": `${p.d}px` }}>
              {tone !== "save" && i % 2 === 0 ? <Icon name={name} size={7} filled strokeWidth={0} /> : <span className="burst-dot" />}
            </span>
          ))}
        </span>
      )}
    </span>
  );
}
