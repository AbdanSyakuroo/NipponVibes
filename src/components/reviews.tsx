import Link from "next/link";
import { Star } from "lucide-react";
import { getTravelPackage } from "@/content/packages";
import { dateTime } from "@/lib/format";
import { packageName, type Review } from "@/lib/packages";
import { Photo } from "./photo";

export function Stars({ value }: { value: number }) {
  return (
    <span role="img" aria-label={`${value} dari 5 bintang`} className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => <Star key={n} aria-hidden className={`size-5 ${n <= value ? "fill-red text-red" : "text-rule"}`} />)}
    </span>
  );
}

export function ReviewList({ reviews }: { reviews: Review[] }) {
  return (
    <ul className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
      {reviews.map((r) => (
        <li key={r.id}>
          <Stars value={r.rating} />
          <p className="mt-4 break-words whitespace-pre-line">{r.body}</p>
          <p className="mt-3 font-bold">{r.author}</p>
          <p className="text-sm text-slate">{dateTime(r.created_at)}</p>
        </li>
      ))}
    </ul>
  );
}

/** Ulasan di beranda: yang terbaru besar di samping foto perjalanannya, sisanya menyusul di bawah. */
export function FeaturedReviews({ reviews }: { reviews: Review[] }) {
  const [first, ...rest] = reviews;
  if (!first) return null;
  const trip = getTravelPackage(first.package_slug);
  return (
    <>
      <figure className="grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-20">
        {trip && <div className="pane aspect-[4/3] lg:rounded-[3rem]"><span data-drift="4" className="absolute inset-0"><Photo id={trip.cover.id} alt="" sizes="(min-width: 64rem) 45vw, 100vw" /></span></div>}
        <div>
          <Stars value={first.rating} />
          <blockquote className="mt-5 font-display text-2xl leading-snug break-words whitespace-pre-line sm:text-3xl lg:text-[2.5rem]">{first.body}</blockquote>
          <figcaption className="mt-6"><b>{first.author}</b>{trip && <>, <Link href={`/paket/${trip.slug}`} className="link">{trip.name}</Link></>}</figcaption>
        </div>
      </figure>
      {rest.length > 0 && (
        <ul className="mt-14 grid gap-x-14 gap-y-10 md:grid-cols-2">
          {rest.map((r) => (
            <li key={r.id} className="border-t border-rule pt-7">
              <Stars value={r.rating} />
              <p className="mt-4 font-display text-xl leading-snug break-words whitespace-pre-line">{r.body}</p>
              <p className="mt-3"><b>{r.author}</b>, {packageName(r.package_slug)}</p>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
