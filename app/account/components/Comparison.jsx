import { X } from "lucide-react";
export default function Comparison({ru,offers}){
  const terms=key=>["Boost","Premium"].map(code=>offers.find(o=>o.code===code)?.[key]??"-");
  const rows=[
    [ru?"Приоритет в рекомендациях":"Recommendation priority","-","✓","✓"],
    [ru?"Рамка профиля":"Profile frame","-","-",ru?"Серебро":"Silver"],
    [ru?"Значок профиля":"Profile badge","-","Boost","Premium"],
    [ru?"Анимированный фон":"Animated background","-",ru?"Молнии":"Lightning",ru?"Корона":"Crown"],
    [ru?"Срок, дней":"Days","-",...terms("days")],
    ["BuildEx Coins",0,...terms("cost")],
    [ru?"Символов в сообщении чата":"Characters per message","1 000","2 500","4 000"],
    [ru?"Загрузка видео в каталог":"Catalog video uploads","-","-","✓"],
    [ru?"Загрузка видео на фон профиля":"Profile video background","-","-","✓"],
  ];
  return <div className="min-w-0 overflow-x-auto rounded-2xl bg-black/5 p-3">
    <table className="perk-table w-full min-w-[410px] text-sm tabular-nums">
      <caption className="pb-4 pt-2 text-left text-lg font-semibold">{ru?"Сравнение возможностей":"Compare benefits"}</caption>
      <thead><tr><th className="text-left">{ru?"Функция":"Feature"}</th><th>{ru?"Базовый":"Basic"}</th><th>Boost</th><th>Premium</th></tr></thead>
      <tbody>{rows.map(([name,...values])=><tr key={name}><th scope="row">{name}</th>{values.map((v,i)=><td key={i} className="font-semibold">{v==="-"?<X className="mx-auto text-red-500" size={19} strokeWidth={3} role="img" aria-label={ru?"Нет":"No"}/>:v}</td>)}</tr>)}</tbody>
    </table>
  </div>
}