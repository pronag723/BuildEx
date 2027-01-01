"use client";
import {useEffect,useState} from "react";
import {getSupabaseClient} from "../supabase/client";
import {useLanguage} from "../i18n/LanguageProvider";

const bucket=()=>getSupabaseClient().storage.from("catalog-video");
function url(id,version){
  return bucket().getPublicUrl(id+".mp4").data.publicUrl+"?v="+encodeURIComponent(version);
}

export function CatalogVideo({id,version}){
  const [open,set]=useState(false);
  const ru=useLanguage().lang==="ru";
  return <div className="relative z-10 mt-2">
    <button type="button" aria-expanded={open} className="rounded-full border border-line/20 px-3 py-1 text-xs" onClick={()=>set(!open)}>
      {open?(ru?"Скрыть видео":"Hide video"):(ru?"▶ Видео портфолио":"▶ Portfolio video")}
    </button>
    {open && <video className="mt-2 aspect-video w-full rounded-xl bg-black" controls playsInline src={url(id,version)}/>}
  </div>
}

export function VideoEditor({id,background=false}){
  const ru=useLanguage().lang==="ru";
  const key=background?id+"-background":id;
  const [allowed,allow]=useState(false);
  const [version,set]=useState(null);
  const [busy,lock]=useState(false);
  const [error,notify]=useState("");
  useEffect(()=>{
    let active=true;
    Promise.all([getSupabaseClient().rpc("can_upload_catalog_video"),bucket().list("",{search:key+".mp4"})]).then(([access,files])=>{
      if(!active)return;
      allow(access.data===true);
      set(files.data?.find(f=>f.name===key+".mp4")?.updated_at);
    });
    return ()=>{active=false};
  },[key]);
  async function change(file){
    if(file && (file.type!=="video/mp4" || file.size>31457280 || !file.size))return notify(ru?"Выберите MP4 до 30 МБ":"Select an MP4 up to 30 MB");
    if(!file&&!window.confirm(ru?"Удалить видео?":"Delete video?"))return;
    lock(true);
    notify("");
    try{
      const path=key+".mp4";
      const result=file?await bucket().upload(path,file,{upsert:true,cacheControl:"60"}):await bucket().remove([path]);
      if(result.error)throw result.error;
      set(file?Date.now():null);
      if(background)window.dispatchEvent(new Event("profile-video-change"));
    }catch{notify(ru?"Не удалось обновить видео":"Video update failed")}
    finally{lock(false)}
  }
  if(!allowed&&!version)return null;
  return <section className="card my-4 space-y-3 p-4 text-sm">
    <h3 className="font-semibold">{background?(ru?"Видеофон профиля":"Profile video background"):ru?"Видео в каталоге":"Catalog video"} · Premium</h3>
    <p className="text-xs text-ink-2">{ru?"Публичное видео MP4 до 30 МБ. После окончания Premium ролик перестанет отображаться на сайте, но останется доступен по ссылке до удаления.":"Public MP4 up to 30 MB. After Premium ends the direct link stays public until deletion."}</p>
    {version && <video controls playsInline preload="metadata" className="w-full rounded-xl" src={url(key,version)}/>}
    {allowed && <input className="w-full" disabled={busy} type="file" accept="video/mp4" onChange={e=>{const f=e.target.files[0];e.target.value="";if(f)change(f)}}/>}
    {version && <button type="button" disabled={busy} onClick={()=>change(null)}>{ru?"Удалить видео":"Delete video"}</button>}
    <div role="status">{busy?"…":error}</div>
  </section>
}

export function useProfileVideo(id){
  const [video,set]=useState(null);
  useEffect(()=>{
    if(!id)return;
    let active=true;
    async function refresh(){
      const {data}=await getSupabaseClient().rpc("profile_video_version",{p_builder:id});
      if(active)set(data?{id,src:url(id+"-background",data)}:null);
    }
    refresh();
    const timer=setInterval(refresh,60000);
    window.addEventListener("profile-video-change",refresh);
    return ()=>{active=false;clearInterval(timer);window.removeEventListener("profile-video-change",refresh)};
  },[id]);
  return video?.id===id?video?.src:null;
}
