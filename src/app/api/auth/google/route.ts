import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { safeNext } from "@/lib/auth";
import { startGoogle } from "@/lib/google";

export async function GET(request: NextRequest) {
  const next = safeNext(request.nextUrl.searchParams.get("next"));
  redirect((await startGoogle(next)) ?? `/masuk?${new URLSearchParams({ gagal: "belum-diatur", next })}`);
}
