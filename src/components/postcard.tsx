"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { MessageCircleQuestion, Send } from "lucide-react";
import { sendMessage } from "@/actions/contact";
import { site } from "@/content/site";
import { useLocale } from "@/i18n/client";
import type { Locale } from "@/i18n/locale";
import { stampDate } from "@/lib/format";
import type { PhotoId } from "@/scene/places";
import { sound } from "@/sound/sound";
import { FormMessage, Submit } from "./form-parts";
import { Photo } from "./photo";
import { Select, type Option } from "./select";
import "@/app/styles/ruled.css";

/** Topik pertanyaan. stamp: nama di perangkonya. ask: contoh isi yang kami butuhkan. */
const topicsIn = ({ t }: Locale): (Option & { photo: PhotoId; stamp: string; ask: string })[] => [
  { value: "paket", label: t("Soal paket", "About a package"), note: t("Isi, harga, atau tanggalnya", "What is included, prices or dates"), photo: "kyoto-fushimi", stamp: "Kyoto", ask: t("Paket mana yang Anda lihat, dan apa yang ingin ditanyakan?", "Which package are you looking at, and what would you like to know?") },
  { value: "rombongan", label: t("Rombongan besar", "Large group"), note: t("Lebih dari 10 orang", "More than 10 people"), photo: "shibuya-crossing", stamp: "Shibuya", ask: t("Berapa orang, kapan berangkat, dan mau ke kota mana saja?", "How many people, when are you leaving, and which cities would you like to visit?") },
  { value: "rute", label: t("Rute khusus", "Custom route"), note: t("Di luar paket yang ada", "Beyond our packages"), photo: "fuji-danau", stamp: "Fuji", ask: t("Kota mana saja, berapa hari, dan kira-kira kapan?", "Which cities, how many days, and roughly when?") },
  { value: "pesanan", label: t("Pesanan saya", "My booking"), note: t("Ubah tanggal atau batalkan", "Change the date or cancel"), photo: "tokyo-menara", stamp: "Tokyo", ask: t("Tulis kode pesanannya (diawali NV), lalu apa yang ingin diubah.", "Write the booking code (it starts with NV), then what you would like to change.") },
  { value: "lain", label: t("Hal lain", "Something else"), note: t("Apa pun selain di atas", "Anything not listed above"), photo: "nara-momiji", stamp: "Nara", ask: t("Tulis pertanyaan Anda.", "Write your question.") },
];

type Trip = { slug: string; name: string; price: string; photo: PhotoId; city: string };
type Props = { name?: string; email?: string; offer?: { subject: string; body: string }; trip?: string; trips: Trip[] };

export function Postcard(props: Props) {
  const [round, setRound] = useState(0);
  // Kartu baru setelah yang lama terkirim. Nama dan email tetap dari akun.
  return <Card key={round} {...props} again={round > 0} offer={round ? undefined : props.offer} trip={round ? undefined : props.trip} onAgain={() => setRound(round + 1)} />;
}

function Card({ name = "", email = "", offer, trip = "", trips, again, onAgain }: Props & { again: boolean; onAgain: () => void }) {
  const say = useLocale(), { lang, t } = say, topics = topicsIn(say);
  const [state, action] = useActionState(sendMessage.bind(null, lang), {});
  const top = useRef<HTMLFormElement>(null), side = useRef<HTMLDivElement>(null), done = useRef<HTMLHeadingElement>(null);
  // Tombol yang tadi ditekan sudah hilang, jadi fokus dan layarnya dibawa ke kartu yang baru dicap, atau ke kartu kosong berikutnya.
  useEffect(() => {
    if (state.ok) sound.stamp(0.46); // Saat cap posnya menyentuh kartu, lihat .postmark di contact.css.
    const [target, view] = state.ok ? [done.current, side.current] : again ? [top.current, top.current] : [];
    target?.focus({ preventScroll: true });
    const r = view?.getBoundingClientRect();
    if (r && (r.top < 80 || (state.ok && r.bottom > innerHeight))) view!.scrollIntoView({ block: state.ok ? "center" : "start" });
  }, [state.ok, again]);
  const [topic, setTopic] = useState(offer ? "rute" : "paket"), [slug, setSlug] = useState(trip);
  const [text, setText] = useState({ name, email, body: offer?.body ?? "" });
  const about = topics.find((t) => t.value === topic)!, chosen = topic === "paket" ? trips.find((t) => t.slug === slug) : undefined;
  const subject = offer && topic === "rute" ? offer.subject : chosen ? `${about.label}: ${chosen.name}` : about.label;
  const errors = state.errors ?? {};
  const bind = (key: keyof typeof text) => ({ id: key, name: key, value: text[key], "aria-invalid": !!errors[key], "aria-describedby": errors[key] ? `${key}-error` : undefined, onChange: (e: { target: { value: string } }) => setText({ ...text, [key]: e.target.value }) });
  const wrong = (key: keyof typeof text) => errors[key] && <p id={`${key}-error`} className="mt-1 text-sm font-bold text-red">{errors[key]}</p>;

  const head = (
    <div className="postcard-head">
      <div>
        <p aria-hidden lang="ja" className="postcard-mark">郵便はがき</p>
        <p className="postcard-to"><span className="text-sm text-slate">{t("Kepada", "To")}</span><br /><b>{site.name}</b><br /><span className="text-sm">{site.address}</span></p>
      </div>
      <div aria-hidden className="postage">
        <span className="postage-paper"><span className="postage-photo"><Photo key={chosen?.photo ?? about.photo} id={chosen?.photo ?? about.photo} alt="" sizes="160px" /></span><span className="postage-name">{chosen?.city ?? about.stamp}</span></span>
        {state.ok && <Postmark />}
      </div>
    </div>
  );

  if (state.ok) {
    return (
      <div className="postcard" data-sent>
        <div className="postcard-grid">
          <div className="postcard-write"><p className="font-bold">{subject}</p><p tabIndex={0} aria-label={t("Isi kartu", "Card text")} className="ruled postcard-body max-h-[22rem]">{text.body}</p></div>
          <div ref={side} className="postcard-side">
            {head}
            <div className="mt-2">
              <h2 ref={done} tabIndex={-1} className="title-item outline-none">{t("Pesan terkirim", "Message sent")}</h2>
              <p className="mt-2">{t("Kami akan membalas ke", "We will reply to")} <b className="wrap-anywhere">{text.email}</b> {t("di jam layanan.", "during opening hours.")}</p>
            </div>
            <div><button type="button" onClick={onAgain} className="btn btn-plain">{t("Tulis kartu lagi", "Write another card")}</button></div>
          </div>
        </div>
      </div>
    );
  }
  return (
    <form ref={top} tabIndex={-1} aria-label={t("Kartu pos untuk NipponVibes", "Postcard to NipponVibes")} action={action} noValidate className="postcard outline-none">
      <input type="hidden" name="subject" value={subject} />
      <div className="postcard-grid">
        <div className="postcard-write">
          <Select look="field" label={t("Topik", "Topic")} name="topik" options={topics} value={topic} onPick={setTopic} />
          {topic === "paket" && (
            <Select
              look="field" label={t("Paket", "Package")} name="paket" value={slug} onPick={setSlug}
              options={[{ value: "", label: t("Belum tahu, minta saran", "Not sure yet, suggest one"), icon: <MessageCircleQuestion /> }, ...trips.map((t) => ({ value: t.slug, label: t.name, note: t.price, photo: t.photo }))]}
            />
          )}
          <div className="postcard-body">
            <label htmlFor="body" className="mb-1 block font-bold">{t("Pesan", "Message")}</label>
            <textarea {...bind("body")} placeholder={about.ask} className="ruled" />
            {wrong("body")}
          </div>
        </div>
        <div className="postcard-side">
          {head}
          <div><label htmlFor="name" className="block font-bold">{t("Nama", "Name")}</label><input {...bind("name")} autoComplete="name" className="line-input" />{wrong("name")}</div>
          <div><label htmlFor="email" className="block font-bold">Email</label><input {...bind("email")} type="email" autoComplete="email" className="line-input" />{wrong("email")}</div>
          <FormMessage>{state.message ?? errors.subject}</FormMessage>
          <div className="mt-1"><Submit pending={t("Mengirim…", "Sending…")} className="btn btn-main w-full"><Send aria-hidden className="size-5" />{t("Kirim pesan", "Send message")}</Submit></div>
        </div>
      </div>
    </form>
  );
}

/** Cap pos dengan tanggal hari kartunya dikirim. */
function Postmark() {
  return (
    <svg viewBox="0 0 192 96" className="postmark" fill="none" stroke="currentColor" strokeWidth="2.2">
      {[24, 36, 48, 60, 72].map((y) => <path key={y} d={`M2 ${y}q12-7 24 0t24 0t24 0t24 0`} />)}
      <circle cx="144" cy="48" r="45" fill="none" /><circle cx="144" cy="48" r="30" />
      <path id="cap-pos" d="M144 48m-34.5 0a34.5 34.5 0 1 1 69 0a34.5 34.5 0 1 1-69 0" stroke="none" />
      <g fill="currentColor" stroke="none" className="font-display" fontWeight="600" textAnchor="middle"><text fontSize="10.5"><textPath href="#cap-pos" startOffset="25%">NipponVibes</textPath></text><text x="144" y="52" fontSize="11.5">{stampDate(Date.now(), "Asia/Jakarta")}</text></g>
    </svg>
  );
}
