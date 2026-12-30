// Menjadikan akun yang sudah terdaftar sebagai admin: npm run admin -- email@contoh.com
import { existsSync } from "node:fs";
import { createClient } from "@libsql/client";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const email = process.argv[2]?.trim().toLowerCase();
if (!email) {
  console.error("Cara pakai: npm run admin -- email@contoh.com");
  process.exit(1);
}
const db = createClient({
  url: process.env.DATABASE_URL || "file:data/nipponvibes.db",
  authToken: process.env.DATABASE_AUTH_TOKEN || undefined,
});
const { rowsAffected } = await db.execute({ sql: "UPDATE users SET role = 'admin' WHERE email = ?", args: [email] });
if (rowsAffected === 0) {
  console.error(`Belum ada akun ${email}. Daftar dulu lewat /daftar, lalu jalankan lagi.`);
  process.exit(1);
}
console.log(`${email} sekarang admin. Buka /admin.`);
