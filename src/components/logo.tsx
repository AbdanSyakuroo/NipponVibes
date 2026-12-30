import Link from "next/link";

/** Nama web dengan matahari sebagai titik huruf i. */
export const Wordmark = () => (
  <span aria-hidden className="wordmark">N<span>ı</span>pponVibes</span>
);

export const Logo = () => (
  <Link href="/" aria-label="NipponVibes, ke beranda" className="-mx-2 flex min-h-11 items-center px-2 text-2xl leading-none"><Wordmark /></Link>
);
