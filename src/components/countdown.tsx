"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useLocale } from "@/i18n/client";

const two = (n: number) => String(n).padStart(2, "0");

/** Sisa waktu membayar di papan LED. Begitu habis, halamannya dimuat ulang supaya keadaan pesanannya ikut berubah. */
export function Countdown({ until }: { until: number }) {
  const router = useRouter(), { t } = useLocale();
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    let late = 0;
    const tick = () => {
      const rest = Math.max(0, Math.ceil((until - Date.now()) / 1000));
      setLeft(rest);
      // Jam di komputer pengunjung bisa sedikit lebih cepat daripada server, jadi dicoba lagi tiap sepuluh detik.
      if (!rest && late++ % 10 === 0) router.refresh();
    };
    const timer = setInterval(tick, 1000);
    tick();
    return () => clearInterval(timer);
  }, [until, router]);
  const s = left ?? 0;
  return <span role="timer" className={`tabular-nums ${left === null ? "invisible" : ""}`}>{[s / 3600, (s / 60) % 60, s % 60].map((n) => two(Math.floor(n))).join(t(".", ":"))}</span>;
}
