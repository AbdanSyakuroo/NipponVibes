import { addons, type AddonId } from "@/content/packages";

export const MAX_GUESTS = 10;
export const MIN_LEAD_DAYS = 21;
export const MAX_LEAD_DAYS = 365;

export const groupDiscount = (guests: number) => (guests >= 8 ? 0.1 : guests >= 5 ? 0.05 : 0);

/** Dipakai di formulir (pratinjau) dan di server (angka final), supaya keduanya selalu sama. */
export function calculatePrice(pricePerPerson: number, guests: number, days: number, chosen: readonly AddonId[]) {
  const base = pricePerPerson * guests;
  const discount = Math.round(base * groupDiscount(guests));
  const extras = addons.filter((a) => chosen.includes(a.id)).reduce((sum, a) => sum + a.price * guests * (a.perNight ? days - 1 : 1), 0);
  return { base, discount, extras, total: base - discount + extras };
}
