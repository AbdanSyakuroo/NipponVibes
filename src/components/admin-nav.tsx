"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Mail, Package, Ticket } from "lucide-react";

const items = [
  { href: "/admin", label: "Ringkasan", icon: LayoutDashboard },
  { href: "/admin/pesanan", label: "Pesanan", icon: Ticket },
  { href: "/admin/paket", label: "Paket", icon: Package },
  { href: "/admin/pesan", label: "Pesan masuk", icon: Mail },
];

export function AdminNav({ unread }: { unread: number }) {
  const path = usePathname();
  return (
    <nav aria-label="Admin" className="lg:sticky lg:top-[calc(var(--bar)+2.5rem)] lg:h-fit">
      <ul className="grid grid-cols-4 gap-1.5 lg:grid-cols-1">
        {items.map(({ href, label, icon: Icon }) => (
          <li key={href}>
            <Link href={href} aria-current={path === href ? "page" : undefined} className="relative flex min-h-12 items-center gap-3 rounded-xl px-4 font-bold transition-colors max-lg:h-full max-lg:flex-col max-lg:gap-1 max-lg:px-1 max-lg:py-2.5 max-lg:text-center max-lg:text-sm max-lg:leading-tight hover:bg-white aria-[current]:bg-ink aria-[current]:text-white">
              <Icon aria-hidden className="size-5" />{label}
              {href === "/admin/pesan" && unread > 0 && <span className="ml-auto grid h-6 min-w-6 max-lg:absolute max-lg:top-1 max-lg:right-3 max-lg:h-5 max-lg:min-w-5 max-lg:text-xs place-items-center rounded-full bg-red px-1.5 text-sm text-white"><span className="sr-only">Belum dibaca: </span>{unread}</span>}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
