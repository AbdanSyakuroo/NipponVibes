import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { langOf, localPath } from "@/i18n/routes";
import { createSession, landing, safeNext } from "@/lib/auth";
import { holdLink, readGoogle, takeTrip, userForGoogle, type GoogleProblem } from "@/lib/google";

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams;
  const trip = await takeTrip();
  const lang = langOf(trip?.next ?? ""), next = safeNext(trip?.next, lang);
  const back = (gagal: GoogleProblem) => redirect(localPath(`/masuk?${new URLSearchParams({ gagal, next })}`, lang));

  if (!trip || query.get("state") !== trip.state) return back("lewat");
  if (query.get("error") === "access_denied") return back("batal");
  const code = query.get("code");
  const profile = code ? await readGoogle(code, trip) : null;
  if (!profile) return back("google");

  const user = await userForGoogle(profile);
  if (!user) {
    await holdLink(profile);
    return back("hubungkan");
  }
  await createSession(user.id);
  redirect(await landing(user.id, next, lang));
}
