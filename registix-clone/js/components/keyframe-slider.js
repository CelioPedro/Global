// "How it works" pinned slider (PageSectionKeyframeSlider.vue).
// The section is pinned while the page scrolls through innerHeight * slides / 2 extra pixels
// (min-height: calc(100svh + N px)). Scroll progress drives:
//   • the left vertical progress bar (scaleY) and the bottom bar (scaleX)
//   • the active step = floor(progress * slides): index markers scaleX 0→1 and number
//     opacity .5→1 (0.3s power2.out); title cross-fades (.35s opacity, Vue out-in);
//     subtitle re-scrambles.
// The 3D video loops on autoplay (keyframeSliderVideoAutoplayLoop = true on this page).
// Mobile (<1000px): accordion instead.
import { gsap, ScrollTrigger, $, $$ } from "../core/env.js";
import { typeScramble } from "../core/scramble.js";

const PIN_DIVISOR = 2; // ty

export function initKeyframeSlider() {
  const wrap = $(".keyframe-slider");
  if (!wrap) return;
  // slide copy lives in the mobile accordion markup
  const slides = $$(".keyframe-slider__accordion-item", wrap).map((li) => ({
    subtitle: $(".keyframe-slider__accordion-label", li).textContent.trim(),
    title: $(".keyframe-slider__accordion-content", li).textContent.trim(),
  }));
  const pinHeight = $(".keyframe-slider__pin-height", wrap);
  const slider = $(".keyframe-slider__slider--desktop", wrap);
  const progress = $(".keyframe-slider__progress", wrap);
  const bottom = $(".keyframe-slider__bottom-progress", wrap);
  const items = $$(".keyframe-slider__index-item", wrap);
  const subtitle = $(".keyframe-slider__subtitle > span", wrap);
  const titleBox = $(".keyframe-slider__title-text-container", wrap);
  const video = $(".keyframe-slider__video", wrap);
  video && (video.muted = true, video.play().catch(() => {}));

  let active = -1;
  function setActive(i) {
    if (i === active) return;
    active = i;
    items.forEach((it, k) => {
      it.classList.toggle("is--active", k === i);
      gsap.to($(".keyframe-slider__index-num", it), { opacity: k === i ? 1 : 0.5, duration: 0.3, ease: "power2.out" });
      gsap.to($(".keyframe-slider__marker", it), { scaleX: k === i ? 1 : 0, duration: 0.3, ease: "power2.out" });
    });
    const s = slides[i];
    if (!s) return;
    if (subtitle) typeScramble(subtitle, s.subtitle);
    // Vue <Transition mode="out-in">: fade the old title out, then the new one in
    const all = $$(".keyframe-slider__title-text", titleBox);
    all.slice(0, -1).forEach((t) => t.remove()); // drop titles still mid-transition
    const old = all[all.length - 1];
    gsap.killTweensOf(old);
    const swap = () => {
      if (active !== i) return; // a newer step already took over
      $$(".keyframe-slider__title-text", titleBox).forEach((t) => t.remove());
      const h2 = document.createElement("h2");
      h2.className = "keyframe-slider__title-text";
      [...(old?.attributes || [])].forEach((a) => a.name.startsWith("data-v-") && h2.setAttribute(a.name, ""));
      h2.textContent = s.title;
      titleBox.appendChild(h2);
      gsap.fromTo(h2, { opacity: 0 }, { opacity: 1, duration: 0.35, ease: "power1.out" });
    };
    if (old && old.textContent.trim() !== s.title) gsap.to(old, { opacity: 0, duration: 0.35, ease: "power1.in", onComplete: swap });
    else if (!old) swap();
  }

  gsap.matchMedia().add("(min-width: 1000px) and (prefers-reduced-motion: no-preference)", () => {
    const extra = () => (window.innerHeight * slides.length) / PIN_DIVISOR;
    pinHeight.style.minHeight = `calc(100svh + ${extra()}px)`;
    const st = ScrollTrigger.create({
      trigger: pinHeight, start: "top top", end: "bottom bottom",
      scrub: 1, pin: slider, pinSpacing: false, invalidateOnRefresh: true,
      onRefreshInit: () => { pinHeight.style.minHeight = `calc(100svh + ${extra()}px)`; },
      onUpdate: (self) => {
        gsap.set(progress, { scaleY: self.progress });
        gsap.set(bottom, { scaleX: self.progress });
        setActive(Math.min(Math.floor(self.progress * slides.length), slides.length - 1));
      },
    });
    setActive(0);
    return () => { st.kill(); pinHeight.style.minHeight = ""; };
  });

  // mobile accordion
  $$(".keyframe-slider__accordion-trigger", wrap).forEach((btn, i, all) => btn.addEventListener("click", () => {
    all.forEach((b, k) => {
      const li = b.closest(".keyframe-slider__accordion-item");
      li.setAttribute("data-active", String(k === i));
      b.setAttribute("aria-expanded", String(k === i));
      $(".keyframe-slider__accordion-panel", li).setAttribute("aria-hidden", String(k !== i));
    });
  }));
}
