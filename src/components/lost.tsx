"use client";

import type { ReactNode } from "react";
import type { PlaceId } from "@/scene/places";
import { PauseButton } from "./scene/pause-button";
import { Scene } from "./scene/scene";

/** Halaman yang tidak ada atau gagal dimuat: satu pemandangan, satu penjelasan, satu jalan keluar. */
export function Lost({ photo, title, text, children }: { photo: { id: PlaceId; alt: string }; title: string; text: string; children: ReactNode }) {
  return (
    <Scene hero dim photos={[photo]} className="h-[82svh] min-h-[32rem]">
      <div className="wrap absolute inset-x-0 bottom-10 sm:bottom-14">
        <h1 className="title-page max-w-[20ch]">{title}</h1>
        <p className="mt-4 max-w-xl text-lg">{text}</p>
        <div className="mt-6 flex flex-wrap gap-3">{children}</div>
      </div>
      <PauseButton className="absolute top-24 right-5 sm:right-8" />
    </Scene>
  );
}
