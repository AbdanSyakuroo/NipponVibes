"use client";

import { useLayoutEffect, type RefObject } from "react";

const EDGE = 12, GAP = 8;

/**
 * Daftar pilihan yang melayang di atas segalanya (popover), menempel pada isiannya.
 * Kalau ruang di bawah sempit, daftarnya terbuka ke atas.
 */
export function usePopup(anchor: RefObject<HTMLElement | null>, popup: RefObject<HTMLElement | null>, open: boolean) {
  useLayoutEffect(() => {
    const box = popup.current, from = anchor.current;
    if (!open || !box || !from) return;
    const place = () => {
      const r = from.getBoundingClientRect(), high = visualViewport?.height ?? innerHeight, wide = document.documentElement.clientWidth;
      const below = high - r.bottom - GAP - EDGE, above = r.top - GAP - EDGE, need = Math.min(box.scrollHeight, 420), up = below < need && above > below;
      const width = Math.min(Math.max(r.width, box.dataset.wide ? Number(box.dataset.wide) : 0), wide - 2 * EDGE);
      box.dataset.side = up ? "atas" : "bawah";
      Object.assign(box.style, {
        width: `${width}px`, left: `${Math.min(Math.max(EDGE, r.left), wide - EDGE - width)}px`, maxHeight: `${Math.min(420, Math.max(160, up ? above : below))}px`,
        top: up ? "auto" : `${r.bottom + GAP}px`, bottom: up ? `${innerHeight - r.top + GAP}px` : "auto",
      });
    };
    box.showPopover();
    place();
    addEventListener("scroll", place, { passive: true });
    addEventListener("resize", place);
    visualViewport?.addEventListener("resize", place);
    return () => {
      removeEventListener("scroll", place);
      removeEventListener("resize", place);
      visualViewport?.removeEventListener("resize", place);
      if (box.isConnected) box.hidePopover();
    };
  }, [anchor, popup, open]);
}
