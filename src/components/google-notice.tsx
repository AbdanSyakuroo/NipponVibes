import { CircleAlert, Link2 } from "lucide-react";

const texts: Record<string, string> = {
  batal: "Masuk dengan Google dibatalkan. Anda bisa mencobanya lagi atau memakai email.",
  lewat: "Waktu masuk dengan Google sudah habis. Tekan tombol Google sekali lagi.",
  "belum-diatur": "Masuk dengan Google belum tersedia. Pakai email dulu.",
  google: "Google tidak bisa memastikan akun Anda. Coba lagi, atau masuk dengan email.",
};

/** Kabar setelah kembali dari Google, menurut ?gagal= di alamatnya. */
export function GoogleNotice({ problem }: { problem: unknown }) {
  if (problem === "hubungkan") {
    return (
      <p role="status" className="flex gap-3 rounded-xl bg-ticket px-4 py-3 text-sm">
        <Link2 aria-hidden className="mt-0.5 size-5 shrink-0 text-ticket-deep" />
        <span>Email Google itu sudah punya akun dengan kata sandi. Masuk sekali dengan kata sandinya, setelah itu tombol Google bisa dipakai.</span>
      </p>
    );
  }
  const text = typeof problem === "string" && Object.hasOwn(texts, problem) ? texts[problem] : null;
  return text && <p role="alert" className="flex gap-3 rounded-xl bg-red/8 px-4 py-3 text-sm font-bold text-red-deep"><CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0" /><span>{text}</span></p>;
}
