"use client";

import { useRef, useState } from "react";
import { useLocale } from "@/i18n/client";
import { ScrollTrigger, useGSAP } from "@/motion/gsap";
import { Photo } from "./photo";
import { TicketFace } from "./ticket-face";
import "@/app/styles/train.css";

const steps = [
  {
    title: { id: "Pilih paket dan tanggal", en: "Choose a package and date" },
    text: { id: "Harga langsung terhitung sesuai jumlah tamu dan tambahan yang Anda pilih.", en: "The price updates right away with the number of guests and extras you choose." },
    status: { id: "Dipilih", en: "Chosen" },
  },
  {
    title: { id: "Bayar dalam 24 jam", en: "Pay within 24 hours" },
    text: { id: "Kursi Anda ditahan selama itu. Lewat dari batas waktu, kursi dilepas lagi.", en: "We hold your seats until then. After that, they are released again." },
    status: { id: "Kursi ditahan", en: "Seats held" },
  },
  {
    title: { id: "Simpan tiketnya", en: "Keep your ticket" },
    text: { id: "Tiket muncul di halaman Perjalanan saya dan bisa dicetak atau disimpan sebagai PDF.", en: "Your ticket appears under My trips, ready to print or save as a PDF." },
    status: { id: "Lunas", en: "Paid" },
  },
];

/** Cara memesan dalam tiga langkah. Tiketnya tergeletak di meja kursi dekat jendela, dan terisi mengikuti gulir atau langkah yang ditekan. */
export function HowToBook({ depart, back }: { depart: string; back: string }) {
  const { lang, t, many } = useLocale();
  const root = useRef<HTMLElement>(null);
  const chosen = useRef(false);
  const [step, setStep] = useState(0);
  useGSAP(() => {
    ScrollTrigger.create({
      trigger: root.current, start: "top 45%", end: "bottom 75%",
      onUpdate: ({ progress }) => { if (!chosen.current) setStep(Math.min(2, Math.floor(progress * 3))); },
    });
  }, { scope: root });
  const pick = (i: number) => { chosen.current = true; setStep(i); };

  return (
    <section ref={root} className="bg-mist">
      <div className="wrap part grid grid-cols-[minmax(0,1fr)] items-center gap-6 md:grid-cols-[1fr_1.05fr] md:gap-9 lg:grid-cols-[1fr_1.3fr] lg:gap-20">
        <div>
          <h2 data-lines className="title-section">{t("Tiga langkah sampai tiket di tangan", "Three steps to a ticket in hand")}</h2>
          <ol className="mt-4 grid gap-0.5 lg:mt-8 lg:gap-1">
            {steps.map((s, i) => (
              <li key={i}>
                <button type="button" aria-pressed={i === step} onClick={() => pick(i)} className="step">
                  <span aria-hidden className="step-number">{i + 1}</span>
                  <span><b className="block text-lg">{s.title[lang]}</b><span className="mt-0.5 block max-w-[48ch] text-slate not-lg:text-sm">{s.text[lang]}</span></span>
                </button>
              </li>
            ))}
          </ol>
        </div>
        <div className="seat">
          <div aria-hidden className="pane seat-window"><span data-drift="4" className="absolute inset-0"><Photo id="fuji-danau" alt="" sizes="(min-width: 64rem) 50vw, 100vw" /></span></div>
          <span aria-hidden className="seat-table" />
          <div data-tilt="10" className="ticket-lift seat-ticket">
            <TicketFace
              label={t("Contoh tiket", "Sample ticket")}
              title={t("Jalur Kansai", "Kansai line")}
              cities={["kyoto", "nara", "osaka"]}
              punched={step === 2 ? t("Lunas", "Paid") : undefined} tight
              cells={[
                { label: t("Berangkat", "Departs"), value: depart },
                { label: t("Pulang", "Returns"), value: back },
                { label: t("Tamu", "Guests"), value: many(2, "orang", "person", "people") },
                { label: "Status", value: steps[step]!.status[lang] },
              ]}
            />
            <span aria-hidden className="glint" />
          </div>
        </div>
      </div>
    </section>
  );
}
