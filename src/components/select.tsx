"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { Check, ChevronDown } from "lucide-react";
import { useLocale } from "@/i18n/client";
import type { PhotoId } from "@/scene/places";
import { Photo } from "./photo";
import { usePopup } from "./use-popup";
import { usePull } from "./use-pull";
import "@/app/styles/options.css";

export type Option = {
  value: string;
  label: string;
  /** Nama Jepang, ditulis di samping labelnya. */
  kanji?: string;
  /** Keterangan pendek di bawah label. */
  note?: string;
  /** Keterangan di ujung kanan, misalnya harga. */
  side?: string;
  photo?: PhotoId;
  /** Pengganti foto. */
  icon?: ReactNode;
};

type Props = {
  label: string;
  /** Nama dan nilainya ditulis dengan kata Indonesianya, dan diterjemahkan saat masuk ke alamat. */
  name: string;
  options: Option[];
  value: string;
  onPick?: (value: string, form: HTMLFormElement | null) => void;
  /** choice: di dalam papan pencarian. field: isian berbingkai dengan nama di atasnya. */
  look?: "choice" | "field";
  className?: string;
};

/** Pilihan dengan foto dan keterangan. Fokusnya tetap di tombol, jadi panah, Enter, Esc, Home, End, dan mengetik huruf awal bekerja seperti dropdown biasa. Di HP daftarnya jadi laci dari bawah layar. */
export function Select({ label, name, options, value: given, onPick, look = "choice", className = "" }: Props) {
  const id = useId(), { field } = useLocale();
  const root = useRef<HTMLDivElement>(null), button = useRef<HTMLButtonElement>(null), list = useRef<HTMLUListElement>(null);
  const box = useRef<HTMLDivElement>(null), cover = useRef<HTMLDivElement>(null);
  const typed = useRef({ text: "", at: 0 });
  const [value, setValue] = useState(given), [seen, setSeen] = useState(given);
  // Mengikuti alamat, misalnya setelah tombol kembali.
  if (seen !== given) { setSeen(given); setValue(given); }
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState(0);
  const chosen = Math.max(0, options.findIndex((o) => o.value === value)), now = options[chosen]!;
  const close = () => setOpen(false);
  usePopup(root, box, open, { cover, close });
  const pull = usePull(box, close);

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { const t = e.target as Node; if (![root, box, cover].some((r) => r.current?.contains(t))) setOpen(false); };
    addEventListener("pointerdown", away);
    return () => removeEventListener("pointerdown", away);
  }, [open]);
  useEffect(() => { if (open) list.current?.children[at]?.scrollIntoView({ block: "nearest" }); }, [open, at]);

  const show = (i = chosen) => { setAt(i); setOpen(true); };
  const pick = (i: number) => {
    // Digambar seketika, supaya formulir yang langsung dikirim sudah memuat pilihan barunya.
    flushSync(() => { setValue(options[i]!.value); setOpen(false); });
    button.current?.focus();
    if (options[i]!.value !== value) onPick?.(options[i]!.value, button.current?.form ?? null);
  };
  const keys = (e: KeyboardEvent) => {
    const last = options.length - 1;
    if (e.key === "Escape" && open) { e.preventDefault(); e.stopPropagation(); return setOpen(false); }
    if (e.key === "Tab") return setOpen(false);
    if (e.key === "Enter" || (e.key === " " && !typed.current.text)) { e.preventDefault(); return open ? pick(at) : show(); }
    const to = { ArrowDown: open ? Math.min(last, at + 1) : chosen, ArrowUp: open ? Math.max(0, at - 1) : chosen, Home: 0, End: last }[e.key];
    if (to !== undefined) { e.preventDefault(); return show(to); }
    if (e.key.length !== 1 || e.ctrlKey || e.metaKey || e.altKey) return;
    const t = typed.current;
    t.text = e.timeStamp - t.at > 700 ? e.key : t.text + e.key;
    t.at = e.timeStamp;
    setTimeout(() => { if (performance.now() - t.at > 690) t.text = ""; }, 700);
    const hit = options.findIndex((o) => o.label.toLowerCase().startsWith(t.text.toLowerCase()));
    if (hit >= 0) show(hit);
  };

  return (
    <div ref={root} data-open={open || undefined} className={`select select-${look} ${className}`}>
      <input type="hidden" {...field(name, value)} />
      <span id={`${id}-l`} onClick={() => { button.current?.focus(); show(); }} className={look === "field" ? "mb-1.5 block font-bold" : "select-label"}>{label}</span>
      <button
        ref={button} type="button" role="combobox" aria-haspopup="listbox" aria-expanded={open} aria-controls={`${id}-d`} aria-labelledby={`${id}-l`}
        aria-activedescendant={open ? `${id}-${at}` : undefined}
        onClick={(e) => { e.currentTarget.focus(); if (open) setOpen(false); else show(); }} onKeyDown={keys} onBlur={() => setOpen(false)}
        className={look === "field" ? "field select-button" : "select-button"}
      >
        <span className="truncate">{now.label}</span><ChevronDown aria-hidden className="select-arrow" />
      </button>
      <div ref={cover} popover="manual" className="drawer-cover" onMouseDown={(e) => e.preventDefault()} onClick={close} />
      <div ref={box} popover="manual" data-lenis-prevent data-wide={options.some((o) => o.photo || o.note) ? 340 : 230} className="options" onMouseDown={(e) => e.preventDefault()}>
        <div aria-hidden {...pull} className="drawer-head"><b>{label}</b></div>
        <ul ref={list} id={`${id}-d`} role="listbox" aria-label={label}>
          {options.map((o, i) => (
            <li key={o.value} id={`${id}-${i}`} role="option" aria-selected={i === chosen} data-at={i === at || undefined} onPointerMove={() => i !== at && setAt(i)} onClick={() => pick(i)} className="option">
              <OptionFace {...o} />
              <Check aria-hidden className="option-check" />
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/** Isi satu baris pilihan: foto atau ikon, nama, lalu keterangannya. Foto baru dimuat saat daftarnya dibuka. */
export function OptionFace({ label, kanji, note, side, photo, icon }: Omit<Option, "value" | "label"> & { label: ReactNode }) {
  return (
    <>
      {photo ? <span className="option-photo"><Photo id={photo} alt="" sizes="96px" /></span> : icon && <span aria-hidden className="option-icon">{icon}</span>}
      <span className="option-text"><span className="option-name"><b>{label}</b>{kanji && <span lang="ja"> {kanji}</span>}</span>{note && <span className="option-note">{note}</span>}</span>
      {side && <span className="option-side">{side}</span>}
    </>
  );
}
