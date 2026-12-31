"use client";

import { getImageProps } from "next/image";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import photos from "@/content/photos.json";
import type { Fall, PlaceId } from "@/scene/places";
import { canMove, Scene, whenReady, type SceneOptions } from "@/scene/stage";
import { heard, sound, type Stage } from "@/sound/sound";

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
  // Yang terdengar mengikuti yang terlihat. Beranda punya banyak perhentian: danau, lalu enam kota dari dalam kabin.
  const ear = useRef<Stage>({ place: "danau" }), line = !!film && ids.length > 1;
  useEffect(() => sound.watch(root.current!, ear.current), []);
  useEffect(() => {
    const ahead = line ? ids[state.shown + 1] : undefined;
    Object.assign(ear.current, heard(ids[state.shown]!), { rain: fall === "hujan", inside: line && state.shown > 0, next: ahead && heard(ahead).place });
  });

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
        onShow: (shown) => {
          ear.current.riding = line;
          setState((s) => ({ ...s, shown }));
        },
        onSpeed: (share) => {
          Object.assign(ear.current, { speed: share, riding: share > 0 });
          rest.onSpeed?.(share);
        },
        onLive: (live) => setState((s) => ({ ...s, live })),
        onLost: () => {
          ear.current.riding = false;
          setState((s) => ({ ...s, live: false }));
        },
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
