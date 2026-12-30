"use client";

import { useRef, useState } from "react";
import { ScrollTrigger, useGSAP } from "@/motion/gsap";
import { Photo } from "./photo";
import { TicketFace } from "./ticket-face";

const steps = [
  { title: "Pilih paket dan tanggal", text: "Harga langsung terhitung sesuai jumlah tamu dan tambahan yang Anda pilih.", status: "Dipilih" },
  { title: "Bayar dalam 24 jam", text: "Kursi Anda ditahan selama itu. Lewat dari batas waktu, kursi dilepas lagi.", status: "Kursi ditahan" },
  { title: "Simpan tiketnya", text: "Tiket muncul di halaman Perjalanan saya dan bisa dicetak atau disimpan sebagai PDF.", status: "Lunas" },
];

/** Cara memesan dalam tiga langkah. Tiketnya tergeletak di meja kursi dekat jendela, dan terisi mengikuti gulir atau langkah yang ditekan. */
export function HowToBook({ depart, back }: { depart: string; back: string }) {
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
      <div className="wrap part grid grid-cols-[minmax(0,1fr)] items-center gap-12 lg:grid-cols-[1fr_1.3fr] lg:gap-20">
        <div>
          <h2 data-lines className="title-section">Tiga langkah sampai tiket di tangan</h2>
          <ol className="mt-8 grid gap-1">
            {steps.map((s, i) => (
              <li key={s.title}>
                <button type="button" aria-pressed={i === step} onClick={() => pick(i)} className="step">
                  <span aria-hidden className="step-number">{i + 1}</span>
                  <span><b className="block text-lg">{s.title}</b><span className="mt-0.5 block max-w-[48ch] text-slate">{s.text}</span></span>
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
              label="Contoh tiket"
              title="Jalur Kansai"
              cities={["kyoto", "nara", "osaka"]}
              punched={step === 2}
              cells={[
                { label: "Berangkat", value: depart },
                { label: "Pulang", value: back },
                { label: "Tamu", value: "2 orang" },
                { label: "Status", value: steps[step]!.status },
              ]}
            />
            <span aria-hidden className="glint" />
          </div>
        </div>
      </div>
    </section>
  );
}
