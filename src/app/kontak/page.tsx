import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { ExternalLink, Plus } from "lucide-react";
import { PageTransition } from "@/components/motion/page-transition";
import { CopyButton } from "@/components/copy-button";
import { Hours, OpenSign } from "@/components/open-sign";
import { Postcard } from "@/components/postcard";
import { PauseButton } from "@/components/scene/pause-button";
import { Scene } from "@/components/scene/scene";
import { getDestination } from "@/content/destinations";
import { parsePlan, stopsOf, styles } from "@/content/planner";
import { site } from "@/content/site";
import { getUser } from "@/lib/auth";
import { rupiah } from "@/lib/format";
import { listPackages } from "@/lib/packages";
import { groupDiscount, MAX_GUESTS, MIN_LEAD_DAYS } from "@/lib/pricing";
import { JsonLd, pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta("/kontak", "Kontak", "Tanya soal paket, rombongan, atau rute khusus ke Jepang. Tulis pesannya di sini, atau hubungi NipponVibes lewat telepon dan Instagram.");

const percent = (guests: number) => `${groupDiscount(guests) * 100}%`;

/** Angkanya diambil dari aturan pemesanan yang sebenarnya. */
const answers: ({ ask: string } & ({ answer: string; plain?: never } | { answer: ReactNode; plain: string }))[] = [
  { ask: "Apa saja yang sudah termasuk di harga paket?", answer: "Tiket pesawat pulang pergi dari Jakarta, hotel bintang 3 dengan sarapan, kereta, pemandu berbahasa Indonesia, dan tiket masuk sesuai rencana perjalanan. Yang belum termasuk: visa Jepang, makan siang dan malam, serta pengeluaran pribadi." },
  { ask: "Paling lambat pesan kapan?", answer: `${MIN_LEAD_DAYS} hari sebelum berangkat, dan paling jauh satu tahun ke depan.` },
  { ask: "Apakah harus langsung bayar?", answer: "Tidak. Kursi ditahan 24 jam sejak Anda memesan. Kalau lewat dari itu belum dibayar, kursinya dilepas." },
  { ask: "Ada potongan untuk rombongan?", answer: `Ada, dan langsung terhitung saat memesan: ${percent(5)} untuk 5–7 orang, ${percent(8)} untuk 8–${MAX_GUESTS} orang. Lebih dari ${MAX_GUESTS} orang, pilih topik "Rombongan besar" di kartu pos.` },
  { ask: "Bagaimana kalau mau batal atau ganti tanggal?", answer: <>Selama belum dibayar, pesanan bisa dibatalkan sendiri di <Link href="/akun" className="link">Perjalanan saya</Link>. Kalau sudah dibayar, kirim kode pesanannya lewat kartu pos.</>, plain: "Selama belum dibayar, pesanan bisa dibatalkan sendiri di Perjalanan saya. Kalau sudah dibayar, kirim kode pesanannya lewat kartu pos." },
  { ask: "Apakah perlu visa?", answer: "Perlu. Pemegang paspor elektronik bisa mendaftar bebas visa ke Kedutaan Besar Jepang. Untuk paspor biasa, pilih tambahan pengurusan visa saat memesan, biaya kedutaannya sudah termasuk." },
  { ask: "Bisa menyusun rute sendiri?", answer: <>Bisa. <Link href="/rencana" className="link">Susun rutenya di peta</Link>, lalu tekan &ldquo;Minta penawaran&rdquo;. Rutenya langsung tertulis di kartu pos.</>, plain: "Bisa. Susun rutenya di peta, lalu tekan Minta penawaran. Rutenya langsung tertulis di kartu pos." },
];

export default async function Contact({ searchParams }: PageProps<"/kontak">) {
  const [params, user, packages] = await Promise.all([searchParams, getUser(), listPackages()]);
  const plan = parsePlan(params.rute, params.gaya);
  const stops = stopsOf(plan);
  const offer = stops.length
    ? {
        subject: `Penawaran rute ${stops.map((s) => s.city.name).join(", ")}`,
        body: `Halo, saya ingin penawaran untuk rute ini:\n\n${stops.map((s) => `- ${s.city.name}, ${s.days} hari`).join("\n")}\n\nGaya perjalanan: ${styles.find((s) => s.id === plan.style)!.name}\nJumlah orang: \nPerkiraan tanggal berangkat: `,
      }
    : undefined;
  const trips = packages.map((p) => ({ slug: p.slug, name: p.name, price: `${rupiah(p.price)} per orang`, photo: p.cover.id, city: getDestination(p.cities[0]!)!.name }));
  return (
    <PageTransition>
      <JsonLd data={{ "@type": "FAQPage", mainEntity: answers.map((a) => ({ "@type": "Question", name: a.ask, acceptedAnswer: { "@type": "Answer", text: a.plain ?? a.answer } })) }} />
      <Scene hero photos={[{ id: "kereta", alt: "Penumpang duduk di gerbong kereta Jepang yang terang" }]} className="contact">
        <div aria-hidden className="contact-shade" />
        <div className="contact-lead">
          <h1 className="title-page">Mau tanya apa?</h1>
          <p className="mt-4 max-w-[34ch] text-lg">Tulis di kartu pos ini, balasannya kami kirim ke email Anda.</p>
          <OpenSign />
        </div>
        <Postcard name={user?.name} email={user?.email} offer={offer} trip={trips.find((t) => t.slug === params.paket)?.slug} trips={trips} />
        <PauseButton className="absolute! top-24 right-5 z-3 sm:right-8" />
      </Scene>
      <div className="wrap part grid gap-x-20 gap-y-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
        <section>
          <h2 data-lines className="title-section mb-8">Atau langsung hubungi</h2>
          <dl className="ways">
            <div><dt>Telepon</dt><dd><a href={`tel:${site.phone.replaceAll(" ", "")}`} className="go">{site.phone}</a></dd><dd className="way-act"><CopyButton text={site.phone} label="Salin nomor telepon" /></dd></div>
            <div><dt>Instagram</dt><dd><a href={site.instagram.url} className="go">@{site.instagram.handle}</a></dd><dd className="way-act"><a href={site.instagram.url} aria-label="Buka Instagram" className="btn btn-plain btn-small"><ExternalLink aria-hidden className="size-4" />Buka</a></dd></div>
            <div><dt>Alamat</dt><dd className="text-lg!">{site.address}</dd><dd className="way-act"><a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(site.address)}`} rel="noreferrer" className="btn btn-plain btn-small"><ExternalLink aria-hidden className="size-4" />Peta</a></dd></div>
            <div><dt>Jam layanan (WIB)</dt><dd className="col-span-2! mt-1"><Hours /></dd></div>
          </dl>
        </section>
        <section>
          <h2 data-lines className="title-section mb-8">Mungkin sudah terjawab</h2>
          <div className="answers">
            {answers.map((a, i) => <details key={a.ask} name="jawaban" open={i === 0}><summary>{a.ask}<Plus aria-hidden /></summary><div>{a.answer}</div></details>)}
          </div>
        </section>
      </div>
    </PageTransition>
  );
}
