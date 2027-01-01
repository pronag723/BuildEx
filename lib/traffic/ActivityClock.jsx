"use client";

import { useEffect, useState } from "react";
import { useAuth } from "../auth/AuthContext";
import { useLanguage } from "../i18n/LanguageProvider";

const key = id => "buildex:active-time:" + id;
function read(id) {
  try { return Number(localStorage.getItem(key(id))) || 0; }
  catch { return 0; }
}

export function ActivityClock() {
  const { user } = useAuth();
  const id = user?.id;
  useEffect(()=>{
    if (!id) return;
    let start = null;
    let lastInput = performance.now();
    function tick() {
      const now = performance.now();
      if (start !== null) {
        const elapsed = Math.min(now,lastInput+300000)-start;
        if (elapsed>0 && elapsed<30000) {
          try { localStorage.setItem(key(id),String(read(id)+elapsed)); } catch {}
        }
      }
      start = !document.hidden && document.hasFocus() ? now : null;
    }
    function input() {
      if (performance.now()-lastInput>300000) tick();
      lastInput=performance.now();
    }
    tick();
    const timer=setInterval(tick,5000);
    const events=["pointerdown","pointermove","keydown","scroll","touchstart"];
    events.forEach(name=>window.addEventListener(name,input,{passive:true,capture:true}));
    window.addEventListener("focus",tick);
    window.addEventListener("blur",tick);
    document.addEventListener("visibilitychange",tick);
    return ()=>{
      tick();
      clearInterval(timer);
      events.forEach(name=>window.removeEventListener(name,input,true));
      window.removeEventListener("focus",tick);
      window.removeEventListener("blur",tick);
      document.removeEventListener("visibilitychange",tick);
    };
  },[id]);
  return null;
}

export function MySiteTime() {
  const {user}=useAuth();
  const ru=useLanguage().lang==="ru";
  const [seconds,setSeconds]=useState(0);
  const id=user?.id;
  useEffect(()=>{
    const update=()=>setSeconds(Math.floor(read(id)/1000));
    update();
    const timer=setInterval(update,5000);
    return ()=>clearInterval(timer);
  },[id]);
  return <div className="mt-4 border-t border-line/10 pt-3">
    <div className="flex items-center justify-between gap-2 text-sm">
      {ru?"Моё время на сайте":"My time on site"}
      <strong className="tabular-nums">{[Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(n=>String(n).padStart(2,"0")).join(":")}</strong>
    </div>
    <p className="mt-1 text-xs text-ink-3">{ru?"Активное время в этом браузере. Через 5 минут бездействия счётчик останавливается.":"Active time in this browser. Pauses after 5 minutes of inactivity."}</p>
  </div>;
}
