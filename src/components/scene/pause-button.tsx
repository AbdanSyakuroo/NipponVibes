"use client";

import { useSyncExternalStore } from "react";
import { Pause, Play } from "lucide-react";
import { motion } from "@/scene/stage";

/** Menjeda semua gerak di dalam foto. Pilihannya diingat sampai kunjungan berikutnya. */
export function PauseButton({ className = "" }: { className?: string }) {
  const paused = useSyncExternalStore(motion.subscribe, motion.isPaused, () => false);
  const Icon = paused ? Play : Pause;
  return (
    <button type="button" onClick={motion.toggle} aria-label={paused ? "Jalankan gerak di foto" : "Jeda gerak di foto"} className={`pause ${className}`}>
      <Icon aria-hidden className="size-4 fill-current" />
    </button>
  );
}
