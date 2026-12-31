/**
 * Dua bahasa, satu kumpulan halaman. Di kode, tiap halaman disebut dengan alamat Indonesianya (/paket/enam-kota),
 * dan alamat Inggrisnya (/en/packages/six-cities) dibuat dari daftar di bawah ini.
 * Berkas ini juga dibaca next.config.ts, jadi tidak mengimpor apa pun.
 */
export const langs = ["id", "en"] as const;
export type Lang = (typeof langs)[number];

/** Bahasa dari alamat, formulir, atau cookie. Nilai lain dianggap Indonesia. */
export const asLang = (value: unknown): Lang => (String(value).toLowerCase() === "en" ? "en" : "id");
export const otherLang = (lang: Lang): Lang => (lang === "en" ? "id" : "en");

const trips = {
  "kyoto-kota-kuil": "kyoto-city-of-temples",
  "osaka-dapur-jepang": "osaka-japans-kitchen",
  "nara-kota-rusa": "nara-city-of-deer",
  "urayasu-disney": "urayasu-for-families",
  "shibuya-akhir-pekan": "shibuya-long-weekend",
  "tokyo-ibu-kota": "tokyo-the-capital",
  "jalur-kansai": "kansai-line",
  "enam-kota": "six-cities",
};

/** Nama tiap halaman: Indonesia di kiri, Inggris (sesudah /en) di kanan. :trip ikut diterjemahkan menurut daftar di atas. */
const pages = {
  "/": "/",
  "/destinasi": "/cities",
  "/destinasi/:city": "/cities/:city",
  "/paket": "/packages",
  "/paket/:trip": "/packages/:trip",
  "/rencana": "/planner",
  "/rencana/penawaran": "/planner/quote",
  "/kontak": "/contact",
  "/masuk": "/sign-in",
  "/daftar": "/sign-up",
  "/pesan/:trip": "/book/:trip",
  "/akun": "/account",
  "/akun/pesanan/:code": "/account/bookings/:code",
  "/akun/pesanan/:code/kalender": "/account/bookings/:code/calendar",
  "/akun/penawaran/:code": "/account/quotes/:code",
  "/admin": "/admin",
  "/admin/pesanan": "/admin/bookings",
  "/admin/penawaran": "/admin/quotes",
  "/admin/paket": "/admin/packages",
  "/admin/pesan": "/admin/messages",
};

/** Isi alamat sesudah tanda tanya, beserta nilainya yang berupa kata. */
const params: Record<string, { en: string; values?: Record<string, string> }> = {
  kota: { en: "city" },
  lama: { en: "length", values: { pendek: "short", panjang: "long" } },
  urut: { en: "sort", values: { murah: "cheapest", mahal: "priciest", singkat: "shortest" } },
  rute: { en: "route" },
  gaya: { en: "style", values: { hemat: "budget", nyaman: "comfort", mewah: "luxury" } },
  paket: { en: "package", values: trips },
  status: { en: "status", values: { menunggu: "waiting", dibayar: "paid", selesai: "completed", dibatalkan: "cancelled", kedaluwarsa: "expired", ditawarkan: "offered", disetujui: "accepted", ditolak: "declined", ditutup: "closed" } },
  gagal: { en: "problem", values: { batal: "cancelled", lewat: "expired", google: "google", hubungkan: "link", "belum-diatur": "unavailable", demo: "demo" } },
};

/** Bagian halaman yang tertulis di alamat, misalnya /destinasi/kyoto#paket. */
const parts = { paket: "packages", tempat: "places", rincian: "details" };

const both = (table: Record<string, string>) => ({ en: new Map(Object.entries(table)), id: new Map(Object.entries(table).map(([id, en]) => [en, id])) });
const tripNames = both(trips), partNames = both(parts);
const rules = Object.entries(pages).map(([id, en]) => ({ id: id.split("/"), en: en.split("/") }));
const fields = Object.entries(params).map(([id, { en, values = {} }]) => ({ id, en, values: both(values) }));

function translatePath(path: string, from: Lang, to: Lang) {
  const names = path.split("/");
  const rule = rules.find((r) => r[from].length === names.length && r[from].every((name, i) => name.startsWith(":") || name === names[i]));
  if (!rule) return path;
  return rule[to].map((name) => {
    if (!name.startsWith(":")) return name;
    const value = names[rule[from].indexOf(name)]!;
    return (name === ":trip" && tripNames[to].get(value)) || value;
  }).join("/");
}

/** Satu isian di alamat, misalnya kota=kyoto menjadi city=kyoto. */
function translateField(key: string, value: string, from: Lang, to: Lang): [key: string, value: string] {
  const field = fields.find((f) => f[from] === key);
  return field ? [field[to], field.values[to].get(value) ?? value] : [key, value];
}

const translateQuery = (query: string, from: Lang, to: Lang) =>
  query.split("&").map((part) => {
    const at = part.indexOf("="), key = at < 0 ? part : part.slice(0, at), value = at < 0 ? "" : part.slice(at + 1);
    if (key === "next") {
      try { return `next=${encodeURIComponent(localPath(decodeURIComponent(value), to))}`; } catch { return part; } // Bukan alamat yang utuh
    }
    return translateField(key, value, from, to).join("=");
  }).join("&");

const translateHash = (hash: string, to: Lang) => hash && `#${partNames[to].get(hash.slice(1)) ?? hash.slice(1)}`;

/** Alamat yang sama dalam bahasa yang diminta. Menerima alamat dalam bahasa mana pun, jadi aman dipanggil dua kali. Alamat ke luar web dibiarkan. */
export function localPath(href: string, lang: Lang): string {
  const [, path = "", query, hash = ""] = /^([^?#]*)(?:\?([^#]*))?(#.*)?$/s.exec(href)!;
  if (!path.startsWith("/")) return path || query !== undefined ? href : translateHash(hash, lang);
  const [, prefix, rest] = /^(?:\/(en|id)(?=\/|$))?(.*)$/is.exec(path)!;
  const from = asLang(prefix), bare = rest || "/", same = from === lang;
  const name = same ? bare : translatePath(bare, from, lang);
  const search = query === undefined ? "" : `?${same ? query : translateQuery(query, from, lang)}`;
  return `${lang === "en" ? `/en${name === "/" ? "" : name}` : name}${search}${translateHash(hash, lang)}`;
}

/** Alamat Indonesianya, dipakai untuk mengenali halaman yang sedang dibuka. */
export const canonicalPath = (href: string) => localPath(href, "id");
export const langOf = (path: string): Lang => (/^\/en(?=[/?#]|$)/i.test(path) ? "en" : "id");

/** name dan value sebuah isian yang ikut tertulis di alamat. */
export function localField(name: string, value: string, lang: Lang) {
  const [key, word] = lang === "id" ? [name, value] : translateField(name, value, "id", lang);
  return { name: key, value: word };
}

/** Isi alamat menurut nama Indonesianya, apa pun bahasa halamannya. Isian yang ditulis dua kali diabaikan. */
export const readParams = (query: Record<string, string | string[] | undefined>, lang: Lang): Record<string, string | undefined> =>
  Object.fromEntries(Object.entries(query).flatMap(([key, value]) => (typeof value === "string" ? [lang === "id" ? [key, value] : translateField(key, value, lang, "id")] : [])));

/** Tiap pasangan alamat, dengan nama paketnya ditulis satu per satu. Paket yang belum punya nama Inggris memakai nama Indonesianya. */
const pairs = Object.entries(pages).flatMap(([id, en]) => [...(id.includes(":trip") ? Object.entries(trips).map(([a, b]) => [id.replace(":trip", a), en.replace(":trip", b)] as const) : []), [id, en] as const]).filter(([id, en]) => id !== en);

const cookie = (value?: string) => ({ type: "cookie" as const, key: "lang", ...(value && { value }) });
const header = (key: string, value = ".+") => ({ type: "header" as const, key, value });

/**
 * Beranda langsung berbahasa Inggris untuk pengunjung di luar Indonesia yang browsernya tidak berbahasa Indonesia, kecuali ia sudah memilih sendiri.
 * Negaranya hanya diketahui saat web ini berjalan di Vercel.
 */
const home = [
  { destination: "/en", has: [cookie("en")] },
  {
    destination: "/en",
    has: [header("x-vercel-ip-country"), header("accept-language")],
    missing: [cookie(), header("x-vercel-ip-country", "ID"), header("accept-language", "(?:.*[\\s,])?i[dn](?:[-;,].*)?")],
  },
  { destination: "/id" },
];

/**
 * Untuk next.config.ts: alamat yang dilihat pengunjung dipasangkan dengan halamannya di src/app/[lang].
 *
 * Saat pengunjung berpindah halaman tanpa memuat ulang, Vercel mencocokkan aturan ini dengan nama lain dari alamat yang sama:
 * /en menjadi /en.rsc atau /en.segments/..., dan / menjadi /index.segments/.... Server di laptop tidak begitu, jadi bedanya baru terlihat setelah online.
 */
export const rewrites = [
  ...home.map((rule) => ({ source: "/", ...rule })),
  ...home.map((rule) => ({ source: "/index", ...rule, has: [...(rule.has ?? []), header("next-router-segment-prefetch")] })),
  ...pairs.map(([id, en]) => ({ source: `/en${en}`, destination: `/en${id}` })),
  { source: "/:path((?!(?:en|id)(?:[/.]|$)|_next/).*?)", destination: "/id/:path" },
];

/** Alamat yang setengah diterjemahkan diarahkan ke bentuk yang benar, supaya tiap halaman hanya punya satu alamat per bahasa. */
export const redirects = [
  { source: "/id", destination: "/", permanent: true },
  { source: "/id/:path*", destination: "/:path*", permanent: true },
  ...pairs.map(([id, en]) => ({ source: `/en${id}`, destination: `/en${en}`, permanent: true })),
];
