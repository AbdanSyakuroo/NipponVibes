"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { Link, usePath } from "@/i18n/client";

export type NavItem = { href: string; label: string; exact?: boolean; /** Nama yang lebih pendek untuk tablet. */ short?: string; className?: string; /** Ada yang perlu dilihat di halaman itu, disebut untuk pembaca layar. */ mark?: string };

/** Deretan tautan dengan satu garis merah yang meluncur ke halaman aktif. */
export function NavBar({ items, label, className = "" }: { items: NavItem[]; label: string; className?: string }) {
  const path = usePath();
  const root = useRef<HTMLElement>(null);
  const [bar, setBar] = useState<{ x: number; width: number } | null>(null);
  const active = items.find((i) => path === i.href || (!i.exact && path.startsWith(`${i.href}/`)))?.href;

  useLayoutEffect(() => {
    const measure = () => {
      const link = root.current?.querySelector<HTMLElement>("[aria-current]");
      setBar(link ? { x: link.offsetLeft, width: link.offsetWidth } : null);
    };
    measure();
    const watcher = new ResizeObserver(measure);
    watcher.observe(root.current!);
    return () => watcher.disconnect();
  }, [active]);

  return (
    <nav ref={root} aria-label={label} className={`relative flex items-stretch ${className}`}>
      {items.map((item) => (
        <Link key={item.href} href={item.href} aria-current={item.href === active ? "page" : undefined} className={`flex min-h-11 items-center px-2 font-bold whitespace-nowrap transition-opacity hover:opacity-70 min-[52rem]:px-3 xl:px-4 ${item.className ?? ""}`}>
          {item.short ? <><span className="lg:hidden">{item.short}</span><span className="not-lg:hidden">{item.label}</span></> : item.label}
          {item.mark && <span className="mark"><span className="sr-only">, {item.mark}</span></span>}
        </Link>
      ))}
      <span
        aria-hidden
        className="absolute bottom-0 left-0 h-1 w-px origin-left bg-(--bar-line,var(--color-red)) transition-[transform,opacity] duration-500 ease-out"
        style={{ transform: `translateX(${bar?.x ?? 0}px) scaleX(${bar?.width ?? 0})`, opacity: bar ? 1 : 0 }}
      />
    </nav>
  );
}
