/** Cara bayar. value-nya yang tersimpan di pesanan, sama untuk semua bahasa. */
export const methods = [
  { value: "Transfer bank", name: { id: "Transfer bank", en: "Bank transfer" } },
  { value: "QRIS", name: { id: "QRIS", en: "QRIS" } },
  { value: "Kartu kredit", name: { id: "Kartu kredit", en: "Credit card" } },
] as const;
