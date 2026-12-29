"use client";

import { useEffect, useRef } from "react";

export default function Threads({color,lineCount,thickness,softness,amplitude,distance,waves,speed,split,fray,angle,taper,brightness,parting,enableMouseInteraction,fade,opacity}) {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    const host = canvas.parentElement;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let width, height, frame, visible = true;
    let x = .7, y = .5, targetX = x, targetY = y, force = 0, targetForce = 0;
    const slope = Math.tan(angle * Math.PI / 180);
    function move(e) {
      const rect = canvas.getBoundingClientRect();
      targetX = (e.clientX-rect.left)/rect.width;
      targetY = (e.clientY-rect.top)/rect.height;
      targetForce = 1;
    }
    function leave() { targetForce = 0; }
    function draw(now) {
      const t = reduced.matches ? 0 : now * .001 * speed;
      x += (targetX-x)*.1;
      y += (targetY-y)*.1;
      force += (targetForce-force)*.09;
      ctx.clearRect(0,0,width,height);
      ctx.strokeStyle = color;
      for (let i=0;i<lineCount;i++) {
        const n = i/(lineCount-1)-.5;
        const edge = 1-2*Math.abs(n);
        const strand = Math.sin(i*81.73);
        ctx.globalAlpha = Math.min(1,opacity*brightness*(.13+.28*edge)*(1-fade));
        ctx.lineWidth = thickness*(1-taper*(1-edge)*.65);
        ctx.beginPath();
        for (let j=0;j<=96;j++) {
          const u = j/96;
          const phase = u*waves*6.283+t*.55;
          const wave = Math.sin(phase+n*2.7+t*.18)*.19 + Math.sin(phase*1.7-t+n*1.4)*.073;
          const spread = distance*n*(1.15+.6*Math.cos(phase-t*.7)) + Math.sign(n)*(parting+split*Math.sin(phase));
          const drift = fray*strand*.065*Math.sin(phase*2+i+t);
          const pull = force*Math.exp(-32*(u-x)**2)*(y-.5+n*.45);
          const v = .48+(u-.68)*slope*1.7+amplitude*wave+spread+drift+pull;
          ctx.lineTo(u*width,v*height);
        }
        ctx.stroke();
      }
      if (!reduced.matches && visible && !document.hidden) frame=requestAnimationFrame(draw);
    }
    function restart() {
      cancelAnimationFrame(frame);
      if (visible && !document.hidden && width && height) draw(performance.now());
    }
    const resize = new ResizeObserver(() => {
      width=canvas.clientWidth;
      height=canvas.clientHeight;
      const ratio=Math.min(devicePixelRatio,2);
      canvas.width=Math.round(width*ratio);
      canvas.height=Math.round(height*ratio);
      ctx.setTransform(ratio,0,0,ratio,0,0);
      restart();
    });
    const observer = new IntersectionObserver(([entry])=>{visible=entry.isIntersecting; restart();});
    observer.observe(canvas);
    resize.observe(canvas);
    reduced.addEventListener("change",restart);
    document.addEventListener("visibilitychange",restart);
    if (enableMouseInteraction) {
      host.addEventListener("pointermove",move);
      host.addEventListener("pointerleave",leave);
    }
    return ()=>{
      cancelAnimationFrame(frame);
      resize.disconnect();
      observer.disconnect();
      reduced.removeEventListener("change",restart);
      document.removeEventListener("visibilitychange",restart);
      host.removeEventListener("pointermove",move);
      host.removeEventListener("pointerleave",leave);
    };
  },[color,lineCount,thickness,amplitude,distance,waves,speed,split,fray,angle,taper,brightness,parting,enableMouseInteraction,fade,opacity]);
  return <canvas ref={ref} aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 h-full w-full"
    style={{filter:"blur("+softness*.25+"px)",maskImage:"linear-gradient(90deg,#0001 10%,#0002 43%,#000 74%)"}}/>;
}
