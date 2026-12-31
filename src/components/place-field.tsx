"use client";

import { useId, useRef, useState, type KeyboardEvent } from "react";
import { flushSync } from "react-dom";
import { X } from "lucide-react";
import { useLocale } from "@/i18n/client";
import { hasAll, Marked, wordsOf } from "@/lib/match";
import type { PhotoId } from "@/scene/places";
import { OptionFace } from "./select";
import { usePopup } from "./use-popup";

export type Place = { name: string; city: string; photo: PhotoId; count: number };

/** Isian kata bebas dengan saran tempat. Saran hanya memuat tempat yang ada di paketnya, jadi memilihnya tidak pernah berakhir kosong. */
export function PlaceField({ value: given, places, className = "" }: { value: string; places: Place[]; className?: string }) {
  const { t, many } = useLocale();
  const id = useId(), root = useRef<HTMLDivElement>(null), field = useRef<HTMLInputElement>(null), list = useRef<HTMLUListElement>(null);
  const [value, setValue] = useState(given), [seen, setSeen] = useState(given);
  if (seen !== given) { setSeen(given); setValue(given); }
  const [open, setOpen] = useState(false), [at, setAt] = useState(-1);
  const words = wordsOf(value), hits = places.filter((p) => hasAll(`${p.name} ${p.city}`, words)).slice(0, 6), shown = open && hits.length > 0;
  usePopup(root, list, shown);

  const send = (text: string) => {
    flushSync(() => { setValue(text); setOpen(false); setAt(-1); });
    field.current?.form?.requestSubmit();
  };
  const keys = (e: KeyboardEvent) => {
    if (e.key === "Escape" && shown) { e.preventDefault(); return setOpen(false); }
    if (e.key === "Enter") { if (shown && at >= 0) { e.preventDefault(); send(hits[at]!.name); } else setOpen(false); return; }
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    if (!shown) { setOpen(true); return setAt(0); }
    setAt(at < 0 && step < 0 ? hits.length - 1 : (at + step + hits.length) % hits.length);
  };
  return (
    <div ref={root} data-open={shown || undefined} className={`select select-choice ${className}`}>
      <label htmlFor={`${id}-f`} className="select-label">{t("Kota atau tempat", "City or place")}</label>
      <input
        ref={field} id={`${id}-f`} name="q" type="text" inputMode="search" enterKeyHint="search" autoComplete="off" spellCheck={false} placeholder={t("Misalnya Gion", "For example Gion")} role="combobox" aria-autocomplete="list"
        aria-expanded={shown} aria-controls={`${id}-d`} aria-activedescendant={shown && at >= 0 ? `${id}-${at}` : undefined}
        value={value} onChange={(e) => { setValue(e.target.value); setOpen(true); setAt(-1); }} onClick={() => setOpen(true)} onBlur={() => setOpen(false)} onKeyDown={keys} className="select-input"
      />
      {value && <button type="button" aria-label={t("Hapus kata pencarian", "Clear search text")} onMouseDown={(e) => e.preventDefault()} onClick={() => { if (given) send(""); else setValue(""); field.current?.focus(); }} className="select-clear"><X aria-hidden className="size-4" /></button>}
      <ul ref={list} id={`${id}-d`} role="listbox" aria-label={t("Saran tempat", "Suggested places")} popover="manual" data-lenis-prevent data-wide={340} className="options" onMouseDown={(e) => e.preventDefault()}>
        {hits.map((p, i) => (
          <li key={p.name} id={`${id}-${i}`} role="option" aria-selected={i === at} data-at={i === at || undefined} onPointerMove={() => i !== at && setAt(i)} onClick={() => send(p.name)} className="option">
            <OptionFace label={<Marked text={p.name} words={words} />} note={p.city} side={many(p.count, "paket", "package")} photo={p.photo} />
          </li>
        ))}
      </ul>
    </div>
  );
}
