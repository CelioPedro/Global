// Rotating word in the intro statement (PageSectionText.vue).
// Every 1.75s: the box width tweens to the next word (0.7s power4.inOut) while a red "wipe"
// bar scales 0→1 from the left (0.35s power2.in), the word swaps, then the bar scales 1→0
// towards the right (0.35s power2.out).
// Markup: <span data-rotating-words="retailers, OEMs, global brands"> inside [data-rotating-title].
import { gsap, $$ } from "../core/env.js";

const STEP = 1.75;

export function initRotatingText() {
  $$("[data-rotating-words]").forEach((host) => {
    const words = host.getAttribute("data-rotating-words").split(",").map((w) => w.trim()).filter(Boolean);
    if (!words.length) return;

    host.textContent = "";
    const inner = document.createElement("span"); inner.className = "rotating-text__inner";
    const word = document.createElement("span"); word.className = "rotating-text__word";
    const measure = document.createElement("span"); measure.className = "rotating-text__measure";
    const wipe = document.createElement("span"); wipe.className = "rotating-text__wipe";
    inner.append(word, measure, wipe);
    host.appendChild(inner);
    host.style.display = "inline-block";
    host.style.position = "relative";

    let i = 0;
    word.textContent = words[0];
    measure.textContent = words[0];
    requestAnimationFrame(() => {
      inner.style.width = `${measure.getBoundingClientRect().width}px`;
      gsap.set(wipe, { scaleX: 0, transformOrigin: "left center" });
      if (words.length < 2) return;
      const next = () => {
        i = (i + 1) % words.length;
        const w = words[i];
        measure.textContent = w;
        gsap.to(inner, { width: measure.getBoundingClientRect().width, duration: 0.7, ease: "power4.inOut" });
        gsap.timeline()
          .to(wipe, { scaleX: 1, duration: 0.35, ease: "power2.in", transformOrigin: "left center", onComplete: () => { word.textContent = w; } })
          .to(wipe, { scaleX: 0, duration: 0.35, ease: "power2.out", transformOrigin: "right center" });
        gsap.delayedCall(STEP, next);
      };
      gsap.delayedCall(STEP, next);
    });
  });
}
