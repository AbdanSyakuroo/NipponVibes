"use client";

import { ArrowDown, ChevronLeft, ChevronRight } from "lucide-react";
import { useLocale } from "@/i18n/client";

type Props = { side: "kiri" | "kanan"; /** Tujuannya, tertulis di samping panah kalau layarnya cukup lebar. */ label?: string; /** Kota disebut "Ke Kyoto" oleh pembaca layar. */ city?: boolean; down?: boolean; onClick: () => void };

/** Tombol maju dan mundur di tepi pemandangan. Tanpa tujuan, tombolnya tidak tampil. */
export function Step({ side, label, city, down, onClick }: Props) {
  const { t } = useLocale();
  const Icon = down ? ArrowDown : side === "kiri" ? ChevronLeft : ChevronRight;
  return (
    <button type="button" data-side={side} disabled={!label} aria-label={city ? `${t("Ke", "To")} ${label}` : label} onClick={onClick} className="hop">
      <span>{label}</span><Icon aria-hidden />
    </button>
  );
}
