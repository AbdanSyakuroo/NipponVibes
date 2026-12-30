import type { Metadata } from "next";
import { LineUp } from "@/components/line-up";
import { PageTransition } from "@/components/motion/page-transition";
import { listPackages, railCities } from "@/lib/packages";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta("/destinasi", "Destinasi wisata Jepang", "Enam kota di Jepang yang kami layani, lengkap dengan waktu terbaik dan tempat yang perlu dilihat.");

export default async function Destinations() {
  return <PageTransition><LineUp cities={railCities(await listPackages(), true)} /></PageTransition>;
}
