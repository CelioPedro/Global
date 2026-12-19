// Split hero (PageSectionHeroSplit.vue) — two halves, each an "x-ray" image pair.
// • Hover: side grows (CSS flex 1.05 vs .95), subtitle scrambles in after hover.
// • X-ray: the surface image gets a radial mask centred on the cursor whose radius grows
//   0 → 100dvh (gsap scale 0→1, 0.4s power2.out; back with power2.in). The mask edge is a
//   cubic-bezier(.22,1,.36,1) ramp sampled in 20 stops, starting at 20% of the radius.
// • Scroll (desktop): --hero-split-scroll-pad goes 0→1 between "top top" and "center top"
//   (adds the inset/padding around the hero as you scroll).
import { gsap, ScrollTrigger, isDesktop, reducedMotion, $, $$ } from "../core/env.js";
import { typeScramble, hoverScramble } from "../core/scramble.js";

const RADIUS_DVH = 100; // Lf
const DURATION = 0.4;   // ms
const EDGE_START = 0.2; // Pn
const STOPS = 20;       // vs
const BEZ = [0.22, 1, 0.36, 1];

function bezier(t, p1, p2) { const u = 1 - t; return 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t; }
function bezierY(x, [x1, y1, x2, y2]) {
  if (x <= 0) return 0; if (x >= 1) return 1;
  let t = x;
  for (let i = 0; i < 10; i++) {
    const f = bezier(t, x1, x2) - x;
    const d = 3 * (1 - t) ** 2 * x1 + 6 * (1 - t) * t * (x2 - x1) + 3 * t * t * (1 - x2);
    if (Math.abs(d) < 1e-6) break;
    t = Math.min(1, Math.max(0, t - f / d));
  }
  return bezier(t, y1, y2);
}

function maskFor(x, y, radius) {
  if (radius <= 0.01) return "none";
  const stops = [];
  for (let i = 0; i <= STOPS; i++) {
    const r = i / STOPS;
    const a = r > EDGE_START ? bezierY((r - EDGE_START) / (1 - EDGE_START), BEZ) : 0;
    const pos = (r * radius).toFixed(2) + "dvh";
    stops.push(a <= 0.001 ? `transparent ${pos}` : a >= 0.999 ? `black ${pos}` : `rgba(0,0,0,${a.toFixed(4)}) ${pos}`);
  }
  return `radial-gradient(circle at ${x} ${y}, ${stops.join(", ")})`;
}

export function initHeroSplit() {
  const hero = $(".hero-split");
  if (!hero) return;
  const sides = $$(".hero-split__side", hero);
  // subtitles come from the CMS (data/content.json); the SSR markup leaves them empty
  const SUBTITLES = ["Reverse logistics and recovery specialists", "Leaders in home improvement and appliances"];

  sides.forEach((side, i) => {
    $(".hero-split__content", side)?.style.removeProperty("opacity");
    const xray = $(".hero-split__xray", side);
    const surface = $(".hero-split__xray-surface", side);
    const sub = $(".hero-split__subtitle .h6", side);
    const state = { scale: 0, x: "50%", y: "50%" };
    let subTimer = null;

    const paint = () => {
      const r = RADIUS_DVH * state.scale;
      const m = maskFor(state.x, state.y, r);
      surface.style.maskImage = surface.style.webkitMaskImage = m;
      surface.style.maskRepeat = surface.style.webkitMaskRepeat = "no-repeat";
      surface.style.maskSize = surface.style.webkitMaskSize = "100% 100%";
      xray.style.setProperty("--mouse-x", state.x);
      xray.style.setProperty("--mouse-y", state.y);
      xray.style.setProperty("--xray-radius", `${r}dvh`);
    };

    side.addEventListener("mouseenter", () => {
      side.classList.add("hero-split__side--hovered");
      sides.forEach((o) => o !== side && o.classList.add("hero-split__side--other-hovered"));
      if (sub) { clearTimeout(subTimer); subTimer = setTimeout(() => typeScramble(sub, SUBTITLES[i] || ""), 0); }
      if (!isDesktop() || reducedMotion() || !surface) return;
      gsap.to(state, { scale: 1, duration: DURATION, ease: "power2.out", overwrite: true, onUpdate: paint });
    });
    side.addEventListener("mouseleave", () => {
      side.classList.remove("hero-split__side--hovered");
      sides.forEach((o) => o.classList.remove("hero-split__side--other-hovered"));
      clearTimeout(subTimer);
      if (sub) { clearTimeout(sub._scrambleTimer); sub.textContent = ""; }
      if (!surface) return;
      gsap.to(state, { scale: 0, duration: DURATION, ease: "power2.in", overwrite: true, onUpdate: paint });
    });
    side.addEventListener("mousemove", (e) => {
      if (!isDesktop() || !surface) return;
      const r = side.getBoundingClientRect();
      state.x = `${e.clientX - r.left}px`;
      state.y = `${e.clientY - r.top}px`;
      paint();
    });

    // category pills scramble on hover
    $$(".scramble-hover-label", side).forEach((pill) => {
      const text = pill.textContent.trim();
      pill.addEventListener("mouseenter", () => isDesktop() && hoverScramble(pill, text));
      pill.addEventListener("mouseleave", () => { pill._hoverStop?.(); pill.textContent = text; });
    });
  });

  hero.style.setProperty("--hero-split-scroll-pad", "0");
  gsap.matchMedia().add("(min-width: 1000px)", () => {
    const st = ScrollTrigger.create({
      trigger: hero, start: "top top", end: "center top", scrub: true,
      onUpdate: (self) => hero.style.setProperty("--hero-split-scroll-pad", String(self.progress)),
    });
    hero.style.setProperty("--hero-split-scroll-pad", String(st.progress));
    return () => hero.style.setProperty("--hero-split-scroll-pad", "0");
  });
}
