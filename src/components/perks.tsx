import { BedDouble, Coffee, FerrisWheel, Languages, Plane, Stamp, Ticket, TrainFront, Utensils, Wallet, type LucideIcon } from "lucide-react";
import "@/app/styles/trip.css";
import { getLocale } from "@/i18n/server";

const icons: [RegExp, LucideIcon][] = [
  [/pesawat|flight/i, Plane], [/hotel/i, BedDouble], [/kereta|shinkansen|train/i, TrainFront], [/pemandu|guide/i, Languages], [/teh|\btea\b/i, Coffee],
  [/universal|disney/i, FerrisWheel], [/visa/i, Stamp], [/makan|lunch/i, Utensils], [/pribadi|personal/i, Wallet],
];
const iconOf = (text: string) => icons.find(([words]) => words.test(text))?.[1] ?? Ticket;

const Items = ({ items }: { items: string[] }) => items.map((text) => { const Icon = iconOf(text); return <li key={text}><Icon aria-hidden />{text}</li>; });

/** Isi paket sebagai satu tiket: badannya yang sudah dibayar, potongan di ujungnya yang masih ditanggung sendiri. */
export async function Perks({ includes, excludes }: { includes: string[]; excludes: string[] }) {
  const { t } = await getLocale();
  return (
    <div className="perks">
      <section className="perks-in">
        <span aria-hidden className="ticket-weave" />
        <h2 className="title-item">{t("Sudah termasuk", "Included")}</h2>
        <ul><Items items={includes} /></ul>
      </section>
      <section className="perks-out">
        <h2 className="title-item">{t("Belum termasuk", "Not included")}</h2>
        <ul><Items items={excludes} /></ul>
      </section>
    </div>
  );
}
