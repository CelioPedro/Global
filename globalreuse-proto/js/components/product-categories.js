// Product categories accordion + 3D model videos (PageSectionProductCategoriesAccordion.vue).
// • Clicking a category (or the ←/→ media arrows) starts a 600ms switch:
//   media slots get is--outgoing-up / is--incoming-from-below (CSS transitions), all videos
//   are synced to the current playback time so the turntable keeps its angle.
// • Accordion rows tween their height (0.5s back.out(1.4)) between "button only" and
//   "button + description".
// • The spec list ("REFRIGERATORS / WASHING MACHINES…") decodes from random A–Z0–9 glyphs
//   in 450ms (30ms ticks).
import { gsap, reducedMotion, $, $$ } from "../core/env.js";
import { decodeScramble } from "../core/scramble.js";

const SWITCH_MS = 600;     // Xm
const ROW_EASE = "back.out(1.4)"; // Km
const ROW_DUR = 0.5;       // Ym

export function initProductCategories() {
  const section = $(".product-categories");
  if (!section || !$(".product-categories__tabs", section)) return;
  const rows = $$(".product-categories__accordion-item", section);
  const tabs = rows.map((r) => $(".product-categories__tab", r));
  const slots = $$(".product-categories__media-slot", section);
  const videos = slots.map((s) => $("video", s));
  const list = $(".product-categories__video-list-overlay", section);
  // per category spec list, parsed from content.json → data-lists on the section
  const lists = JSON.parse(section.getAttribute("data-lists") || "[]");
  let current = Math.max(0, rows.findIndex((r) => r.getAttribute("data-active") === "true"));
  let switching = false;
  let stopDecode = null;

  const rowHeights = (row) => {
    const btn = $(".product-categories__tab", row);
    const cs = getComputedStyle(btn);
    const buttonH = Math.ceil(Math.max(btn.scrollHeight, btn.getBoundingClientRect().height) + (parseFloat(cs.marginTop) || 0) + (parseFloat(cs.marginBottom) || 0) + 20);
    const inner = $("[data-product-cat-inner]", row);
    return { buttonH, openH: buttonH + (inner ? Math.ceil(inner.getBoundingClientRect().height) : 0) };
  };
  const layoutRows = (activeIdx, animate = true) => rows.forEach((row, i) => {
    const on = i === activeIdx;
    row.setAttribute("data-active", String(on));
    row.classList.toggle("is--active", on);
    tabs[i].classList.toggle("is--active", on);
    tabs[i].setAttribute("aria-expanded", String(on));
    const { buttonH, openH } = rowHeights(row);
    const h = on ? openH : buttonH;
    gsap.killTweensOf(row);
    if (!animate || reducedMotion()) row.style.height = `${h}px`;
    else gsap.to(row, { height: h, duration: ROW_DUR, ease: ROW_EASE, overwrite: true });
  });

  const slotClass = (i, phase, from, to) => {
    slots[i].classList.remove("is--center", "is--below", "is--outgoing-up", "is--incoming-from-below", "is--instant");
    if (phase === "idle") slots[i].classList.add(i === to ? "is--center" : "is--below");
    else slots[i].classList.add(i === from ? "is--outgoing-up" : i === to ? "is--incoming-from-below" : "is--below");
  };

  function renderList(idx) {
    if (!list) return;
    stopDecode?.();
    const items = lists[idx] || [];
    list.innerHTML = items.map(() => '<li class="product-categories__video-list-item"></li>').join("");
    [...list.children].forEach((li) => [...list.attributes].forEach((a) => a.name.startsWith("data-v-") && li.setAttribute(a.name, "")));
    stopDecode = decodeScramble(items, (frame) => frame.forEach((t, k) => { if (list.children[k]) list.children[k].textContent = t; }), { durationMs: 450, tickMs: 30 });
  }

  function go(next) {
    if (switching || next === current) return;
    switching = true;
    renderList(next);
    const t = videos[current]?.currentTime || 0;
    videos.forEach((v) => { if (v) v.currentTime = t; });
    videos[next]?.play().catch(() => {});
    const prev = current;
    slots.forEach((_, i) => slotClass(i, "switch", prev, next));
    layoutRows(next);
    setTimeout(() => {
      current = next;
      slots.forEach((_, i) => { slotClass(i, "idle", prev, next); if (i !== next) slots[i].classList.add("is--instant"); });
      requestAnimationFrame(() => requestAnimationFrame(() => slots.forEach((s) => s.classList.remove("is--instant"))));
      switching = false;
    }, SWITCH_MS);
  }

  tabs.forEach((tab, i) => tab.addEventListener("click", () => go(i)));
  $(".product-categories__media-nav.next", section)?.addEventListener("click", () => go((current + 1) % rows.length));
  $(".product-categories__media-nav.previous", section)?.addEventListener("click", () => go((current - 1 + rows.length) % rows.length));

  videos.forEach((v) => { if (v) { v.muted = true; v.loop = true; } });
  const io = new IntersectionObserver((e) => e[0]?.isIntersecting && videos.forEach((v) => v?.play().catch(() => {})), { threshold: 0.25 });
  io.observe($(".product-categories__video-area", section) || section);

  layoutRows(current, false);
  document.fonts?.ready.then(() => !switching && layoutRows(current, false));
  let t; window.addEventListener("resize", () => { clearTimeout(t); t = setTimeout(() => layoutRows(current, false), 200); });
}
