import type { DestinationSlug } from "./destinations";

type Leg = { minutes: number; yen: number; train: string };

/** Perkiraan waktu dan tarif sekali jalan, tanpa menghitung waktu tunggu. */
const legs: Record<string, Leg> = {
  "urayasu-tokyo": { minutes: 15, yen: 230, train: "JR Keiyo Line" },
  "urayasu-shibuya": { minutes: 45, yen: 410, train: "Keiyo Line, lalu Yamanote Line" },
  "urayasu-kyoto": { minutes: 165, yen: 14200, train: "Keiyo Line, lalu Shinkansen Nozomi" },
  "urayasu-nara": { minutes: 220, yen: 14900, train: "Shinkansen ke Kyoto, lalu JR Nara Line" },
  "urayasu-osaka": { minutes: 180, yen: 14900, train: "Keiyo Line, lalu Shinkansen Nozomi" },
  "tokyo-shibuya": { minutes: 25, yen: 260, train: "JR Yamanote Line" },
  "tokyo-kyoto": { minutes: 135, yen: 14200, train: "Shinkansen Nozomi" },
  "tokyo-nara": { minutes: 190, yen: 14900, train: "Shinkansen ke Kyoto, lalu JR Nara Line" },
  "tokyo-osaka": { minutes: 150, yen: 14700, train: "Shinkansen Nozomi" },
  "shibuya-kyoto": { minutes: 155, yen: 14200, train: "Yamanote Line, lalu Shinkansen Nozomi" },
  "shibuya-nara": { minutes: 210, yen: 14900, train: "Shinkansen ke Kyoto, lalu JR Nara Line" },
  "shibuya-osaka": { minutes: 170, yen: 14700, train: "Yamanote Line, lalu Shinkansen Nozomi" },
  "kyoto-nara": { minutes: 45, yen: 720, train: "JR Nara Line, Miyakoji Rapid" },
  "kyoto-osaka": { minutes: 30, yen: 580, train: "JR Special Rapid" },
  "nara-osaka": { minutes: 55, yen: 820, train: "JR Yamatoji Rapid" },
};

export function getLeg(from: DestinationSlug, to: DestinationSlug): Leg {
  const leg = legs[`${from}-${to}`] ?? legs[`${to}-${from}`];
  if (!leg) throw new Error(`Tidak ada rute ${from} ke ${to}`);
  return leg;
}

/** Perjalanan di beranda: kereta utama di tiap ruas, laju tertingginya (km/jam), dan yang lewat di depan jendelanya. */
const rides = {
  "urayasu-tokyo": { train: "JR Keiyo Line", top: 100, pass: "jembatan" },
  "tokyo-shibuya": { train: "JR Yamanote Line", top: 90, pass: "kereta" },
  "shibuya-kyoto": { train: "Shinkansen Nozomi", top: 285, pass: "terowongan" },
  "kyoto-nara": { train: "JR Nara Line", top: 110, pass: "bambu" },
  "nara-osaka": { train: "JR Yamatoji Rapid", top: 120, pass: "terowongan" },
} as const;

export function getRide(from: DestinationSlug, to: DestinationSlug) {
  return { time: formatMinutes(getLeg(from, to).minutes), ...rides[`${from}-${to}` as keyof typeof rides] };
}

export function formatMinutes(minutes: number) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return [h && `${h} jam`, m && `${m} menit`].filter(Boolean).join(" ");
}
