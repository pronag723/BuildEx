"use client";
import {useEffect,useState} from "react";
import Passport from "../account/components/Passport";
import {safeLink} from "../account/components/CustomerPanel";
import Avatar from "../../lib/ui/Avatar";
import {getSupabaseClient} from "../../lib/supabase/client";

export default function Member(){
  const [member,set]=useState(null);
  useEffect(()=>{
    getSupabaseClient().rpc("member_card",{handle:new URLSearchParams(location.search).get("u")}).then(({data})=>set(data||false));
  },[]);
  return <main className="account-main"><div className="mx-auto max-w-3xl space-y-6 p-6">
    <a href="/">← BuildEx</a>
    {member?<Passport>
      <Avatar src={member.avatar_url} name={member.display_name||member.username} alt="" className="h-20 w-20 rounded-2xl"/>
      <h1 className="mt-4 text-3xl font-semibold">{member.display_name}</h1>
      <p className="mb-5 text-ink-2">@{member.username}</p>
      {member.links.map(safeLink).filter(Boolean).map((u,i)=><a key={i} href={u.href} target="_blank" rel="noopener noreferrer nofollow" className="block break-all border-t border-line/10 py-3 hover:underline">{u.hostname}{u.pathname} ↗</a>)}
    </Passport>:<p>{member===null?"…":"Профиль недоступен"}</p>}
  </div></main>
}