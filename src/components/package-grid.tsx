import type { ListedPackage } from "@/lib/packages";
import { PackageCard } from "./package-card";

/** Daftar paket tanpa kolom kosong: kartu pertama melebar mengisi sisa barisnya. */
export function PackageGrid({ packages, saved, returnTo }: { packages: ListedPackage[]; saved: Set<string>; returnTo: string }) {
  const left = packages.length - 1;
  return (
    <div className="cards">
      {packages.map((p, i) => <PackageCard key={p.slug} pkg={p} saved={saved.has(p.slug)} returnTo={returnTo} wide={i ? undefined : { two: 2 - (left % 2), three: 3 - (left % 3) }} />)}
    </div>
  );
}
