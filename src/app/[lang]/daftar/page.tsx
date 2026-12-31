import { redirect } from "next/navigation";
import { AuthFrame } from "@/components/auth-frame";
import { PageTransition } from "@/components/motion/page-transition";
import { AuthForm } from "@/components/auth-form";
import { getLocale } from "@/i18n/server";
import { getUser, safeNext } from "@/lib/auth";
import { showGoogle } from "@/lib/google";
import { pageMeta } from "@/lib/seo";

export const generateMetadata = () => pageMeta("/daftar", { id: "Buat akun", en: "Create account" }, {
  id: "Buat akun NipponVibes untuk memesan paket wisata Jepang, menyimpan paket, dan mengumpulkan stempel kota.",
  en: "Create a NipponVibes account to book Japan tour packages, save the ones you like and collect a stamp from each city.",
}, "beranda");

export default async function Page({ searchParams }: PageProps<"/[lang]/daftar">) {
  const next = safeNext((await searchParams).next, (await getLocale()).lang);
  if (await getUser()) redirect(next);
  return (
    <PageTransition>
    <AuthFrame>
      <AuthForm mode="daftar" next={next} google={showGoogle()} />
    </AuthFrame>
    </PageTransition>
  );
}
