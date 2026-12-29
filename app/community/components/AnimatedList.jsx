export default function AnimatedList({items,onItemSelect,animation="pop",theme="dark",children}) {
  return <div data-animation={animation} data-theme={theme} className="academy-list academy-glass space-y-2 p-3">
    {items.map((item,i)=><button type="button" key={item.id} onClick={()=>onItemSelect(item,i)}
      style={{animationDelay:Math.min(i,8)*45+"ms"}}
      className="flex w-full items-center gap-3 rounded-xl bg-white/5 p-3 text-left hover:bg-white/10">
      <span className="min-w-0 flex-1"><strong className="block truncate">{item.title}</strong>
      <span className="block truncate text-xs text-ink-3">{item.description}</span></span>
      <span className="text-xs text-ink-3">{item.meta}</span>
    </button>)}
    {children}
  </div>;
}
