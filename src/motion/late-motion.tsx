"use client";

import { useEffect, useState, type ComponentType } from "react";

/** Gerak gulir dimuat setelah halaman selesai tampil, jadi pustakanya tidak berebut jaringan dengan foto pembuka. */
export function LateMotion() {
  const [loaded, setLoaded] = useState<{ Motion: ComponentType } | null>(null);
  useEffect(() => {
    let timer = 0;
    const later = () => { timer = window.setTimeout(() => void import("./motion").then(setLoaded, () => {}), 150); };
    if (document.readyState === "complete") later();
    else addEventListener("load", later, { once: true });
    return () => { clearTimeout(timer); removeEventListener("load", later); };
  }, []);
  return loaded && <loaded.Motion />;
}
