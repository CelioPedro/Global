// Services tabs / accordion with image (PageSectionTabs.vue).
// The motion is pure CSS driven by data attributes; JS only runs the state machine:
//   idle → fade-out (250ms, old item has data-leaving) → expand (200ms, new item has
//   data-expanding) → fade-in (250ms, data-entering) → idle.
// The image cross-fades with the Vue "image-fade" transition (0.6s opacity + scale 1→1.05).
import { $, $$ } from "../core/env.js";

const FADE = 250;   // ni
const EXPAND = 200; // Db

export function initTabs() {
  $$(".tabs-section").forEach((section) => {
    const items = $$(".tabs-section__info-item", section);
    const slideWrap = $(".tabs-section__image-wrap", section);
    // image per tab: first one is in the markup, the others come from content.json (see data-images)
    const images = JSON.parse(section.getAttribute("data-images") || "[]");
    let active = items.findIndex((li) => li.getAttribute("data-active") === "true");
    let phase = "idle";
    setTimeout(() => section.setAttribute("data-initial", "false"), 1500);

    const setPhase = (p) => { phase = p; section.setAttribute("data-transitioning", p); };
    const flags = (prev, next) => items.forEach((li, i) => {
      li.setAttribute("data-active", String(i === active));
      li.setAttribute("data-leaving", String(phase === "fade-out" && i === prev));
      li.setAttribute("data-expanding", String(phase === "expand" && i === next));
      li.setAttribute("data-entering", String(phase === "fade-in" && i === next));
      $(".tabs-section__trigger", li).setAttribute("aria-expanded", String(i === active));
      $(".tabs-section__trigger", li).setAttribute("aria-disabled", String(phase !== "idle"));
      $(".tabs-section__panel", li).setAttribute("aria-hidden", String(i !== active));
    });

    function swapImage(src, alt) {
      if (!slideWrap || !src) return;
      const old = $(".tabs-section__image-slide", slideWrap);
      const neu = old.cloneNode(true);
      const img = $("img", neu); img.src = src; img.alt = alt;
      // Vue <Transition name="image-fade">
      old.classList.add("image-fade-leave-from", "image-fade-leave-active");
      neu.classList.add("image-fade-enter-from", "image-fade-enter-active");
      slideWrap.appendChild(neu);
      requestAnimationFrame(() => requestAnimationFrame(() => {
        old.classList.replace("image-fade-leave-from", "image-fade-leave-to");
        neu.classList.replace("image-fade-enter-from", "image-fade-enter-to");
      }));
      setTimeout(() => { old.remove(); neu.classList.remove("image-fade-enter-active", "image-fade-enter-to"); }, 650);
    }

    function go(next) {
      if (next === active || phase !== "idle") return;
      const prev = active;
      setPhase("fade-out"); flags(prev, next);
      setTimeout(() => {
        active = next; setPhase("expand"); flags(prev, next);
        const t = images[next]; if (t) swapImage(t.src, t.alt);
        setTimeout(() => {
          setPhase("fade-in"); flags(prev, next);
          setTimeout(() => { setPhase("idle"); flags(prev, next); }, FADE);
        }, EXPAND);
      }, FADE);
    }

    items.forEach((li, i) => $(".tabs-section__trigger", li).addEventListener("click", () => go(i)));
  });
}
