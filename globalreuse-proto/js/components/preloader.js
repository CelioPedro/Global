// Intro (markup + CSS inlined by tools/adapt.ts; artwork from assets/brand/final/site-intro.svg).
// • Entrance is pure CSS, so it starts with the first paint, before this module arrives.
// • While the critical assets load (title fonts + the hero's surface images, preloaded with high priority),
//   the cycle O keeps turning like a spinner and the green bar shows the real progress.
// • Exit as soon as everything is ready, after at least MIN_MS (from navigation start), never after MAX_MS:
//   the O finishes its turn on a 120° step (it has 3-fold symmetry), the logo lifts, the panel slides up
//   and the page rises from 25dvh — the same reveal the Registix preloader used.
// • Every page load (?intro=0 skips it); reduced motion → short fade. Fires "preloader-complete" like before.
import { gsap, ScrollTrigger, state } from "../core/env.js";
import { lockScroll } from "../core/smooth-scroll.js";

const MIN_MS = 1800;   // the full logo (letters done at ~1.4 s) holds for a moment
const MAX_MS = 4000;
const APP_OFFSET = "25dvh";

export function initPreloader() {
  const intro = document.querySelector(".gr-intro");
  const app = document.getElementById("app");
  const html = document.documentElement;

  ScrollTrigger.clearScrollMemory?.("manual"); // or a refresh would hand the scroll back to the browser

  const finish = () => {
    lockScroll(false);
    window.scrollTo(0, 0);
    state.lenis?.scrollTo(0, { immediate: true, force: true });
    html.classList.remove("gr-intro-on");
    intro?.remove();
    gsap.set(app, { clearProps: "transform" });
    document.body.classList.add("preloader-ready", "preloader-complete");
    document.dispatchEvent(new CustomEvent("preloader-complete"));
  };
  document.body.classList.remove("preloader-complete", "preloader-ready");
  if (!intro || getComputedStyle(intro).display === "none") return finish();

  window.scrollTo(0, 0);
  lockScroll(true);
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const bar = intro.querySelector(".gr-intro__bar");
  const status = intro.querySelector(".gr-intro__status");

  // critical assets: what the first screen needs to look finished
  const heroUrls = [...document.querySelectorAll('link[rel="preload"][as="image"]')].map((l) => l.href);
  const tasks = [
    document.fonts.load('600 1em "Fractul"'),
    document.fonts.load('400 1em "Monument Grotesk"'),
    ...heroUrls.map((u) => new Promise((ok) => { const i = new Image(); i.onload = i.onerror = ok; i.src = u; })),
  ];
  let done = 0;
  const step = () => {
    done++;
    const p = done / tasks.length;
    if (bar) bar.style.transform = `scaleX(${p})`;
    if (status) status.textContent = `Carregando ${Math.round(p * 100)}%`;
  };
  tasks.forEach((t) => t.then(step, step));

  const since = () => performance.now();
  const ready = Promise.all(tasks.map((t) => t.catch(() => {})));
  const timeout = new Promise((ok) => setTimeout(ok, Math.max(0, MAX_MS - since())));
  Promise.race([ready, timeout])
    .then(() => new Promise((ok) => setTimeout(ok, Math.max(0, MIN_MS - since()))))
    .then(exit);

  let leaving = false;
  function exit() {
    if (leaving) return;
    leaving = true;
    if (bar) bar.style.transform = "scaleX(1)";
    if (reduce) { gsap.to(intro, { opacity: 0, duration: 0.3, onComplete: finish }); return; }
    // stop the CSS spin where it is and finish the turn on the next 120° step
    const loop = intro.querySelector(".gi-loop");
    const m = new DOMMatrix(getComputedStyle(loop).transform);
    const now = (Math.atan2(m.b, m.a) * 180) / Math.PI;           // −180…180, spinning towards negative
    loop.style.animation = "none";
    const turn = { a: now };
    const target = Math.floor((now - 40) / 120) * 120;             // at least 40° more, then a 120° multiple
    gsap.set(app, { y: APP_OFFSET });
    gsap.timeline({ onComplete: finish })
      .to(turn, { a: target, duration: 0.6, ease: "power3.out", onUpdate: () => (loop.style.transform = `rotate(${turn.a}deg)`) })
      .to(intro.querySelector(".gr-intro__logo"), { yPercent: -18, opacity: 0, duration: 0.45, ease: "power2.in" }, 0.3)
      .to([bar, status], { opacity: 0, duration: 0.25 }, 0.3)
      .to(intro, { yPercent: -100, duration: 0.8, ease: "power2.inOut" }, 0.55)
      .to(app, { y: 0, duration: 0.8, ease: "power2.inOut" }, 0.55);
  }
}
