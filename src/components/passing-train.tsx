"use client";

import Link from "next/link";
import { useRef, type FocusEvent } from "react";
import { getDestination, type DestinationSlug } from "@/content/destinations";
import { gsap, useGSAP } from "@/motion/gsap";
import { glideTo } from "@/motion/glide";
import type { PhotoId } from "@/scene/places";
import { Photo } from "./photo";

/** Satu gerbong untuk satu kota, berurutan seperti jalurnya. at: bagian foto yang harus terlihat, kalau bukan tengahnya. */
const cars: { city: DestinationSlug; sights: { id: PhotoId; name: string; at?: string }[] }[] = [
  { city: "urayasu", sights: [{ id: "urayasu-disneysea", name: "Tokyo DisneySea" }, { id: "urayasu-kapal", name: "Tepi Teluk Tokyo" }] },
  { city: "tokyo", sights: [{ id: "tokyo-sensoji", name: "Kuil Senso-ji" }, { id: "tokyo-skytree", name: "Tokyo Skytree" }] },
  { city: "shibuya", sights: [{ id: "shibuya-meiji", name: "Kuil Meiji" }, { id: "shibuya-takeshita", name: "Takeshita Street" }] },
  { city: "kyoto", sights: [{ id: "kyoto-kinkakuji", name: "Kinkaku-ji" }, { id: "kyoto-senja", name: "Gion saat senja" }] },
  { city: "nara", sights: [{ id: "nara-todaiji", name: "Kuil Todai-ji" }, { id: "nara-patung", name: "Penjaga Todai-ji", at: "100% 40%" }] },
  { city: "osaka", sights: [{ id: "osaka-kastil", name: "Kastil Osaka", at: "100% 40%" }, { id: "osaka-shinsekai", name: "Shinsekai" }] },
];

/** Kapan peronnya tertahan di layar sampai semua gerbong lewat. Syaratnya sama dengan yang di station.css. */
const HELD = "(min-width: 64rem) and (min-height: 35rem) and (pointer: fine) and (prefers-reduced-motion: no-preference) and (scripting: enabled)";

/**
 * Kereta di peron: satu gerbong untuk satu kota, dan tiap jendelanya satu tempat wisata.
 * Dengan tetikus, kereta masuk dari kanan dan melaju mengikuti gulir. Di layar sentuh ia masuk sekali, berhenti, lalu digeser dengan jari.
 */
export function PassingTrain() {
  const stage = useRef<HTMLElement>(null);
  const train = useRef<HTMLUListElement>(null);
  /** Titik gulir yang membawa satu jendela ke tengah layar. */
  const reach = useRef<(link: Element) => number>(null);

  useGSAP(() => {
    const el = train.current!, wide = () => document.documentElement.clientWidth;
    gsap.matchMedia().add({ held: HELD, still: "(prefers-reduced-motion: reduce)", any: "all" }, ({ conditions }) => {
      if (conditions!.still) return;
      if (!conditions!.held) {
        if (el.getBoundingClientRect().top < innerHeight * 0.92) return;
        const view = el.parentElement!;
        view.style.scrollSnapType = "none";
        gsap.from(el, {
          x: () => wide() + el.querySelector<HTMLElement>(".nose")!.offsetWidth, duration: 3.2, ease: "power3.out", clearProps: "transform",
          scrollTrigger: { trigger: el, start: "top 78%", once: true }, onComplete: () => { view.style.scrollSnapType = ""; },
        });
        return () => { view.style.scrollSnapType = ""; };
      }

      // Lajunya tetap: gerbong pertama sampai di GATE tepat saat peronnya mulai tertahan, dan yang terakhir berhenti saat dilepas.
      const GATE = 0.55, lead = () => innerHeight * 0.8;
      const far = () => Math.min(0, wide() - el.scrollWidth);
      const from = () => { const gate = wide() * GATE; return gate + (lead() * (gate - far())) / (stage.current!.offsetHeight - innerHeight); };
      const along = { trigger: stage.current, start: () => `top ${lead()}px`, end: "bottom bottom", scrub: 0.4, invalidateOnRefresh: true };
      const ride = gsap.fromTo(el, { x: from }, { x: far, ease: "none", scrollTrigger: along });
      gsap.fromTo(el.querySelectorAll("[data-far]"), { xPercent: -7 }, { xPercent: 7, ease: "none", scrollTrigger: along });
      reach.current = (link) => {
        const { x, width } = link.getBoundingClientRect(), { start, end } = ride.scrollTrigger!;
        const at = gsap.utils.clamp(far(), 0, (wide() - width) / 2 - (x - el.getBoundingClientRect().x));
        return gsap.utils.mapRange(from(), far(), start, end, at);
      };
      return () => { reach.current = null; };
    });
  }, { scope: train });

  const follow = (e: FocusEvent<HTMLElement>) => {
    if (reach.current && e.target.matches(":focus-visible")) glideTo(reach.current(e.target));
  };

  return (
    <section ref={stage} className="passing">
      <div className="passing-hold">
        <div className="wrap passing-head">
          <h2 data-lines className="title-section">Yang menunggu di sepanjang jalur</h2>
          <p>Satu gerbong untuk satu kota. Pilih jendelanya untuk membaca kota itu.</p>
        </div>
        <div className="passing-view">
          <ul ref={train} onFocus={follow} className="passing-train">
            {cars.map(({ city, sights }, i) => {
              const { name, kanji } = getDestination(city)!;
              return (
                <li key={city} className="car">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {i === 0 && <span aria-hidden className="nose"><img src="/images/moncong.webp" alt="" width={1720} height={1000} loading="lazy" decoding="async" /><span>NipponVibes</span></span>}
                  <span className="car-door"><span className="sign car-sign"><b>{name}</b><span lang="ja">{kanji}</span></span><span aria-hidden className="door" /></span>
                  <ul className="flex">
                    {sights.map((s) => (
                      <li key={s.id}>
                        <Link href={`/destinasi/${city}`} className="car-window">
                          <span className="pane"><span data-far className="absolute inset-y-0 -inset-x-[8%]"><Photo id={s.id} alt="" style={{ objectPosition: s.at }} sizes="(min-width: 64rem) max(20rem, calc(84vh - 13rem)), 20rem" /></span></span>
                          <span className="car-name">{s.name}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </li>
              );
            })}
          </ul>
        </div>
        <div aria-hidden className="platform" />
      </div>
    </section>
  );
}
