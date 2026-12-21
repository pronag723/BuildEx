"use client";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  createContext,
  useContext,
} from "react";
import { getSupabaseClient } from "../../../lib/supabase/client";
import { useT } from "../../../lib/i18n/LanguageProvider";
import { GlassButton } from "../../../lib/ui/GlassAction";
import Composer from "./Composer";

export const Groups = createContext([]);
export function GroupDots({ id }) {
  const shared = useContext(Groups).filter((g) =>
    g.members.some((m) => m.id === id),
  );
  if (!shared.length) return null;
  return (
    <span
      className="grid shrink-0 gap-1"
      style={{
        gridTemplateRows: "repeat(" + Math.min(4, shared.length) + ", 8px)",
        gridAutoFlow: "column",
      }}
    >
      {shared.map((g) => (
        <span
          key={g.id}
          title={g.title}
          role="img"
          aria-label={g.title}
          className="size-2 rounded-full ring-1 ring-white/30"
          style={{ background: g.color }}
        />
      ))}
    </span>
  );
}
export function useGroups(me) {
  const [state, set] = useState(null);
  const [version, bump] = useState(0);
  useEffect(() => {
    if (!me) return;
    let stop = false,
      timer;
    async function load() {
      const { data, error } = await getSupabaseClient().rpc("my_chat_groups");
      if (stop) return;
      if (!error) set({ me, data });
      if (error?.code !== "PGRST202") timer = setTimeout(load, 15000);
    }
    load();
    return () => {
      stop = true;
      clearTimeout(timer);
    };
  }, [me, version]);
  return [
    state?.me === me ? state.data : [],
    useCallback(() => bump((n) => n + 1), []),
  ];
}

export function GroupCreator({ selected, name, setName, onCreated, onRemove }) {
  const t = useT(),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const groups = useContext(Groups);
  async function create() {
    setBusy(true);
    const palette = [
      "#5eb6ff",
      "#ff8c56",
      "#bd94ff",
      "#45d4a2",
      "#ffd65b",
      "#ff719d",
      "#51dfeb",
    ];
    const available = palette.filter((c) => !groups.some((g) => g.color === c));
    const colors = available.length ? available : palette;
    const { data, error } = await getSupabaseClient().rpc("create_chat_group", {
      p_title: name.trim(),
      p_people: selected.map((p) => p.id),
      p_color: colors[Math.floor(Math.random() * colors.length)],
    });
    setBusy(false);
    if (error)
      setError(
        t(
          error.code === "PGRST202"
            ? "chat.groups.unavailable"
            : "chat.groups.error",
        ),
      );
    else onCreated(data);
  }
  return (
    <div className="space-y-2 px-4 pb-3">
      <input
        className="input w-full"
        aria-label={t("chat.groups.title")}
        placeholder={t("chat.groups.title")}
        maxLength={60}
        value={name}
        onChange={(e) => setName(e.target.value)}
      />
      <div className="flex flex-wrap max-h-24 overflow-auto gap-1">
        {selected.map((p) => (
          <button
            key={p.id}
            className="btn btn-secondary btn-sm"
            onClick={() => onRemove(p)}
          >
            {p.display_name || p.username} ×
          </button>
        ))}
      </div>
      <GlassButton
        className="btn btn-primary w-full"
        disabled={busy || !name.trim() || !selected.length}
        onClick={create}
      >
        {t("chat.groups.create")} · {selected.length + 1}
      </GlassButton>
      {error && (
        <p role="alert" className="text-sm">
          {error}
        </p>
      )}
    </div>
  );
}

export function GroupThread({ group, me, back, refresh }) {
  const t = useT(),
    [settings, toggle] = useState(false),
    [busy, setBusy] = useState(false),
    [draft, setDraft] = useState(""),
    [flight, fly] = useState(0),
    [posts, setPosts] = useState([]),
    [error, setError] = useState(false),
    [more, setMore] = useState(false);
  const colorRef = useRef(null),
    box = useRef(null),
    follow = useRef(true),
    gid = group?.id;
  const load = useCallback(
    async (before) => {
      if (!gid) return;
      const { data, error } = await getSupabaseClient().rpc("chat_group_feed", {
        p_group: gid,
        p_before: before ?? null,
      });
      if (error) {
        setError(true);
        return;
      }
      setPosts((prev) => {
        const map = new Map(prev.map((p) => [p.id, p]));
        data.forEach((p) => map.set(p.id, p));
        return map.size === prev.length
          ? prev
          : [...map.values()].sort((a, b) => a.id - b.id);
      });
      if (before || !box.current?.childElementCount)
        setMore(data.length === 100);
    },
    [gid],
  );
  useEffect(() => {
    if (!gid) return;
    load();
    const timer = setInterval(() => {
      if (!document.hidden) load();
    }, 3500);
    return () => clearInterval(timer);
  }, [load, gid]);
  useEffect(() => {
    if (follow.current && box.current)
      box.current.scrollTop = box.current.scrollHeight;
  }, [posts, settings]);
  if (!group)
    return (
      <button className="btn" onClick={back}>
        ← {t("nav.messages")}
      </button>
    );
  async function act(fn, params = {}) {
    setBusy(true);
    setError(false);
    const { error } = await getSupabaseClient().rpc(fn, {
      p_group: gid,
      ...params,
    });
    setBusy(false);
    if (error) {
      setError(true);
      return false;
    }
    return true;
  }
  async function submit() {
    if (busy || !draft.trim()) return;
    const body = draft;
    fly((n) => n + 1);
    if (await act("send_chat_group_post", { p_body: body.trim() })) {
      setDraft((d) => (d === body ? "" : d));
      follow.current = true;
      load();
    }
  }
  return (
    <>
      <header className="flex items-center gap-3 p-3 border-b border-line/10">
        <button
          className="btn btn-ghost"
          onClick={back}
          aria-label={t("nav.messages")}
        >
          ←
        </button>
        <span
          className="size-3 rounded-full shrink-0"
          style={{ background: group.color }}
        />
        <strong className="truncate flex-1">{group.title}</strong>
        <button
          className="btn btn-secondary btn-sm"
          aria-expanded={settings}
          onClick={() => toggle(!settings)}
        >
          {t("chat.groups.settings")} · {group.members.length}
        </button>
      </header>
      {settings && (
        <div className="p-4 max-h-56 overflow-auto bg-surface space-y-3">
          {group.owner_id === me ? (
            <div className="flex items-center gap-3">
              <label>
                {t("chat.groups.color")}{" "}
                <input type="color" ref={colorRef} defaultValue={group.color} />
              </label>
              <GlassButton
                className="btn btn-primary btn-sm"
                disabled={busy}
                onClick={async () => {
                  if (
                    await act("set_chat_group_color", {
                      p_color: colorRef.current.value,
                    })
                  )
                    refresh();
                }}
              >
                {t("chat.groups.save")}
              </GlassButton>
            </div>
          ) : (
            <button
              className="btn btn-secondary"
              disabled={busy}
              onClick={async () => {
                if (await act("leave_chat_group")) {
                  back();
                  refresh();
                }
              }}
            >
              {t("chat.groups.leave")}
            </button>
          )}
          {group.members.map((m) => (
            <div className="flex gap-2 items-center text-sm" key={m.id}>
              <GroupDots id={m.id} />
              {m.name}
            </div>
          ))}
        </div>
      )}
      <div
        ref={box}
        onScroll={(e) => {
          const el = e.currentTarget;
          follow.current =
            el.scrollHeight - el.scrollTop - el.clientHeight < 60;
        }}
        className="flex-1 min-h-0 overflow-auto p-4 space-y-2"
      >
        {more && (
          <button
            className="btn btn-secondary"
            onClick={() => load(posts[0].id)}
          >
            {t("chat.groups.more")}
          </button>
        )}
        {posts.map((p) => (
          <div
            key={p.id}
            className={
              "w-fit max-w-[85%] rounded-2xl px-4 py-2 text-sm whitespace-pre-wrap break-words " +
              (p.sender === me
                ? "ml-auto bg-zinc-700 text-white"
                : "bg-surface border border-line/15")
            }
          >
            <strong className="flex items-center gap-2 text-xs">
              <GroupDots id={p.sender} />
              {group.members.find((m) => m.id === p.sender)?.name ||
                t("common.member")}
            </strong>
            {p.body}
            <time className="block text-right text-xs opacity-70">
              {new Date(p.sent_at).toLocaleString(t.lang)}
            </time>
          </div>
        ))}
      </div>
      {error && (
        <p role="alert" className="px-4">
          {t("chat.groups.error")}
        </p>
      )}
      <div className="flex p-3">
        <Composer
          draft={draft}
          flight={flight}
          sending={busy}
          canWrite
          submit={submit}
          placeholder={t("chat.groups.message")}
          maxLength={4000}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (
              e.key === "Enter" &&
              !e.shiftKey &&
              !e.nativeEvent.isComposing
            ) {
              e.preventDefault();
              submit();
            }
          }}
        />
      </div>
    </>
  );
}
