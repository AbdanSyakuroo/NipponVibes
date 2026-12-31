import type { Metadata } from "next";
import { Lost } from "@/components/lost";
import { PageTransition } from "@/components/motion/page-transition";
import { photoIn } from "@/content/alts";
import { Link } from "@/i18n/client";
import { getLocale } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getLocale();
  return { title: t("Halaman tidak ditemukan", "Page not found") };
}

export default async function NotFound() {
  const { lang, t } = await getLocale();
  return (
    <PageTransition>
      <Lost photo={photoIn("kyoto-fushimi", lang)} title={t("Lorong ini tidak ada ujungnya", "This tunnel has no end")} text={t("Halamannya tidak ditemukan. Alamatnya mungkin salah ketik, atau paketnya sudah tidak dijual.", "We could not find this page. The address may be mistyped, or the package is no longer on sale.")}>
        <Link href="/" className="btn btn-main">{t("Ke beranda", "Back to home")}</Link>
        <Link href="/paket" className="btn btn-light">{t("Lihat paket", "See packages")}</Link>
      </Lost>
    </PageTransition>
  );
}
