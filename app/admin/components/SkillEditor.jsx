import { useState } from "react";
import { useAuth } from "../../../lib/auth/AuthContext";
import { useLanguage } from "../../../lib/i18n/LanguageProvider";
import { getSupabaseClient } from "../../../lib/supabase/client";
import { skillLabels } from "../../community/components/SkillRadar";

export default function SkillEditor({ builder }) {
  const {user}=useAuth();
  const ru=useLanguage().lang==="ru";
  const [values,set]=useState(null);
  const [message,notify]=useState("");
  const [busy,lock]=useState(false);
  if(!user || user.id===builder.id) return null;
  const title=ru?"Оценить навыки":"Assess skills";
  async function submit(e){
    e.preventDefault();
    lock(true);
    const table=getSupabaseClient().from("academy_skills");
    const {data,error}=values
      ? await table.upsert({builder_id:builder.id,assessor:user.id,marks:values.map(Number)}).select().single()
      : await table.select("marks").eq("builder_id",builder.id).maybeSingle();
    lock(false);
    if(error) return notify(ru?"Не удалось получить доступ к оценкам":"Cannot access scores");
    notify("");
    set(values ? null : data?.marks || Array(6).fill(""));
    if(values) notify(ru?"Сохранено":"Saved");
  }
  return <form onSubmit={submit} className="text-xs">
    {values && <fieldset className="space-y-2 py-3" disabled={busy}>
      <legend>{builder.username} · 0–100</legend>
      {skillLabels(ru).map((label,i)=><label key={label} className="flex items-center justify-between gap-3">{label}
        <input required type="number" min="0" max="100" className="w-16 rounded border bg-transparent p-1" value={values[i]} onChange={e=>set(values.map((v,j)=>j===i?e.target.value:v))}/>
      </label>)}
      <button type="button" onClick={()=>{set(null); notify("")}}>{ru?"Отмена":"Cancel"}</button>
    </fieldset>}
    <button className="rounded-full border px-3 py-1" disabled={busy}>{values?(ru?"Сохранить":"Save"):title}</button>
    <div role="status">{message}</div>
  </form>;
}
