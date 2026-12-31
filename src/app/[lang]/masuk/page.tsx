import { redirect } from "next/navigation";
import { AuthFrame } from "@/components/auth-frame";
import { PageTransition } from "@/components/motion/page-transition";
import { AuthForm } from "@/components/auth-form";
import { GoogleNotice } from "@/components/google-notice";
import { getLocale } from "@/i18n/server";
import { readParams } from "@/i18n/routes";
import { getUser, landing, safeNext } from "@/lib/auth";
import { showGoogle } from "@/lib/google";
import { pageMeta } from "@/lib/seo";

export const generateMetadata = () => pageMeta("/masuk", { id: "Masuk", en: "Sign in" }, {
  id: "Masuk ke akun NipponVibes untuk melihat tiket, membayar pesanan, dan membuka paket yang disimpan.",
  en: "Sign in to your NipponVibes account to see your tickets, pay for bookings and open the packages you saved.",
}, "beranda");

export default async function Page({ searchParams }: PageProps<"/[lang]/masuk">) {
  const { lang } = await getLocale(), { next: wanted, gagal } = readParams(await searchParams, lang);
  const next = safeNext(wanted, lang);
  const user = await getUser();
  if (user) redirect(await landing(user.id, next, lang));
  return (
    <PageTransition>
    <AuthFrame>
      <AuthForm mode="masuk" next={next} google={showGoogle()} notice={<GoogleNotice problem={gagal} />} />
    </AuthFrame>
    </PageTransition>
  );
}
