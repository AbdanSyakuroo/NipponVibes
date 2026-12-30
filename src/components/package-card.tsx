import Link from "next/link";
import { Star } from "lucide-react";
import { ViewTransition } from "react";
import { rupiah } from "@/lib/format";
import { routeOf, type ListedPackage } from "@/lib/packages";
import { SharedPhoto } from "./motion/page-transition";
import { Photo } from "./photo";
import { WishlistButton } from "./wishlist-button";

/** Satu paket: foto yang bersih, lalu keterangannya di bawah. Barisnya sejajar dengan kartu di sebelahnya supaya mudah dibandingkan. */
export function PackageCard({ pkg, saved, returnTo, wide }: { pkg: ListedPackage; saved: boolean; returnTo: string; /** Berapa kolom yang diisi kartu ini saat daftarnya dua dan tiga kolom. */ wide?: { two: number; three: number } }) {
  return (
    <ViewTransition name={`kartu-${pkg.slug}`} share="reflow" update="reflow" enter="card-in" exit="card-out" default="none">
      <article data-two={wide?.two} data-three={wide?.three} className="card">
        <SharedPhoto name={`paket-${pkg.slug}`}>
          <div data-tilt className="card-photo">
            <div data-unveil className="absolute inset-0 overflow-hidden rounded-[1.25rem]"><div className="card-zoom"><Photo id={pkg.cover.id} alt="" sizes={wide && wide.three > 1 ? "(min-width: 640px) 62vw, 100vw" : "(min-width: 1024px) 30vw, (min-width: 640px) 50vw, 100vw"} /></div></div>
            <span aria-hidden className="glint" />
          </div>
        </SharedPhoto>
        <h3 className="title-item mt-5"><Link href={`/paket/${pkg.slug}`} className="card-link">{pkg.name}</Link></h3>
        <p className="mt-1.5 text-slate">{pkg.summary}</p>
        <p className="mt-4 flex flex-wrap items-center justify-between gap-x-4 border-t border-rule pt-3">
          <span>{routeOf(pkg)}, {pkg.days} hari</span>
          {pkg.rating !== null && <span className="flex items-center gap-1.5"><Star aria-hidden className="size-4 fill-lamp text-lamp" />{pkg.rating.toFixed(1).replace(".", ",")} ({pkg.reviewCount})</span>}
        </p>
        <p className="mt-1"><b className="price">{rupiah(pkg.price)}</b> <span className="whitespace-nowrap text-slate">per orang</span></p>
        <div className="absolute top-3 right-3 z-10"><WishlistButton slug={pkg.slug} name={pkg.name} saved={saved} returnTo={returnTo} /></div>
      </article>
    </ViewTransition>
  );
}
