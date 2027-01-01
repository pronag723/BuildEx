import { useEffect, useRef, useState } from "react";
import {
  X,
  Crown,
  Coins,
  Check,
  LockKeyhole,
  Palette,
} from "lucide-react";
import { headerColorStyle } from "../../../lib/profile/headerBg.mjs";
import { Nameplate, passBadges } from "../../../lib/ui/ProfileColors";
import "./WinterPass.css";

const special = [
  [5, "flow5", "Полярный свет", "Polar light", Palette, 0, "#256879"],
  [10, "pass_compass", "Компас", "Compass", passBadges.pass_compass, 0],
  [15, "flow15", "Лазурная волна", "Azure wave", Palette, 0, "#2359A2"],
  [20, "pass_mountain", "Горная вершина", "Peak", passBadges.pass_mountain, 0],
  [25, "flow25", "Закат", "Sunset", Palette, 0, "#A84C36"],
  [30, "pass_sailboat", "Парусник", "Sailboat", passBadges.pass_sailboat, 0],
  [35, "flow35", "Туманность", "Nebula", Palette, 0, "#743E97"],
  [40, "pass_rocket", "Ракета", "Rocket", passBadges.pass_rocket, 0],
  [45, "flow45", "Изумрудный лес", "Emerald forest", Palette, 0, "#176953"],
  [50, "pass_castle", "Замок", "Castle", passBadges.pass_castle, 0],
  [55, "flow55", "Звёздная пыль", "Stardust", Palette, 0, "#484690"],
  [60, "pass_crown", "Корона", "Crown", passBadges.pass_crown, 0],
  [65, "premium15", "BuildEx Premium", "BuildEx Premium", Crown, 0],
];
const milestones = new Map(special.map(([level,...reward])=>[level,reward]));
const prizes = Array.from({length:65},(_,i)=>milestones.get(i+1) ??
  ["gold"+(i+1),"Запас монет","Coin pack",Coins,i < 30 ? 50 : i < 55 ? 75 : 100]);

export default function WinterPass({ data, ru, busy, run, children, preview = false }) {
  const panel = useRef(null);
  const Title = preview ? "h1" : "h2";
  const drag = useRef(null);
  const track = useRef(null);
  const [position, setPosition] = useState(0);
  useEffect(() => {
    const row = track.current;
    const update = () => setPosition(Math.round((prizes.length - 1) * row.scrollLeft / Math.max(1, row.scrollWidth - row.clientWidth)));
    const wheel = (event) => {
      if (event.ctrlKey || event.shiftKey || Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return;
      const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? row.clientWidth : 1);
      const before = row.scrollLeft;
      row.scrollLeft += delta;
      if (before !== row.scrollLeft) event.preventDefault();
    };
    const observer = new ResizeObserver(update);
    observer.observe(row);
    row.addEventListener("scroll", update);
    row.addEventListener("wheel", wheel, { passive: false });
    return () => {
      observer.disconnect();
      row.removeEventListener("scroll", update);
      row.removeEventListener("wheel", wheel);
    };
  }, []);
  const [selected, select] = useState(null);
  const [applied, setApplied] = useState(null);
  const steps = data.steps ?? 0;
  const items = prizes.map(([key, name, en, Icon, coins = 0, color], i) => ({
    code: "winter_" + key,
    level: i + 1,
    name: ru ? name : en,
    Icon,
    coins,
    color,
    ...data.winter?.find((r) => r.level === i+1 && r.code === "winter_" + key),
  }));
  const item = items[selected] || items.find((r) => !r.claimed) || items.at(-1);
  const ready = item.level <= steps;
  const action = item.code + (item.claimed ? "_apply" : "");
  const premium = item.code === "winter_premium15";
  const duration = ru ? "15 дней" : "15 days";
  const kind = premium ? duration : item.coins
    ? "+" + item.coins + " BuildEx Coins"
    : item.color
      ? ru
        ? "Анимированный фон"
        : "Animated background"
      : ru
        ? "Бейдж"
        : "Badge";
  return (
    <section className="winter-pass">
      <header className="pass-heading shop-glass flex flex-wrap items-start justify-between gap-4 rounded-3xl p-6">
        <Title className="winter-title">BuildEx Battle Pass</Title>
        <div className="ml-auto flex items-center gap-2 text-sm"><Coins size={18}/><strong className="text-lg tabular-nums">{data.balance ?? "—"}</strong> BuildEx Coins</div>
      </header>
      <div className="winter-carousel">

      <div className="winter-track" ref={track}
        onPointerDown={e => {
          if (e.pointerType !== "mouse" || e.button !== 0) return;
          drag.current = { id: e.pointerId, x: e.clientX, left: e.currentTarget.scrollLeft };
        }}
        onPointerMove={e => {
          const start = drag.current;
          if (!start || start.id !== e.pointerId || !(e.buttons & 1)) return;
          const dx = start.x - e.clientX;
          const row = e.currentTarget;
          if (!row.hasPointerCapture(e.pointerId)) {
            if (Math.abs(dx) < 5) return;
            row.setPointerCapture(e.pointerId);
          }
          row.scrollLeft = start.left + dx;
        }}
        onPointerUp={() => { drag.current = null; }}
        onPointerCancel={() => { drag.current = null; }}
        onKeyDown={e => {
        if (!["ArrowLeft", "ArrowRight"].includes(e.key)) return;
        e.preventDefault();
        const next = e.key === "ArrowRight" ? e.target.nextElementSibling : e.target.previousElementSibling;
        next?.focus();
      }}>
        {items.map(({ Icon, name, level, color, coins, claimed }, i) => (
          <button key={level} type="button" className="winter-stop"
            aria-haspopup="dialog" data-ready={level <= steps || claimed}
            onClick={() => { select(i); panel.current.showModal(); }}>
            <span className="flex items-center justify-between text-xs text-ink-2">
              {ru ? "Этап" : "Stage"} {level}
              {claimed ? <Check size={15}/> : level > steps ? <LockKeyhole size={13}/> : <span className="text-sky-400">●</span>}
            </span>
            <span className="winter-icon"><Icon size={34} strokeWidth={1.6}/>
              {color && <span className="winter-swatch" style={headerColorStyle(color)}/>}
            </span>
            <strong className="text-sm font-semibold">{name}</strong>
            <span className="text-xs text-ink-2">{level===65 ? duration : coins ? "+" + coins + " BuildEx Coins" : color ? (ru ? "Анимированный фон" : "Animated background") : (ru ? "Бейдж" : "Badge")}</span>
          </button>
        ))}
      </div>
      </div>
      <div className="pass-meter">
        <div className="pass-scale">
          <input type="range" min="0" max={items.length - 1} value={position}
            aria-label={ru ? "Прокрутить награды" : "Scroll rewards"}
            onChange={e => {
              const row = track.current;
              row.scrollLeft = e.target.valueAsNumber / (items.length - 1) * (row.scrollWidth - row.clientWidth);
            }} />
        </div>
        <span>{ru ? "Пройдено" : "Completed"} <strong>{Math.floor(steps * 100 / items.length)}%</strong></span>
      </div>
      {children}
      <dialog
        ref={panel}
        className="winter-sheet"
        aria-label={item.name}
        onClick={(e) => {
          if (e.target === panel.current) panel.current.close();
        }}
      >
        <div className="winter-details">
          <button
            type="button"
            className="winter-close"
            aria-label={ru ? "Закрыть" : "Close"}
            onClick={() => panel.current.close()}
          >
            <X size={20} />
          </button>
          {premium ? <div className="flex items-center gap-3 rounded-xl bg-amber-300/10 p-4 text-amber-200"><Crown/>{ru?"Добавляет 15 дней к текущему сроку Premium":"Adds 15 days to your Premium"}</div> : item.color ? (
            <div className="h-20 rounded-xl" style={headerColorStyle(item.color)} />
          ) : !item.coins && (
            <Nameplate colors={{ badge: prizes[item.level - 1][0] }}>{ru ? "Твой ник" : "Your name"}</Nameplate>
          )}
              <div
                className="flex flex-wrap gap-3 justify-between items-center"
                aria-live="polite"
              >
                <div>
                  <div className="text-xs text-sky-200">
                    {ru ? "Этап" : "Stage"} {item.level} · {kind}
                  </div>
                  <strong>{item.name}</strong>
                </div>
                <button
                  type="button"
                  className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-slate-950 disabled:opacity-70"
                  disabled={
                    busy ||
                    !data.winter?.some((reward) => reward.code === item.code) ||
                    (!ready && !item.claimed) ||
                    (item.claimed &&
                      (premium || !!item.coins || (!data.rank && !!item.color)))
                  }
                  onClick={async () => {
                    if (await run(action))
                      setApplied(item.claimed ? item.code : null);
                  }}
                >
                  {item.claimed
                    ? premium || item.coins
                      ? ru
                        ? "Получено"
                        : "Claimed"
                      : applied === item.code
                        ? ru
                          ? "Применено"
                          : "Applied"
                        : item.color && !data.rank
                          ? ru
                            ? "Нужен профиль билдера"
                            : "Builder profile required"
                          : ru
                            ? "Применить"
                            : "Apply"
                    : ready
                      ? ru
                        ? "Забрать"
                        : "Claim"
                      : ru
                        ? "Закрыто"
                        : "Locked"}
                </button>
              </div>
              <p className="text-xs leading-relaxed text-slate-300">
                {ru
                  ? "За каждую выполненную ступень задания открывается один уровень."
                  : "Each completed quest tier unlocks one level."}
              </p>
              {!data.winter?.some((reward) => reward.code === item.code) && (
                <p className="text-xs text-amber-200">
                  {ru
                    ? "Предпросмотр · выдача наград ещё не подключена"
                    : "Preview · rewards are not connected yet"}
                </p>
              )}
        </div>
      </dialog>
    </section>
  );
}
