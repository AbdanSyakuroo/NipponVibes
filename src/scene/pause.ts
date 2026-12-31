/** Tombol jeda: satu keadaan untuk semua gerak yang berjalan sendiri. Terpisah dari mesin 3D supaya halaman tanpa pemandangan tidak ikut memuatnya. */

const listeners = new Set<() => void>();
const wasPaused = () => { try { return localStorage.getItem("gerak") === "jeda"; } catch { return false; } }; // Browser bisa melarang penyimpanan.
let paused = typeof window !== "undefined" && wasPaused();

export const motion = {
  subscribe: (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; },
  isPaused: () => paused,
  toggle: () => {
    paused = !paused;
    try { localStorage.setItem("gerak", paused ? "jeda" : "jalan"); } catch { /* Pilihannya berlaku sampai halaman ditutup. */ }
    listeners.forEach((fn) => fn());
  },
};
