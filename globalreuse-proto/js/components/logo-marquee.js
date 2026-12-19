// Double logo marquee (PageSectionLogoMarquee.vue + the site's marquee plugin).
// Per row ([data-marquee-scroll-direction-target]):
//   • collections loop with xPercent -100 over  speed * (collectionWidth / viewportWidth)  seconds
//     (speed 15; ×0.5 under 991px, ×0.25 under 479px), linear, infinite.
//   • scrolling up reverses the direction (timeScale ±1, data-marquee-status inverted).
//   • the scroll target is widened (marginLeft -10%, width 120%) and translated
//     from ±10vw to ∓10vw while the row crosses the viewport (scrub).
// The two rows are skewed in CSS (light row / black row).
import { gsap, ScrollTrigger, $$ } from "../core/env.js";

export function initLogoMarquee() {
  $$("[data-marquee-scroll-direction-target]").forEach((row) => {
    const collection = row.querySelector("[data-marquee-collection-target]");
    const target = row.querySelector("[data-marquee-scroll-target]");
    if (!collection || !target) return;
    // remove clones left by the original runtime, then clone again
    $$("[data-marquee-collection-target]", row).slice(1).forEach((c) => c.remove());
    target.style.cssText = "";

    const { marqueeSpeed, marqueeDirection, marqueeDuplicate, marqueeScrollSpeed } = row.dataset;
    const speed = parseFloat(marqueeSpeed) || 15;
    const dir = marqueeDirection === "right" ? 1 : -1;
    const dup = parseInt(marqueeDuplicate || "0", 10);
    const scrollSpeed = parseFloat(marqueeScrollSpeed) || 10;
    const mult = window.innerWidth < 479 ? 0.25 : window.innerWidth < 991 ? 0.5 : 1;
    const w = collection.offsetWidth;
    if (!w) return;

    const duration = speed * (w / window.innerWidth) * mult;
    target.style.marginLeft = `${-scrollSpeed}%`;
    target.style.width = `${scrollSpeed * 2 + 100}%`;
    for (let i = 0; i < dup; i++) {
      const c = collection.cloneNode(true);
      c.setAttribute("data-marquee-clone", "true");
      c.setAttribute("aria-hidden", "true");
      target.appendChild(c);
    }
    const all = $$("[data-marquee-collection-target]", row);
    const loop = gsap.to(all, { xPercent: -100, repeat: -1, duration, ease: "linear" }).totalProgress(0.5);
    gsap.set(all, { xPercent: dir === 1 ? 100 : -100 });
    loop.timeScale(dir);
    loop.play();
    row.setAttribute("data-marquee-initialized", "true");
    row.setAttribute("data-marquee-status", "normal");

    ScrollTrigger.create({
      trigger: row, start: "top bottom", end: "bottom top",
      onUpdate: (self) => {
        const down = self.direction === 1;
        loop.timeScale(down ? -dir : dir);
        row.setAttribute("data-marquee-status", down ? "normal" : "inverted");
      },
    });
    const from = dir === -1 ? scrollSpeed : -scrollSpeed;
    gsap.timeline({ scrollTrigger: { trigger: row, start: "0% 100%", end: "100% 0%", scrub: 0 } })
      .fromTo(target, { x: `${from}vw` }, { x: `${-from}vw`, ease: "none" });
  });
}
