"use client";

import { useEffect, useRef, type RefObject } from "react";

/** Tombol panah kiri dan kanan di papan ketik, selama bagian ini yang mengisi tengah layar dan pengunjung tidak sedang mengetik atau memilih. */
export function useArrows(root: RefObject<HTMLElement | null>, step: (by: 1 | -1) => void) {
  const now = useRef(step);
  useEffect(() => { now.current = step; });
  useEffect(() => {
    const press = (e: KeyboardEvent) => {
      const by = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (!by || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
      if ((e.target as Element).closest?.("input, textarea, select, [role=combobox], [role=listbox], dialog") || document.querySelector("dialog[open]")) return;
      const { top, bottom } = root.current!.getBoundingClientRect(), middle = innerHeight / 2;
      if (top > middle || bottom < middle) return;
      e.preventDefault();
      now.current(by);
    };
    addEventListener("keydown", press);
    return () => removeEventListener("keydown", press);
  }, [root]);
}
