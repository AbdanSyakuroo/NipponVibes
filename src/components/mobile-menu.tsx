"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Menu, X } from "lucide-react";

export function MobileMenu({ links, logout }: { links: { href: string; label: string }[]; logout: ReactNode }) {
  const path = usePathname();
  const [openOn, setOpenOn] = useState<string | null>(null);
  // Terbuka hanya di halaman tempat menu dibuka, jadi otomatis tertutup setelah pindah halaman.
  const open = openOn === path;

  useEffect(() => {
    if (!open) return;
    const close = (e: KeyboardEvent) => e.key === "Escape" && setOpenOn(null);
    addEventListener("keydown", close);
    document.documentElement.style.overflow = "hidden";
    return () => {
      removeEventListener("keydown", close);
      document.documentElement.style.overflow = "";
    };
  }, [open]);

  return (
    <div className="grid items-center lg:hidden">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="menu-hp"
        aria-label={open ? "Tutup menu" : "Buka menu"}
        onClick={() => setOpenOn(open ? null : path)}
        className="-mr-2 grid size-12 place-items-center"
      >
        {open ? <X aria-hidden /> : <Menu aria-hidden />}
      </button>
      {open && (
        <div id="menu-hp" className="menu-sheet on-night absolute inset-x-0 top-full flex h-[calc(100dvh-var(--bar))] flex-col overflow-y-auto bg-night px-5 pt-4 pb-8 text-white sm:px-8">
          <nav aria-label="Utama">
            {links.map((l, i) => (
              <Link key={l.href} href={l.href} onClick={() => setOpenOn(null)} aria-current={path === l.href ? "page" : undefined} style={{ animationDelay: `${60 + i * 35}ms` }} className="menu-item">
                {l.label}
              </Link>
            ))}
          </nav>
          <div className="mt-auto pt-8">{logout}</div>
        </div>
      )}
    </div>
  );
}
