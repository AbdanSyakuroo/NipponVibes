"use client";

import { useEffect, useRef, useState, type FocusEvent } from "react";
import { getCity, type DestinationSlug } from "@/content/cities";
import { Link, useLocale } from "@/i18n/client";
import type { Pair } from "@/i18n/locale";
import { gsap, useGSAP } from "@/motion/gsap";
import { glideTo } from "@/motion/glide";
import type { PhotoId } from "@/scene/places";
import { Photo } from "./photo";
import { Step } from "./step";
import { useArrows } from "./use-arrows";
import "@/app/styles/train.css";

/** Satu gerbong untuk satu kota, berurutan seperti jalurnya. at: bagian foto yang harus terlihat, kalau bukan tengahnya. */
const cars: { city: DestinationSlug; sights: { id: PhotoId; name: string | Pair; at?: string }[] }[] = [
  { city: "urayasu", sights: [{ id: "urayasu-disneysea", name: "Tokyo DisneySea" }, { id: "urayasu-kapal", name: { id: "Tepi Teluk Tokyo", en: "Tokyo Bay waterfront" } }] },
  { city: "tokyo", sights: [{ id: "tokyo-sensoji", name: { id: "Kuil Senso-ji", en: "Senso-ji Temple" } }, { id: "tokyo-skytree", name: "Tokyo Skytree" }] },
  { city: "shibuya", sights: [{ id: "shibuya-meiji", name: { id: "Kuil Meiji", en: "Meiji Shrine" } }, { id: "shibuya-takeshita", name: "Takeshita Street" }] },
  { city: "kyoto", sights: [{ id: "kyoto-kinkakuji", name: "Kinkaku-ji" }, { id: "kyoto-senja", name: { id: "Gion saat senja", en: "Gion at dusk" } }] },
  { city: "nara", sights: [{ id: "nara-todaiji", name: { id: "Kuil Todai-ji", en: "Todai-ji Temple" } }, { id: "nara-patung", name: { id: "Penjaga Todai-ji", en: "Todai-ji guardian" }, at: "100% 40%" }] },
  { city: "osaka", sights: [{ id: "osaka-kastil", name: { id: "Kastil Osaka", en: "Osaka Castle" }, at: "100% 40%" }, { id: "osaka-shinsekai", name: "Shinsekai" }] },
];

/** Kapan peronnya tertahan di layar sampai semua gerbong lewat. Syaratnya sama dengan yang di train.css. */
const LIVELY = "(min-height: 35rem) and (pointer: fine) and (prefers-reduced-motion: no-preference) and (scripting: enabled)";
const HELD = `(min-width: 64rem) and (orientation: landscape) and ${LIVELY}, (min-width: 80rem) and ${LIVELY}`;

/**
 * Kereta di peron: satu gerbong untuk satu kota, dan tiap jendelanya satu tempat wisata.
 * Dengan tetikus, kereta masuk dari kanan dan melaju mengikuti gulir. Di layar sentuh ia masuk sekali, berhenti, lalu digeser dengan jari.
 */
export function PassingTrain() {
  const { lang, t } = useLocale();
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

  /** Titik berhenti tiap gerbong dan letak sekarang: gulir halaman saat peronnya tertahan, geser ke samping kalau tidak. */
  const track = () => {
    const el = train.current!, view = el.parentElement!, all = [...el.children] as HTMLElement[], held = reach.current;
    if (held) return { at: all.map(held), now: scrollY, go: glideTo };
    const most = view.scrollWidth - view.clientWidth, gap = parseFloat(getComputedStyle(view).scrollPaddingInlineStart) || 0;
    return {
      at: all.map((car) => Math.min(most, Math.max(0, car.offsetLeft - gap))), now: view.scrollLeft,
      go: (left: number) => view.scrollTo({ left, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" }),
    };
  };
  /** Gerbong berikutnya dan sebelumnya dari satu letak. -1 kalau sudah di ujung. */
  const around = (at: number[], now: number) => ({ next: at.findIndex((y) => y > now + 8), prev: at.findLastIndex((y) => y < now - 8) });

  const [near, setNear] = useState({ next: 0, prev: -1 });
  useEffect(() => {
    const view = train.current!.parentElement!;
    const update = () => {
      const { top, bottom } = stage.current!.getBoundingClientRect();
      if (top > innerHeight || bottom < 0) return;
      const { at, now } = track(), to = around(at, now);
      setNear((was) => (was.next === to.next && was.prev === to.prev ? was : to));
    };
    update();
    addEventListener("scroll", update, { passive: true });
    addEventListener("resize", update);
    view.addEventListener("scroll", update, { passive: true });
    return () => { removeEventListener("scroll", update); removeEventListener("resize", update); view.removeEventListener("scroll", update); };
  }, []);

  // Menekan dua kali berarti dua gerbong, walau luncuran yang pertama belum selesai.
  const goal = useRef({ at: 0, until: 0 });
  const step = (by: 1 | -1) => {
    const { at, now, go } = track(), busy = performance.now() < goal.current.until;
    const to = around(at, busy ? goal.current.at : now)[by > 0 ? "next" : "prev"];
    if (to >= 0) {
      goal.current = { at: at[to]!, until: performance.now() + 1100 };
      go(at[to]!);
    } else if (by > 0) glideTo(scrollY + stage.current!.getBoundingClientRect().bottom);
  };
  useArrows(stage, step);
  const nameOf = (i: number) => cars[i] && getCity(cars[i].city)!.name;

  const follow = (e: FocusEvent<HTMLElement>) => {
    if (reach.current && e.target.matches(":focus-visible")) glideTo(reach.current(e.target));
  };

  return (
    <section ref={stage} className="passing">
      <div className="passing-hold">
        <div className="wrap passing-head">
          <h2 data-lines className="title-section">{t("Yang menunggu di sepanjang jalur", "What awaits along the line")}</h2>
          <p>{t("Satu gerbong untuk satu kota. Pilih jendelanya untuk membaca kota itu.", "One carriage per city. Choose a window to read about that city.")}</p>
        </div>
        <div className="passing-rail">
          <Step side="kiri" label={nameOf(near.prev)} city onClick={() => step(-1)} />
          <Step side="kanan" label={nameOf(near.next) ?? t("Susun rute", "Plan a route")} city={near.next >= 0} down={near.next < 0} onClick={() => step(1)} />
          <div className="passing-view">
            <ul ref={train} onFocus={follow} className="passing-train">
              {cars.map(({ city, sights }, i) => {
                const { name, kanji } = getCity(city)!;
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
                            <span className="car-name">{typeof s.name === "string" ? s.name : s.name[lang]}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
        <div aria-hidden className="platform" />
      </div>
    </section>
  );
}
