"use client";

import { useRef } from "react";

export default function Toast({ message }) {
  const last = useRef(message);
  if (message) last.current = message;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`toast menu-panel ${message ? "is-visible" : ""}`}
    >
      {message || last.current}
    </div>
  );
}
