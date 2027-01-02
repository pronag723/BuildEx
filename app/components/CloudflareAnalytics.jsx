"use client";


import { useEffect } from "react";

const token = process.env.NEXT_PUBLIC_CF_ANALYTICS_TOKEN;

const UNTRACKED_PATH = /\/(?:auth\/callback|unsubscribe)\/?$/;

export default function CloudflareAnalytics() {
  useEffect(() => {
    if (!token || UNTRACKED_PATH.test(window.location.pathname)) return;
    if (document.querySelector("script[data-cf-beacon]")) return;
    const script = document.createElement("script");
    script.defer = true;
    script.src = "https://static.cloudflareinsights.com/beacon.min.js";
    script.setAttribute("data-cf-beacon", JSON.stringify({ token, spa: true }));
    document.head.appendChild(script);
  }, []);
  return null;
}
