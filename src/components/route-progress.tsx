"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";

/** Rel di tepi atas layar: keretanya berangkat begitu tautan ditekan, dan sampai di ujung saat halamannya tampil. Halaman yang langsung terbuka tidak memunculkannya. */
export function RouteProgress() {
  const page = `${usePathname()}?${useSearchParams()}`;
  const [state, setState] = useState<"jalan" | "tiba">();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    const start = (e: Event) => {
      const to = new URL((e as CustomEvent<string>).detail, location.href);
      if (to.pathname === location.pathname && to.search === location.search) return;
      clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        setState("jalan");
        timer.current = setTimeout(() => setState(undefined), 15_000);
      }, 140);
    };
    addEventListener("berangkat", start);
    return () => { removeEventListener("berangkat", start); clearTimeout(timer.current); };
  }, []);
  useEffect(() => {
    clearTimeout(timer.current);
    setState((now) => now && "tiba");
  }, [page]);

  return <div aria-hidden data-state={state} className="route-progress no-print"><span /></div>;
}
