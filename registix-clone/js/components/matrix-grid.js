// Dot-matrix background with a cursor spotlight (MatrixGrid.vue).
// CSS draws two dot layers; the duplicate layer is masked by a radial gradient centred on
// --xpercent / --ypercent. The pointer position (relative to the grid, clamped 0–100%)
// is followed with quickTo (0.4s power2.out) and re-applied on scroll.
import { gsap, state, $$ } from "../core/env.js";

export function initMatrixGrids() {
  $$(".matrix-grid").forEach((grid) => {
    const dup = grid.querySelector(".matrix-grid__duplicate");
    if (!dup) return;
    const qx = gsap.quickTo(dup, "--xpercent", { duration: 0.4, ease: "power2.out" });
    const qy = gsap.quickTo(dup, "--ypercent", { duration: 0.4, ease: "power2.out" });
    let last = null;
    const update = (cx, cy) => {
      const r = grid.getBoundingClientRect();
      qx(gsap.utils.clamp(0, 100, gsap.utils.mapRange(r.left, r.right, 0, 100, cx)));
      qy(gsap.utils.clamp(0, 100, gsap.utils.mapRange(r.top, r.bottom, 0, 100, cy)));
    };
    document.addEventListener("pointermove", (e) => { last = [e.clientX, e.clientY]; update(...last); }, { passive: true });
    const onScroll = () => last && update(...last);
    window.addEventListener("scroll", onScroll, { passive: true });
    state.lenis?.on("scroll", onScroll);
  });
}
