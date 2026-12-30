import "server-only";
import type { Fall } from "@/scene/places";

// Data dari layanan publik tanpa kunci. Kalau layanannya mati, halaman tetap jalan tanpa data ini.
async function getJson<T>(url: string, revalidate: number): Promise<T | null> {
  try {
    const res = await fetch(url, { next: { revalidate }, signal: AbortSignal.timeout(3000) });
    return res.ok ? ((await res.json()) as T) : null;
  } catch {
    return null;
  }
}

const describe = (code: number) =>
  code === 0 ? "cerah"
  : code <= 2 ? "cerah berawan"
  : code === 3 ? "berawan"
  : code <= 48 ? "berkabut"
  : code <= 67 ? "hujan"
  : code <= 77 ? "bersalju"
  : code <= 82 ? "hujan deras"
  : code <= 86 ? "hujan salju"
  : "badai petir";

/** Hujan dan salju sungguhan ikut turun di foto kotanya. */
const fallOf = (code: number): Fall | null =>
  (code >= 71 && code <= 77) || code === 85 || code === 86 ? "salju" : code >= 51 ? "hujan" : null;

export async function getWeather([lat, lon]: [number, number]) {
  const data = await getJson<{ current?: { temperature_2m: number; weather_code: number } }>(
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code`,
    1800,
  );
  return data?.current
    ? { celsius: Math.round(data.current.temperature_2m), text: describe(data.current.weather_code), fall: fallOf(data.current.weather_code) }
    : null;
}

export async function getYenRate() {
  const data = await getJson<{ date: string; rates?: { IDR?: number } }>(
    "https://api.frankfurter.dev/v1/latest?base=JPY&symbols=IDR",
    43200,
  );
  return data?.rates?.IDR ? { rate: data.rates.IDR, date: data.date } : null;
}
