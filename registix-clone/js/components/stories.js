// "Moving the Industry Forward" infinite drag carousel (PageSectionStories.vue).
// • Cards are rendered twice; x is wrapped to [-half, 0] so the strip loops forever.
// • Auto-scroll: x -= dt/10 every tick (≈100 px/s) unless dragging or within 3s of a drag.
// • Drag (GSAP Observer): quickTo x (0.5s power3); release keeps 80% of the velocity and
//   decays it by 0.94 per 16ms.
// • "scatter" press effect: each card rotates/offsets by a random ±10 and scales to .95
//   (0.5s back.inOut(3)), reversed on release.
import { gsap, afterPreloader, $, $$ } from "../core/env.js";

const RESUME_AFTER_DRAG = 3000; // r_

export function initStories() {
  const section = $(".stories-section");
  const track = section && $(".stories-section__container", section);
  if (!track) return;
  const wrap = $(".stories-section__carousel-wrap", section);
  let visible = true;
  new IntersectionObserver((e) => { visible = !!e[0]?.isIntersecting; }, { threshold: 0.05 }).observe(section);

  afterPreloader(() => {
    gsap.set(track, { clearProps: "transform" });
    const cards = $$(".stories-section__card", track);
    const half = cards.length / 2;
    const wrapX = gsap.utils.wrap(-track.scrollWidth / 2, 0);
    const setX = gsap.quickTo(track, "x", { duration: 0.5, ease: "power3", modifiers: { x: gsap.utils.unitize(wrapX) } });

    const offsets = Array.from({ length: half }, () => (Math.random() - 0.5) * 20);
    const press = gsap.timeline({ paused: true }).to(cards, {
      rotate: (i) => offsets[i % half], xPercent: (i) => offsets[i % half], yPercent: (i) => offsets[i % half],
      scale: 0.95, duration: 0.5, ease: "back.inOut(3)",
    });

    let x = 0, velocity = 0, inertia = 0, dragging = false, cooling = false, coolTimer = null, moved = false;
    const cool = () => { cooling = true; clearTimeout(coolTimer); coolTimer = setTimeout(() => { cooling = false; }, RESUME_AFTER_DRAG); };

    window.Observer.create({
      target: track, type: "pointer,touch",
      onPress: () => { inertia = 0; velocity = 0; moved = false; press.play(); dragging = true; wrap?.classList.add("is-dragging"); },
      onDrag: (self) => { moved = true; cool(); x += self.deltaX; velocity = self.velocityX || 0; setX(x); },
      onRelease: () => { moved && cool(); inertia = velocity * 0.8; press.reverse(); dragging = false; wrap?.classList.remove("is-dragging"); },
      onStop: () => { press.reverse(); dragging = false; wrap?.classList.remove("is-dragging"); },
    });

    gsap.ticker.add((time, dt) => {
      if (!visible) return;
      if (Math.abs(inertia) > 0.01) { x += inertia * (dt / 1000); setX(x); inertia *= 0.94 ** (dt / 16); }
      if (!dragging && !cooling) { x -= dt / 10; setX(x); }
    });
  });
}
