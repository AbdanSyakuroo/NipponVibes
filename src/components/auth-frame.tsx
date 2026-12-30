import { Suspense, type ReactNode } from "react";
import { PauseButton } from "./scene/pause-button";
import { Scene } from "./scene/scene";

/** Halaman masuk dan daftar: formulir di selembar karcis, dan kereta yang melintas di danau. */
export function AuthFrame({ children }: { children: ReactNode }) {
  return (
    <Scene hero train photos={[{ id: "fuji-danau", alt: "Kereta cepat putih melintas di atas Danau Kawaguchi saat fajar, dengan Gunung Fuji di belakangnya" }]} className="grid min-h-svh grid-cols-1 items-center">
      <div className="wrap relative pt-[calc(var(--bar)+0.75rem)] pb-20 sm:pb-5">
        <Suspense>{children}</Suspense>
      </div>
      <PauseButton className="absolute right-5 bottom-5 sm:right-8" />
    </Scene>
  );
}
