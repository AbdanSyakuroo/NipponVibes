import { getCity, type DestinationSlug } from "@/content/cities";

type Point = readonly [x: number, y: number];
type Box = { left: number; top: number; right: number; bottom: number };
type Dot = { slug: DestinationSlug; at: Point };
/** Letak nama terhadap titik kotanya: bagian dari ukuran nama itu sendiri, ditambah piksel. */
export type Spot = readonly [partX: number, x: number, partY: number, y: number];

/** Letak yang paling enak dilihat untuk tiap kota, sesuai arah relnya. */
const usual: Record<DestinationSlug, Spot> = {
  urayasu: [0, 8, 0, 12],
  tokyo: [0, 4, -1, -16],
  shibuya: [-1, -16, 0, 6],
  kyoto: [0, -24, -1, -16],
  nara: [0, 16, 0, 8],
  osaka: [-1, -8, 0, 12],
};
/** Cadangannya kalau tempat itu sempit: di sekeliling titiknya, dari yang paling disukai. */
const around: Spot[] = [[0, 8, 0, 12], [-1, -8, 0, 12], [0, 4, -1, -16], [-1, -4, -1, -16], [0, 18, -0.5, 0], [-1, -18, -0.5, 0], [-0.5, 0, -1, -16], [-0.5, 0, 0, 16]];

/** Jarak satu titik ke tepi kotak. Nol kalau titiknya di dalam. */
const distance = ([x, y]: Point, b: Box) => Math.hypot(Math.max(b.left - x, 0, x - b.right), Math.max(b.top - y, 0, y - b.bottom));
const meet = (a: Box, b: Box) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;

/**
 * Mencari letak nama semua kota di peta sekaligus: tidak terpotong, tidak menutupi nama atau titik kota lain (dots), dan sebisanya tidak menutupi rel.
 * Kota pertama paling penting. Kota yang tidak ada di hasilnya tidak kebagian tempat.
 */
export function placeNames(cities: Dot[], dots: Dot[], room: Box, line: Point[], rem: number) {
  const options = cities.map(({ slug, at }) => {
    const wide = (getCity(slug)!.name.length * 7.5 + 27) * rem, tall = 30 * rem;
    return [usual[slug], ...around].flatMap(([partX, dx, partY, dy], rank) => {
      const free = at[0] + partX * wide + dx * rem, top = at[1] + partY * tall + dy * rem;
      // Nama yang di tengah boleh bergeser supaya tidak terpotong tepi peta.
      const left = partX === -0.5 ? Math.max(room.left, Math.min(free, room.right - wide)) : free;
      const box = { left, top, right: left + wide, bottom: top + tall };
      const fits = left >= room.left && box.right <= room.right && top >= room.top && box.bottom <= room.bottom;
      if (!fits || dots.some((d) => d.slug !== slug && distance(d.at, box) < 11 * rem)) return [];
      return [{ slug, box, spot: [partX, dx * rem + left - free, partY, dy * rem] as Spot, cost: rank + (line.some((p) => distance(p, box) < 3) ? 5 : 0) }];
    });
  });
  let best = { cost: Infinity, picks: [] as (typeof options)[number] };
  const search = (i: number, cost: number, picks: typeof best.picks) => {
    if (cost >= best.cost) return;
    if (i === options.length) return void (best = { cost, picks });
    for (const o of options[i]!) if (!picks.some((p) => meet(p.box, o.box))) search(i + 1, cost + o.cost, [...picks, o]);
    search(i + 1, cost + (i ? 100 : 1000), picks);
  };
  search(0, 0, []);
  return new Map(best.picks.map((p) => [p.slug, p.spot]));
}
