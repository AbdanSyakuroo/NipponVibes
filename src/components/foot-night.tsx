"use client";

import Image from "next/image";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useLocale } from "@/i18n/client";
import { motion } from "@/scene/pause";
import { sound } from "@/sound/sound";
import { PauseButton } from "./scene/pause-button";

/**
 * Penutup setiap halaman: danau yang sama dengan pembuka beranda, kini malam hari, dan kereta terakhir melintas di peta jalurnya.
 * Keretanya hanya berjalan selama terlihat. Kedua gambarnya dibuat oleh scripts/build-night.py.
 */
export function FootNight() {
  const { t } = useLocale();
  const root = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);
  const paused = useSyncExternalStore(motion.subscribe, motion.isPaused, () => false);
  useEffect(() => {
    const watcher = new IntersectionObserver(([e]) => setSeen(e!.isIntersecting), { rootMargin: "80px" });
    watcher.observe(root.current!);
    // Yang didengar seluruh kaki halamannya: isi wadah ini melayang, jadi tingginya sendiri nol.
    const quiet = sound.watch(root.current!.closest("footer")!, { place: "malam" });
    return () => { watcher.disconnect(); quiet(); };
  }, []);
  return (
    <div ref={root} data-live data-moving={(seen && !paused) || undefined} className="foot-night">
      <span aria-hidden className="foot-lake"><Image src="/images/danau-malam.webp" alt="" fill sizes="(min-width: 60rem) 100vw, 60rem" /></span>
      <span aria-hidden className="foot-rail" />
      <span aria-hidden className="foot-train"><Image src="/images/kereta-malam.webp" alt="" fill sizes="(min-width: 64rem) 130rem, 65rem" /></span>
      <p className="foot-bye">{t("Sampai jumpa di Jepang", "See you in Japan")}</p>
      <PauseButton className="foot-pause" />
    </div>
  );
}
