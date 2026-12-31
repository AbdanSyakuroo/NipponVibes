import { getLocale } from "@/i18n/server";
import type { Pair } from "@/i18n/locale";
import type { Lang } from "@/i18n/routes";
import type { ShownStatus } from "@/lib/bookings";
import type { ShownQuote } from "@/lib/quotes";

type Look = [label: Pair, style: string];

const looks: Record<ShownStatus, Look> = {
  menunggu: [{ id: "Menunggu pembayaran", en: "Awaiting payment" }, "bg-lamp text-ink"],
  dibayar: [{ id: "Sudah dibayar", en: "Paid" }, "bg-ticket-deep text-white"],
  selesai: [{ id: "Selesai", en: "Completed" }, "bg-ticket text-ticket-deep"],
  dibatalkan: [{ id: "Dibatalkan", en: "Cancelled" }, "bg-rule text-slate"],
  kedaluwarsa: [{ id: "Batas bayar lewat", en: "Payment expired" }, "bg-rule text-slate"],
};

const quoteLooks: Record<ShownQuote, Look> = {
  menunggu: [{ id: "Menunggu harga", en: "Awaiting price" }, "bg-rule text-ink"],
  ditawarkan: [{ id: "Harga siap", en: "Price ready" }, "bg-lamp text-ink"],
  disetujui: [{ id: "Disetujui", en: "Accepted" }, "bg-ticket-deep text-white"],
  ditolak: [{ id: "Ditolak", en: "Declined" }, "bg-rule text-slate"],
  dibatalkan: [{ id: "Dibatalkan", en: "Cancelled" }, "bg-rule text-slate"],
  ditutup: [{ id: "Tidak bisa dilayani", en: "Not available" }, "bg-rule text-slate"],
  kedaluwarsa: [{ id: "Sudah lewat", en: "Expired" }, "bg-rule text-slate"],
};

export const statusName = (value: ShownStatus, lang: Lang) => looks[value][0][lang];

export const quoteStateName = (value: ShownQuote, lang: Lang) => quoteLooks[value][0][lang];

async function Tag({ look: [label, style] }: { look: Look }) {
  const { lang } = await getLocale();
  return <span className={`inline-block rounded-md px-2.5 py-1 text-sm font-bold whitespace-nowrap ${style}`}>{label[lang]}</span>;
}

export const Status = ({ value }: { value: ShownStatus }) => <Tag look={looks[value]} />;
export const QuoteState = ({ value }: { value: ShownQuote }) => <Tag look={quoteLooks[value]} />;
