import {Boxes,Heart,MessagesSquare,Bookmark,Star,Check} from "lucide-react";

const types={
  publish:[Boxes,"Публикации работ","Builds published"],
  likes:[Heart,"Лайки чужим работам","Other builds liked"],
  answers:[MessagesSquare,"Ответы на разные вопросы","Questions answered"],
  favorites:[Bookmark,"Билдеры в избранном","Builders added to favorites"],
  review:[Star,"Полученные отзывы на 4–5 звёзд","4–5 star reviews received"]
};

export default function PassQuests({data,ru,advance}){
  const date=data.resetAt && new Date(data.resetAt).toLocaleString(ru?"ru":"en",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"});
  return <section className="quest-panel mt-6 space-y-4">
    <header className="flex flex-wrap items-baseline justify-between gap-2 px-2">
      <h2 className="pass-glass-label">{ru?"Задания Battle Pass":"Battle Pass quests"}</h2>
      {date && <span className="text-xs text-ink-2">{ru?"Обновление":"Resets"} · {date}</span>}
    </header>
    {!date?<p>{ru?"Новые задания пока недоступны":"New quests are unavailable"}</p>:<>
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
      {data.quests.map(({code,progress,targets})=>{
        const [Icon,title,en]=types[code];
        const tier=targets.filter(t=>progress>=t).length;
        const goal=targets[Math.min(tier,2)];
        const done=tier===3;
        return <article key={code} className="shop-glass shop-tile flex flex-col gap-3 rounded-2xl p-4">
          <div className="flex items-center justify-between">
            <span className="rounded-xl bg-line/10 p-2"><Icon size={21}/></span>
            <span className="quest-percent text-xs font-semibold">{done?"✓ +3":ru?"+1 уровень":"+1 level"}</span>
          </div>
          <h3 className="flex-1 text-sm font-semibold">{ru?title:en}</h3>
          <div className="flex items-baseline justify-between text-xs text-ink-2">
            <span>{done?(ru?"Готово":"Complete"):(ru?"Этап ":"Tier ")+(tier+1)+" / 3"}</span>
            <strong className="tabular-nums">{progress} / {goal}</strong>
          </div>
          <div className="grid grid-cols-3 gap-1">
            {targets.map((t,i)=><div key={t} className="h-1.5 overflow-hidden rounded-full bg-line/10">
              <div className="quest-bar h-full" style={{width:100*Math.max(0,Math.min(1,(progress-(targets[i-1]||0))/(t-(targets[i-1]||0))))+"%"}}/>
            </div>)}
          </div>
          {advance && <button className="btn btn-sm" disabled={done} onClick={()=>advance(code,goal)}>{done?<Check size={16}/>:(ru?"Выполнить этап":"Complete tier")}</button>}
        </article>
      })}
    </div>
    <p className="px-2 text-xs text-ink-2">{ru?"Каждая ступень даёт один уровень автоматически. До 15 уровней за 10 дней и 12 часов. При смене заданий уровни сохраняются до конца сезона.":"Each tier automatically grants one level. Earn up to 15 levels every 10 days and 12 hours. Levels carry over until the season ends."}</p>
    </>}
  </section>
}