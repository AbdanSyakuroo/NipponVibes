"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { useLocale } from "@/i18n/client";
import { slideAway, slideIn } from "./slide";
import { usePull } from "./use-pull";
import "@/app/styles/options.css";

/** Laci yang naik dari bawah layar HP. Ditutup dengan tombol silang, Esc, tombol kembali, menekan bagian gelapnya, atau menariknya ke bawah. */
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const { t } = useLocale();
  const id = useId(), box = useRef<HTMLDialogElement>(null), pull = usePull(box, onClose);
  useEffect(() => {
    const dialog = box.current!, page = document.documentElement.style;
    if (!open) return;
    slideIn(dialog, () => dialog.showModal());
    page.overflow = "hidden";
    return () => { page.overflow = ""; slideAway(dialog, () => dialog.close()); };
  }, [open]);
  return (
    <dialog ref={box} aria-labelledby={id} data-lenis-prevent onCancel={(e) => { e.preventDefault(); onClose(); }} onClose={onClose} onClick={(e) => e.target === e.currentTarget && onClose()} className="drawer">
      <div {...pull} className="drawer-head">
        <h2 id={id}>{title}</h2>
        <button type="button" aria-label={t("Tutup", "Close")} onClick={onClose} className="drawer-close"><X aria-hidden className="size-5" /></button>
      </div>
      {children}
    </dialog>
  );
}
