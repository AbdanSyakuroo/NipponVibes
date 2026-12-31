"use client";

import NextLink from "next/link";
import { usePathname } from "next/navigation";
import { createContext, use, type ComponentProps, type ReactNode } from "react";
import { locales } from "./locale";
import { canonicalPath, type Lang } from "./routes";

const Language = createContext<Lang>("id");

export const LangProvider = ({ lang, children }: { lang: Lang; children: ReactNode }) => <Language value={lang}>{children}</Language>;

/** Bahasa halaman yang sedang dibuka, untuk komponen di browser. */
export const useLocale = () => locales[use(Language)];

/** Halaman yang sedang dibuka menurut alamat Indonesianya, jadi "/en/packages" dibaca "/paket". */
export const usePath = () => canonicalPath(usePathname());

/** Tautan di dalam web. href ditulis dengan alamat Indonesia, dan mengikuti bahasa halamannya. */
export function Link({ href, ...rest }: Omit<ComponentProps<typeof NextLink>, "href"> & { href: string }) {
  return <NextLink href={useLocale().to(href)} {...rest} />;
}
