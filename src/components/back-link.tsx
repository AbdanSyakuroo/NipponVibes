"use client";

import { useEffect, type MouseEvent } from "react";
import { ChevronLeft } from "lucide-react";
import { Link, useLocale, usePath } from "@/i18n/client";
import type { Locale } from "@/i18n/locale";
import { canonicalPath } from "@/i18n/routes";

/** Halaman yang berada tepat di atas halaman ini. */
function parentOf(path: string, { t }: Locale) {
  const [, section, item, code] = path.split("/");
  if (section === "destinasi" && item) return { href: "/destinasi", label: t("daftar kota", "all cities") };
  if (section === "paket" && item) return { href: "/paket", label: t("daftar paket", "all packages") };
  if (section === "pesan" && item) return { href: `/paket/${item}`, label: t("detail paket", "package details") };
  if (section === "rencana" && item) return { href: "/rencana", label: t("susun rute", "your route") };
  if (section === "akun" && code) return { href: "/akun", label: t("perjalanan saya", "my trips") };
  return null;
}

let here = "", before = "", popped = "";

/** Tombol kembali di samping nama web, hanya di HP. Kalau pengunjung memang datang dari halaman itu, saringan dan posisi gulirnya ikut kembali. */
export function BackLink() {
  const say = useLocale(), path = usePath(), parent = parentOf(path, say);
  useEffect(() => {
    const note = () => { popped = canonicalPath(location.pathname); };
    addEventListener("popstate", note);
    return () => removeEventListener("popstate", note);
  }, []);
  // Sesudah tombol kembali milik browser, halaman tadi ada di depan, bukan di belakang. Mundur lagi bisa keluar dari web ini.
  useEffect(() => {
    if (here === path) return;
    before = popped === path ? "" : here;
    here = path;
    if (popped === path) popped = "";
  }, [path]);
  if (!parent) return null;
  const back = (e: MouseEvent) => {
    if (before !== parent.href || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    history.back();
  };
  return <Link href={parent.href} onClick={back} aria-label={`${say.t("Kembali ke", "Back to")} ${parent.label}`} className="back-link -ml-3 grid size-11 place-items-center md:hidden"><ChevronLeft aria-hidden /></Link>;
}
