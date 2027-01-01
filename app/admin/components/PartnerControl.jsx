"use client";
import {useState} from "react";
import {useAuth} from "../../../lib/auth/AuthContext";
import {getSupabaseClient} from "../../../lib/supabase/client";
import {useLanguage} from "../../../lib/i18n/LanguageProvider";

export default function PartnerControl({id,username}){
  const {profile,user}=useAuth();
  const ru=useLanguage().lang==="ru";
  const [days,setDays]=useState("30");
  const [until,setUntil]=useState(undefined);
  const [busy,lock]=useState(false);
  const [error,setError]=useState(false);
  if(!profile?.is_admin || !id || user?.id===id) return null;
  async function update(n){
    if(n!==null && !window.confirm("@"+username+" · "+(n?(ru?"Назначить Partner на ":"Set Partner for ")+n+(ru?" дн.":" days"):(ru?"Снять Partner":"Remove Partner"))+"?"))return;
    lock(true);
    setError(false);
    try{
      const {data,error}=await getSupabaseClient().rpc("admin_partner",{p_builder:id,p_days:n});
      if(error)throw error;
      setUntil(data);
    }catch{setError(true)}finally{lock(false)}
  }
  return <div className="relative z-10 flex flex-wrap items-center gap-2 text-xs">
    <button type="button" className="rounded-full border border-line/20 px-3 py-2" disabled={busy} onClick={()=>until===undefined?update(null):setUntil(undefined)}>Partner {until===undefined?"+":"×"}</button>
    {until!==undefined && <>
      <span role="status">{until?(ru?"До ":"Until ")+new Date(until).toLocaleDateString(ru?"ru":"en"):(ru?"Не назначен":"Inactive")}</span>
      <label>{ru?"Дней ":"Days "}<input className="w-16 rounded border border-line/20 bg-transparent p-1" type="number" min="1" max="3650" value={days} onChange={e=>setDays(e.target.value)}/></label>
      <button type="button" disabled={busy||!Number.isInteger(+days)||+days<1||+days>3650} className="btn btn-primary btn-sm" onClick={()=>update(+days)}>{until?(ru?"Задать срок заново":"Reset term"):(ru?"Выдать":"Grant")}</button>
      {until && <button type="button" disabled={busy} onClick={()=>update(0)}>{ru?"Снять":"Revoke"}</button>}
    </>}
    {error && <span role="alert">{ru?"Управление Partner недоступно":"Partner unavailable"}</span>}
  </div>
}