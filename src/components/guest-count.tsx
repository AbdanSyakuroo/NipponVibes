"use client";

import { Minus, Plus } from "lucide-react";
import { useLocale } from "@/i18n/client";
import { MAX_GUESTS } from "@/lib/pricing";

export function GuestCount({ value, onChange, error }: { value: number; onChange: (n: number) => void; error?: string }) {
  const { t } = useLocale();
  return (
    <div className="min-w-0">
      <label htmlFor="guests" className="mb-1.5 block font-bold">{t("Jumlah tamu", "Number of guests")}</label>
      <div className="flex gap-2">
        <button type="button" aria-label={t("Kurangi tamu", "Remove a guest")} disabled={value <= 1} onClick={() => onChange(value - 1)} className="btn btn-plain shrink-0 px-4"><Minus aria-hidden className="size-5" /></button>
        <input id="guests" name="guests" readOnly value={value} className="field text-center font-bold" />
        <button type="button" aria-label={t("Tambah tamu", "Add a guest")} disabled={value >= MAX_GUESTS} onClick={() => onChange(value + 1)} className="btn btn-plain shrink-0 px-4"><Plus aria-hidden className="size-5" /></button>
      </div>
      <p className="mt-1.5 text-sm text-slate">{t(`Lebih dari ${MAX_GUESTS} orang? Hubungi kami lewat halaman Kontak.`, `More than ${MAX_GUESTS} people? Write to us on the Contact page.`)}</p>
      {error && <p className="mt-1.5 text-sm font-bold text-red">{error}</p>}
    </div>
  );
}
