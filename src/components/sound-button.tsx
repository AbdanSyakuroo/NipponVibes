"use client";

import { useSyncExternalStore } from "react";
import { useLocale } from "@/i18n/client";
import { sound } from "@/sound/sound";

/**
 * Menyalakan dan mematikan suara situs. Ada di header supaya selalu terjangkau, dan di pembuka beranda sebagai ajakan (invite)
 * di samping tombol naik kereta.
 */
export function SoundButton({ invite = false }: { invite?: boolean }) {
  const { t } = useLocale();
  const on = useSyncExternalStore(sound.subscribe, sound.isOn, () => false);
  const label = on ? t("Matikan suara", "Turn sound off") : t("Nyalakan suara", "Turn sound on");
  return (
    <button type="button" onClick={sound.toggle} aria-label={label} title={invite ? undefined : label} data-on={on || undefined} className={invite ? "sound-button" : "header-button sound-button"}>
      <svg viewBox="0 0 24 24" aria-hidden className="size-5.5 xl:size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z" />
        <path pathLength={1} d="M16 9a5 5 0 0 1 0 6" className="sound-wave" />
        <path pathLength={1} d="M19.364 5.636a9 9 0 0 1 0 12.728" className="sound-wave" />
        <path d="m22 9-6 6m0-6 6 6" className="sound-off" />
      </svg>
      {invite ? <span><span className="max-xl:hidden">{label}</span><span className="xl:hidden">{t("Suara", "Sound")}</span></span> : <span className="hidden xl:inline">{t("Suara", "Sound")}</span>}
    </button>
  );
}
