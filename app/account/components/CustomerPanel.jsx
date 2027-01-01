"use client";
import {useState,useEffect} from "react";
import {getSupabaseClient} from "../../../lib/supabase/client";
import {useLanguage} from "../../../lib/i18n/LanguageProvider";
import Avatar from "../../../lib/ui/Avatar";
import Passport from "./Passport";

export function safeLink(raw){
  try {
    const url=new URL(raw);
    if(url.protocol==="https:" && !url.username && !url.password) return url;
  } catch {}
}

export default function CustomerPanel({profile,preview=false,children}){
  const ru=useLanguage().lang==="ru";
  const [contacts,show]=useState(null);
  const [links,set]=useState("");
  const [published,publish]=useState(false);
  const [status,notify]=useState("");
  const [busy,lock]=useState(true);
  const db=getSupabaseClient();
  useEffect(()=>{
    if(preview){
      show([{username:"demo",display_name:"Stone Studio",sent:6,last_contact:"2026-12-29"}]);
      set("https://t.me/example");
      lock(false);
      return;
    }
    let active=true;
    db.rpc("my_builder_contacts").then(({data,error})=>{if(active) show(error?false:data)});
    db.from("member_links").select("links").eq("id",profile.id).maybeSingle().then(({data,error})=>{
      if(!active)return;
      if(error)return notify(ru?"Ссылки пока недоступны":"Links unavailable");
      set(data?.links.join("\n")||"");
      publish(!!data);
      lock(false);
    });
    return ()=>{active=false};
  },[db,profile.id,ru,preview]);
  async function save(){
    const urls=links.split("\n").map(v=>v.trim()).filter(Boolean);
    if(urls.length>5 || urls.some(v=>!safeLink(v))) return notify(ru?"Укажите до пяти ссылок с https://":"Enter up to five HTTPS links");
    if(preview)return notify("Демо · Данные не отправлены");
    lock(true);
    const {error}=await db.from("member_links").upsert({id:profile.id,links:urls});
    lock(false);
    if(!error)publish(true);
    notify(error?(ru?"Ошибка сохранения":"Save failed"):(ru?"Сохранено":"Saved"));
  }
  return <div className="space-y-4 pt-4">
    <Passport>
      {children || <header className="mb-5 flex items-center gap-5">
        <Avatar src={profile.avatar_url} name={profile.display_name} alt="" size={80}/>
        <div><h1 className="text-2xl font-bold tracking-tight">{profile.display_name}</h1>
          <p className="text-ink-2">@{profile.username}</p></div>
      </header>}
      <hr className="mb-5 border-line/10"/>
      <h2 className="text-xl font-semibold">{ru?"Публичный профиль и соцсети":"Public profile and social links"}</h2>
      <p className="my-2 text-sm text-ink-2">{ru?"По ссылке будут видны имя, аватар и соцсети. До пяти ссылок, каждая с новой строки.":"Your name, avatar and links will be public. Up to five links, one per line."}</p>
      <textarea className="onb-input" disabled={busy} rows={3} maxLength={1995} placeholder="https://t.me/…" aria-label="Social links" value={links} onChange={e=>set(e.target.value)}/>
      <div className="mt-3 flex flex-wrap items-center gap-4 text-sm">
        <button className="btn btn-primary" disabled={busy||!profile.username} onClick={save}>{published?(ru?"Сохранить":"Save"):(ru?"Опубликовать профиль":"Publish profile")}</button>
        {published && <a className="underline" href={"/member/?u="+encodeURIComponent(profile.username)}>@{profile.username} ↗</a>}
        {!profile.username && (ru?"Сначала укажите ник":"Set a username first")}
        <span role="status">{status}</span>
      </div>
    </Passport>
    <section className="shop-glass rounded-3xl p-6">
      <h2 className="text-xl font-semibold">{ru?"Мои обращения к билдерам":"Builders contacted"}</h2>
      <p className="my-3 text-sm text-ink-2">{ru?"Только для вас":"Only you can see this"} · {contacts===null?"…":!contacts?(ru?"Статистика недоступна":"Unavailable"):(ru?"Билдеров ":"Builders ")+contacts.length+" · "+(ru?"Сообщений ":"Messages ")+contacts.reduce((sum,c)=>sum+Number(c.sent),0)}</p>
      {contacts && contacts.map(c=><a key={c.username} className="flex items-center justify-between gap-3 border-t border-line/10 py-3 hover:underline" href={preview?undefined:"/builders/profile?u="+encodeURIComponent(c.username)}>
        <span>{c.display_name} @{c.username}</span><span className="text-xs tabular-nums">{c.sent} ✉ · {new Date(c.last_contact).toLocaleDateString(ru?"ru":"en")}</span>
      </a>)}
    </section>
  </div>
}
