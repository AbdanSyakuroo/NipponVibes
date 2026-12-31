import { Star } from "lucide-react";
import { ViewTransition } from "react";
import { Link } from "@/i18n/client";
import { getLocale } from "@/i18n/server";
import type { ListedPackage } from "@/lib/packages";
import { SharedPhoto } from "./motion/page-transition";
import { Photo } from "./photo";
import { RouteDots } from "./route-dots";
import { WishlistButton } from "./wishlist-button";
import "@/app/styles/cards.css";

/** Satu paket: foto yang bersih, lalu keterangannya di bawah. Barisnya sejajar dengan kartu di sebelahnya supaya mudah dibandingkan. Di HP bentuknya tiket mendatar. */
export async function PackageCard({ pkg, saved, returnTo, wide }: { pkg: ListedPackage; saved: boolean; returnTo: string; /** Berapa kolom yang diisi kartu ini saat daftarnya dua dan tiga kolom. */ wide?: { two: number; three: number } }) {
  const { t, many, rupiah, score } = await getLocale();
  return (
    <ViewTransition name={`kartu-${pkg.slug}`} share="reflow" update="reflow" enter="card-in" exit="card-out" default="none">
      <article data-two={wide?.two} data-three={wide?.three} className="card">
        <SharedPhoto name={`paket-${pkg.slug}`}>
          <div data-tilt className="card-photo">
            <div data-unveil className="absolute inset-0 overflow-hidden rounded-[1.25rem]"><div className="card-zoom"><Photo id={pkg.cover.id} alt="" sizes={wide && wide.three > 1 ? "(min-width: 640px) 62vw, 48vw" : "(min-width: 1024px) 30vw, (min-width: 640px) 50vw, 48vw"} /></div></div>
            <span aria-hidden className="glint" />
            <span className="sign card-days">{many(pkg.days, "hari", "day")}</span>
          </div>
        </SharedPhoto>
        <h3 className="card-name title-item mt-5"><Link href={`/paket/${pkg.slug}`} className="card-link">{pkg.name}</Link></h3>
        <p className="card-text mt-1.5 text-slate">{pkg.summary}</p>
        <p className="card-facts mt-4 flex flex-wrap items-center justify-between gap-x-4 border-t border-rule pt-3">
          <RouteDots cities={pkg.cities} />
          {pkg.rating !== null && <span className="flex items-center gap-1.5"><Star aria-hidden className="size-4 fill-lamp text-lamp" />{score(pkg.rating)} ({pkg.reviewCount})</span>}
        </p>
        <p className="card-price mt-1"><b className="price">{rupiah(pkg.price)}</b> <span className="whitespace-nowrap text-slate">{t("per orang", "per person")}</span></p>
        <div className="card-save absolute top-3 right-3 z-10"><WishlistButton slug={pkg.slug} name={pkg.name} saved={saved} returnTo={returnTo} /></div>
      </article>
    </ViewTransition>
  );
}
