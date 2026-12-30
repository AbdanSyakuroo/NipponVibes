"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { CSSProperties } from "react";

/** Peta jalur di kaki halaman. Di halaman kota, keretanya ada di perhentian itu. */
export function FootLine({ stops }: { stops: { slug: string; name: string; kanji: string; color: string }[] }) {
  const path = usePathname();
  return (
    <ol className="foot-line">
      {stops.map((d) => (
        <li key={d.slug} style={{ "--city": d.color } as CSSProperties}>
          <Link href={`/destinasi/${d.slug}`} aria-current={path === `/destinasi/${d.slug}` ? "page" : undefined} className="foot-stop"><b>{d.name}</b><span lang="ja">{d.kanji}</span></Link>
        </li>
      ))}
    </ol>
  );
}
