// Partnerships card stack ("flick cards", PageSectionStoriesStackMobile.vue, embedded mode).
// Each card gets a pose from its distance to the active index:
//   0: x0 s1 z5 | ±1: x±24% s.9 z4 | ±2: x±42% s.8 z3 | further: x±54% s.65 opacity 0 z2
// (rotation is 0 when embedded; ±9/±14/±18° in the stand-alone version).
// Arrows/drag move one step; poses tween 0.5s power3.out. While dragging, poses are
// interpolated toward the neighbour by drag distance / width; > 10% of width commits.
// The caption ("CAROLINA PANTHERS") decodes from random glyphs in 450ms.
import { gsap, $, $$ } from "../core/env.js";
import { decodeScramble } from "../core/scramble.js";

const POSES = { 0: [0, 1, 1, 5, "active"], 1: [24, 0.9, 1, 4, "2-after"], 2: [42, 0.8, 1, 3, "3-after"] };
const ROT = { 0: 0, 1: 9, 2: 14, far: 18 };

function pose(i, active, n, embedded) {
  let d = i - active;
  if (d > n / 2) d -= n; else if (d < -n / 2) d += n;
  const sign = d < 0 ? -1 : 1, a = Math.abs(d);
  let p;
  if (a <= 2) { const [x, s, o, z, st] = POSES[a]; p = { x: x * sign, s, o, z, rot: ROT[a] * sign, status: d < 0 && a ? st.replace("after", "before") : st }; }
  else p = { x: 54 * sign, s: 0.65, o: 0, z: 2, rot: ROT.far * sign, status: "hidden" };
  if (embedded) p.rot = 0;
  return p;
}
const toVars = (p) => ({ xPercent: p.x - 50, yPercent: -50, rotation: p.rot, scale: p.s, opacity: p.o, transformOrigin: "50% 50%" });

export function initStackSlider() {
  $$(".stories-stack-mobile").forEach((root) => {
    const group = $("[data-flick-cards-init]", root);
    const cards = $$("[data-flick-cards-item]", root);
    const draggers = $$("[data-flick-cards-dragger]", root);
    const caption = $(".stories-stack-mobile__carousel-title-text", root);
    const embedded = root.classList.contains("stories-stack-mobile--embedded");
    const labels = JSON.parse(root.getAttribute("data-labels") || "[]");
    const n = cards.length;
    if (!n) return;
    let active = 0;

    const apply = (animate = true) => cards.forEach((c, i) => {
      const p = pose(i, active, n, embedded);
      c.setAttribute("data-flick-cards-item-status", p.status);
      c.style.zIndex = p.z;
      animate ? gsap.to(c, { duration: 0.5, ease: "power3.out", ...toVars(p) }) : gsap.set(c, toVars(p));
    });
    const label = () => {
      const t = (labels[active] || caption?.textContent || "").trim();
      if (caption && t) decodeScramble([t], ([s]) => { caption.textContent = s; }, { durationMs: 450, tickMs: 30 });
    };
    const step = (d) => { active = (active + d + n) % n; apply(); label(); };

    cards.forEach((c) => gsap.set(c, { clearProps: "transform" }));
    apply(false);
    $(".stories-stack-mobile__media-nav.next", root)?.addEventListener("click", (e) => { step(1); e.currentTarget.blur(); });
    $(".stories-stack-mobile__media-nav.previous", root)?.addEventListener("click", (e) => { step(-1); e.currentTarget.blur(); });

    if (!window.Draggable || !draggers.length) return;
    window.Draggable.create(draggers, {
      type: "x", edgeResistance: 0.8, inertia: false,
      onPress() { group?.setAttribute("data-flick-drag-status", "grabbing"); },
      onDrag() {
        const w = group?.getBoundingClientRect().width || 1;
        const r = this.x / w, t = Math.min(1, Math.abs(r));
        const target = (active + (r > 0 ? -1 : 1) + n) % n;
        cards.forEach((c, i) => {
          const a = pose(i, active, n, embedded), b = pose(i, target, n, embedded);
          const lerp = (k) => a[k] + (b[k] - a[k]) * t;
          gsap.set(c, toVars({ x: lerp("x"), rot: lerp("rot"), s: lerp("s"), o: lerp("o") }));
        });
      },
      onRelease() {
        group?.setAttribute("data-flick-drag-status", "grab");
        const r = this.x / (group?.getBoundingClientRect().width || 1);
        const d = r > 0.1 ? -1 : r < -0.1 ? 1 : 0;
        if (d) step(d); else apply();
        gsap.to(this.target, { x: 0, duration: 0.3, ease: "power1.out" });
      },
    });
  });
}
