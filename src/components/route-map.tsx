"use client";

import Image from "next/image";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
import { getDestination, type DestinationSlug } from "@/content/destinations";
import { aspect, degrees, detail, project, rail, stationIndex, stationPoint } from "@/content/geo";

/** Jalur langsung Kyoto ke Osaka, dipakai kalau rutenya tidak singgah di Nara. */
const direct = ([[135.759, 34.985], [135.7, 34.92], [135.617, 34.851], [135.5, 34.733], [135.495, 34.703]] as const).map(project);

function legPoints(from: DestinationSlug, to: DestinationSlug) {
  if (to === "osaka" && from !== "nara") return [...rail.slice(stationIndex[from], stationIndex.kyoto), ...direct];
  return rail.slice(stationIndex[from], stationIndex[to] + 1);
}

/** Letak nama tiap kota terhadap titiknya, supaya tidak menutupi rel atau nama tetangganya. */
const labelSide: Record<DestinationSlug, [vertical: string, side: "left" | "right", away: number]> = {
  urayasu: ["top-3", "left", 8],
  tokyo: ["bottom-4", "left", 4],
  shibuya: ["top-1.5", "right", 16],
  kyoto: ["bottom-4", "left", -24],
  nara: ["top-2", "left", 16],
  osaka: ["top-3", "right", 8],
};

/** Kereta yang sekali jalan menyusuri rute setiap kali rutenya berubah. */
function Train({ d, wait, px }: { d: string; wait: number; px: number }) {
  const line = useRef<SVGPathElement>(null), train = useRef<SVGGElement>(null);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const path = line.current!, el = train.current!, length = path.getTotalLength(), at = { t: 0 };
    const place = () => {
      const p = path.getPointAtLength(at.t * length);
      el.setAttribute("transform", `translate(${p.x} ${p.y})`);
    };
    place();
    let stop = () => {}, on = true;
    void import("@/motion/gsap").then(({ gsap }) => {
      if (!on) return;
      const run = gsap.timeline({ delay: wait })
        .to(el, { autoAlpha: 1, duration: 0.3, ease: "none" })
        .to(at, { t: 1, duration: 3.4, ease: "power2.inOut", onUpdate: place }, 0)
        .to(el, { autoAlpha: 0, duration: 0.5, ease: "none" });
      stop = () => run.kill();
    }, () => {});
    return () => { on = false; stop(); Object.assign(el.style, { visibility: "hidden", opacity: "0" }); };
  }, [d, wait]);
  return (
    <>
      <path ref={line} d={d} stroke="none" />
      <g ref={train} style={{ visibility: "hidden", opacity: 0 }}>
        <g style={{ transform: `scale(${px})` }}>
          <circle r="17" fill="#fff" /><circle r="17" stroke="var(--color-red)" strokeWidth="3" />
          <path d="M-6 -7h12v11h-12zM-6 -1h12M-3.5 4l-2.5 4M3.5 4l2.5 4" stroke="var(--color-red)" strokeWidth="2.2" />
        </g>
      </g>
    </>
  );
}

const W = 1000;
const H = W / aspect;

type Props = {
  /** Kota di rute. Peta membesar sampai semuanya terlihat. */
  stops: DestinationSlug[];
  /** Kota yang sedang dibicarakan. Peta mendekat ke sana, relnya tetap tergambar. */
  active?: DestinationSlug;
  label?: string;
  /** Bagian tepi yang tertutup papan lain, dalam piksel. */
  inset?: { top?: number; right?: number; bottom?: number; left?: number };
  /** Wadah papan-papan yang mengapung di atas peta. Rute digambar di ruang yang tersisa. */
  plates?: RefObject<HTMLElement | null>;
  /** Pembesaran paling jauh: piksel per derajat bujur. */
  most?: number;
  /** Peta langsung terlihat saat halaman dibuka. */
  first?: boolean;
  className?: string;
};

/** Peta relief yang membesar ke rute terpilih, lalu menggambar relnya ruas demi ruas. */
export function RouteMap({ stops, active, label, inset = {}, plates, most = 760, first = false, className = "" }: Props) {
  const box = useRef<HTMLDivElement>(null);
  // Gambar petanya besar, jadi baru diambil saat petanya sudah dekat dengan layar.
  const [near, setNear] = useState(first);
  useEffect(() => {
    if (near) return;
    const watcher = new IntersectionObserver(([e]) => e!.isIntersecting && setNear(true), { rootMargin: "500px" });
    watcher.observe(box.current!);
    return () => watcher.disconnect();
  }, [near]);
  const [size, setSize] = useState({ width: 0, height: 0, before: 0, after: 0 });
  useLayoutEffect(() => {
    const measure = () => {
      const { clientWidth: width, clientHeight: height } = box.current!, edge = box.current!.getBoundingClientRect().left;
      // Papan yang mengapung di kiri atau kanan mengurangi ruang peta; papan selebar layar di bawahnya tidak.
      let before = 0, after = 0;
      for (const plate of plates?.current?.children ?? []) {
        const r = plate.getBoundingClientRect();
        if (r.width > width * 0.7) continue;
        if (r.left + r.right < 2 * edge + width) before = Math.max(before, r.right - edge);
        else after = Math.max(after, edge + width - r.left);
      }
      setSize({ width, height, before, after });
    };
    measure();
    const watcher = new ResizeObserver(measure);
    watcher.observe(box.current!);
    return () => watcher.disconnect();
  }, [plates]);

  const { width, height } = size;
  const { top = 0, bottom = 0 } = inset, left = (inset.left ?? 0) + size.before, right = (inset.right ?? 0) + size.after;
  const [roomX, roomY] = [Math.max(120, width - left - right), Math.max(120, height - top - bottom)];
  const seen = active ? [active] : stops.length ? stops : (["urayasu", "osaka"] as const);
  const points = seen.map(stationPoint), xs = points.map((p) => p[0]), ys = points.map((p) => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  // Lebar peta di layar: cukup besar untuk menutup wadah, dan sebesar mungkin selama rutenya masih muat.
  const cover = Math.max(width, height * aspect);
  const full = Math.max(cover, Math.min(most * degrees, (roomX * 0.8) / Math.max(x1 - x0, 1e-6), (roomY * 0.5 * aspect) / Math.max(y1 - y0, 1e-6)));
  const zoom = width ? full / width : 1;
  const hold = (v: number, low: number) => Math.min(0, Math.max(low, v));
  const x = hold(left + roomX / 2 - ((x0 + x1) / 2) * full, width - full);
  const y = hold(top + roomY / 2 - (((y0 + y1) / 2) * full) / aspect, height - full / aspect);
  const px = W / Math.max(1, full);
  const whole = stops.slice(1).flatMap((to, i) => legPoints(stops[i]!, to)).map(([a, b], k) => `${k ? "L" : "M"}${(a * W).toFixed(2)} ${(b * H).toFixed(2)}`).join("");
  const cities = active && !stops.includes(active) ? [...stops, active] : stops;

  return (
    <div ref={box} role="img" aria-label={label ?? (stops.length ? `Peta rute: ${stops.map((s) => getDestination(s)!.name).join(", ")}` : "Peta Jepang tengah")} className={`route-map ${className}`}>
      {width > 0 && (
        <>
          <div className="route-pan" style={{ aspectRatio: aspect, transform: `translate(${x}px, ${y}px) scale(${zoom})` }}>
            {near && <Image src="/relief/peta-jepang.webp" alt="" fill sizes="3840px" loading="eager" className="object-fill" />}
            <span className="route-detail" style={{ left: `${detail.x * 100}%`, top: `${detail.y * 100}%`, width: `${detail.width * 100}%`, height: `${detail.height * 100}%` }}>
              {near && <Image src="/relief/peta-jalur.webp" alt="" fill sizes="3840px" loading="eager" className="object-fill" />}
            </span>
            <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 size-full" fill="none" strokeLinecap="round" strokeLinejoin="round">
              {stops.slice(1).map((to, i) => {
                const from = stops[i]!;
                const d = legPoints(from, to).map(([a, b], k) => `${k ? "L" : "M"}${(a * W).toFixed(2)} ${(b * H).toFixed(2)}`).join("");
                return (
                  <g key={`${from}-${to}`} className="route-leg" style={{ "--wait": `${i * 260}ms` } as CSSProperties}>
                    <path d={d} pathLength={1} stroke="#fff" strokeWidth={9 * px} />
                    <path d={d} pathLength={1} stroke="var(--color-red)" strokeWidth={4.5 * px} />
                  </g>
                );
              })}
              {whole && !active && <Train d={whole} wait={0.7 + stops.length * 0.2} px={px} />}
            </svg>
          </div>
          {cities.map((slug) => {
            const city = getDestination(slug)!, [a, b] = stationPoint(slug), [vertical, usual, away] = labelSide[slug];
            // Nama yang akan terpotong tepi peta atau papan pindah ke sisi seberangnya.
            const at = x + a * full, wide = city.name.length * 9.5 + 22 + away;
            const side = usual === "left" ? (at + wide > width - right + 24 && at - wide > left ? "right" : "left") : at - wide < left ? "left" : "right";
            return (
              <span key={slug} aria-hidden data-on={active === slug || undefined} className="route-stop" style={{ transform: `translate(${at}px, ${y + (b * full) / aspect}px)`, "--city": city.color } as CSSProperties}>
                <span className={`route-name ${vertical}`} style={{ [side]: away }}>{city.name}</span>
              </span>
            );
          })}
        </>
      )}
    </div>
  );
}
