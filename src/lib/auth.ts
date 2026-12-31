import "server-only";
import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { localPath, type Lang } from "@/i18n/routes";
import { one, run } from "./db";

export type User = { id: number; name: string; email: string; role: "user" | "admin"; /** Penawaran yang menunggu jawabannya. */ offers: number; /** Kode demonya, kosong untuk akun sungguhan. */ demo: string | null };

const COOKIE = "nv_session";
const MAX_AGE = 60 * 60 * 24 * 30;

const derive = (password: string, salt: string) =>
  new Promise<Buffer>((resolve, reject) =>
    scrypt(password.normalize(), salt, 64, (err, key) => (err ? reject(err) : resolve(key))),
  );

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${(await derive(password, salt)).toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string) {
  const [salt = "", hash = ""] = stored.split(":");
  const actual = await derive(password, salt);
  const expected = Buffer.from(hash, "hex");
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

export const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");

export const clientIp = async () => (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? "lokal";

export async function createSession(userId: number, seconds = MAX_AGE) {
  const token = randomBytes(32).toString("base64url");
  const now = Date.now();
  await run("DELETE FROM sessions WHERE expires_at < ?", [now]);
  await run("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)", [
    sha256(token),
    userId,
    now + seconds * 1000,
  ]);
  const https = (await headers()).get("x-forwarded-proto") === "https";
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: https,
    path: "/",
    maxAge: seconds,
  });
}

/** Sesi yang sama dipakai akun lain. Hanya untuk berpindah peran di mode demo. */
export async function swapSession(userId: number) {
  await run("UPDATE sessions SET user_id = ? WHERE token_hash = ?", [userId, sha256((await cookies()).get(COOKIE)?.value ?? "")]);
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await run("DELETE FROM sessions WHERE token_hash = ?", [sha256(token)]);
  jar.delete(COOKIE);
}

export const getUser = cache(async (): Promise<User | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const user = await one<User>(
    `SELECT u.id, u.name, u.email, u.role, u.demo,
       (SELECT COUNT(*) FROM quotes WHERE user_id = u.id AND status = 'ditawarkan' AND valid_until > ?) AS offers
     FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = ? AND s.expires_at > ?`,
    [Date.now(), sha256(token), Date.now()],
  );
  return user ?? null;
});

/** returnTo: halaman untuk kembali sesudah masuk, dengan alamat Indonesianya. */
export async function requireUser(returnTo: string, lang: Lang): Promise<User> {
  const user = await getUser();
  if (!user) redirect(localPath(`/masuk?next=${encodeURIComponent(returnTo)}`, lang));
  return user;
}

/** Halaman yang bukan milik akun ini. Di mode demo itu biasanya halaman peran satunya, misalnya lewat tombol kembali sesudah ganti peran, jadi orangnya diantar ke halaman utama perannya sendiri. */
export function notYours(user: User, lang: Lang): never {
  if (user.demo) redirect(localPath(user.role === "admin" ? "/admin" : "/akun", lang));
  notFound();
}

/** Halaman dan tindakan admin yang juga boleh dipakai admin demo. Datanya wajib disaring dengan OWN_SIDE. */
export async function requireDesk(lang: Lang): Promise<User> {
  const user = await requireUser("/admin", lang);
  if (user.role !== "admin") notYours(user, lang);
  return user;
}

/** Hanya admin sungguhan, untuk hal yang mengubah web bagi semua orang. */
export async function requireAdmin(lang: Lang): Promise<User> {
  const user = await requireDesk(lang);
  if (user.demo) notFound();
  return user;
}

/** Syarat SQL untuk tabel yang punya user_id: baris milik demo yang sama, atau milik akun sungguhan. Butuh satu argumen: user.demo. */
export const OWN_SIDE = "(SELECT demo FROM users WHERE users.id = user_id) IS ?";

/** Tujuan sesudah masuk. Admin yang tidak sedang menuju halaman tertentu langsung ke mejanya. */
export async function landing(userId: number, next: string, lang: Lang) {
  const account = localPath("/akun", lang);
  return next === account && (await one<{ role: string }>("SELECT role FROM users WHERE id = ?", [userId]))?.role === "admin" ? localPath("/admin", lang) : next;
}

/** Hanya izinkan alamat di dalam situs ini, supaya link masuk tidak bisa dipakai untuk mengalihkan ke situs lain. */
export function safeNext(value: unknown, lang: Lang) {
  const account = localPath("/akun", lang);
  if (typeof value !== "string" || !value.startsWith("/") || !URL.canParse(value, "http://internal")) return account;
  const url = new URL(value, "http://internal");
  // "/.//situs.lain" dirapikan menjadi "//situs.lain", dan browser membacanya sebagai alamat situs lain.
  return url.origin === "http://internal" && !url.pathname.startsWith("//") ? url.pathname + url.search : account;
}

/** Batas percobaan per kunci dalam 15 menit. Mengembalikan false kalau sudah lewat batas. */
export async function allowAttempt(key: string, limit: number) {
  const now = Date.now();
  const since = now - 15 * 60 * 1000;
  await run("DELETE FROM attempts WHERE at < ?", [since]);
  const inserted = await run(
    "INSERT INTO attempts (key, at) SELECT ?, ? WHERE (SELECT COUNT(*) FROM attempts WHERE key = ?) < ?",
    [key, now, key, limit],
  );
  return inserted === 1;
}
