"use client";

import { useEffect, useRef, useState } from "react";
import { useT } from "../../lib/i18n/LanguageProvider";
import "./LatticeLoader.css";

// Clockwise perimeter of the 3×3 grid. The centre stays dim.
const orbit = [0, 1, 2, 5, 8, 7, 6, 3];
const marks = { done: [3, 7, 5, 2], error: [0, 2, 4, 6, 8] };

export default function LatticeLoader({
  status = "working", label, doneLabel, errorLabel, showTimer = true,
  doneColor = "#22c55e", errorColor = "#ef4444", className = ""
}) {
  const { lang } = useT();
  const ru = lang === "ru";
  const working = status === "working";
  const start = useRef(null);
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    const tick = () => setElapsed(performance.now() - start.current);
    if (!working) {
      if (start.current !== null) tick();
      return;
    }
    start.current = performance.now();
    setElapsed(0);
    if (!showTimer) return;
    const id = setInterval(tick, 100);
    return () => clearInterval(id);
  }, [working, showTimer]);
  const text = working ? label ?? (ru ? "Загрузка" : "Thinking")
    : status === "done" ? doneLabel ?? (ru ? "Готово за" : "Done in")
    : errorLabel ?? (ru ? "Ошибка через" : "Failed after");
  return (
    <span className={"lattice-loader " + className} role="status" aria-label={text}>
      <span className="lattice-grid" aria-hidden="true" style={{color: working ? "inherit" : status === "done" ? doneColor : errorColor}}>
        {Array.from({length: 9}, (_, i) => {
          const index = orbit.indexOf(i);
          return <span key={i} className={working && index >= 0 ? "lattice-orbit" : ""}
            style={{animationDelay: (index - 8) * 90 + "ms", opacity: marks[status]?.includes(i) ? 1 : .15}} />;
        })}
      </span>
      {text}
      {showTimer && <span aria-hidden="true" className="lattice-time">{(elapsed / 1000).toFixed(1).replace(".", ru ? "," : ".")}{ru ? " с" : "s"}</span>}
    </span>
  );
}
