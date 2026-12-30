"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import type { SearchIndex } from "./search-dialog";

const load = () => import("./search-dialog").then((m) => m.SearchDialog);
const SearchDialog = dynamic(load, { ssr: false });

let index: Promise<SearchIndex> | undefined;
const fetchIndex = () => (index ??= fetch("/api/cari").then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json() as Promise<SearchIndex>; }).catch((e: unknown) => { index = undefined; throw e; }));

/** Tombol cari di header. Isinya baru diunduh saat tombolnya didekati atau ditekan. Pintasan: garis miring atau Ctrl+K. */
export function SiteSearch() {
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
  const ready = () => { void load(); fetchIndex().catch(() => {}); };
  return (
    <>
      <button type="button" aria-label="Cari di NipponVibes" aria-keyshortcuts="/ Control+K" onPointerEnter={ready} onFocus={ready} onClick={() => setOpen(true)} className="site-search-button">
        <Search aria-hidden className="size-5" /><span className="hidden xl:inline">Cari</span>
      </button>
      {open && <SearchDialog fetchIndex={fetchIndex} onClose={() => setOpen(false)} />}
    </>
  );
}
