import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthFrame } from "@/components/auth-frame";
import { PageTransition } from "@/components/motion/page-transition";
import { AuthForm } from "@/components/auth-form";
import { getUser, safeNext } from "@/lib/auth";
import { showGoogle } from "@/lib/google";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta("/daftar", "Buat akun", "Buat akun NipponVibes untuk memesan paket wisata Jepang, menyimpan paket, dan mengumpulkan stempel kota.");

export default async function Page({ searchParams }: PageProps<"/daftar">) {
  const next = safeNext((await searchParams).next);
  if (await getUser()) redirect(next);
  return (
    <PageTransition>
    <AuthFrame>
      <AuthForm mode="daftar" next={next} google={showGoogle()} />
    </AuthFrame>
    </PageTransition>
  );
}
