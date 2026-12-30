import Link from "next/link";
import { LogOut } from "lucide-react";
import { logout } from "@/actions/auth";
import { getUser } from "@/lib/auth";
import { HeaderShell } from "./header-shell";
import { Logo } from "./logo";
import { MobileMenu } from "./mobile-menu";
import { NavBar } from "./nav-bar";
import { SiteSearch } from "./site-search";

const links = [
  { href: "/destinasi", label: "Destinasi" },
  { href: "/paket", label: "Paket" },
  { href: "/rencana", label: "Susun rute" },
  { href: "/kontak", label: "Kontak" },
];

export async function Header() {
  const user = await getUser();
  const account = user
    ? [
        { href: "/akun", label: "Perjalanan saya" },
        ...(user.role === "admin" ? [{ href: "/admin", label: "Admin" }] : []),
      ]
    : [{ href: "/masuk", label: "Masuk" }];

  return (
    <HeaderShell>
      <a href="#isi" className="btn btn-main absolute top-2 left-4 -translate-y-24 focus:translate-y-0">Langsung ke isi</a>
      <div className="wrap flex h-(--bar) items-center justify-between gap-6">
        <Logo />
        <NavBar items={links} label="Utama" className="hidden h-full lg:flex" />
        <div className="flex h-full items-stretch gap-1 lg:gap-2">
        <SiteSearch />
        <div className="hidden h-full items-stretch gap-2 lg:flex">
          <NavBar items={account} label="Akun" />
          {user ? (
            <form action={logout} className="self-center">
              <button className="grid size-11 place-items-center rounded-xl transition-colors hover:bg-current/10" aria-label="Keluar" title="Keluar"><LogOut aria-hidden className="size-5" /></button>
            </form>
          ) : (
            <Link href="/daftar" className="btn btn-small btn-main self-center">Daftar</Link>
          )}
        </div>
        <MobileMenu
          links={[...links, ...account, ...(user ? [] : [{ href: "/daftar", label: "Daftar" }])]}
          logout={user ? <form action={logout}><button className="btn btn-light w-full">Keluar</button></form> : null}
        />
        </div>
      </div>
    </HeaderShell>
  );
}
