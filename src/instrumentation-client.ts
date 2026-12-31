/** Dipanggil Next.js setiap kali pengunjung mulai berpindah halaman. Didengarkan oleh RouteProgress. */
export function onRouterTransitionStart(url: string) {
  dispatchEvent(new CustomEvent("berangkat", { detail: url }));
}
