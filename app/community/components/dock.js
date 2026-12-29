function scaleItems(container,y) {
  for (const el of container.querySelectorAll(".dock-item")) {
    const rect=el.getBoundingClientRect();
    const weight=Math.max(0,1-Math.abs(y-rect.top-rect.height/2)/110);
    el.style.setProperty("--dock",weight.toFixed(3));
  }
}
export const dock = {
  onPointerMove(e) {
    if(e.pointerType==="mouse") scaleItems(e.currentTarget,e.clientY);
  },
  onPointerLeave(e) { scaleItems(e.currentTarget,-10000); },
  onScroll(e) { scaleItems(e.currentTarget,-10000); }
};
