"use client";

import Link from "next/link";
import { GlassLayer, GlassSwap } from "./liquid-glass/glass-layer";

// Keep BuildEx's native elements, semantics, classes and event handlers.
// Secondary/ghost actions are transparent; primary and destructive actions
// keep their original green/red/brand colour in the tinted material.
function materialFor(material, className) {
  if (material) return material;
  return /\bbtn-(primary|danger)\b/.test(className) || !/\bbtn-(secondary|ghost|outline)\b/.test(className)
    ? "tinted" : "clear";
}
function glassClass(material, className) {
  return `bx-glass bx-glass--${material} ${className}`;
}
function keepLabelColor(className) {
  return /(?:^|\s)!?text-(?:danger|warn|accent(?:-ink)?|white|black)(?:\s|$)/.test(className);
}
function canPull(pull, className, material) {
  return pull ?? (material === "tinted" && !/\b(?:btn-icon|btn-sm|absolute|fixed|p-0)\b/.test(className));
}
function GlassContent({ children, material, pull, disabled, blur, tint, optics, swap }) {
  return (
    <>
      <GlassLayer material={material} pull={pull} disabled={disabled} blur={blur} tint={tint} optics={optics} />
      {swap ? <GlassSwap>{children}</GlassSwap> : children}
    </>
  );
}
function unavailable(props) {
  return props["aria-disabled"] === true || props["aria-disabled"] === "true";
}

export function GlassButton({
  children, className = "", material: requested, pull, blur, tint, optics,
  swap = false, type, disabled = false, ...props
}) {
  const material = materialFor(requested, className);
  return (
    <button {...props} type={type} disabled={disabled} data-glass-host="" data-glass-keep-tone={keepLabelColor(className) || undefined} className={glassClass(material, className)}>
      <GlassContent material={material} pull={canPull(pull, className, material)} disabled={disabled || unavailable(props)} blur={blur} tint={tint} optics={optics} swap={swap}>{children}</GlassContent>
    </button>
  );
}

export function GlassLink({
  children, className = "", material: requested, pull, blur, tint, optics, swap = false, ...props
}) {
  const material = materialFor(requested, className);
  return (
    <Link {...props} data-glass-host="" data-glass-keep-tone={keepLabelColor(className) || undefined} className={glassClass(material, className)}>
      <GlassContent material={material} pull={canPull(pull, className, material)} disabled={unavailable(props)} blur={blur} tint={tint} optics={optics} swap={swap}>{children}</GlassContent>
    </Link>
  );
}

// Plain anchors keep their exact URL, download behaviour and target instead
// of being converted to a Next.js client-side navigation link.
export function GlassAnchor({
  children, className = "", material: requested, pull, blur, tint, optics, swap = false, ...props
}) {
  const material = materialFor(requested, className);
  return (
    <a {...props} data-glass-host="" data-glass-keep-tone={keepLabelColor(className) || undefined} className={glassClass(material, className)}>
      <GlassContent material={material} pull={canPull(pull, className, material)} disabled={unavailable(props)} blur={blur} tint={tint} optics={optics} swap={swap}>{children}</GlassContent>
    </a>
  );
}
