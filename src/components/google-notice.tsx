import { CircleAlert, Link2 } from "lucide-react";
import { getLocale } from "@/i18n/server";
import type { Pair } from "@/i18n/locale";

const texts: Record<string, Pair> = {
  batal: { id: "Masuk dengan Google dibatalkan. Anda bisa mencobanya lagi atau memakai email.", en: "Signing in with Google was cancelled. You can try again or use your email." },
  lewat: { id: "Waktu masuk dengan Google sudah habis. Tekan tombol Google sekali lagi.", en: "The time to sign in with Google ran out. Press the Google button once more." },
  "belum-diatur": { id: "Masuk dengan Google belum tersedia. Pakai email dulu.", en: "Signing in with Google is not available yet. Please use your email." },
  demo: { id: "Demo sudah dibuka beberapa kali dari jaringan ini. Coba lagi dalam 15 menit.", en: "The demo has been opened several times from this network. Try again in 15 minutes." },
  google: { id: "Google tidak bisa memastikan akun Anda. Coba lagi, atau masuk dengan email.", en: "Google could not confirm your account. Try again, or sign in with your email." },
};

/** Kabar setelah kembali dari Google atau gagal membuka demo, menurut ?gagal= di alamatnya. */
export async function GoogleNotice({ problem }: { problem: unknown }) {
  const { lang, t } = await getLocale();
  if (problem === "hubungkan") {
    return (
      <p role="status" className="flex gap-3 rounded-xl bg-ticket px-4 py-3 text-sm">
        <Link2 aria-hidden className="mt-0.5 size-5 shrink-0 text-ticket-deep" />
        <span>{t("Email Google itu sudah punya akun dengan kata sandi. Masuk sekali dengan kata sandinya, setelah itu tombol Google bisa dipakai.", "That Google email already has an account with a password. Sign in once with the password, and the Google button will work from then on.")}</span>
      </p>
    );
  }
  const text = typeof problem === "string" && Object.hasOwn(texts, problem) ? texts[problem]![lang] : null;
  return text && <p role="alert" className="flex gap-3 rounded-xl bg-red/8 px-4 py-3 text-sm font-bold text-red-deep"><CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0" /><span>{text}</span></p>;
}
