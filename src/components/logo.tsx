import { Link } from "@/i18n/client";
import { getLocale } from "@/i18n/server";

/** Nama web dengan matahari sebagai titik huruf i. */
export const Wordmark = () => (
  <span aria-hidden className="wordmark">N<span>ı</span>pponVibes</span>
);

export const Logo = async () => {
  const { t } = await getLocale();
  return <Link href="/" aria-label={t("NipponVibes, ke beranda", "NipponVibes, home")} className="-mx-2 flex min-h-11 items-center px-2 text-2xl leading-none"><Wordmark /></Link>;
};
