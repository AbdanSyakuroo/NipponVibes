"use client";

import { useSyncExternalStore } from "react";

const query = "(min-width: 64rem)";
const subscribe = (notify: () => void) => {
  const list = matchMedia(query);
  list.addEventListener("change", notify);
  return () => list.removeEventListener("change", notify);
};

/** Layar cukup lebar untuk papan mengapung di samping peta? */
export const useWide = () => useSyncExternalStore(subscribe, () => matchMedia(query).matches, () => true);
