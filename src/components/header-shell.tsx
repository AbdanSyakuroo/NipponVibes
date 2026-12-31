"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";

/**
 * Di atas pemandangan pembuka, header tembus pandang dengan tulisan putih. Begitu judul halaman sampai di bawahnya, header menjadi putih polos.
 * Header menyingkir saat pengunjung menggulir turun dan kembali begitu ia menggulir naik. Di pemandangan yang menempel di layar ([data-steady]), ia tetap tinggal.
 */
export function HeaderShell({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  const path = usePathname();
  useEffect(() => {
    const el = ref.current!;
    let last = scrollY;
    const update = () => {
      const hero = document.querySelector("[data-hero]");
      const title = hero?.querySelector("[data-title], h1");
      el.dataset.solid = String(!hero || hero.getBoundingClientRect().bottom < el.offsetHeight || (!!title && title.getBoundingClientRect().top < el.offsetHeight));
      el.toggleAttribute("data-moved", scrollY > 16);
      const foot = document.querySelector("body > footer");
      el.dataset.end = String(!!foot && foot.getBoundingClientRect().top < el.offsetHeight);
      const steady = !!hero?.hasAttribute("data-steady") && hero.getBoundingClientRect().bottom > innerHeight;
      const moved = scrollY - last;
      if (Math.abs(moved) < 6 && scrollY > 80 && !steady) return;
      last = scrollY;
      el.dataset.away = String(moved > 0 && scrollY > 240 && !steady);
    };
    update();
    addEventListener("scroll", update, { passive: true });
    addEventListener("resize", update);
    return () => { removeEventListener("scroll", update); removeEventListener("resize", update); };
  }, [path]);
  return (
    <header ref={ref} style={{ viewTransitionName: "site-header" }} className="site-header no-print">
      {children}
    </header>
  );
}
