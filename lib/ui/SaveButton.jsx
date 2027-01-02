"use client";

import { useEffect, useRef, useState } from "react";
import { GlassButton } from "./GlassAction";
import BurstIcon, { useBurst } from "./BurstIcon";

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

  const Button = /(?:^|\s)btn(?:\s|$)/.test(className) ? GlassButton : "button";
  return (
    <Button type="button" onClick={onClick} aria-pressed={shown} className={className} {...rest}>
      <BurstIcon name="bookmark" tone="save" on={shown} fx={fx} onBurstEnd={end} size={size} className={iconClassName} />
      {children}
    </Button>
  );
}
