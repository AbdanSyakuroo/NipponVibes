import { getLocale } from "@/i18n/server";
import type { Pair } from "@/i18n/locale";
import type { Lang } from "@/i18n/routes";
import type { ShownStatus } from "@/lib/bookings";

const looks: Record<ShownStatus, [label: Pair, style: string]> = {
  menunggu: [{ id: "Menunggu pembayaran", en: "Awaiting payment" }, "bg-lamp text-ink"],
  dibayar: [{ id: "Sudah dibayar", en: "Paid" }, "bg-ticket-deep text-white"],
  selesai: [{ id: "Selesai", en: "Completed" }, "bg-ticket text-ticket-deep"],
  dibatalkan: [{ id: "Dibatalkan", en: "Cancelled" }, "bg-rule text-slate"],
  kedaluwarsa: [{ id: "Batas bayar lewat", en: "Payment expired" }, "bg-rule text-slate"],
};

export const statusName = (value: ShownStatus, lang: Lang) => looks[value][0][lang];

export async function Status({ value }: { value: ShownStatus }) {
  const [label, style] = looks[value], { lang } = await getLocale();
  return <span className={`inline-block rounded-md px-2.5 py-1 text-sm font-bold whitespace-nowrap ${style}`}>{label[lang]}</span>;
}
