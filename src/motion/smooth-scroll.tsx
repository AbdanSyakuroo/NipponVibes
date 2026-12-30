"use client";

import Lenis from "lenis";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { glider } from "./glide";
import { gsap, ScrollTrigger } from "./gsap";

let lenis: Lenis | null = null;

/** Gulir yang meluncur halus untuk roda tetikus. Layar sentuh, papan ketik, dan pengguna gerak minim tetap memakai gulir bawaan. */
export function SmoothScroll() {
  const path = usePathname();
  useEffect(() => {
    if (!matchMedia("(pointer: fine) and (prefers-reduced-motion: no-preference)").matches) return;
    const made = (lenis = new Lenis({ lerp: 0.14, anchors: true, prevent: (node) => !!node.closest("dialog, [data-lenis-prevent]") }));
    glider.to = (top) => made.scrollTo(top, { duration: 1.1 });
    made.on("scroll", ScrollTrigger.update);
    const raf = (seconds: number) => made.raf(seconds * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(raf);
      made.destroy();
      lenis = glider.to = null;
    };
  }, []);
  // Halaman baru mulai dari posisinya sendiri, tanpa sisa luncuran dari halaman sebelumnya.
  useEffect(() => {
    lenis?.stop();
    lenis?.start();
  }, [path]);
  return null;
}
