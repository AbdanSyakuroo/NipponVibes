import { PackageEditor } from "@/components/admin-forms";
import { requireAdmin } from "@/lib/auth";
import { listAllPackages } from "@/lib/packages";

export default async function AdminPackages() {
  await requireAdmin();
  const packages = await listAllPackages();
  return (
    <>
      <h1 className="title-section">Paket</h1>
      <p className="mt-2 max-w-2xl text-slate">Perubahan harga berlaku untuk pesanan baru. Pesanan lama tetap memakai harga saat dipesan.</p>
      <div className="mt-6 grid gap-3">
        {packages.map((p) => <PackageEditor key={p.slug} slug={p.slug} name={p.name} photo={p.cover.id} price={p.price} seats={p.seats} active={p.active} />)}
      </div>
    </>
  );
}
