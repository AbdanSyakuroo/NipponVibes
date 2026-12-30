import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { createSession, safeNext } from "@/lib/auth";
import { holdLink, readGoogle, takeTrip, userForGoogle, type GoogleProblem } from "@/lib/google";

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams;
  const trip = await takeTrip();
  const next = safeNext(trip?.next);
  const back = (gagal: GoogleProblem) => redirect(`/masuk?${new URLSearchParams({ gagal, next })}`);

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
  redirect(next);
}
