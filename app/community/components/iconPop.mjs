export function animateIcons(root = document.body) {
  if (!window.IntersectionObserver || !Element.prototype.animate) return
  const selector = 'svg.lucide'
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const spring = CSS.supports('animation-timing-function','linear(0,1)') ? 'linear(0, 0.0603, 0.2033, 0.3821, 0.5633, 0.7258, 0.8584, 0.9574, 1.0242, 1.0634, 1.0809, 1.0828, 1.0747, 1.0613, 1.046, 1.0313, 1.0186, 1.0085, 1.0012, 0.9965, 0.994, 0.9931, 0.9933, 0.9941, 0.9953, 0.9966, 0.9978, 0.9988, 1)' : 'cubic-bezier(.34,1.4,.64,1)'
  const active = new Map()
  const visible = new WeakSet()
  const seen = new WeakSet()
  function stop(el) {
    active.get(el)?.forEach(a => a.cancel())
    active.delete(el)
  }
  const observer = new IntersectionObserver(entries => {
    let order = 0
    for (const {target: el, intersectionRatio, boundingClientRect: box, rootBounds} of entries) {
      if (intersectionRatio < .5) {
        if (intersectionRatio >= .01) continue
        visible.delete(el)
        stop(el)
        continue
      }
      if (visible.has(el)) continue
      visible.add(el)
      const seenBefore = seen.has(el)
      const delay = seenBefore ? 0 : Math.min(order++, 7) * 50
      seen.add(el)
      const y = seenBefore && box.top < (rootBounds?.height ?? innerHeight) / 2 ? '-12px' : '12px'
      const animations = [el.animate([{opacity:0},{}], {
        duration:300, delay, fill:'backwards', easing:'cubic-bezier(.22,1,.36,1)'
      })]
      if (!reduced.matches) animations.push(el.animate([
        {transform:'translate3d(0,'+y+',0) scale(.8)'}, {transform:'none'}
      ], {duration:620, delay, easing:spring, fill:'backwards', composite:'add'}))
      active.set(el, animations)
      Promise.allSettled(animations.map(a => a.finished)).then(() => {
        if (active.get(el) === animations) active.delete(el)
      })
    }
  }, {threshold:[0, .01, .5]})
  function visit(node, add) {
    if (!node.querySelectorAll) return
    function update(el) {
      if (add) observer.observe(el)
      else {observer.unobserve(el); visible.delete(el); stop(el)}
    }
    if (node.matches?.(selector)) update(node)
    node.querySelectorAll(selector).forEach(update)
  }
  visit(root,true)
  const changes = new MutationObserver(records => {
    for (const record of records) {
      record.removedNodes.forEach(node => visit(node,false))
      record.addedNodes.forEach(node => visit(node,true))
    }
  })
  changes.observe(root,{childList:true,subtree:true})
  return () => {
    changes.disconnect()
    observer.disconnect()
    active.forEach((_,el) => stop(el))
  }
}
