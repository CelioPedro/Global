// "Ciclo completo": the scroll drives a camera through one 3D world, drawn live with three.js (cycle3d.js).
// • Scroll → frame of the camera path: each station gets a slow stretch (time to read), each trip a fast one.
// • The picture eases towards the scroll position, so it glides even with a mouse wheel; the machines keep
//   moving while the page is still.
// • three.js and the scene (~8 MB) load only when the section comes near; a still image shows meanwhile,
//   and stays if the browser has no WebGL.
import { gsap, ScrollTrigger, state, reducedMotion, $, $$ } from "../core/env.js";

const SMOOTH = 4.5;  // how fast the camera catches up with the scroll (1/s)
const SCROLL = { rest: 0.35, dive: 0.8, hold: 0.55, move: 0.6, outro: 0.8, end: 0.5 };  // in viewports

export function initCycle() {
  const root = $("[data-cycle]");
  if (!root) return;
  const media = $(".gr-cycle__media", root), canvas = $(".gr-cycle__canvas", root);
  const panels = $$(".gr-cycle__panel", root), dots = $$(".gr-cycle__dot", root), bar = $(".gr-cycle__bar", root);
  const T = JSON.parse(root.dataset.timeline);
  const stations = T.stations.length;

  // ── scroll map: [scroll start, scroll end, frame start, frame end]
  const segs = [], centres = []; let s = 0, f = 0;
  const add = (len, frames) => { segs.push([s, s + len, f, f + frames]); s += len; f += frames; };
  add(SCROLL.rest, 0); centres.push(0);
  add(SCROLL.dive, T.dive);
  for (let i = 0; i < stations; i++) {
    centres.push(s + SCROLL.hold / 2); add(SCROLL.hold, T.hold);
    if (i < stations - 1) add(SCROLL.move, T.move);
  }
  add(SCROLL.outro, T.outro - 1); add(SCROLL.end, 0); centres.push(s);
  const total = s;
  root.style.height = `${(total + 1) * 100}svh`;
  const frameAt = (p) => {
    const x = p * total, g = segs.find((g) => x <= g[1]) || segs[segs.length - 1];
    return g[2] + (g[3] - g[2]) * Math.max(0, Math.min(1, (x - g[0]) / (g[1] - g[0])));
  };
  const panelAt = (p) => {
    const x = p * total; let k = 0;
    while (k < centres.length - 1 && x > (centres[k] + centres[k + 1]) / 2) k++;
    return k;
  };

  let panel = -1, target = 0, cur = 0, near = false, visible = false, viewer = null, loading = false, last = 0;
  function setPanel(k) {
    if (k === panel) return;
    panel = k;
    panels.forEach((p, i) => p.classList.toggle("is--active", i === k));
    dots.forEach((d, i) => { d.classList.toggle("is--active", i === k - 1); d.setAttribute("aria-current", i === k - 1 ? "step" : "false"); });
  }
  const st = ScrollTrigger.create({
    trigger: root, start: "top top", end: "bottom bottom",
    onUpdate: (self) => { target = frameAt(self.progress); setPanel(panelAt(self.progress)); gsap.set(bar, { scaleX: self.progress }); },
  });

  const portrait = () => window.innerWidth < 1000;
  function fit() {
    if (!viewer) return;
    const r = media.getBoundingClientRect();
    viewer.resize(Math.round(r.width), Math.round(r.height), portrait());
  }

  async function load() {
    if (loading) return;
    loading = true;
    try {
      const { createCycleViewer } = await import("./cycle3d.js");
      viewer = await createCycleViewer(canvas, root.dataset.src, { mobile: portrait() || (navigator.hardwareConcurrency || 8) <= 4 });
      cur = target; fit();
      viewer.render(cur, 0);
      root.classList.add("is--live");
      root._viewer = viewer; // automated checks
    } catch (e) {
      console.warn("[cycle] 3D view unavailable, keeping the still image", e);
    }
  }

  gsap.ticker.add((time, dt) => {
    if (!viewer || !visible) return; // drawn only while on screen (loaded earlier, while near)
    cur = reducedMotion() ? target : cur + (target - cur) * (1 - Math.exp((-SMOOTH * Math.min(dt, 100)) / 1000));
    if (Math.abs(target - cur) < 0.01) cur = target;
    viewer.render(cur, reducedMotion() ? 0 : time);
    last = time;
  });

  new IntersectionObserver(([e]) => { near = e.isIntersecting; if (near) load(); }, { rootMargin: "150% 0px" }).observe(root);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(media);
  new ResizeObserver(fit).observe(media);
  setPanel(0);

  dots.forEach((d, i) => d.addEventListener("click", () => {
    const y = st.start + (st.end - st.start) * (centres[i + 1] / total);
    state.lenis ? state.lenis.scrollTo(y, { duration: 1.6 }) : window.scrollTo(0, y);
  }));
}
