import Threads from "./Threads";
import SpotlightCard from "../../account/components/SpotlightCard";
import { ranks } from "./AcademyStats";
import { useRef, useState } from "react";
import { challenges, tracks } from "./challenges.mjs";
import { ideas } from "./practice.mjs";
import { Fragment } from "react";

import { dock } from "./dock";
import AnimatedList from "./AnimatedList";
import "./Academy.css";
import { BookOpen, Play, Box, ClipboardCheck, Lightbulb, ArrowUpRight } from "lucide-react";

export const categories = [
  ["Гайды", "Guides", BookOpen, "Строим шаг за шагом", "Step-by-step builds"],
  ["Видеоразборы", "Videos", Play, "Приёмы мастеров в действии", "Watch builders at work"],
  ["Наработки", "Resources", Box, "Палитры, схемы и детали", "Palettes, plans and details"],
  ["Тренировочные задания", "Practice", ClipboardCheck, "Сгенерировать идею для постройки", "Generate a building challenge"],
  ["Теория", "Theory", Lightbulb, "Масштаб, ритм и композиция", "Scale, rhythm and composition"],
];

export function categoryOf(title) {
  return Math.max(0, categories.findIndex(([ru, en]) =>
    [ru, en].some(label => title.startsWith("[" + label + "] "))));
}

export default function Academy({ category, select, ru, hasTopics, items, onOpen, more, loadMore, loading, publish }) {
  const dialog = useRef(null);
  const remaining = useRef([]);
  const [track, setTrack] = useState(-1);
  const [idea, setIdea] = useState(null);
  function generate(nextTrack = track) {
    if (nextTrack !== track || !remaining.current.length) {
      const pool = nextTrack === -1 ? [...ideas,...challenges] : challenges.filter(item=>item.track===nextTrack);
      remaining.current = pool.filter(item => item !== idea);
    }
    const index = Math.floor(Math.random() * remaining.current.length);
    setIdea(remaining.current.splice(index, 1)[0]);
  }
  function choose(i) {
    if (i === 3) {
      generate();
      dialog.current.showModal();
    }
    select(category === i && i !== 3 ? null : i);
  }
  return (
    <div className="section-enter mb-6 space-y-4">
      <dialog ref={dialog} className="academy-glass p-6" aria-labelledby="practice-title">
        <div className="flex items-center justify-between">
          <h3 id="practice-title" className="text-sm">{ru ? "Тренировочное задание" : "Practice challenge"}</h3>
          <button type="button" className="size-9 rounded-full bg-white/10 text-xl" aria-label={ru ? "Закрыть" : "Close"} onClick={() => dialog.current.close()}>×</button>
        </div>
        <select className="mt-4 w-full rounded-xl border border-white/20 bg-neutral-900 p-3 text-sm text-white"
          aria-label={ru?"Направление":"Discipline"} value={track}
          onChange={e=>{ const next=Number(e.target.value); setTrack(next); generate(next); }}>
          <option value={-1}>{ru?"Все направления":"All disciplines"} · {ideas.length+challenges.length}</option>
          {tracks.map((label,i)=><option key={i} value={i}>{label[ru?0:1]} · {challenges.filter(item=>item.track===i).length}</option>)}
        </select>
        {idea && <div aria-live="polite" key={idea.title[0]} className="section-enter my-6">
          <h4 className="text-2xl font-bold">{idea.title[ru ? 0 : 1]}</h4>
          <p className="my-4 inline-block rounded-full bg-white/10 px-4 py-2 text-sm">{ru ? "Размер участка" : "Plot size"} · {idea.size} {ru ? "блоков" : "blocks"}</p>
          <p className="leading-relaxed text-white/80">{idea.description[ru ? 0 : 1]}</p>
        </div>}
        <button type="button" className="w-full rounded-full bg-white py-3 font-semibold text-black" onClick={()=>generate()}>{ru ? "Ещё идея" : "Another idea"}</button>
      </dialog>
      <SpotlightCard className="academy-hero" spotlightColor="#ffffff">
      <div className="academy-glass relative isolate overflow-hidden px-5 py-8 sm:px-9 sm:py-10">
        <Threads color="#ffffff" lineCount={90} thickness={0.6} softness={1.3} amplitude={1.7}
          distance={0.4} waves={1.05} speed={0.6} split={0.04} fray={0.5} angle={25}
          taper={0.85} brightness={1.4} parting={0} enableMouseInteraction={true} fade={0} opacity={1} />
        <h2 className="font-bold tracking-tight text-[clamp(1.45rem,4vw,3.75rem)]">BuildEx <span className="text-current">Academy</span></h2>
        <p className="mt-4 text-sm text-ink-3">{ru ? "Изучай приёмы строительства в Minecraft и делись своими." : "Learn Minecraft building techniques and share your own."}</p>
      </div>
      </SpotlightCard>
      <div {...dock} className="grid gap-3">
        {categories.map(([name, en, Icon, desc, text], i) => (
          <Fragment key={en}>
          <button type="button" aria-expanded={category===i} aria-pressed={category === i} onClick={() => choose(i)}
            className="academy-glass dock-item group flex w-full items-center gap-4 p-4 text-left transition duration-300 motion-safe:hover:-translate-y-0.5">
            <span className="rounded-xl bg-white/10 p-3 text-current"><Icon size={24}/></span>
            <span className="flex-1 font-semibold">{ru ? name : en}<span className="mt-1 block text-xs font-normal text-ink-3">{ru ? desc : text}</span></span>
            <ArrowUpRight size={17} className="text-current transition-transform group-hover:rotate-45"/>
          </button>
          {category===i && i!==3 && <AnimatedList items={items} onItemSelect={item=>onOpen(item.id)} animation="pop" theme="dark">
            {!items.length && <p className="p-3 text-sm text-ink-3">{loading ? "…" : ru?"Материалов по этому запросу пока нет":"No matching materials yet"}</p>}
            <div className="flex flex-wrap gap-4 px-3 py-2 text-sm">
              {more && <button type="button" onClick={loadMore}>{ru?"Загрузить ещё":"Load more"}</button>}
              {publish.href ? <a href={publish.href}>{publish.label}</a> : <button type="button" onClick={publish.onClick}>{publish.label}</button>}
            </div>
          </AnimatedList>}
          </Fragment>
        ))}
      </div>
      <details className="academy-glass p-4 text-sm">
        <summary className="cursor-pointer font-semibold">{ru ? "Мини-урок · Как добавить глубину фасаду" : "Quick lesson · Add depth to a facade"}</summary>
        <p className="mt-3 leading-relaxed">{ru ? "Построй стену шириной 9 и высотой 5 блоков. Вынеси три бревенчатые опоры на блок вперёд по краям и в центре. В каждом пролёте оставь окно шириной 1 и высотой 2 блока. Добавь подоконники из перевёрнутых ступенек и продли крышу на блок за опоры. Отойди на 15 блоков и сравни тени под карнизом и у окон. Попробуй заменить опоры на стены из камня и посмотри, как изменится силуэт." : "Build a 9 × 5 wall. Place three log pillars one block forward at the edges and center. Add a 1 × 2 window in each bay, upside-down stairs for sills and a roof projecting one block past the pillars. Step back 15 blocks and compare the shadows. Swap the logs for stone walls and check the silhouette."}</p>
      </details>
      <section className="academy-glass p-5">
        <h3 className="text-lg font-semibold">{ru ? "Правила калибровки ранга" : "Rank requirements"}</h3>
        <p className="my-3 text-sm text-ink-3">{ru ? "Ранг определяется автоматически за всё время. Учитываются неудалённые работы с фото и видимые отзывы. Для повышения нужно выполнить оба условия." : "Ranks are automatic and use all-time published builds with photos and visible reviews. Meet both thresholds to advance."}</p>
        <table className="w-full text-center text-xs sm:text-sm">
          <thead><tr>{(ru ? ["Ранг","Работы","Средний балл"] : ["Rank","Builds","Average"]).map(x => <th className="py-2 first:text-left" key={x}>{x}</th>)}</tr></thead>
          <tbody>{ranks.map(([rank,w,score]) =>
            <tr key={rank} className="border-t border-neutral-500/25"><th data-rank={rank} className="py-2 text-left">{rank}</th><td>{w || "—"}</td><td>{score ? score.toFixed(1).replace(".", ru ? "," : ".") : "—"}</td></tr>)}</tbody>
        </table>
      </section>
      {(category === 3 || (hasTopics && category === null)) && <div className="flex justify-between font-semibold">
        {category === null ? (ru ? "Все материалы" : "All materials") : categories[category][ru ? 0 : 1]}
        {category !== null && <button className="text-sm text-current" onClick={() => select(null)}>{ru ? "Показать все" : "Show all"}</button>}
      </div>}
    </div>
  );
}
