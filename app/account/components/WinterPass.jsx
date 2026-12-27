import { useRef, useState } from "react";
import {
  Pickaxe,
  Waves,
  X,
  Snowflake,
  TreePine,
  Coins,
  Check,
  LockKeyhole,
  Palette,
} from "lucide-react";
import { headerColorStyle } from "../../../lib/profile/headerBg.mjs";
import { Nameplate } from "../../../lib/ui/ProfileColors";
import "./WinterPass.css";

// Landmarks in the village illustration, in map coordinates.
const stops = [
  [186, 83],
  [117, 146],
  [151, 211],
  [101, 273],
  [206, 349],
  [185, 394],
];
const caveStops = [[38, 67], [62, 84]];
const prizes = [
  ["start", "Стартовый запас", "Starter pack", Coins, 50],
  ["frost", "Морозное утро", "Frosty morning", Palette, 0, "#4279BA"],
  ["pine", "Новогодняя ель", "Holiday pine", TreePine],
  ["bonus", "Зимний клад", "Winter treasure", Coins, 100],
  ["aurora", "Северное сияние", "Northern lights", Palette, 0, "#386D67"],
  ["snowflake", "Снежинка", "Snowflake", Snowflake],
  ["depths", "Ледяная глубина", "Glacial depths", Palette, 0, "#205987"],
  ["cache", "Клад шахтёра", "Miner’s cache", Coins, 150],
];

export default function WinterPass({ data, ru, busy, run }) {
  const panel = useRef(null);
  const [place, setPlace] = useState(null);
  const places = [
    [
      Pickaxe,
      19,
      42,
      "Старая шахта",
      "Old mine",
      "За деревянными балками начинается штольня. Здесь добывали голубые кристаллы для фонарей подземного города.",
      "Beyond the timber beams, miners once dug for blue crystals to light the city below.",
    ],
    [
      Waves,
      64,
      57,
      "Ледяные озёра",
      "Frozen lakes",
      "Капли со свода разбивают отражения мостов. Под тонким льдом виден свет затопленных галерей.",
      "Drops from the cavern roof ripple through the reflections of the bridges. Flooded tunnels glow beneath the ice.",
    ],
  ];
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
  const renderStops = (cave) => items.map(({ Icon, name, level, color, coins, claimed }, i) => (i >= stops.length) === cave && (
          <button
            type="button"
            className="winter-stop"
            style={{
              left: (cave ? caveStops[i - stops.length][0] : stops[i][0] / 350 * 100) + "%",
              top: (cave ? caveStops[i - stops.length][1] : stops[i][1] / 437 * 100) + "%",
            }}
            key={level}
            aria-pressed={level === item.level}
            aria-label={level + " · " + name}
            aria-haspopup="dialog"
            onClick={() => {
              setPlace(null);
              select(i);
              panel.current.showModal();
            }}
          >
            <span style={headerColorStyle(color)}>
              <Icon size={36} />
              <b>
                {claimed ? (
                  <Check size={12} />
                ) : level > steps ? (
                  <LockKeyhole size={11} />
                ) : (
                  level
                )}
              </b>
            </span>
            <small>
              <strong className="block text-sm">{name}</strong>
              {ru ? "Этап" : "Stage"} {level} ·{" "}
              {coins
                ? "+" + coins + " BP"
                : color
                  ? ru
                    ? "Фон"
                    : "Color"
                  : ru
                    ? "Бейдж"
                    : "Badge"}
            </small>
            <span className="winter-sample" aria-hidden="true">
              {coins ? (
                <>
                  <Coins size={28} color="#65baff" /> +{coins} BP
                </>
              ) : color ? (
                <>
                  <span
                    className="winter-swatch"
                    style={headerColorStyle(color)}
                  />
                  {name}
                </>
              ) : (
                <>
                  <Icon size={36} color="#a5eaff" />
                  <Nameplate colors={{ badge: prizes[i][0] }}>
                    {ru ? "Твой ник" : "Your name"}
                  </Nameplate>
                </>
              )}
            </span>
          </button>
        ));
  return (
    <section className="winter-pass">
      <header className="flex items-center justify-between gap-2">
        <div>
          <p className="text-xs font-semibold tracking-widest uppercase text-sky-200">
            {ru ? "Сезонный пропуск" : "Season pass"}
          </p>
          <h2 className="text-xl font-bold">
            {ru ? "Новогодний путь" : "Holiday trail"}
          </h2>
        </div>
        <span className="rounded-full border border-white/25 bg-black/30 px-3 py-1 text-sm tabular-nums">
          {steps} / {items.length}
        </span>
      </header>
      <div className="winter-map">
        {renderStops(false)}
      </div>
      <section className="ice-realm">
        <h2>{ru ? "Ледяная пещера" : "Ice cavern"}</h2>
        {renderStops(true)}
        {places.map(([Icon, x, y, title, en], i) => (
          <button
            type="button"
            className="ice-marker"
            key={en}
            style={{ left: x + "%", top: y + "%" }}
            aria-haspopup="dialog"
            aria-label={ru ? title : en}
            onClick={() => {
              setPlace(i);
              panel.current.showModal();
            }}
          >
            <Icon size={28} />
          </button>
        ))}
      </section>
      <dialog
        ref={panel}
        className="winter-sheet"
        aria-label={place === null ? item.name : places[place][ru ? 3 : 4]}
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
          {place !== null ? (
            <>
              <strong>{places[place][ru ? 3 : 4]}</strong>
              <p className="text-sm text-sky-100">
                {places[place][ru ? 5 : 6]}
              </p>
            </>
          ) : (
            <>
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
                  ? "Работа со скриншотом даёт 1 шаг, первый отзыв на 4–5 звёзд — 2 шага. BP попадают на баланс BuildEx Coins."
                  : "Each build with a screenshot adds 1 step. Your first 4–5 star review adds 2. BP go to your BuildEx Coins balance."}
              </p>
              {!data.winter?.some((reward) => reward.code === item.code) && (
                <p className="text-xs text-amber-200">
                  {ru
                    ? "Предпросмотр · выдача наград ещё не подключена"
                    : "Preview · rewards are not connected yet"}
                </p>
              )}
            </>
          )}
        </div>
      </dialog>
    </section>
  );
}
