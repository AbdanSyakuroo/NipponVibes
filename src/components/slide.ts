/** Membuka laci, atau membatalkan penutupannya kalau ia masih meluncur turun. */
export function slideIn(el: HTMLElement, show: () => void) {
  if ("away" in el.dataset) delete el.dataset.away;
  else show();
}

/** Laci meluncur turun dulu, baru benar-benar ditutup. Kalau hanya mengandalkan CSS, Safari menghapusnya seketika. */
export function slideAway(el: HTMLElement, shut: () => void) {
  el.dataset.away = "";
  Promise.allSettled(el.getAnimations().map((a) => a.finished)).then(() => {
    if (!("away" in el.dataset)) return;
    delete el.dataset.away;
    shut();
  });
}
