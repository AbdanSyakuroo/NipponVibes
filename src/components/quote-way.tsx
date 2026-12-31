import { Check, TrainFront } from "lucide-react";
import type { Locale } from "@/i18n/locale";
import "@/app/styles/quote.css";

/** Empat perhentian dari rute sampai tiket. at: perhentian yang sedang dituju. */
export function QuoteWay({ at, say: { t } }: { at: number; say: Locale }) {
  const steps = [t("Kirim rutenya", "Send your route"), t("Kami beri harga", "We set a price"), t("Anda setujui", "You accept"), t("Bayar, tiket keluar", "Pay, get your ticket")];
  return (
    <ol aria-label={t("Langkah penawaran", "Quote steps")} className="quote-way">
      {steps.map((s, i) => (
        <li key={s} data-past={i < at || undefined} aria-current={i === at ? "step" : undefined}>
          <span aria-hidden>{i < at ? <Check strokeWidth={3.5} /> : i === at && <TrainFront />}</span>{s}
        </li>
      ))}
    </ol>
  );
}
