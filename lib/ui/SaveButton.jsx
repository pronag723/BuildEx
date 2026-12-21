"use client";

import { useEffect, useRef, useState } from "react";
import { GlassButton } from "./GlassAction";
import BurstIcon, { useBurst } from "./BurstIcon";

/**
 * The "save this builder" button: a bookmark that turns yellow, shared by the
 * feed card, the profile and the work viewers. (Hearts are for liking works.)
 *
 * `onToggle` is FavoritesContext's toggleFavorite (bound to this builder).
 * The bookmark flips the moment it is clicked; if the toggle resolves with
 * `{ ok: false }` it flips back and the burst is cut short.
 *
 * `stopPropagation` keeps a click inside a link (the feed card) from
 * following it. Everything else (aria-label, className, a visible label as
 * children) goes on the button.
 */
export default function SaveButton({
  saved,
  onToggle,
  size = 16,
  stopPropagation = false,
  className = "",
  iconClassName = "",
  children,
  ...rest
}) {
  // What the user just asked for, shown until the context catches up.
  const [pending, setPending] = useState(null);
  const { fx, play, cancel, end } = useBurst();

  const saving = useRef(false);
  const shown = pending ?? saved;

  useEffect(() => {
    if (pending !== null && pending === saved) setPending(null);
  }, [pending, saved]);

  const onClick = async (e) => {
    if (stopPropagation) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (saving.current || e.detail > 1) return;
    saving.current = true;
    const next = !shown;
    setPending(next);
    play(next ? "on" : "off");

    let ok = false;
    try {
      ok = Boolean((await onToggle?.())?.ok);
    } finally {
      saving.current = false;
      if (!ok) {
        setPending(null);
        cancel();
      }
    }
  };

  // The card overlay stays lightweight; shared .btn actions use the WebGL material.
  const Button = /(?:^|\s)btn(?:\s|$)/.test(className) ? GlassButton : "button";
  return (
    <Button type="button" onClick={onClick} aria-pressed={shown} className={className} {...rest}>
      <BurstIcon name="bookmark" tone="save" on={shown} fx={fx} onBurstEnd={end} size={size} className={iconClassName} />
      {children}
    </Button>
  );
}
