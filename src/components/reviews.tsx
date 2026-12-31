import { Star } from "lucide-react";
import { getCity } from "@/content/cities";
import { getTravelPackage } from "@/content/packages";
import { Link } from "@/i18n/client";
import { getLocale } from "@/i18n/server";
import { isoInJakarta, stampDate } from "@/lib/format";
import type { Review } from "@/lib/packages";
import { Photo } from "./photo";
import { Stamp } from "./stamps";
import "@/app/styles/mail.css";

export async function Stars({ value }: { value: number }) {
  const { t } = await getLocale();
  return (
    <span role="img" aria-label={t(`${value} dari 5 bintang`, `${value} out of 5 stars`)} className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => <Star key={n} aria-hidden className={`size-5 ${n <= value ? "fill-red text-red" : "text-rule"}`} />)}
    </span>
  );
}

/** Cap stasiun kota terakhir di perjalanan itu, pada tanggal ulasannya ditulis. */
function Mark({ review }: { review: Review }) {
  const city = getCity(getTravelPackage(review.package_slug, "id")?.cities.at(-1) ?? "");
  return city && <span aria-hidden style={{ color: city.color }} className="mail-mark"><Stamp slug={city.slug} date={stampDate(review.created_at, "Asia/Jakarta")} /></span>;
}

/** Ulasan di halaman paket: sisi tulisan kartu posnya saja, karena fotonya sudah ada di halaman itu. */
export async function ReviewList({ reviews }: { reviews: Review[] }) {
  const { longDate } = await getLocale();
  return (
    <ul className="mails" data-plain>
      {reviews.map((r) => (
        <li key={r.id} className="mail">
          <figure className="mail-text">
            <Mark review={r} />
            <Stars value={r.rating} />
            <blockquote className="mail-story">{r.body}</blockquote>
            <figcaption className="mt-4"><b className="block">{r.author}</b><span className="text-sm text-slate">{longDate(isoInJakarta(r.created_at))}</span></figcaption>
          </figure>
        </li>
      ))}
    </ul>
  );
}

/** Ulasan sebagai kartu pos yang sudah sampai di rumah: foto perjalanannya, ceritanya, dan cap stasiun kotanya. */
export async function FeaturedReviews({ reviews, fresh }: { reviews: Review[]; /** Baru saja dikirim, jadi capnya terlihat ditekan. */ fresh?: boolean }) {
  const { lang } = await getLocale();
  return (
    <ul className="mails" data-fresh={fresh || undefined}>
      {reviews.map((r, i) => {
        const trip = getTravelPackage(r.package_slug, lang);
        // Beberapa ulasan untuk paket yang sama memakai foto yang berbeda dari perjalanan itu.
        const views = trip ? [...new Set([trip.cover.id, ...trip.itinerary.map((d) => d.photo.id).filter((p) => p !== "kereta")])] : [];
        const photo = views[reviews.slice(0, i).filter((x) => x.package_slug === r.package_slug).length % views.length];
        return (
          <li key={r.id} className="mail">
            {photo && <div className="mail-photo"><Photo id={photo} alt="" sizes="(min-width: 64rem) 40vw, 100vw" /></div>}
            <figure className="mail-text">
              <Mark review={r} />
              <Stars value={r.rating} />
              <blockquote className="mail-story">{r.body}</blockquote>
              <figcaption className="mt-auto pt-4"><b className="block">{r.author}</b>{trip && <Link href={`/paket/${trip.slug}`} className="link">{trip.name}</Link>}</figcaption>
            </figure>
          </li>
        );
      })}
    </ul>
  );
}
