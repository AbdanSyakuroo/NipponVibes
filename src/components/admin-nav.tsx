"use client";

import { LayoutDashboard, Mail, Package, Route, Ticket } from "lucide-react";
import { Link, useLocale, usePath } from "@/i18n/client";

const items = [
  { href: "/admin", label: { id: "Ringkasan", en: "Overview" }, icon: LayoutDashboard },
  { href: "/admin/pesanan", label: { id: "Pesanan", en: "Bookings" }, icon: Ticket },
  { href: "/admin/penawaran", label: { id: "Penawaran", en: "Quotes" }, icon: Route },
  { href: "/admin/paket", label: { id: "Paket", en: "Packages" }, icon: Package },
  { href: "/admin/pesan", label: { id: "Pesan masuk", en: "Messages" }, icon: Mail },
];

export function AdminNav({ unread, asked }: { unread: number; asked: number }) {
  const path = usePath(), { lang, t } = useLocale();
  const marks: Record<string, [count: number, meaning: string]> = { "/admin/pesan": [unread, t("Belum dibaca", "Unread")], "/admin/penawaran": [asked, t("Menunggu harga", "Awaiting price")] };
  return (
    <nav aria-label="Admin" className="lg:sticky lg:top-[calc(var(--bar)+2.5rem)] lg:h-fit">
      <ul className="grid grid-cols-[repeat(5,auto)] gap-1.5 max-[22.4rem]:grid-cols-3 lg:grid-cols-1">
        {items.map(({ href, label, icon: Icon }) => (
          <li key={href}>
            <Link href={href} aria-current={path === href ? "page" : undefined} className="relative flex min-h-12 items-center gap-3 rounded-xl px-4 font-bold transition-colors not-lg:h-full not-lg:flex-col not-lg:gap-1 not-lg:px-1 max-xs:px-0.5 not-lg:py-2.5 not-lg:text-center not-lg:text-sm not-lg:leading-tight hover:bg-white aria-[current]:bg-ink aria-[current]:text-white">
              <Icon aria-hidden className="size-5" />{label[lang]}
              {marks[href] && marks[href][0] > 0 && <span className="ml-auto grid h-6 min-w-6 not-lg:absolute not-lg:top-1 not-lg:left-[calc(50%+0.45rem)] not-lg:h-5 not-lg:min-w-5 not-lg:text-xs place-items-center rounded-full bg-red px-1.5 text-sm text-white"><span className="sr-only">{marks[href][1]}: </span>{marks[href][0]}</span>}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
