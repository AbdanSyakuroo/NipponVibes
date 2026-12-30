"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { MessageCircleQuestion, Send } from "lucide-react";
import { sendMessage } from "@/actions/contact";
import { site } from "@/content/site";
import type { PhotoId } from "@/scene/places";
import { FormMessage, Submit } from "./form-parts";
import { Photo } from "./photo";
import { Select, type Option } from "./select";

const topics: (Option & { photo: PhotoId; stamp: string; ask: string })[] = [
  { value: "Soal paket", label: "Soal paket", note: "Isi, harga, atau tanggalnya", photo: "kyoto-fushimi", stamp: "Kyoto", ask: "Paket mana yang Anda lihat, dan apa yang ingin ditanyakan?" },
  { value: "Rombongan besar", label: "Rombongan besar", note: "Lebih dari 10 orang", photo: "shibuya-crossing", stamp: "Shibuya", ask: "Berapa orang, kapan berangkat, dan mau ke kota mana saja?" },
  { value: "Rute khusus", label: "Rute khusus", note: "Di luar paket yang ada", photo: "fuji-danau", stamp: "Fuji", ask: "Kota mana saja, berapa hari, dan kira-kira kapan?" },
  { value: "Pesanan saya", label: "Pesanan saya", note: "Ubah tanggal atau batalkan", photo: "tokyo-menara", stamp: "Tokyo", ask: "Tulis kode pesanannya (diawali NV), lalu apa yang ingin diubah." },
  { value: "Hal lain", label: "Hal lain", note: "Apa pun selain di atas", photo: "nara-momiji", stamp: "Nara", ask: "Tulis pertanyaan Anda." },
];

type Trip = { slug: string; name: string; price: string; photo: PhotoId; city: string };
type Props = { name?: string; email?: string; offer?: { subject: string; body: string }; trip?: string; trips: Trip[] };

export function Postcard(props: Props) {
  const [round, setRound] = useState(0);
  // Kartu baru setelah yang lama terkirim. Nama dan email tetap dari akun.
  return <Card key={round} {...props} again={round > 0} offer={round ? undefined : props.offer} trip={round ? undefined : props.trip} onAgain={() => setRound(round + 1)} />;
}

function Card({ name = "", email = "", offer, trip = "", trips, again, onAgain }: Props & { again: boolean; onAgain: () => void }) {
  const [state, action] = useActionState(sendMessage, {});
  const top = useRef<HTMLFormElement>(null), side = useRef<HTMLDivElement>(null), done = useRef<HTMLHeadingElement>(null);
  // Tombol yang tadi ditekan sudah hilang, jadi fokus dan layarnya dibawa ke kartu yang baru dicap, atau ke kartu kosong berikutnya.
  useEffect(() => {
    const [target, view] = state.ok ? [done.current, side.current] : again ? [top.current, top.current] : [];
    target?.focus({ preventScroll: true });
    const r = view?.getBoundingClientRect();
    if (r && (r.top < 80 || (state.ok && r.bottom > innerHeight))) view!.scrollIntoView({ block: state.ok ? "center" : "start" });
  }, [state.ok, again]);
  const [topic, setTopic] = useState(offer ? "Rute khusus" : "Soal paket"), [slug, setSlug] = useState(trip);
  const [text, setText] = useState({ name, email, body: offer?.body ?? "" });
  const about = topics.find((t) => t.value === topic)!, chosen = topic === "Soal paket" ? trips.find((t) => t.slug === slug) : undefined;
  const subject = offer && topic === "Rute khusus" ? offer.subject : chosen ? `Soal paket: ${chosen.name}` : topic;
  const errors = state.errors ?? {};
  const bind = (key: keyof typeof text) => ({ id: key, name: key, value: text[key], "aria-invalid": !!errors[key], "aria-describedby": errors[key] ? `${key}-error` : undefined, onChange: (e: { target: { value: string } }) => setText({ ...text, [key]: e.target.value }) });
  const wrong = (key: keyof typeof text) => errors[key] && <p id={`${key}-error`} className="mt-1 text-sm font-bold text-red">{errors[key]}</p>;

  const head = (
    <div className="postcard-head">
      <div>
        <p aria-hidden lang="ja" className="postcard-mark">郵便はがき</p>
        <p className="postcard-to"><span className="text-sm text-slate">Kepada</span><br /><b>{site.name}</b><br /><span className="text-sm">{site.address}</span></p>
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
          <div className="postcard-write"><p className="font-bold">{subject}</p><p tabIndex={0} aria-label="Isi kartu" className="ruled postcard-body max-h-[22rem]">{text.body}</p></div>
          <div ref={side} className="postcard-side">
            {head}
            <div className="mt-2">
              <h2 ref={done} tabIndex={-1} className="title-item outline-none">Pesan terkirim</h2>
              <p className="mt-2">Kami akan membalas ke <b className="wrap-anywhere">{text.email}</b> di jam layanan.</p>
            </div>
            <div><button type="button" onClick={onAgain} className="btn btn-plain">Tulis kartu lagi</button></div>
          </div>
        </div>
      </div>
    );
  }
  return (
    <form ref={top} tabIndex={-1} aria-label="Kartu pos untuk NipponVibes" action={action} noValidate className="postcard outline-none">
      <input type="hidden" name="subject" value={subject} />
      <div className="postcard-grid">
        <div className="postcard-write">
          <Select look="field" label="Topik" name="topik" options={topics} value={topic} onPick={setTopic} />
          {topic === "Soal paket" && (
            <Select
              look="field" label="Paket" name="paket" value={slug} onPick={setSlug}
              options={[{ value: "", label: "Belum tahu, minta saran", icon: <MessageCircleQuestion /> }, ...trips.map((t) => ({ value: t.slug, label: t.name, note: t.price, photo: t.photo }))]}
            />
          )}
          <div className="postcard-body">
            <label htmlFor="body" className="mb-1 block font-bold">Pesan</label>
            <textarea {...bind("body")} placeholder={about.ask} className="ruled" />
            {wrong("body")}
          </div>
        </div>
        <div className="postcard-side">
          {head}
          <div><label htmlFor="name" className="block font-bold">Nama</label><input {...bind("name")} autoComplete="name" className="line-input" />{wrong("name")}</div>
          <div><label htmlFor="email" className="block font-bold">Email</label><input {...bind("email")} type="email" autoComplete="email" className="line-input" />{wrong("email")}</div>
          <FormMessage>{state.message ?? errors.subject}</FormMessage>
          <div className="mt-1"><Submit pending="Mengirim…" className="btn btn-main w-full"><Send aria-hidden className="size-5" />Kirim pesan</Submit></div>
        </div>
      </div>
    </form>
  );
}

/** Cap pos dengan tanggal hari kartunya dikirim. */
function Postmark() {
  const date = new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date()).replaceAll("/", ".");
  return (
    <svg viewBox="0 0 192 96" className="postmark" fill="none" stroke="currentColor" strokeWidth="2.2">
      {[24, 36, 48, 60, 72].map((y) => <path key={y} d={`M2 ${y}q12-7 24 0t24 0t24 0t24 0`} />)}
      <circle cx="144" cy="48" r="45" fill="none" /><circle cx="144" cy="48" r="30" />
      <path id="cap-pos" d="M144 48m-34.5 0a34.5 34.5 0 1 1 69 0a34.5 34.5 0 1 1-69 0" stroke="none" />
      <g fill="currentColor" stroke="none" className="font-display" fontWeight="600" textAnchor="middle"><text fontSize="10.5"><textPath href="#cap-pos" startOffset="25%">NipponVibes</textPath></text><text x="144" y="52" fontSize="11.5">{date}</text></g>
    </svg>
  );
}
