"use client";
import {useEffect,useState} from "react";
import {Zap,Crown,Handshake} from "lucide-react";
import {getSupabaseClient} from "../supabase/client";
import "./PerkArt.css";

export function PerkBadges({perks=[]}){
  return <div className="flex flex-wrap gap-1.5 text-xs font-semibold">
    {[...new Set(perks)].map(code=>{
      const Icon={Boost:Zap,Premium:Crown,Partner:Handshake}[code];
      return Icon && <span key={code} className="inline-flex items-center gap-1 rounded-full bg-line/10 px-2 py-1"><Icon size={14} color={code==="Boost"?"#e9ad19":"currentColor"}/>{code}</span>
    })}
  </div>
}

export function ProfilePerks({id,children}){
  const [perks,set]=useState([]);
  useEffect(()=>{
    let active=true;
    async function refresh(){
      if(document.hidden)return;
      const {data}=await getSupabaseClient().rpc("bp_catalog").eq("person",id).maybeSingle();
      if(active)set(data?.perks||[]);
    }
    refresh();
    const timer=setInterval(refresh,60000);
    document.addEventListener("visibilitychange",refresh);
    return ()=>{active=false;clearInterval(timer);document.removeEventListener("visibilitychange",refresh)};
  },[id]);
  const premium=perks.includes("Premium");
  const boost=perks.includes("Boost");
  if(!premium&&!boost)return children;
  return <div className={"perk-profile "+(premium?"perk-silver":"")}>
    {boost && <PerkArt code="Boost"/>}
    {premium && <PerkArt code="Premium"/>}
    {children}
    <div className="mt-4"><PerkBadges perks={perks}/></div>
  </div>
}

export default function PerkArt({code}){
  return <div aria-hidden="true" className={"perk-art perk-"+code}>
    {code==="Boost"?<svg viewBox="0 0 180 140" fill="#ffda50">
      <path d="M108 0 46 78 79 70 48 140 133 46 98 54Z"/>
      <path opacity=".6" d="M58 10 12 61 34 57 16 93 66 40 46 45Z"/>
      <path opacity=".8" d="M171 50 126 95 143 92 124 126 176 77 156 81Z"/>
    </svg>:<div className="perk-axis"><div className="perk-crown">
      {Array.from({length:10},(_,i)=><i key={i} style={{transform:"rotateY("+i*36+"deg) translateZ(49px)"}}/>)}
    </div></div>}
  </div>
}