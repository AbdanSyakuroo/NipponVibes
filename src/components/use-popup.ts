"use client";

import { useEffectEvent, useLayoutEffect, type RefObject } from "react";
import { slideAway, slideIn } from "./slide";

const EDGE = 12, GAP = 8;

type Watcher = EventTarget & { destroy(): void };

// iPhone dengan iOS 16 belum mengenal popover. Di sana daftarnya dibuka dengan penanda biasa, dan gayanya ada di search.css.
const raise = (el: HTMLElement) => { if (el.showPopover) el.showPopover(); else el.dataset.shown = ""; };
const lower = (el: HTMLElement) => { if (!el.isConnected) return; if (el.hidePopover) el.hidePopover(); else delete el.dataset.shown; };

/**
 * Daftar pilihan yang melayang di atas segalanya (popover), menempel pada isiannya.
 * Kalau ruang di bawah sempit, daftarnya terbuka ke atas. Dengan drawer, di HP daftarnya jadi laci dari bawah layar.
 */
export function usePopup(anchor: RefObject<HTMLElement | null>, popup: RefObject<HTMLElement | null>, open: boolean, drawer?: { cover: RefObject<HTMLElement | null>; close: () => void }) {
  const cover = drawer?.cover, close = useEffectEvent(() => drawer?.close());
  useLayoutEffect(() => {
    const box = popup.current, from = anchor.current;
    if (!open || !box || !from) return;

    if (cover?.current && matchMedia("(max-width: 47.99rem)").matches) {
      const dark = cover.current, page = document.documentElement.style;
      // Tombol kembali di Android menutup lacinya, bukan meninggalkan halaman.
      const Watch = (window as { CloseWatcher?: new () => Watcher }).CloseWatcher, watch = Watch && new Watch();
      watch?.addEventListener("close", () => close());
      box.removeAttribute("style");
      box.dataset.side = "laci";
      slideIn(dark, () => raise(dark));
      slideIn(box, () => raise(box));
      page.overflow = "hidden";
      return () => {
        page.overflow = "";
        watch?.destroy();
        slideAway(box, () => lower(box));
        slideAway(dark, () => lower(dark));
      };
    }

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
    raise(box);
    place();
    addEventListener("scroll", place, { passive: true });
    addEventListener("resize", place);
    visualViewport?.addEventListener("resize", place);
    return () => {
      removeEventListener("scroll", place);
      removeEventListener("resize", place);
      visualViewport?.removeEventListener("resize", place);
      lower(box);
    };
  }, [anchor, popup, open, cover]);
}
