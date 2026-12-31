"use client";

import type { SyntheticEvent } from "react";
import { useLocale, usePath } from "@/i18n/client";
import { localPath, otherLang } from "@/i18n/routes";

/**
 * Pindah bahasa di halaman yang sama, lengkap dengan saringan dan bagian yang sedang dibuka. full: nama bahasanya ditulis utuh.
 * Pilihannya diingat setahun, dan menentukan bahasa beranda pada kunjungan berikutnya (lihat rewrites di i18n/routes.ts).
 */
export function LangSwitch({ className, full = false }: { className: string; full?: boolean }) {
  const { lang, t } = useLocale(), path = usePath(), other = otherLang(lang);
  // Saringan dan bagian yang terbuka hanya diketahui browser, jadi alamatnya dilengkapi begitu tautannya ditekan.
  const aim = (e: SyntheticEvent<HTMLAnchorElement>) => { e.currentTarget.href = localPath(location.pathname + location.search + location.hash, other); };
  const choose = (e: SyntheticEvent<HTMLAnchorElement>) => {
    aim(e);
    document.cookie = `lang=${other}; path=/; max-age=31536000; samesite=lax`;
  };
  const say = t("read in English", "baca dalam bahasa Indonesia");
  return (
    <a href={localPath(path, other)} hrefLang={other} lang={other} title={full ? undefined : t("Read in English", "Baca dalam bahasa Indonesia")} onPointerDown={aim} onClick={choose} onAuxClick={choose} className={className}>
      {full ? t("English", "Bahasa Indonesia") : <>{t("EN", "ID")}<span className="sr-only"> {say}</span></>}
    </a>
  );
}
