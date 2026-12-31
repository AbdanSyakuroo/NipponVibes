"use client";

import { useRef, type PointerEvent, type RefObject } from "react";

/** Laci ditarik ke bawah dengan jari. Kalau sudah cukup jauh atau cukup cepat, lacinya menutup; kalau belum, kembali ke tempatnya. */
export function usePull(box: RefObject<HTMLElement | null>, close: () => void) {
  const from = useRef<{ y: number; at: number } | null>(null);
  const drop = (e: PointerEvent, cancelled: boolean) => {
    const start = from.current, style = box.current?.style;
    from.current = null;
    if (!start || !style) return;
    style.transition = style.translate = "";
    const far = e.clientY - start.y;
    if (!cancelled && (far > 110 || (far > 24 && far / (e.timeStamp - start.at) > 0.5))) close();
  };
  return {
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      if (e.button || (e.target as Element).closest("button")) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      from.current = { y: e.clientY, at: e.timeStamp };
      if (box.current) box.current.style.transition = "none";
    },
    onPointerMove: (e: PointerEvent) => { if (from.current && box.current) box.current.style.translate = `0 ${Math.max(0, e.clientY - from.current.y)}px`; },
    onPointerUp: (e: PointerEvent) => drop(e, false),
    onPointerCancel: (e: PointerEvent) => drop(e, true),
  };
}
