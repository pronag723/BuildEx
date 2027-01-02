"use client";

import { Icon } from "../../../../lib/icons";

export function PenGlyph({ size = 14, className = "" }) {
  return <Icon name="pencil" size={size} strokeWidth={2.2} className={`edit-pen ${className}`} />;
}

export default function EditZone({ onClick, label, className = "", children }) {
  return (
    <button type="button" onClick={onClick} className={`edit-zone ${className}`}>
      <span className="sr-only">{label}</span>
      {children}
    </button>
  );
}

export function EditError({ message }) {
  if (!message) return null;
  return (
    <div role="alert" className="auth-banner auth-banner-error mt-3">
      {message}
    </div>
  );
}

export function Spinner() {
  return <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-accent-fg/30 border-t-accent-fg" aria-hidden="true" />;
}
