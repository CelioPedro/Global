// Shared environment helpers. GSAP + plugins are loaded as classic scripts (window globals).
export const gsap = window.gsap;
export const ScrollTrigger = window.ScrollTrigger;

gsap.registerPlugin(ScrollTrigger);
if (window.SplitText) gsap.registerPlugin(window.SplitText);
if (window.Observer) gsap.registerPlugin(window.Observer);
if (window.Draggable) gsap.registerPlugin(window.Draggable);

/** Breakpoint used everywhere on the original site (px). */
export const DESKTOP_BP = 1000;
export const isDesktop = () => window.innerWidth >= DESKTOP_BP;
export const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

/** Resolves once the preloader has finished (body.preloader-complete). */
export function afterPreloader(fn) {
  if (document.body.classList.contains("preloader-complete")) fn();
  else document.addEventListener("preloader-complete", fn, { once: true });
}

/** Lenis instance (set by core/smooth-scroll.js). */
export const state = { lenis: null };
export const scrollY = () => (state.lenis ? state.lenis.scroll : window.scrollY);
