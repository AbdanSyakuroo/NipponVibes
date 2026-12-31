"use client";

import { LayoutDashboard, Mail, Package, Ticket } from "lucide-react";
import { Link, useLocale, usePath } from "@/i18n/client";

const items = [
  { href: "/admin", label: { id: "Ringkasan", en: "Overview" }, icon: LayoutDashboard },
  { href: "/admin/pesanan", label: { id: "Pesanan", en: "Bookings" }, icon: Ticket },
  { href: "/admin/paket", label: { id: "Paket", en: "Packages" }, icon: Package },
  { href: "/admin/pesan", label: { id: "Pesan masuk", en: "Messages" }, icon: Mail },
];

export function AdminNav({ unread }: { unread: number }) {
  const path = usePath(), { lang, t } = useLocale();
  return (
    <nav aria-label="Admin" className="lg:sticky lg:top-[calc(var(--bar)+2.5rem)] lg:h-fit">
      <ul className="grid grid-cols-[repeat(4,auto)] gap-1.5 max-xs:gap-1 lg:grid-cols-1">
        {items.map(({ href, label, icon: Icon }) => (
          <li key={href}>
            <Link href={href} aria-current={path === href ? "page" : undefined} className="relative flex min-h-12 items-center gap-3 rounded-xl px-4 font-bold transition-colors not-lg:h-full not-lg:flex-col not-lg:gap-1 not-lg:px-1 max-xs:px-0.5 not-lg:py-2.5 not-lg:text-center not-lg:text-sm not-lg:leading-tight hover:bg-white aria-[current]:bg-ink aria-[current]:text-white">
              <Icon aria-hidden className="size-5" />{label[lang]}
              {href === "/admin/pesan" && unread > 0 && <span className="ml-auto grid h-6 min-w-6 not-lg:absolute not-lg:top-1 not-lg:right-3 not-lg:h-5 not-lg:min-w-5 not-lg:text-xs place-items-center rounded-full bg-red px-1.5 text-sm text-white"><span className="sr-only">{t("Belum dibaca", "Unread")}: </span>{unread}</span>}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
