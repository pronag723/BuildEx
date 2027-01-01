"use client";

import { useEffect, useState } from "react";
import CustomerPanel from "../account/components/CustomerPanel";
import PointsShop from "../account/components/PointsShop";

export default function WinterPreview() {
  const offers=[{code:"Boost",days:7,cost:750},{code:"Premium",days:15,cost:3000}];
  const [owned,setOwned]=useState({});
  const balance=4000-offers.reduce((sum,o)=>sum+(owned[o.code]?o.cost:0),0);
  function buy(code){
    const offer=offers.find(o=>o.code===code);
    if(!offer || owned[code] || balance<offer.cost)return;
    const expires=new Date(Date.now()+offer.days*86400000).toISOString();
    setOwned(old=>({...old,[code]:expires}));
  }
  const [tab,choose]=useState(0);
  const [resetAt,setReset]=useState(null);
  useEffect(()=>setReset(new Date(Date.now()+252*3600000).toISOString()),[]);
  const initial=[["publish",1,[3,9,15]],["likes",6,[5,15,30]],["answers",1,[1,3,6]],["favorites",2,[2,5,10]],["review",0,[1,2,3]]].map(([code,progress,targets])=>({code,progress,targets}));
  const [quests,setQuests]=useState(initial);
  const [prior,setPrior]=useState(0);
  const earned=quests.reduce((n,q)=>n+q.targets.filter(t=>q.progress>=t).length,0);
  const steps=Math.min(65,prior+earned);
  function advance(code,goal){
    setQuests(list=>list.map(q=>q.code===code?{...q,progress:goal}:q));
  }
  return (
    <main className="mx-auto max-w-screen-2xl px-4 py-8">
      <nav className="mb-5 flex flex-wrap gap-2">{["Battle Pass","Заказчик"].map((item,i)=><button key={item} className={"btn "+(tab===i?"btn-primary":"")} onClick={()=>choose(i)}>{item}</button>)}</nav>
      <p className="mb-3 text-xs text-ink-2">Предпросмотр · Пример данных без сохранения</p>
      {tab===1?<div className="mx-auto max-w-3xl"><CustomerPanel preview profile={{username:"alexcraft",display_name:"Александр",avatar_url:"/demo-member.svg"}}/></div>:<>
      <PointsShop advance={advance} onPreviewBuy={buy} previewData={{steps,balance,rank:"Advanced",resetAt,quests,offers:offers.map(o=>({...o,expires:owned[o.code]}))}} />
      <button className="btn mt-5" onClick={()=>{setOwned({});setPrior(0);setQuests(initial)}}>Сбросить пример</button>
      <label className="mt-5 flex items-center gap-4 text-sm">
        Уровни из прошлых циклов
        <input type="range" min="0" max="65" value={prior} className="min-w-0 flex-1"
          onChange={event => setPrior(Number(event.target.value))} />
        {steps} / 65
      </label>
      <p className="mt-3 text-sm text-ink-2">Нажми на этап, чтобы посмотреть награду. Здесь прогресс и баланс аккаунта не меняются.</p>
    </>}</main>
  );
}
