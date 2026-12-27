import { useEffect, useRef, useState } from "react";
import {
  X,
  Snowflake,
  TreePine,
  Coins,
  Check,
  LockKeyhole,
  Palette,
} from "lucide-react";
import { headerColorStyle } from "../../../lib/profile/headerBg.mjs";
import { Nameplate, passBadges } from "../../../lib/ui/ProfileColors";
import "./WinterPass.css";

const prizes = [
  ["start", "Стартовый запас", "Starter pack", Coins, 50],
  ["frost", "Морозное утро", "Frosty morning", Palette, 0, "#4279BA"],
  ["pine", "Новогодняя ель", "Holiday pine", TreePine],
  ["bonus", "Зимний клад", "Winter treasure", Coins, 100],
  ["aurora", "Северное сияние", "Northern lights", Palette, 0, "#386D67"],
  ["snowflake", "Снежинка", "Snowflake", Snowflake],
  ["depths", "Ледяная глубина", "Glacial depths", Palette, 0, "#205987"],
  ["cache", "Клад шахтёра", "Miner’s cache", Coins, 150],
  ["coins9", "Запас монет", "Coin pack", Coins, 50],
  ["tone9", "Северный ветер", "North wind", Palette, 0, "#28475A"],
  ["pass_compass", "Компас", "Compass", passBadges.pass_compass],
  ["coins12", "Запас монет", "Coin pack", Coins, 50],
  ["tone12", "Синие горы", "Blue peaks", Palette, 0, "#3E537D"],
  ["pass_mountain", "Вершина", "Mountain", passBadges.pass_mountain],
  ["coins15", "Запас монет", "Coin pack", Coins, 50],
  ["tone15", "Тайга", "Taiga", Palette, 0, "#245848"],
  ["pass_tent", "Лагерь", "Tent", passBadges.pass_tent],
  ["coins18", "Запас монет", "Coin pack", Coins, 50],
  ["tone18", "Вереск", "Heather", Palette, 0, "#675275"],
  ["pass_feather", "Перо", "Feather", passBadges.pass_feather],
  ["coins21", "Запас монет", "Coin pack", Coins, 75],
  ["tone21", "Лагуна", "Lagoon", Palette, 0, "#296D83"],
  ["pass_bird", "Стриж", "Bird", passBadges.pass_bird],
  ["coins24", "Запас монет", "Coin pack", Coins, 75],
  ["tone24", "Глубокое море", "Deep sea", Palette, 0, "#163F62"],
  ["pass_anchor", "Якорь", "Anchor", passBadges.pass_anchor],
  ["coins27", "Запас монет", "Coin pack", Coins, 75],
  ["tone27", "Малахит", "Malachite", Palette, 0, "#156269"],
  ["pass_fish", "Рыба", "Fish", passBadges.pass_fish],
  ["coins30", "Запас монет", "Coin pack", Coins, 75],
  ["tone30", "Розовый кварц", "Rose quartz", Palette, 0, "#86536D"],
  ["pass_shell", "Ракушка", "Shell", passBadges.pass_shell],
  ["coins33", "Запас монет", "Coin pack", Coins, 100],
  ["tone33", "Кобальт", "Cobalt", Palette, 0, "#34549D"],
  ["pass_sailboat", "Парусник", "Sailboat", passBadges.pass_sailboat],
  ["coins36", "Запас монет", "Coin pack", Coins, 100],
  ["tone36", "Закат", "Sunset", Palette, 0, "#944825"],
  ["pass_sun", "Солнце", "Sun", passBadges.pass_sun],
  ["coins39", "Запас монет", "Coin pack", Coins, 100],
  ["tone39", "Туманность", "Nebula", Palette, 0, "#453677"],
  ["pass_telescope", "Телескоп", "Telescope", passBadges.pass_telescope],
  ["coins42", "Запас монет", "Coin pack", Coins, 100],
  ["tone42", "Космос", "Cosmos", Palette, 0, "#373464"],
  ["pass_orbit", "Орбита", "Orbit", passBadges.pass_orbit],
  ["coins45", "Запас монет", "Coin pack", Coins, 125],
  ["tone45", "Марс", "Mars", Palette, 0, "#794054"],
  ["pass_rocket", "Ракета", "Rocket", passBadges.pass_rocket],
  ["coins48", "Запас монет", "Coin pack", Coins, 125],
  ["tone48", "Полночь", "Midnight", Palette, 0, "#30274D"],
  ["pass_eclipse", "Затмение", "Eclipse", passBadges.pass_eclipse],
  ["coins51", "Запас монет", "Coin pack", Coins, 125],
  ["tone51", "Звёздная пыль", "Stardust", Palette, 0, "#505B75"],
  ["pass_satellite", "Спутник", "Satellite", passBadges.pass_satellite],
  ["coins54", "Запас монет", "Coin pack", Coins, 125],
  ["tone54", "Бронза", "Bronze", Palette, 0, "#604736"],
  ["pass_castle", "Крепость", "Castle", passBadges.pass_castle],
  ["coins57", "Запас монет", "Coin pack", Coins, 150],
  ["tone57", "Сталь", "Steel", Palette, 0, "#395462"],
  ["pass_shield", "Щит", "Shield", passBadges.pass_shield],
  ["coins60", "Запас монет", "Coin pack", Coins, 150],
  ["tone60", "Гранат", "Garnet", Palette, 0, "#653243"],
  ["pass_sword", "Меч", "Sword", passBadges.pass_sword],
  ["coins63", "Запас монет", "Coin pack", Coins, 150],
  ["tone63", "Янтарь", "Amber", Palette, 0, "#896622"],
  ["pass_crown", "Корона", "Crown", passBadges.pass_crown],
];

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
  const progress = (code) =>
    data.quests.find((q) => q.code === code)?.progress || 0;
  const steps =
    data.steps ?? Math.min(prizes.length, progress("collection") + 2 * progress("review"));
  const items = prizes.map(([key, name, en, Icon, coins = 0, color], i) => ({
    code: "winter_" + key,
    level: i + 1,
    name: ru ? name : en,
    Icon,
    coins,
    color,
    ...data.winter?.find((r) => r.code === "winter_" + key),
  }));
  const item = items[selected] || items.find((r) => !r.claimed) || items.at(-1);
  const ready = item.level <= steps;
  const action = item.code + (item.claimed ? "_apply" : "");
  const kind = item.coins
    ? "+" + item.coins + " BP"
    : item.color
      ? ru
        ? "Фон профиля"
        : "Profile background"
      : ru
        ? "Бейдж"
        : "Badge";
  return (
    <section className="winter-pass">
      <header className="flex items-center gap-2">
        <Title className="winter-title">BUILDEX BATTLE PASS</Title>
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
            <span className="text-xs text-ink-2">{coins ? "+" + coins + " BP" : color ? (ru ? "Фон профиля" : "Profile background") : (ru ? "Бейдж" : "Badge")}</span>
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
          {item.color ? (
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
                      (!!item.coins || (!data.rank && !!item.color)))
                  }
                  onClick={async () => {
                    if (await run(action))
                      setApplied(item.claimed ? item.code : null);
                  }}
                >
                  {item.claimed
                    ? item.coins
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
                  ? "Задание даёт 5 этапов, публикация 6 работ — 10. Учитывается и частичный прогресс. BP попадают на баланс BuildEx Coins."
                  : "Each quest gives 5 stages, publishing 6 builds gives 10. Partial progress counts. BP go to your BuildEx Coins balance."}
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
