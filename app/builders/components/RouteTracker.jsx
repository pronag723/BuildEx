"use client";


import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { recordNav } from "../data/feedOrder";

export default function RouteTracker() {
  const pathname = usePathname();
  useEffect(() => {
    recordNav(pathname);
  }, [pathname]);
  return null;
}
