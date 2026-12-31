import type { ReactNode } from "react";
import { ExternalLink, Plus } from "lucide-react";
import { PageTransition } from "@/components/motion/page-transition";
import { CopyButton } from "@/components/copy-button";
import { Hours, OpenSign } from "@/components/open-sign";
import { Postcard } from "@/components/postcard";
import { PauseButton } from "@/components/scene/pause-button";
import { Scene } from "@/components/scene/scene";
import { photoIn } from "@/content/alts";
import { getCity, namesOf } from "@/content/cities";
import { parsePlan, stopsOf, styles } from "@/content/planner";
import { site } from "@/content/site";
import { Link } from "@/i18n/client";
import { getLocale } from "@/i18n/server";
import type { Locale } from "@/i18n/locale";
import { readParams } from "@/i18n/routes";
import { getUser } from "@/lib/auth";
import { listPackages } from "@/lib/packages";
import { groupDiscount, MAX_GUESTS, MIN_LEAD_DAYS } from "@/lib/pricing";
import { JsonLd, pageMeta } from "@/lib/seo";
import "@/app/styles/contact.css";

export const generateMetadata = () => pageMeta("/kontak", { id: "Kontak", en: "Contact" }, {
  id: "Tanya soal paket, rombongan, atau rute khusus ke Jepang. Tulis pesannya di sini, atau hubungi NipponVibes lewat telepon dan Instagram.",
  en: "Ask about packages, group travel or a custom route in Japan. Write your message here, or reach NipponVibes by phone and Instagram.",
});

const percent = (guests: number) => `${groupDiscount(guests) * 100}%`;

/** Angkanya diambil dari aturan pemesanan yang sebenarnya. */
const answersIn = ({ t }: Locale): ({ ask: string } & ({ answer: string; plain?: never } | { answer: ReactNode; plain: string }))[] => [
  {
    ask: t("Apa saja yang sudah termasuk di harga paket?", "What is included in the package price?"),
    answer: t("Tiket pesawat pulang pergi dari Jakarta, hotel bintang 3 dengan sarapan, kereta, pemandu berbahasa Indonesia, dan tiket masuk sesuai rencana perjalanan. Yang belum termasuk: visa Jepang, makan siang dan malam, serta pengeluaran pribadi.",
      "Return flights from Jakarta, a 3-star hotel with breakfast, trains, an Indonesian-speaking guide, and entrance tickets as listed in the itinerary. Not included: a Japanese visa, lunches and dinners, and personal expenses."),
  },
  { ask: t("Paling lambat pesan kapan?", "How late can I book?"), answer: t(`${MIN_LEAD_DAYS} hari sebelum berangkat, dan paling jauh satu tahun ke depan.`, `Up to ${MIN_LEAD_DAYS} days before departure, and as far as one year ahead.`) },
  {
    ask: t("Apakah harus langsung bayar?", "Do I have to pay right away?"),
    answer: t("Tidak. Kursi ditahan 24 jam sejak Anda memesan. Kalau lewat dari itu belum dibayar, kursinya dilepas.", "No. We hold your seats for 24 hours from the moment you book. If they are not paid by then, they are released."),
  },
  {
    ask: t("Ada potongan untuk rombongan?", "Is there a group discount?"),
    answer: t(`Ada, dan langsung terhitung saat memesan: ${percent(5)} untuk 5–7 orang, ${percent(8)} untuk 8–${MAX_GUESTS} orang. Lebih dari ${MAX_GUESTS} orang, pilih topik "Rombongan besar" di kartu pos.`,
      `Yes, and it is applied as you book: ${percent(5)} for 5–7 people, ${percent(8)} for 8–${MAX_GUESTS} people. For more than ${MAX_GUESTS} people, choose the “Large group” topic on the postcard.`),
  },
  {
    ask: t("Bagaimana kalau mau batal atau ganti tanggal?", "What if I want to cancel or change the date?"),
    answer: <>{t("Selama belum dibayar, pesanan bisa dibatalkan sendiri di", "Until you pay, you can cancel the booking yourself under")} <Link href="/akun" className="link">{t("Perjalanan saya", "My trips")}</Link>. {t("Kalau sudah dibayar, kirim kode pesanannya lewat kartu pos.", "Once it is paid, send us the booking code on the postcard.")}</>,
    plain: t("Selama belum dibayar, pesanan bisa dibatalkan sendiri di Perjalanan saya. Kalau sudah dibayar, kirim kode pesanannya lewat kartu pos.", "Until you pay, you can cancel the booking yourself under My trips. Once it is paid, send us the booking code on the postcard."),
  },
  {
    ask: t("Apakah perlu visa?", "Do I need a visa?"),
    answer: t("Perlu. Pemegang paspor elektronik bisa mendaftar bebas visa ke Kedutaan Besar Jepang. Untuk paspor biasa, pilih tambahan pengurusan visa saat memesan, biaya kedutaannya sudah termasuk.",
      "With an Indonesian passport, yes. Holders of an electronic passport can register for visa-free entry at the Embassy of Japan. For an ordinary passport, add our visa service when you book; the embassy fee is included. With any other passport, check the rules with the Japanese embassy first."),
  },
  {
    ask: t("Bisa menyusun rute sendiri?", "Can I plan my own route?"),
    answer: <>{t("Bisa.", "Yes.")} <Link href="/rencana" className="link">{t("Susun rutenya di peta", "Plan it on the map")}</Link>, {t("lalu tekan “Minta penawaran”. Rutenya langsung tertulis di kartu pos.", "then press “Ask for a quote”. Your route will already be written on the postcard.")}</>,
    plain: t("Bisa. Susun rutenya di peta, lalu tekan Minta penawaran. Rutenya langsung tertulis di kartu pos.", "Yes. Plan it on the map, then press Ask for a quote. Your route will already be written on the postcard."),
  },
];

export default async function Contact({ searchParams }: PageProps<"/[lang]/kontak">) {
  const say = await getLocale(), { lang, t, many, rupiah } = say, answers = answersIn(say);
  const [query, user, packages] = await Promise.all([searchParams, getUser(), listPackages(lang)]);
  const params = readParams(query, lang);
  const plan = parsePlan(params.rute, params.gaya);
  const stops = stopsOf(plan);
  const offer = stops.length
    ? {
        subject: `${t("Penawaran rute", "Quote for the route")} ${namesOf(stops.map((s) => s.city.slug))}`,
        body: [
          `${t("Halo, saya ingin penawaran untuk rute ini", "Hello, I would like a quote for this route")}:\n`,
          ...stops.map((s) => `- ${s.city.name}, ${many(s.days, "hari", "day")}`),
          `\n${t("Gaya perjalanan", "Travel style")}: ${styles.find((s) => s.id === plan.style)!.name[lang]}`,
          `${t("Jumlah orang", "Number of people")}: `,
          `${t("Perkiraan tanggal berangkat", "Approximate departure date")}: `,
        ].join("\n"),
      }
    : undefined;
  const trips = packages.map((p) => ({ slug: p.slug, name: p.name, price: `${rupiah(p.price)} ${t("per orang", "per person")}`, photo: p.cover.id, city: getCity(p.cities[0]!)!.name }));
  return (
    <PageTransition>
      <JsonLd data={{ "@type": "FAQPage", mainEntity: answers.map((a) => ({ "@type": "Question", name: a.ask, acceptedAnswer: { "@type": "Answer", text: a.plain ?? a.answer } })) }} />
      <Scene hero photos={[photoIn("kereta", lang)]} quality={55} className="contact">
        <div aria-hidden className="contact-shade" />
        <div className="contact-lead">
          <h1 className="title-page">{t("Mau tanya apa?", "Ask us anything")}</h1>
          <p className="mt-2 max-w-[34ch] lg:mt-4 lg:text-lg">{t("Tulis di kartu pos ini, balasannya kami kirim ke email Anda.", "Write it on this postcard and we will reply by email.")}</p>
          <OpenSign />
        </div>
        <Postcard name={user?.name} email={user?.email} offer={offer} trip={trips.find((t) => t.slug === params.paket)?.slug} trips={trips} />
        <PauseButton className="corner z-3" />
      </Scene>
      <div className="wrap part grid gap-x-20 gap-y-10 lg:gap-y-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
        <section>
          <h2 data-lines className="title-section mb-4 lg:mb-8">{t("Atau langsung hubungi", "Or reach us directly")}</h2>
          <dl className="ways">
            <div><dt>{t("Telepon", "Phone")}</dt><dd><a href={`tel:${site.phone.replaceAll(" ", "")}`} className="go">{site.phone}</a></dd><dd className="way-act"><CopyButton text={site.phone} label={t("Salin nomor telepon", "Copy phone number")} /></dd></div>
            <div><dt>Instagram</dt><dd><a href={site.instagram.url} className="go">@{site.instagram.handle}</a></dd><dd className="way-act"><a href={site.instagram.url} aria-label={t("Buka Instagram", "Open Instagram")} className="btn btn-plain btn-small"><ExternalLink aria-hidden className="size-4" />{t("Buka", "Open")}</a></dd></div>
            <div><dt>{t("Alamat", "Address")}</dt><dd className="text-base! lg:text-lg!">{site.address}</dd><dd className="way-act"><a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(site.address)}`} rel="noreferrer" className="btn btn-plain btn-small"><ExternalLink aria-hidden className="size-4" />{t("Peta", "Map")}</a></dd></div>
            <div><dt>{t("Jam layanan (WIB)", "Opening hours (Jakarta time)")}</dt><dd className="col-span-2! mt-1"><Hours /></dd></div>
          </dl>
        </section>
        <section>
          <h2 data-lines className="title-section mb-4 lg:mb-8">{t("Mungkin sudah terjawab", "Common questions")}</h2>
          <div className="answers">
            {answers.map((a, i) => <details key={a.ask} name="jawaban" open={i === 0}><summary>{a.ask}<Plus aria-hidden /></summary><div>{a.answer}</div></details>)}
          </div>
        </section>
      </div>
    </PageTransition>
  );
}
