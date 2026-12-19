// Lenis smooth scroll wired into GSAP's ticker + ScrollTrigger (same settings as the original).
import { gsap, ScrollTrigger, state } from "./env.js";

export function initSmoothScroll() {
  const lenis = new window.Lenis({
    duration: 1.2,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), // expo-out
    smoothWheel: true,
  });
  state.lenis = lenis;

  let last = -1;
  gsap.ticker.add((time) => {
    lenis.raf(time * 1000);
    if (lenis.scroll !== last) {
      last = lenis.scroll;
      ScrollTrigger.update();
    }
  });
  gsap.ticker.lagSmoothing(0);
  return lenis;
}

/** Lock / unlock page scroll (preloader, menus, modals). */
export function lockScroll(locked) {
  document.documentElement.style.overflow = locked ? "hidden" : "";
  document.body.style.overflow = locked ? "hidden" : "";
  if (state.lenis) locked ? state.lenis.stop() : state.lenis.start();
}
