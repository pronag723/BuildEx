"use client";

import { GlassButton } from "../../../lib/ui/GlassAction";


import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useAuth } from "../../../lib/auth/AuthContext";
import { useNotifications } from "../../../lib/notifications/NotificationsContext";
import { withBase } from "../../home/utils";
import { useT } from "../../../lib/i18n/LanguageProvider";
import { Icon } from "../../../lib/icons";
// Compact "now / 2m / 4h / Mon / Apr 3" stamp — same shape as the chat inbox.
import { relativeStamp } from "../../../lib/i18n/format.mjs";
import { translateServerText } from "../../../lib/i18n/serverText.mjs";

// Navbar bell + dropdown. Renders only for authenticated users; placed beside
// the avatar in AuthNavControls. Anchors a portaled dropdown to the button,
// reusing the exact positioning/dismiss logic of the profile menu so the two
// behave identically.
export default function NotificationsBell() {
  const { status } = useAuth();
  const { notifications, unreadCount, hasUnread, markRead, clearAll } =
    useNotifications();
  // The dropdown only lists unread notifications: once a notification is read
  // (via a click here, or by navigating to its linked page) it drops out of the
  // list. The badge/aria still use the context's full counts.
  const visible = notifications.filter((n) => !n.read_at);
  const t = useT();
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState(null);
  const buttonRef = useRef(null);
  const menuRef = useRef(null);

  const reposition = useCallback(() => {
    const rect = buttonRef.current?.getBoundingClientRect();
    if (!rect) return;
    // Effective menu width: w-80 (320) capped by max-w-[calc(100vw-1rem)].
    // Below ~336px viewport the cap dominates and the menu fills the viewport
    // minus an 8px margin on each side; above it the menu stays a fixed 320px.
    const vw = window.innerWidth;
    const menuWidth = Math.min(320, vw - 16);
    // Right-align under the button by default, but clamp so the menu's LEFT
    // edge can never push past 8px from the viewport edge. Without this, at
    // ~472px wide the 320px menu would overflow the left side of the screen
    // because the bell sits a long way in from the right edge.
    const desiredRight = vw - rect.right;
    const maxRight = vw - menuWidth - 8;
    setCoords({
      top: rect.bottom + 8,
      right: Math.min(maxRight, Math.max(8, desiredRight)),
    });
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    reposition();
    function onClick(e) {
      if (
        !buttonRef.current?.contains(e.target) &&
        !menuRef.current?.contains(e.target)
      ) {
        setOpen(false);
      }
    }
    function onKey(e) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", reposition);
    window.addEventListener("scroll", reposition, true);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", reposition);
      window.removeEventListener("scroll", reposition, true);
    };
  }, [open, reposition]);

  // Only meaningful for signed-in users.
  if (status !== "authenticated") return null;

  return (
    <div className="relative">
      <GlassButton
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="relative btn btn-ghost btn-icon"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={
          hasUnread
            ? t("notifications.ariaUnread", { count: unreadCount })
            : t("notifications.title")
        }
      >
        <Icon name="bell" size={18} />
        {hasUnread && (
          <span
            className="absolute top-0.5 right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-red-500 text-white text-[9px] font-semibold flex items-center justify-center ring-2 ring-canvas"
            aria-hidden="true"
          >
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </GlassButton>

      {typeof document !== "undefined" &&
        createPortal(
          <div
            ref={menuRef}
            role="menu"
            aria-hidden={!open}
            style={
              coords
                ? { top: coords.top, right: coords.right }
                : { top: -9999, right: 0 }
            }
            className={`profile-menu glass-panel glass-dense fixed w-80 max-w-[calc(100vw-1rem)] overflow-hidden rounded-2xl p-1.5 z-[120] ${
              open ? "open" : ""
            }`}
          >
            <div className="px-2.5 pb-2.5 pt-2 border-b border-line/10 flex items-center justify-between gap-3">
              <span className="text-sm font-semibold">{t("notifications.title")}</span>
              {visible.length > 0 && (
                <button
                  type="button"
                  onClick={() => clearAll()}
                  tabIndex={open ? 0 : -1}
                  className="text-xs font-medium text-ink-2 hover:text-ink"
                >
                  {t("notifications.markAllRead")}
                </button>
              )}
            </div>

            <div className="max-h-[60vh] overflow-y-auto hide-scrollbar pt-1.5">
              {visible.length === 0 ? (
                <div className="px-4 py-8 text-center text-sm text-ink-3">
                  {t("notifications.empty")}
                </div>
              ) : (
                <ul className="flex flex-col gap-0.5 text-sm">
                  {visible.map((n) => {
                    const unread = !n.read_at;
                    const body = (
                      <>
                        <span className="flex-shrink-0 mt-1.5">
                          <span
                            className={`block w-2 h-2 rounded-full ${
                              unread ? "bg-accent" : "bg-transparent"
                            }`}
                          />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-baseline justify-between gap-2">
                            <span className="font-medium truncate">
                              {translateServerText(n.title, t.lang)}
                            </span>
                            <span className="text-[11px] text-ink-3 flex-shrink-0 tabular-nums">
                              {relativeStamp(n.created_at, t.lang)}
                            </span>
                          </span>
                          {n.body && (
                            <span className="block text-xs text-ink-2 mt-0.5 line-clamp-2">
                              {translateServerText(n.body, t.lang)}
                            </span>
                          )}
                        </span>
                      </>
                    );

                    const rowClass = `flex items-start gap-2.5 rounded-[10px] px-2.5 py-2.5 transition-colors ${
                      unread ? "" : "text-ink-2"
                    } hover:bg-line/[0.07]`;

                    return (
                      <li key={n.id}>
                        {n.link ? (
                          // A real anchor (not next/link): a full navigation to
                          // withBase(link) reliably deep-links to the target —
                          // including when the user is ALREADY on that route, where
                          // a soft same-route navigation wouldn'''t re-read the id.
                          <a
                            href={withBase(n.link)}
                            role="menuitem"
                            tabIndex={open ? 0 : -1}
                            onClick={() => {
                              if (unread) markRead(n.id);
                              setOpen(false);
                            }}
                            className={rowClass}
                          >
                            {body}
                          </a>
                        ) : (
                          <button
                            type="button"
                            role="menuitem"
                            tabIndex={open ? 0 : -1}
                            onClick={() => unread && markRead(n.id)}
                            className={`w-full text-left ${rowClass}`}
                          >
                            {body}
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
