import { LogOut, MessageCircleQuestion } from "lucide-react";
import { logout } from "@/actions/auth";
import { Link } from "@/i18n/client";
import { getLocale } from "@/i18n/server";
import { getUser } from "@/lib/auth";
import { BackLink } from "./back-link";
import { DemoSwitch } from "./demo-switch";
import { HeaderShell } from "./header-shell";
import { LangSwitch } from "./lang-switch";
import { Logo } from "./logo";
import { NavBar } from "./nav-bar";
import { SiteSearch } from "./site-search";
import { SoundButton } from "./sound-button";
import { TabBar } from "./tab-bar";

/** Di HP menu utamanya ada di bawah layar (TabBar). Tablet memakai menu yang sama dengan komputer; keluar dan admin ada di halaman Akun. */
export async function Header() {
  const user = await getUser(), { lang, t } = await getLocale();
  const links = [
    { href: "/destinasi", label: t("Destinasi", "Cities") },
    { href: "/paket", label: t("Paket", "Packages") },
    { href: "/rencana", label: t("Susun rute", "Plan a route") },
    { href: "/kontak", label: t("Kontak", "Contact") },
  ];
  const mark = user?.offers ? t("harga penawaran sudah siap", "your quote is ready") : undefined;
  const account = user
    ? [
        { href: "/akun", label: t("Perjalanan saya", "My trips"), short: t("Akun", "Account"), mark },
        ...(user.role === "admin" ? [{ href: "/admin", label: "Admin", className: "not-lg:hidden" }] : []),
      ]
    : [{ href: "/masuk", label: t("Masuk", "Sign in") }];

  return (
    <>
      <HeaderShell>
        <a href="#isi" className="btn btn-main absolute top-2 left-4 -translate-y-24 focus:translate-y-0">{t("Langsung ke isi", "Skip to content")}</a>
        <div className="wrap flex h-(--bar) items-center justify-between gap-2 min-[52rem]:gap-4 xl:gap-6">
          <div className="flex items-center"><BackLink /><Logo /></div>
          <NavBar items={links} label={t("Utama", "Main")} className="hidden h-full md:flex" />
          <div className="header-tools flex h-full items-stretch gap-1 lg:gap-2">
            <SiteSearch />
            <SoundButton />
            <LangSwitch className="header-button" />
            <Link href="/kontak" aria-label={t("Tanya kami", "Ask us")} className="header-ask grid size-11 place-items-center self-center md:hidden"><MessageCircleQuestion aria-hidden className="size-5.5" /></Link>
            <div className="hidden h-full items-stretch gap-2 md:flex">
              <NavBar items={account} label={t("Akun", "Account")} />
              {user ? (
                <form action={logout.bind(null, lang)} className="self-center not-lg:hidden">
                  <button className="grid size-11 place-items-center rounded-xl transition-colors hover:bg-current/10" aria-label={t("Keluar", "Sign out")} title={t("Keluar", "Sign out")}><LogOut aria-hidden className="size-5" /></button>
                </form>
              ) : (
                <Link href="/daftar" className="btn btn-small btn-main self-center not-lg:hidden">{t("Daftar", "Sign up")}</Link>
              )}
            </div>
          </div>
        </div>
      </HeaderShell>
      <TabBar signedIn={!!user} mark={mark} />
      {user?.demo && <DemoSwitch role={user.role} />}
    </>
  );
}
