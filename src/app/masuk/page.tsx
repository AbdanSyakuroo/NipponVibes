import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthFrame } from "@/components/auth-frame";
import { PageTransition } from "@/components/motion/page-transition";
import { AuthForm } from "@/components/auth-form";
import { GoogleNotice } from "@/components/google-notice";
import { getUser, safeNext } from "@/lib/auth";
import { showGoogle } from "@/lib/google";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta("/masuk", "Masuk", "Masuk ke akun NipponVibes untuk melihat tiket, membayar pesanan, dan membuka paket yang disimpan.");

export default async function Page({ searchParams }: PageProps<"/masuk">) {
  const { next: wanted, gagal } = await searchParams;
  const next = safeNext(wanted);
  if (await getUser()) redirect(next);
  return (
    <PageTransition>
    <AuthFrame>
      <AuthForm mode="masuk" next={next} google={showGoogle()} notice={<GoogleNotice problem={gagal} />} />
    </AuthFrame>
    </PageTransition>
  );
}
