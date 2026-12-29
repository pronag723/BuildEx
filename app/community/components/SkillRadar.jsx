import { Mountain, Leaf, Sparkles, Landmark, Gamepad2, LayoutGrid } from "lucide-react";

const icons = [Mountain, Leaf, Sparkles, Landmark, Gamepad2, LayoutGrid];
function point(i, radius) {
  const angle = i * Math.PI / 3;
  return [120 + radius * Math.sin(angle), 120 - radius * Math.cos(angle)];
}

export const skillLabels = ru => ru ? ["Ландшафт","Органика","Деталинг","Архитектура","Геймплей","Композиция"] : ["Landscape","Organics","Detailing","Architecture","Gameplay","Composition"];
export default function SkillRadar({ labels, marks }) {
  const points = (marks || Array(6).fill(0)).map((value,i) => point(i,value * .86));
  return <div className="mx-auto max-w-sm">
    <svg viewBox="0 0 240 240" className="mx-auto w-full max-w-[240px]" role="img"
      aria-label={labels.map((label,i)=>label + " " + (marks?.[i] ?? "—") + "/100").join(", ")}>
      {[20,40,60,80,100].map(level =>
        <polygon key={level} points={labels.map((_,i)=>point(i,level*.86)).join(" ")}
          fill="currentColor" fillOpacity=".022" stroke="currentColor" strokeOpacity={level===100?.45:.16}/>)}
      {icons.map((Icon,i)=>{
        const [x,y]=point(i,108);
        const [endX,endY]=point(i,86);
        return <g key={labels[i]}>
          <title>{labels[i]} · {marks?.[i] ?? "—"}/100</title>
          <line x1="120" y1="120" x2={endX} y2={endY} stroke="currentColor" strokeOpacity=".22"/>
          <Icon x={x-9} y={y-9} size={18} strokeWidth={1.6}/>
        </g>;
      })}
      <polygon data-skills="" points={points.join(" ")} fill="#82c5ff" fillOpacity=".32" stroke="#90cfff" strokeWidth="2" strokeLinejoin="round"/>
      {points.map(([x,y],i)=><circle key={i} cx={x} cy={y} r="3" fill="white" stroke="#60adf2"/>)}
    </svg>
    {labels.map((label,i)=>{
      const Icon=icons[i];
      return <div key={label} className="mt-2 block text-xs">
        <span className="flex items-center gap-2"><Icon size={14}/>{label}
          <span className="ml-auto tabular-nums">{marks?.[i] ?? "—"} <span className="text-ink-3">/ 100</span></span>
        </span>
        <div className="mt-1 h-1 rounded-full bg-neutral-500/30"><div className="h-full rounded-full bg-sky-300" style={{width:(marks?.[i] || 0)+"%"}}/></div>
      </div>;
    })}
  </div>;
}
