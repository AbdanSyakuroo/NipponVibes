import { PackageEditor } from "@/components/admin-forms";
import { getLocale } from "@/i18n/server";
import { requireDesk } from "@/lib/auth";
import { listAllPackages } from "@/lib/packages";

export default async function AdminPackages() {
  const { lang, t } = await getLocale();
  const { demo } = await requireDesk(lang);
  const packages = await listAllPackages(lang);
  return (
    <>
      <h1 className="title-section">{t("Paket", "Packages")}</h1>
      <p className="mt-2 max-w-2xl text-slate">{t("Perubahan harga berlaku untuk pesanan baru. Pesanan lama tetap memakai harga saat dipesan.", "Price changes apply to new bookings. Existing bookings keep the price they were made at.")}</p>
      {demo && <p className="mt-4 w-fit rounded-xl bg-lamp px-4 py-2.5 font-bold">{t("Di mode demo, harga paket hanya bisa dilihat.", "In demo mode you can only view package prices.")}</p>}
      <div className="mt-6 grid gap-3">
        {packages.map((p) => <PackageEditor key={p.slug} slug={p.slug} name={p.name} photo={p.cover.id} price={p.price} seats={p.seats} active={p.active} locked={!!demo} />)}
      </div>
    </>
  );
}
