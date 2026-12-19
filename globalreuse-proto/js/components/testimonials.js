// Testimonials (testimonial-lines plugin). Text is split into masked lines (SplitText).
// Change: old lines go to yPercent -110 (0.6s power4.inOut, stagger amount .25), old large
// image fades out, new image scales 1→1.05; then new lines come from 110 → 0
// (0.7s power4.inOut, stagger amount .4) starting 0.3s before the previous step ends.
// Autoplay every data-autoplay-duration ms while the section is in view. Arrows + ←/→ keys.
import { gsap, ScrollTrigger, reducedMotion, $, $$ } from "../core/env.js";

export function initTestimonials() {
  $$("[data-testimonial-wrap]").forEach((wrap) => {
    const items = $$("[data-testimonial-item]", wrap);
    if (!items.length) return;
    const autoplay = wrap.getAttribute("data-autoplay") === "true";
    const every = (parseInt(wrap.getAttribute("data-autoplay-duration"), 10) || 4000) / 1000;
    const reduce = reducedMotion();
    let current = Math.max(0, items.findIndex((i) => i.classList.contains("is--active")));
    let busy = false, inView = true, timer = null;

    const data = items.map((item) => {
      // undo the static split captured from the original runtime, then split again
      const targets = [$("[data-testimonial-text]", item), ...$$("[data-testimonial-split]", item)].filter(Boolean);
      targets.forEach((t) => { t.textContent = t.textContent.replace(/\s+/g, " ").trim(); t.style.overflow = ""; });
      const large = $(".testimonial-lines__large-image", item);
      return { item, targets, large, largeImg: large && $(".testimonial-lines__large-img", large), lines: [] };
    });

    const show = (i, on) => {
      const { item } = data[i];
      item.classList.toggle("is--active", on);
      item.setAttribute("aria-hidden", String(!on));
      gsap.set(item, { autoAlpha: on ? 1 : 0, pointerEvents: on ? "auto" : "none" });
    };

    function split() {
      data.forEach((d, i) => {
        d.lines = [];
        d.targets.forEach((t) => {
          const s = new window.SplitText(t, { type: "lines", linesClass: "text-line" });
          if (!reduce) {
            t.style.overflow = "hidden";
            s.lines.forEach((l) => { const m = document.createElement("div"); m.className = "text-line-mask"; l.parentNode.insertBefore(m, l); m.appendChild(l); });
            gsap.set(s.lines, { yPercent: i === current ? 0 : 110 });
          }
          d.lines.push(...s.lines);
        });
        d.large && gsap.set(d.large, { autoAlpha: i === current ? 1 : 0 });
        d.largeImg && gsap.set(d.largeImg, { scale: i === current ? 1.05 : 1 });
        show(i, i === current);
      });
    }

    function go(next) {
      if (busy || next === current) return;
      busy = true;
      const a = data[current], b = data[next];
      const tl = gsap.timeline({ onComplete: () => {
        show(current, false); show(next, true);
        gsap.set([a.item, b.item], { zIndex: "auto" });
        current = next; busy = false;
      } });
      if (reduce) {
        tl.to(a.item, { autoAlpha: 0, duration: 0.4 }, 0).fromTo(b.item, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.4 }, 0);
        return;
      }
      gsap.set(b.item, { autoAlpha: 1, pointerEvents: "auto", zIndex: 1 });
      gsap.set(a.item, { zIndex: 2 });
      gsap.set(b.lines, { yPercent: 110 });
      b.large && gsap.set(b.large, { autoAlpha: 1 });
      b.largeImg && gsap.set(b.largeImg, { scale: 1 });
      tl.to(a.lines, { yPercent: -110, duration: 0.6, ease: "power4.inOut", stagger: { amount: 0.25 } }, 0);
      a.large && tl.to(a.large, { autoAlpha: 0, duration: 0.6, ease: "power4.inOut" }, 0);
      b.largeImg && tl.to(b.largeImg, { scale: 1.05, duration: 0.6, ease: "power4.inOut" }, 0);
      tl.to(b.lines, { yPercent: 0, duration: 0.7, ease: "power4.inOut", stagger: { amount: 0.4 } }, ">-=0.3");
      tl.set(a.item, { autoAlpha: 0 }, ">");
    }

    const schedule = () => {
      if (!autoplay) return;
      timer?.kill();
      timer = gsap.delayedCall(every, () => { if (inView && !busy) go((current + 1) % data.length); schedule(); });
    };
    const nav = (d) => { schedule(); go((current + d + data.length) % data.length); };
    $("[data-next]", wrap)?.addEventListener("click", () => nav(1));
    $("[data-prev]", wrap)?.addEventListener("click", () => nav(-1));
    window.addEventListener("keydown", (e) => {
      if (!inView || /INPUT|TEXTAREA/.test(e.target.tagName)) return;
      if (e.key === "ArrowRight") nav(1);
      if (e.key === "ArrowLeft") nav(-1);
    });
    ScrollTrigger.create({
      trigger: wrap, start: "top bottom", end: "bottom top",
      onToggle: (self) => { inView = self.isActive; inView ? timer?.resume() : timer?.pause(); },
    });

    document.fonts.ready.then(() => requestAnimationFrame(() => { split(); schedule(); }));
  });
}
