import type { ReactNode } from "react";
import { getLocale } from "@/i18n/server";
import { photoIn } from "@/content/alts";
import { PauseButton } from "./scene/pause-button";
import { Scene } from "./scene/scene";

/** Halaman masuk dan daftar: formulir di selembar karcis, dan kereta yang melintas di danau. Di HP karcisnya di dekat jempol, jadi puncak Fuji tetap terlihat di atasnya. */
export async function AuthFrame({ children }: { children: ReactNode }) {
  const { lang } = await getLocale();
  return (
    <Scene hero train photos={[photoIn("fuji-danau", lang)]} className="grid min-h-svh grid-cols-1 items-end md:items-center">
      <div className="wrap relative pt-[calc(var(--bar)+3.75rem)] pb-[calc(var(--tabs)+1.25rem)] md:pt-[calc(var(--bar)+0.75rem)] md:pb-5">
        {/* Tanpa Suspense: formulir yang besar akan dikirim tersembunyi dulu, lalu tampil terlambat. */}
        {children}
      </div>
      <PauseButton className="corner" />
    </Scene>
  );
}
