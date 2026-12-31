"use client";

import { useCallback, useSyncExternalStore } from "react";

/** Apakah layarnya memenuhi syarat ini? Di server dianggap layar lebar. */
export function useMedia(query: string) {
  const subscribe = useCallback((notify: () => void) => {
    const list = matchMedia(query);
    list.addEventListener("change", notify);
    return () => list.removeEventListener("change", notify);
  }, [query]);
  return useSyncExternalStore(subscribe, () => matchMedia(query).matches, () => true);
}

/** Layar cukup lebar untuk papan mengapung di samping peta? */
export const useWide = () => useMedia("(min-width: 48rem)");
