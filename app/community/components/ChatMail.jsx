import { useEffect, useState } from "react";
import { useLanguage } from "../../../lib/i18n/LanguageProvider";
import { getSupabaseClient } from "../../../lib/supabase/client";

export default function ChatMail({id}) {
  const ru=useLanguage().lang==="ru";
  const [enabled,setEnabled]=useState(false);
  const [busy,setBusy]=useState(true);
  const [error,setError]=useState(false);
  useEffect(()=>{
    getSupabaseClient().from("community_mail").select("person").eq("person",id).maybeSingle().then(({data,error})=>{
      setEnabled(!!data);
      setError(!!error);
      setBusy(!!error);
    });
  },[id]);
  async function toggle(){
    setBusy(true);
    const table=getSupabaseClient().from("community_mail");
    const {error}=await (enabled ? table.delete().eq("person",id) : table.insert({person:id}));
    setError(!!error);
    if(!error) setEnabled(!enabled);
    setBusy(false);
  }
  return <div className="p-2 text-xs">
    <label className="flex items-center gap-2"><input type="checkbox" checked={enabled} disabled={busy} onChange={toggle}/>
      {ru?"Общий чат на почту":"General chat emails"}</label>
    {error && <p role="status">{ru?"Подписка недоступна":"Subscription unavailable"}</p>}
    {enabled && <p className="text-ink-3">{ru?"До одного письма в час, если включены письма в профиле.":"At most hourly when profile emails are enabled."}</p>}
  </div>;
}
