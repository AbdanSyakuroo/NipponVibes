import { getTravelPackage } from "@/content/packages";
import { locales } from "@/i18n/locale";
import { asLang } from "@/i18n/routes";
import { getUser } from "@/lib/auth";
import { findBooking } from "@/lib/bookings";
import { addDays } from "@/lib/format";
import { packageName } from "@/lib/packages";
import { absolute } from "@/lib/seo";

/** Baris panjang di berkas kalender dilipat tiap 72 karakter, dan tanda bacanya diberi garis miring. */
const line = (name: string, text: string) => `${name}:${text.replace(/[\\;,]/g, "\\$&").replaceAll("\n", "\\n")}`.replace(/(.{72})(?=.)/gu, "$1\r\n ");
const day = (iso: string) => iso.replaceAll("-", "");

/** Perjalanan ini sebagai acara di kalender HP atau komputer. */
export async function GET(_: Request, { params }: RouteContext<"/[lang]/akun/pesanan/[code]/kalender">) {
  const { lang, code } = await params, { t, to, many, ...say } = locales[asLang(lang)];
  const user = await getUser(), booking = user && (await findBooking(code, user.id));
  if (!booking || !["dibayar", "selesai"].includes(booking.status)) return new Response(t("Tiketnya tidak ditemukan.", "This ticket could not be found."), { status: 404 });
  const plan = getTravelPackage(booking.package_slug, say.lang)?.itinerary.map((d, i) => `${t("Hari", "Day")} ${i + 1}: ${d.title}`).join("\n") ?? "";
  const file = [
    "BEGIN:VCALENDAR", "VERSION:2.0", `PRODID:-//NipponVibes//${t("Tiket//ID", "Ticket//EN")}`, "BEGIN:VEVENT",
    `UID:${booking.code}@nipponvibes`, `DTSTAMP:${new Date(booking.created_at).toISOString().replace(/[-:]|\.\d+/g, "")}`,
    `DTSTART;VALUE=DATE:${day(booking.depart_on)}`, `DTEND;VALUE=DATE:${day(addDays(booking.return_on, 1))}`,
    line("SUMMARY", `${t("Jepang", "Japan")}: ${packageName(booking.package_slug, say.lang)}`),
    line("DESCRIPTION", `${t("Kode pesanan", "Booking code")} ${booking.code}, ${many(booking.guests, "orang", "person", "people")}.\n${plan}`),
    line("URL", absolute(to(`/akun/pesanan/${booking.code}`))),
    "END:VEVENT", "END:VCALENDAR", "",
  ].join("\r\n");
  return new Response(file, { headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": `attachment; filename="nipponvibes-${booking.code}.ics"`, "Cache-Control": "private, no-store" } });
}
