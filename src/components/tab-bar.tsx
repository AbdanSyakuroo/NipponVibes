"use client";

import { useState, type CSSProperties } from "react";
import { CircleUserRound, House, MapPinned, Route, TicketsPlane } from "lucide-react";
import { Link, useLocale, usePath } from "@/i18n/client";

const tabs = [
  { href: "/", label: { id: "Beranda", en: "Home" }, Icon: House, under: [] },
  { href: "/destinasi", label: { id: "Destinasi", en: "Cities" }, Icon: MapPinned, under: ["/destinasi"] },
  { href: "/paket", label: { id: "Paket", en: "Packages" }, Icon: TicketsPlane, under: ["/paket"] },
  { href: "/rencana", label: { id: "Rute", en: "Route" }, Icon: Route, under: ["/rencana"] },
  { href: "/akun", label: { id: "Akun", en: "Account" }, Icon: CircleUserRound, under: ["/akun", "/masuk", "/daftar", "/admin"] },
];

/** Menu utama di HP, menempel di bawah layar supaya terjangkau jempol. Garisnya rel dengan lima perhentian, dan keretanya berhenti di halaman yang sedang dibuka. */
export function TabBar({ signedIn, mark }: { signedIn: boolean; /** Ada penawaran yang menunggu jawaban. */ mark?: string }) {
  const path = usePath(), { lang, t } = useLocale();
  // Keretanya berangkat begitu ditekan, tidak menunggu halamannya selesai dimuat.
  const [trip, setTrip] = useState<{ from: string; to: number } | null>(null);
  const here = tabs.findIndex((t) => t.href === path || t.under.some((u) => path === u || path.startsWith(`${u}/`)));
  if (trip && trip.from !== path) setTrip(null); // Sudah sampai. Kalau disimpan, tombol kembali akan menyalakan menu yang salah.
  const at = trip?.from === path ? trip.to : here;
  return (
    <nav aria-label={t("Menu bawah", "Bottom menu")} className="tab-bar no-print" style={{ "--at": at } as CSSProperties}>
      <ul>
        {tabs.map(({ href, label, Icon }, i) => (
          <li key={href}>
            <Link href={href === "/akun" && !signedIn ? "/masuk" : href} aria-current={i === here ? "page" : undefined} data-on={i === at || undefined} onClick={() => setTrip({ from: path, to: i })} className="tab">
              <Icon aria-hidden />{label[lang]}
              {mark && href === "/akun" && <span className="mark"><span className="sr-only">, {mark}</span></span>}
            </Link>
          </li>
        ))}
      </ul>
      {at >= 0 && <span aria-hidden className="tab-train" />}
    </nav>
  );
}
