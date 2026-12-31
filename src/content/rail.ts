import { locales, type Pair } from "@/i18n/locale";
import type { Lang } from "@/i18n/routes";
import type { DestinationSlug } from "./cities";

const nozomi = { id: "Shinkansen Nozomi", en: "Nozomi Shinkansen" };
/** Dua kereta berturut-turut, misalnya "Keiyo Line, lalu Yamanote Line". */
const change = (first: string, then: Pair | string): Pair => typeof then === "string"
  ? { id: `${first}, lalu ${then}`, en: `${first}, then ${then}` }
  : { id: `${first}, lalu ${then.id}`, en: `${first}, then ${then.en}` };
const viaKyoto = { id: "Shinkansen ke Kyoto, lalu JR Nara Line", en: "Shinkansen to Kyoto, then JR Nara Line" };

type Leg = { minutes: number; yen: number; train: string | Pair };

/** Perkiraan waktu dan tarif sekali jalan, tanpa menghitung waktu tunggu. */
const legs: Record<string, Leg> = {
  "urayasu-tokyo": { minutes: 15, yen: 230, train: "JR Keiyo Line" },
  "urayasu-shibuya": { minutes: 45, yen: 410, train: change("Keiyo Line", "Yamanote Line") },
  "urayasu-kyoto": { minutes: 165, yen: 14200, train: change("Keiyo Line", nozomi) },
  "urayasu-nara": { minutes: 220, yen: 14900, train: viaKyoto },
  "urayasu-osaka": { minutes: 180, yen: 14900, train: change("Keiyo Line", nozomi) },
  "tokyo-shibuya": { minutes: 25, yen: 260, train: "JR Yamanote Line" },
  "tokyo-kyoto": { minutes: 135, yen: 14200, train: nozomi },
  "tokyo-nara": { minutes: 190, yen: 14900, train: viaKyoto },
  "tokyo-osaka": { minutes: 150, yen: 14700, train: nozomi },
  "shibuya-kyoto": { minutes: 155, yen: 14200, train: change("Yamanote Line", nozomi) },
  "shibuya-nara": { minutes: 210, yen: 14900, train: viaKyoto },
  "shibuya-osaka": { minutes: 170, yen: 14700, train: change("Yamanote Line", nozomi) },
  "kyoto-nara": { minutes: 45, yen: 720, train: "JR Nara Line, Miyakoji Rapid" },
  "kyoto-osaka": { minutes: 30, yen: 580, train: "JR Special Rapid" },
  "nara-osaka": { minutes: 55, yen: 820, train: "JR Yamatoji Rapid" },
};

export function getLeg(from: DestinationSlug, to: DestinationSlug): Leg {
  const leg = legs[`${from}-${to}`] ?? legs[`${to}-${from}`];
  if (!leg) throw new Error(`Tidak ada rute ${from} ke ${to}`);
  return leg;
}

export const trainOf = ({ train }: { train: string | Pair }, lang: Lang) => (typeof train === "string" ? train : train[lang]);

/** Perjalanan di beranda: kereta utama di tiap ruas, laju tertingginya (km/jam), dan yang lewat di depan jendelanya. */
const rides = {
  "urayasu-tokyo": { train: "JR Keiyo Line", top: 100, pass: "jembatan" },
  "tokyo-shibuya": { train: "JR Yamanote Line", top: 90, pass: "kereta" },
  "shibuya-kyoto": { train: nozomi, top: 285, pass: "terowongan" },
  "kyoto-nara": { train: "JR Nara Line", top: 110, pass: "bambu" },
  "nara-osaka": { train: "JR Yamatoji Rapid", top: 120, pass: "terowongan" },
} as const;

export function getRide(from: DestinationSlug, to: DestinationSlug, lang: Lang) {
  const ride = rides[`${from}-${to}` as keyof typeof rides];
  return { ...ride, train: trainOf(ride, lang), time: locales[lang].minutes(getLeg(from, to).minutes) };
}
