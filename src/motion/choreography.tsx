"use client";

import { usePathname } from "next/navigation";
import { gsap, ScrollTrigger, SplitText, useGSAP } from "./gsap";

/**
 * Semua gerak yang dipicu gulir, diatur dari atribut di HTML:
 * data-lines    judul muncul baris demi baris dari balik garisnya
 * data-unveil   foto terbuka dari bawah sambil mundur ke ukuran aslinya
 * data-drift    foto bergeser pelan di dalam bingkainya. Nilainya jarak dalam persen.
 * data-lift     satu kolom naik lebih cepat (minus) atau lebih lambat dari halaman, dalam persen tingginya
 * data-led      baris papan LED menyala dari kiri ke kanan, satu per satu
 * data-tilt     kartu condong mengikuti kursor
 * Isi yang sudah terlihat saat halaman dibuka tidak pernah disembunyikan, dan tanpa JavaScript semuanya tetap tampil.
 */
export function Choreography() {
  const path = usePathname();
  useGSAP(
    (_, safe) => {
      const media = gsap.matchMedia();
      media.add("(prefers-reduced-motion: no-preference)", () => {
        const main = document.getElementById("isi")!;
        const all = (key: string) => [...main.querySelectorAll<HTMLElement>(`[data-${key}]`)];
        const below = (el: HTMLElement) => el.getBoundingClientRect().top > innerHeight * 0.92;

        for (const el of all("lines").filter(below)) {
          SplitText.create(el, {
            type: "lines", mask: "lines", linesClass: "split-line", autoSplit: true,
            onSplit: (split) => gsap.from(split.lines, { yPercent: 108, stagger: 0.09, scrollTrigger: { trigger: el, start: "top 86%", once: true } }),
          });
        }
        // Di HP dan tablet guliran jari terlalu cepat untuk foto yang baru terbuka: sempat terlihat kosong.
        const veiled = matchMedia("(min-width: 64rem) and (orientation: landscape), (min-width: 80rem)").matches ? all("unveil").filter(below) : [];
        if (veiled.length) ScrollTrigger.batch(veiled, {
          start: "top 88%", once: true,
          onEnter: (batch) => gsap.fromTo(batch, { clipPath: "inset(100% 0% 0% 0% round 1.25rem)" }, { clipPath: "inset(0% 0% 0% 0% round 1.25rem)", duration: 1.25, stagger: 0.12, clearProps: "clipPath" }),
        });
        if (veiled.length) gsap.set(veiled, { clipPath: "inset(100% 0% 0% 0% round 1.25rem)" });

        const rows = all("led").filter(below), dark = "inset(0% 100% 0% 0%)";
        if (rows.length) {
          // Layar sentuh digulir lebih cepat, jadi tulisannya juga menyala lebih cepat.
          const pace = matchMedia("(pointer: coarse)").matches ? { duration: 0.4, stagger: 0.025 } : { duration: 0.7, stagger: 0.09 };
          ScrollTrigger.batch(rows, { start: "top 92%", once: true, onEnter: (batch) => gsap.fromTo(batch, { clipPath: dark }, { clipPath: "inset(0% 0% 0% 0%)", ease: "steps(20)", ...pace, clearProps: "clipPath" }) });
          gsap.set(rows, { clipPath: dark });
        }

        for (const el of all("drift")) {
          const far = Number(el.dataset.drift) || 7;
          gsap.fromTo(el, { yPercent: -far, scale: 1 + far / 50 }, { yPercent: far, scale: 1 + far / 50, ease: "none", scrollTrigger: { trigger: el.parentElement, start: "top bottom", end: "bottom top", scrub: true } });
        }
        media.add("(min-width: 48rem)", () => {
          for (const el of all("lift")) gsap.fromTo(el, { yPercent: -Number(el.dataset.lift) }, { yPercent: Number(el.dataset.lift), ease: "none", scrollTrigger: { trigger: el.parentElement, start: "top bottom", end: "bottom top", scrub: true } });
        });
      });

      media.add("(pointer: fine) and (prefers-reduced-motion: no-preference)", () => {
        const setters = new WeakMap<HTMLElement, { x: (v: number) => void; y: (v: number) => void }>();
        let current: HTMLElement | null = null;
        const move = safe!((e: PointerEvent) => {
          const el = (e.target as Element).closest?.<HTMLElement>("[data-tilt]") ?? null;
          if (current && current !== el) {
            setters.get(current)?.x(0);
            setters.get(current)?.y(0);
          }
          current = el;
          if (!el) return;
          if (!setters.has(el)) {
            gsap.set(el, { transformPerspective: 1100 });
            setters.set(el, { x: gsap.quickTo(el, "rotationX", { duration: 0.7, ease: "power3.out" }), y: gsap.quickTo(el, "rotationY", { duration: 0.7, ease: "power3.out" }) });
          }
          const r = el.getBoundingClientRect(), far = Number(el.dataset.tilt) || 7;
          const [x, y] = [(e.clientX - r.left) / r.width - 0.5, (e.clientY - r.top) / r.height - 0.5];
          setters.get(el)!.x(-y * far);
          setters.get(el)!.y(x * far);
          el.style.setProperty("--gx", `${(x + 0.5) * 100}%`);
          el.style.setProperty("--gy", `${(y + 0.5) * 100}%`);
        }) as (e: PointerEvent) => void;
        addEventListener("pointermove", move, { passive: true });
        return () => removeEventListener("pointermove", move);
      });
      // Foto yang selesai dimuat belakangan bisa mengubah tinggi halaman.
      const late = setTimeout(() => ScrollTrigger.refresh(), 1200);
      return () => clearTimeout(late);
    },
    { dependencies: [path], revertOnUpdate: true },
  );
  return null;
}
