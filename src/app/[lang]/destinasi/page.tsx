import { LineUp } from "@/components/line-up";
import { PageTransition } from "@/components/motion/page-transition";
import { getLocale } from "@/i18n/server";
import { listPackages, railCities } from "@/lib/packages";
import { pageMeta } from "@/lib/seo";

export const generateMetadata = () => pageMeta("/destinasi", { id: "Destinasi wisata Jepang", en: "Cities to visit in Japan" }, {
  id: "Enam kota di Jepang yang kami layani, lengkap dengan waktu terbaik dan tempat yang perlu dilihat.",
  en: "The six cities in Japan we travel to, with the best time to go and the places worth seeing in each.",
});

export default async function Destinations() {
  const { lang } = await getLocale();
  return <PageTransition><LineUp cities={railCities(await listPackages(lang), lang, true)} /></PageTransition>;
}
