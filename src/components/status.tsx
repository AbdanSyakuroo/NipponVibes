import type { ShownStatus } from "@/lib/bookings";

const looks: Record<ShownStatus, [label: string, style: string]> = {
  menunggu: ["Menunggu pembayaran", "bg-lamp text-ink"],
  dibayar: ["Sudah dibayar", "bg-ticket-deep text-white"],
  selesai: ["Selesai", "bg-ticket text-ticket-deep"],
  dibatalkan: ["Dibatalkan", "bg-mist text-slate"],
  kedaluwarsa: ["Batas bayar lewat", "bg-mist text-slate"],
};

export const statusName = (value: ShownStatus) => looks[value][0];

export function Status({ value }: { value: ShownStatus }) {
  const [label, style] = looks[value];
  return <span className={`inline-block rounded-md px-2.5 py-1 text-sm font-bold whitespace-nowrap ${style}`}>{label}</span>;
}
