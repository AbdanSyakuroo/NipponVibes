import { getTravelPackage } from "@/content/packages";
import { getLocale } from "@/i18n/server";
import { shownStatus, type Booking } from "@/lib/bookings";
import { packageName } from "@/lib/packages";
import { TicketFace } from "./ticket-face";

/** Tiket satu pesanan. Sebelum lunas tiketnya sudah berbentuk, tapi belum dicap; yang batal dicap dan warnanya padam. */
export async function Ticket({ booking, fresh }: { booking: Booking; fresh: boolean }) {
  const { lang, t, many, rupiah, shortDate } = await getLocale();
  const status = shownStatus(booking), paid = status === "dibayar" || status === "selesai", waiting = status === "menunggu";
  const ticket = (
    <TicketFace
      label={paid ? undefined : t("Tiket sementara", "Provisional ticket")}
      punched={paid ? t("Lunas", "Paid") : waiting ? undefined : t("Batal", "Void")}
      title={packageName(booking.package_slug, lang)}
      cities={getTravelPackage(booking.package_slug, lang)?.cities ?? []}
      cells={[
        { label: t("Berangkat", "Departs"), value: shortDate(booking.depart_on) },
        { label: t("Pulang", "Returns"), value: shortDate(booking.return_on) },
        { label: t("Pemesan", "Booked by"), value: booking.contact_name },
        { label: t("Tamu", "Guests"), value: many(booking.guests, "orang", "person", "people") },
        { label: paid ? t("Dibayar", "Paid") : t("Total", "Total"), value: rupiah(booking.total) },
        { label: t("Kode pesanan", "Booking code"), value: booking.code },
      ]}
    />
  );
  // Baru lunas: tiket keluar dari celah mesin, seperti di loket stasiun.
  return (
    <div data-tilt={fresh ? undefined : "4"} data-void={(!paid && !waiting) || undefined} className="ticket-lift">
      {fresh ? (
        <div className="ticket-machine">
          <div className="overflow-hidden px-3 pb-1"><div className="ticket-print">{ticket}</div></div>
        </div>
      ) : (
        ticket
      )}
      <span aria-hidden className="glint" />
    </div>
  );
}
