// Two-step nav (Header.vue).
// Desktop: max-width interpolates from --max-nav-width (wide, wordmark logo) to the
// measured compact width over the first 1200px of scroll, eased with power4.out.
// The wordmark fades out over progress 0..0.4, the horse icon fades in over 0.4..1.
// Links scramble on hover. Mobile: hamburger toggles data-nav-status.
import { gsap, ScrollTrigger, isDesktop, scrollY, $, $$ } from "../core/env.js";
import { hoverScramble } from "../core/scramble.js";

const SCROLL_RANGE = 1200; // Hm
const MIN_WIDTH = 800;     // Wm
const EXTRA = 24;          // uM

export function initNav() {
  const nav = $("[data-twostep-nav]");
  if (!nav) return;
  const width = $(".twostep-nav__width", nav);
  const [wordmark, icon] = $$(".twostep-nav__logo", nav).length
    ? [$(".twostep-nav__logo", nav), $(".twostep-nav__logo-icon", nav)]
    : $$(".nav-icon-container > a", nav);
  const ease = gsap.parseEase("power4.out");

  const px = (v) => parseFloat(v) || 0;
  const rowWidth = (el) => {
    if (!el) return 0;
    const kids = [...el.children].filter((c) => getComputedStyle(c).display !== "none");
    const gap = px(getComputedStyle(el).columnGap);
    return kids.reduce((s, c) => s + c.offsetWidth, 0) + Math.max(0, kids.length - 1) * gap;
  };

  let maxW = 1200, compactW = 934;
  function measure() {
    maxW = px(getComputedStyle(nav).getPropertyValue("--max-nav-width")) || 1200;
    const top = $(".twostep-nav__top", nav), iconBox = $(".nav-icon-container", nav), desk = $(".twostep-nav__desktop-nav", nav);
    if (!top || !desk || getComputedStyle(desk).display === "none") return;
    const links = rowWidth($(".twostep-nav__desktop-links", desk)), btns = rowWidth($(".twostep-nav__desktop-buttons", desk));
    const ts = getComputedStyle(top), ds = getComputedStyle(desk), ws = getComputedStyle(width);
    const w = Math.ceil(iconBox.offsetWidth + px(ts.columnGap) + links + (links && btns ? px(ds.columnGap) : 0) + btns
      + px(ts.paddingLeft) + px(ts.paddingRight) + px(ws.paddingLeft) + px(ws.paddingRight) + EXTRA);
    compactW = Math.min(maxW, Math.max(MIN_WIDTH, w));
    nav.style.setProperty("--max-nav-width-scrolled", `${compactW}px`);
  }

  function render() {
    const y = scrollY();
    const p = y <= 2 ? 0 : ease(Math.min(1, y / SCROLL_RANGE));
    if (isDesktop()) gsap.set(width, { maxWidth: `${gsap.utils.interpolate(maxW, compactW, p)}px` });
    else gsap.set(width, { clearProps: "maxWidth" });
    const q = isDesktop() ? p : 0;
    if (wordmark) gsap.set(wordmark, { opacity: q < 0.4 ? 1 - q / 0.4 : 0 });
    if (icon) gsap.set(icon, { opacity: q < 0.4 ? 0 : (q - 0.4) / 0.6, pointerEvents: q < 0.4 ? "none" : "auto" });
  }

  measure();
  render();
  ScrollTrigger.create({ trigger: document.body, start: "top top", end: `+=${SCROLL_RANGE}`, onUpdate: render });
  window.addEventListener("resize", () => { measure(); render(); });
  document.fonts?.ready.then(() => { measure(); render(); });

  // hover scramble on desktop + mobile links
  $$(".twostep-nav__desktop-links .twostep-nav__desktop-link, .twostep-nav__link", nav).forEach((a) => {
    const label = a.classList.contains("twostep-nav__link") ? $(".twostep-nav__link-span", a) : a.lastChild;
    const text = label.textContent.trim();
    const target = label.nodeType === 3 ? (() => { const s = document.createElement("span"); s.textContent = text; label.replaceWith(s); return s; })() : label;
    a.addEventListener("mouseenter", () => isDesktop() && hoverScramble(target, text));
    a.addEventListener("mouseleave", () => { target._hoverStop?.(); target.textContent = text; });
  });

  // mobile menu
  const setOpen = (open) => nav.setAttribute("data-nav-status", open ? "active" : "not-active");
  $$("[data-nav-toggle]", nav).forEach((b) => b.addEventListener("click", () => {
    const mode = b.getAttribute("data-nav-toggle");
    setOpen(mode === "close" ? false : nav.getAttribute("data-nav-status") !== "active");
  }));
  document.addEventListener("keydown", (e) => e.key === "Escape" && setOpen(false));
}
