import SkillRadar, { skillLabels } from "./SkillRadar";
import { useEffect, useState } from "react";
import { Award, Eye, Heart } from "lucide-react";
import { getSupabaseClient } from "../../../lib/supabase/client";
import { useLanguage } from "../../../lib/i18n/LanguageProvider";

export const ranks = [["Novice",0,0],["Advanced",3,4],["Expert",8,4.3],["Master",15,4.8]];
const average = values => values.length ? values.reduce((a,b) => a+b,0)/values.length : 0;

export default function AcademyStats({ id, status }) {
  const ru = useLanguage().lang === "ru";
  const labels = skillLabels(ru);
  const [data,setData] = useState(null);
  const [selected,select] = useState("");
  const [scores,setScores] = useState(null);
  useEffect(() => {
    if (!id) return;
    const client = getSupabaseClient();
    if (!client) { setData({error:true}); return; }
    let active = true;
    client.from("academy_skills").select("*").eq("builder_id",id).maybeSingle().then(({data,error})=>{
      if(active) setScores(error ? {error:true} : data);
    });
    Promise.all([
      client.from("builder_profiles").select("id").eq("id",id).maybeSingle(),
      client.from("works").select("id,title,views_count,likes_count,portfolio_images!inner(id)").eq("builder_id",id).is("removed_at",null).order("created_at",{ascending:false}),
      client.from("builder_reviews").select("rating").eq("builder_id",id).is("hidden_at",null)
    ]).then(([builder,works,reviews]) => {
      if (active) setData(builder.error || works.error || reviews.error ? {error:true} :
        {builder:!!builder.data, works:works.data, reviews:reviews.data});
    });
    return () => {active=false};
  },[id]);

  const {works=[],reviews=[]} = data || {};
  const work = works.find(w => w.id === selected) || works[0];
  const rating = average(reviews.map(r => r.rating));
  const rank = scores?.rank_override || ranks.filter(([,count,min]) => works.length >= count && rating >= min).at(-1)[0];
  const marks = scores?.marks;
  const format = n => n ? n.toLocaleString(ru ? "ru" : "en",{maximumFractionDigits:2}) + " / 5" : "—";
  return <aside className="w-full shrink-0 px-4 py-5 xl:sticky xl:top-16 xl:max-h-[calc(100dvh-4rem)] xl:w-[300px] xl:self-start xl:overflow-y-auto">
    <section className="academy-glass space-y-4 p-5 text-sm">
      <h3 className="flex items-center gap-2 text-base font-semibold"><Award size={20}/>{ru ? "Моя статистика" : "My stats"}</h3>
      {status==="loading" || (id && !data) ? "…" : data?.error ? (ru ? "Не удалось загрузить статистику" : "Could not load stats") : <>
        <dl className="space-y-2">
          {[[ru?"Ранг":"Rank",data?.builder ? rank : "—"],[ru?"Работы":"Builds",id ? works.length : "—"],[ru?"Отзывы":"Reviews",id ? reviews.length : "—"],[ru?"Средний отзыв":"Review rating",format(rating)],[ru?"Средний балл навыков":"Skill average",marks ? Math.round(average(marks)) + " / 100" : "—"]].map(([label,value]) =>
            <div key={label} className="flex justify-between gap-2"><dt className="text-ink-3">{label}</dt><dd data-rank={value === rank ? rank : undefined} className="font-semibold tabular-nums">{value}</dd></div>)}
        </dl>
        <div className="space-y-3">
          <h4 className="academy-glass px-2 py-3 text-center text-xs font-semibold">{ru?"Оценка навыков строителя":"Builder skill assessment"}</h4>
          {work ? <>
            <select className="input w-full" aria-label={ru?"Постройка":"Build"} value={work.id} onChange={e=>select(e.target.value)}>
              {works.map((w,i)=><option key={w.id} value={w.id}>{w.title || "#"+(i+1)}</option>)}
            </select>
            <div className="flex items-center gap-2"><Eye size={15}/>{work.views_count}<Heart size={15}/>{work.likes_count}</div>
          </> : null}
          <SkillRadar labels={labels} marks={marks} />
          {!marks && <p className="text-xs text-ink-3">{scores?.error ? (ru?"Оценки недоступны":"Scores unavailable") : (ru?"Оценка ещё не выставлена":"Not assessed yet")}</p>}
        </div>
      </>}
    </section>
  </aside>;
}
