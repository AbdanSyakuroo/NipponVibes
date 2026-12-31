import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { langOf, localPath } from "@/i18n/routes";
import { safeNext } from "@/lib/auth";
import { startGoogle } from "@/lib/google";

/** Bahasanya mengikuti halaman tujuan, karena alamat ini sendiri tidak punya bahasa. */
export async function GET(request: NextRequest) {
  const asked = request.nextUrl.searchParams.get("next") ?? "", lang = langOf(asked), next = safeNext(asked, lang);
  redirect((await startGoogle(next)) ?? localPath(`/masuk?${new URLSearchParams({ gagal: "belum-diatur", next })}`, lang));
}
