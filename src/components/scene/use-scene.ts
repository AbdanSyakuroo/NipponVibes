"use client";

import { getImageProps } from "next/image";
import { useLayoutEffect, useRef, useState } from "react";
import photos from "@/content/photos.json";
import type { Fall, PlaceId } from "@/scene/places";
import { canMove, Scene, whenReady, type SceneOptions } from "@/scene/stage";

export const srcOf = (id: string) => `/images/${id}.webp`;
const srcsetOf = (id: PlaceId) => getImageProps({ src: srcOf(id), alt: "", width: photos[id].width, height: photos[id].height, sizes: "100vw" }).props.srcSet!;

type Options = { ids: readonly PlaceId[]; index: number; fall?: Fall | null } & Pick<SceneOptions, "film" | "passes" | "dim" | "hero" | "onSpeed">;

/**
 * Menghubungkan komponen React dengan panggung WebGL.
 * live: kanvas sudah menggantikan foto. shown: foto yang sedang tampil.
 */
export function useScene({ ids, index, fall, film, passes, dim, hero, onSpeed }: Options) {
  const root = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const scene = useRef<Scene>(null);
  const [state, setState] = useState({ live: false, shown: index });
  const now = useRef({ ids, index, fall, film, passes, dim, hero, onSpeed });

  useLayoutEffect(() => {
    let made: Scene | undefined;
    const cancel = whenReady(() => {
      if (!canMove()) return;
      const { ids, ...rest } = now.current;
      made = scene.current = new Scene({
        ...rest,
        root: root.current!,
        box: box.current!,
        parts: ids.map((id) => ({ id, srcset: srcsetOf(id) })),
        onShow: (shown) => setState((s) => ({ ...s, shown })),
        onLive: (live) => setState((s) => ({ ...s, live })),
        onLost: () => setState((s) => ({ ...s, live: false })),
      });
    });
    return () => {
      cancel();
      made?.close();
      scene.current = null;
    };
  }, []);

  useLayoutEffect(() => {
    now.current.index = index;
    scene.current?.go(index);
    if (!state.live) setState((s) => (s.shown === index ? s : { ...s, shown: index }));
  }, [index, state.live]);

  return { root, box, scene, ...state };
}
