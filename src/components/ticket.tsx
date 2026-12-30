import { getTravelPackage } from "@/content/packages";
import type { Booking } from "@/lib/bookings";
import { rupiah, shortDate } from "@/lib/format";
import { packageName } from "@/lib/packages";
import { TicketFace } from "./ticket-face";

export function Ticket({ booking, fresh }: { booking: Booking; fresh: boolean }) {
  const ticket = (
    <TicketFace
      punched
      title={packageName(booking.package_slug)}
      cities={getTravelPackage(booking.package_slug)?.cities ?? []}
      cells={[
        { label: "Berangkat", value: shortDate(booking.depart_on) },
        { label: "Pulang", value: shortDate(booking.return_on) },
        { label: "Pemesan", value: booking.contact_name },
        { label: "Tamu", value: `${booking.guests} orang` },
        { label: `Dibayar${booking.payment_method ? ` lewat ${booking.payment_method}` : ""}`, value: rupiah(booking.total) },
        { label: "Kode pesanan", value: booking.code },
      ]}
    />
  );
  // Baru lunas: tiket keluar dari celah mesin, seperti di loket stasiun.
  return (
    <div className="ticket-lift max-w-4xl">
      {fresh ? (
        <div className="ticket-machine">
          <div className="overflow-hidden px-3 pb-1"><div className="ticket-print">{ticket}</div></div>
        </div>
      ) : (
        ticket
      )}
    </div>
  );
}
