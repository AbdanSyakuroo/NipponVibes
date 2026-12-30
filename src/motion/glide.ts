/** Diisi oleh SmoothScroll selama gulir halusnya menyala. */
export const glider: { to: ((top: number) => void) | null } = { to: null };

/** Menggulir ke satu titik, dengan luncuran yang sama seperti roda tetikus. */
export function glideTo(top: number) {
  if (glider.to) glider.to(top);
  else scrollTo({ top, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
}
