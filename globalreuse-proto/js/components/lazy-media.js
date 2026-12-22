// On-demand media (markup prepared by tools/adapt.ts):
// • <video data-gr-lazy-video>   → downloads and plays only while on screen (pauses when it leaves)
// • <iframe data-gr-lazy-src>    → the embed (Vimeo) is created about one screen before it scrolls into view
// Nothing here runs for content that never comes near the viewport.
import { $$ } from "../core/env.js";

export function initLazyMedia() {
  const vids = $$("video[data-gr-lazy-video]");
  if (vids.length) {
    const io = new IntersectionObserver((entries) => entries.forEach(({ target: v, isIntersecting }) => {
      if (isIntersecting) {
        if (v.preload !== "auto") v.preload = "auto";
        v.muted = true;
        v.play().catch(() => {});
      } else v.pause();
    }), { rootMargin: "25% 0px" });
    vids.forEach((v) => io.observe(v));
  }

  const frames = $$("iframe[data-gr-lazy-src]");
  if (frames.length) {
    const io = new IntersectionObserver((entries) => entries.forEach(({ target: f, isIntersecting }) => {
      if (!isIntersecting) return;
      f.src = f.dataset.grLazySrc;
      f.removeAttribute("data-gr-lazy-src");
      io.unobserve(f);
    }), { rootMargin: "100% 0px" });
    frames.forEach((f) => io.observe(f));
  }
}
