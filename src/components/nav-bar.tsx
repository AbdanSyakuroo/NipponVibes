"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLayoutEffect, useRef, useState } from "react";

export type NavItem = { href: string; label: string; exact?: boolean };

/** Deretan tautan dengan satu garis merah yang meluncur ke halaman aktif. */
export function NavBar({ items, label, className = "" }: { items: NavItem[]; label: string; className?: string }) {
  const path = usePathname();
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
        <Link key={item.href} href={item.href} aria-current={item.href === active ? "page" : undefined} className="flex min-h-11 items-center px-4 font-bold whitespace-nowrap transition-opacity hover:opacity-70">
          {item.label}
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
