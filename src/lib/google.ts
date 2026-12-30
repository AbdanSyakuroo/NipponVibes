import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cookies, headers } from "next/headers";
import { z } from "zod";
import { sha256 } from "./auth";
import { one, run } from "./db";

/**
 * Masuk dengan Google (OpenID Connect, authorization code + PKCE).
 * Alamat Google bisa diganti lewat env supaya tes otomatis memakai Google palsu di laptop.
 */
const AUTHORIZE = process.env.GOOGLE_AUTHORIZE_URL || "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN = process.env.GOOGLE_TOKEN_URL || "https://oauth2.googleapis.com/token";
const ISSUERS = ["https://accounts.google.com", "accounts.google.com"];

const TRIP = "nv_google", TRIP_PATH = "/api/auth/google", TRIP_AGE = 10 * 60;
const LINK = "nv_google_link", LINK_AGE = 15 * 60;

/** Alasan gagal yang boleh muncul di /masuk?gagal=… */
export type GoogleProblem = "batal" | "lewat" | "google" | "hubungkan" | "belum-diatur";

const keys = () => {
  const id = process.env.GOOGLE_CLIENT_ID?.trim(), secret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  return id && secret ? { id, secret } : null;
};

/** Tombol Google hanya tampil kalau kedua kuncinya sudah diisi. */
export const showGoogle = () => !!keys();

const random = () => randomBytes(32).toString("base64url");

async function origin() {
  const h = await headers();
  const proto = h.get("x-forwarded-proto")?.split(",")[0]?.trim() || "http";
  return { https: proto === "https", url: `${proto}://${h.get("x-forwarded-host") ?? h.get("host")}` };
}

const googleCallback = async () => `${(await origin()).url}${TRIP_PATH}/callback`;

const tripSchema = z.object({ state: z.string(), nonce: z.string(), verifier: z.string(), next: z.string() });

/** Menyiapkan perjalanan ke Google. Mengembalikan alamatnya, atau null kalau kuncinya belum diisi. */
export async function startGoogle(next: string) {
  const client = keys();
  if (!client) return null;
  const trip = { state: random(), nonce: random(), verifier: random(), next };
  (await cookies()).set(TRIP, JSON.stringify(trip), { httpOnly: true, sameSite: "lax", secure: (await origin()).https, path: TRIP_PATH, maxAge: TRIP_AGE });
  const url = new URL(AUTHORIZE);
  url.search = new URLSearchParams({
    client_id: client.id,
    redirect_uri: await googleCallback(),
    response_type: "code",
    scope: "openid email profile",
    state: trip.state,
    nonce: trip.nonce,
    code_challenge: createHash("sha256").update(trip.verifier).digest("base64url"),
    code_challenge_method: "S256",
    prompt: "select_account",
  }).toString();
  return url.href;
}

/** Catatan perjalanan tadi, sekali pakai. */
export async function takeTrip() {
  const jar = await cookies();
  const raw = jar.get(TRIP)?.value;
  jar.delete({ name: TRIP, path: TRIP_PATH });
  try {
    return tripSchema.parse(JSON.parse(raw ?? ""));
  } catch {
    return null;
  }
}

const claimsSchema = z.object({
  iss: z.string().refine((v) => ISSUERS.includes(v)),
  aud: z.string(),
  exp: z.number(),
  nonce: z.string(),
  sub: z.string().min(1).max(255),
  email: z.email().transform((v) => v.toLowerCase()),
  email_verified: z.literal(true),
  name: z.string().optional(),
});

export type GoogleProfile = { sub: string; email: string; name: string };

/** Menukar kode dari Google dengan identitas pengguna. Null kalau ada yang tidak cocok. */
export async function readGoogle(code: string, trip: { nonce: string; verifier: string }): Promise<GoogleProfile | null> {
  const client = keys();
  if (!client) return null;
  try {
    const response = await fetch(TOKEN, {
      method: "POST",
      body: new URLSearchParams({ code, client_id: client.id, client_secret: client.secret, redirect_uri: await googleCallback(), grant_type: "authorization_code", code_verifier: trip.verifier }),
      signal: AbortSignal.timeout(10_000),
      cache: "no-store",
    });
    if (!response.ok) {
      console.error("Google menolak kode masuk:", response.status, await response.text());
      return null;
    }
    // id_token datang langsung dari Google lewat HTTPS, jadi isinya cukup dicocokkan (OpenID Connect Core 3.1.3.7).
    const { id_token } = z.object({ id_token: z.string() }).parse(await response.json());
    const claims = claimsSchema.parse(JSON.parse(Buffer.from(id_token.split(".")[1] ?? "", "base64url").toString()));
    if (claims.aud !== client.id || claims.nonce !== trip.nonce || claims.exp * 1000 < Date.now()) return null;
    return { sub: claims.sub, email: claims.email, name: (claims.name?.trim() || claims.email.split("@")[0]!).slice(0, 80) };
  } catch (error) {
    console.error("Masuk dengan Google gagal:", error);
    return null;
  }
}

/** Akun untuk identitas Google ini: yang sudah terhubung, atau akun baru. Null kalau emailnya milik akun berkata sandi. */
export async function userForGoogle({ sub, email, name }: GoogleProfile) {
  const linked = () => one<{ id: number }>("SELECT id FROM users WHERE google_sub = ?", [sub]);
  // Kata sandi kosong tidak pernah cocok di verifyPassword, jadi akun ini hanya bisa dibuka lewat Google.
  return (await linked())
    ?? (await one<{ id: number }>("INSERT INTO users (name, email, password_hash, google_sub, created_at) VALUES (?, ?, '', ?, ?) ON CONFLICT DO NOTHING RETURNING id", [name, email, sub, Date.now()]))
    ?? (await linked())
    ?? null;
}

/**
 * Email di web ini belum diverifikasi, jadi akun berkata sandi tidak langsung disambungkan: bisa saja orang lain yang mendaftarkannya.
 * Sambungannya menunggu sampai pemiliknya masuk sekali dengan kata sandi.
 */
export async function holdLink({ sub, email }: GoogleProfile) {
  const token = random(), now = Date.now();
  await run("DELETE FROM google_links WHERE expires_at < ?", [now]);
  await run("INSERT INTO google_links (token_hash, google_sub, email, expires_at) VALUES (?, ?, ?, ?)", [sha256(token), sub, email, now + LINK_AGE * 1000]);
  (await cookies()).set(LINK, token, { httpOnly: true, sameSite: "lax", secure: (await origin()).https, path: "/", maxAge: LINK_AGE });
}

/** Dipanggil setelah kata sandi benar. Hanya menyambungkan kalau emailnya sama. */
export async function finishLink(userId: number, email: string) {
  const jar = await cookies();
  const token = jar.get(LINK)?.value;
  if (!token) return;
  jar.delete(LINK);
  const held = await one<{ google_sub: string }>("DELETE FROM google_links WHERE token_hash = ? AND email = ? AND expires_at > ? RETURNING google_sub", [sha256(token), email, Date.now()]);
  if (held) await run("UPDATE OR IGNORE users SET google_sub = ? WHERE id = ? AND google_sub IS NULL", [held.google_sub, userId]);
}
