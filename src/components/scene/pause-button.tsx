"use client";

import { useSyncExternalStore } from "react";
import { Pause, Play } from "lucide-react";
import { useLocale } from "@/i18n/client";
import { motion } from "@/scene/pause";

/** Menjeda semua gerak yang berjalan sendiri. Pilihannya diingat sampai kunjungan berikutnya. */
export function PauseButton({ className = "" }: { className?: string }) {
  const { t } = useLocale();
  const paused = useSyncExternalStore(motion.subscribe, motion.isPaused, () => false);
  const Icon = paused ? Play : Pause;
  return (
    <button type="button" onClick={motion.toggle} aria-label={paused ? t("Jalankan gerak di foto", "Play the motion in photos") : t("Jeda gerak di foto", "Pause the motion in photos")} className={`pause ${className}`}>
      <Icon aria-hidden className="size-4 fill-current" />
    </button>
  );
}
