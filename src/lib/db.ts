import "server-only";
import { mkdirSync } from "node:fs";
import { createClient, type Client, type InArgs, type InStatement } from "@libsql/client";
import { oldPrices, travelPackages } from "@/content/packages";

const schema = [
  `CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user','admin')),
    created_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS attempts (key TEXT NOT NULL, at INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS attempts_key ON attempts(key, at)`,
  `CREATE TABLE IF NOT EXISTS packages (
    slug TEXT PRIMARY KEY,
    price INTEGER NOT NULL,
    seats INTEGER NOT NULL,
    active INTEGER NOT NULL DEFAULT 1
  )`,
  `CREATE TABLE IF NOT EXISTS bookings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT NOT NULL UNIQUE,
    user_id INTEGER NOT NULL REFERENCES users(id),
    package_slug TEXT NOT NULL REFERENCES packages(slug),
    depart_on TEXT NOT NULL,
    return_on TEXT NOT NULL,
    guests INTEGER NOT NULL,
    contact_name TEXT NOT NULL,
    phone TEXT NOT NULL,
    addons TEXT NOT NULL,
    notes TEXT NOT NULL,
    business INTEGER NOT NULL,
    total INTEGER NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('menunggu','dibayar','selesai','dibatalkan')),
    payment_method TEXT,
    created_at INTEGER NOT NULL,
    expires_at INTEGER NOT NULL,
    paid_at INTEGER
  )`,
  `CREATE INDEX IF NOT EXISTS bookings_departure ON bookings(package_slug, depart_on)`,
  `CREATE INDEX IF NOT EXISTS bookings_user ON bookings(user_id)`,
  `CREATE TABLE IF NOT EXISTS quotes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT NOT NULL UNIQUE,
    user_id INTEGER NOT NULL REFERENCES users(id),
    route TEXT NOT NULL,
    style TEXT NOT NULL,
    lang TEXT NOT NULL,
    depart_on TEXT NOT NULL,
    return_on TEXT NOT NULL,
    guests INTEGER NOT NULL,
    contact_name TEXT NOT NULL,
    phone TEXT NOT NULL,
    notes TEXT NOT NULL,
    estimate INTEGER,
    status TEXT NOT NULL CHECK (status IN ('menunggu','ditawarkan','disetujui','ditolak','dibatalkan','ditutup')),
    price INTEGER,
    reply TEXT NOT NULL,
    valid_until INTEGER,
    created_at INTEGER NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS quotes_user ON quotes(user_id)`,
  // Rute yang disusun sendiri tidak punya paket, padahal setiap pesanan harus menunjuk ke satu. Baris ini tidak pernah dijual.
  `INSERT OR IGNORE INTO packages (slug, price, seats, active) VALUES ('rute-sendiri', 0, 0, 0)`,
  `CREATE TABLE IF NOT EXISTS wishlist (
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    package_slug TEXT NOT NULL,
    PRIMARY KEY (user_id, package_slug)
  )`,
  `CREATE TABLE IF NOT EXISTS reviews (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    booking_id INTEGER NOT NULL UNIQUE REFERENCES bookings(id),
    package_slug TEXT NOT NULL,
    rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
    body TEXT NOT NULL,
    created_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    subject TEXT NOT NULL,
    body TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    read_at INTEGER
  )`,
  `CREATE TABLE IF NOT EXISTS google_links (
    token_hash TEXT PRIMARY KEY,
    google_sub TEXT NOT NULL,
    email TEXT NOT NULL,
    expires_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS migrations (name TEXT PRIMARY KEY)`,
];

/** Kolom yang ditambahkan sesudah tabelnya dipakai: tabel, nama kolom, jenisnya. */
const laterColumns: [table: string, column: string, type: string][] = [
  ["users", "google_sub", "TEXT"],
  ["bookings", "quote_id", "INTEGER REFERENCES quotes(id)"],
  ["users", "demo", "TEXT"],
  ["messages", "demo", "TEXT"],
];

/** Menambahkan kolom ke tabel yang mungkin sudah berisi data. */
async function addColumn(client: Client, table: string, column: string, type: string) {
  const { rows } = await client.execute({ sql: "SELECT 1 FROM pragma_table_info(?) WHERE name = ?", args: [table, column] });
  if (rows.length) return;
  await client.execute(`ALTER TABLE ${table} ADD COLUMN ${column} ${type}`).catch((error) => {
    if (!/duplicate column/i.test(String(error))) throw error; // Proses lain lebih dulu menambahkannya.
  });
}

async function connect(): Promise<Client> {
  const url = process.env.DATABASE_URL || "file:data/nipponvibes.db";
  if (url === "file:data/nipponvibes.db") mkdirSync("data", { recursive: true });
  const client = createClient({ url, authToken: process.env.DATABASE_AUTH_TOKEN || undefined });
  await client.batch(
    [
      ...schema,
      ...travelPackages.id.map((p) => ({
        sql: "INSERT OR IGNORE INTO packages (slug, price, seats) VALUES (?, ?, ?)",
        args: [p.slug, p.basePrice, p.baseSeats],
      })),
      ...travelPackages.id.filter((p) => oldPrices[p.slug]).map((p) => ({
        sql: "UPDATE packages SET price = ? WHERE slug = ? AND price = ? AND NOT EXISTS (SELECT 1 FROM migrations WHERE name = 'harga-2026-12')",
        args: [p.basePrice, p.slug, oldPrices[p.slug]!],
      })),
      "INSERT OR IGNORE INTO migrations (name) VALUES ('harga-2026-12')",
    ],
    "write",
  );
  await Promise.all(laterColumns.map((column) => addColumn(client, ...column)));
  await client.batch(["CREATE UNIQUE INDEX IF NOT EXISTS users_google ON users(google_sub)", "CREATE UNIQUE INDEX IF NOT EXISTS bookings_quote ON bookings(quote_id)"], "write");
  return client;
}

// Disimpan di globalThis supaya hot reload tidak membuka koneksi baru terus. Kalau susunan tabelnya berubah saat `next dev` masih jalan, koneksi dibuka ulang supaya tabel dan kolom barunya ikut dibuat.
const store = globalThis as unknown as { __nvdb?: { shape: string; client: Promise<Client> } };
const shape = JSON.stringify([schema, laterColumns]);

function db() {
  if (store.__nvdb?.shape !== shape) {
    const client = connect().catch((error) => {
      if (store.__nvdb?.client === client) store.__nvdb = undefined;
      throw error;
    });
    store.__nvdb = { shape, client };
  }
  return store.__nvdb!.client;
}

export async function all<T>(sql: string, args: InArgs = []): Promise<T[]> {
  const result = await (await db()).execute({ sql, args });
  // Baris libSQL bukan objek biasa, jadi disalin agar bisa dikirim ke komponen klien.
  return result.rows.map((row) => ({ ...row }) as T);
}

export async function one<T>(sql: string, args: InArgs = []): Promise<T | undefined> {
  return (await all<T>(sql, args))[0];
}

/** Menjalankan perubahan dan mengembalikan jumlah baris yang terpengaruh. */
export async function run(sql: string, args: InArgs = []): Promise<number> {
  return (await (await db()).execute({ sql, args })).rowsAffected;
}

/** Beberapa perubahan sekaligus: semuanya tersimpan, atau tidak satu pun. */
export async function batch(statements: InStatement[]) {
  await (await db()).batch(statements, "write");
}
