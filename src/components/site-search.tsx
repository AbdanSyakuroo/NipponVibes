"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import { useLocale } from "@/i18n/client";
import type { Lang } from "@/i18n/routes";
import type { SearchIndex } from "./search-dialog";

const load = () => import("./search-dialog").then((m) => m.SearchDialog);
const SearchDialog = dynamic(load, { ssr: false });

const index: Partial<Record<Lang, Promise<SearchIndex>>> = {};
const fetchIndex = (lang: Lang) => (index[lang] ??= fetch(`/api/cari${lang === "en" ? "?lang=en" : ""}`).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json() as Promise<SearchIndex>; }).catch((e: unknown) => { delete index[lang]; throw e; }));

/** Tombol cari di header. Isinya baru diunduh saat tombolnya didekati atau ditekan. Pintasan: garis miring atau Ctrl+K. */
export function SiteSearch() {
  const { lang, t } = useLocale();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const keys = (e: KeyboardEvent) => {
      const typing = (e.target as Element | null)?.closest?.("input, textarea, [contenteditable], dialog");
      if (!((e.key === "/" && !typing) || (e.key.toLowerCase() === "k" && (e.ctrlKey || e.metaKey)))) return;
      e.preventDefault();
      setOpen(true);
    };
    addEventListener("keydown", keys);
    return () => removeEventListener("keydown", keys);
  }, []);
  const ready = () => { void load(); fetchIndex(lang).catch(() => {}); };
  return (
    <>
      <button type="button" aria-label={t("Cari di NipponVibes", "Search NipponVibes")} aria-keyshortcuts="/ Control+K" onPointerEnter={ready} onFocus={ready} onClick={() => setOpen(true)} className="header-button">
        <Search aria-hidden className="size-5" /><span className="hidden xl:inline">{t("Cari", "Search")}</span>
      </button>
      {open && <SearchDialog fetchIndex={fetchIndex} onClose={() => setOpen(false)} />}
    </>
  );
}
