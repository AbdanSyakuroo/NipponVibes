import Link from "next/link";
import { Lost } from "@/components/lost";
import { PageTransition } from "@/components/motion/page-transition";

export default function NotFound() {
  return (
    <PageTransition>
      <Lost photo={{ id: "kyoto-fushimi", alt: "Lorong gerbang torii merah di Fushimi Inari" }} title="Lorong ini tidak ada ujungnya" text="Halamannya tidak ditemukan. Alamatnya mungkin salah ketik, atau paketnya sudah tidak dijual.">
        <Link href="/" className="btn btn-main">Ke beranda</Link>
        <Link href="/paket" className="btn btn-light">Lihat paket</Link>
      </Lost>
    </PageTransition>
  );
}
