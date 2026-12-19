// Text "scramble" effects used across the site.

const LOWER = "abcdefghijklmnopqrstuvwxyz";
const UPPER_NUM = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
const rand = (set) => set[Math.floor(Math.random() * set.length)];

/**
 * Typewriter scramble (AnimatedScrambleLabel): reveals the text left to right; each
 * letter first shows `scramblesPerLetter` random lowercase letters. One step every `tickMs`.
 */
export function typeScramble(el, text, { tickMs = 15, scramblesPerLetter = 1, onDone } = {}) {
  if (el._scrambleTimer) clearTimeout(el._scrambleTimer);
  let i = 0, n = 0;
  const step = () => {
    const ch = text[i];
    if (ch === undefined) { el.textContent = text; el._scrambleTimer = null; onDone?.(); return; }
    if (ch === " ") { el.textContent = text.slice(0, i + 1); i++; n = 0; }
    else if (n < scramblesPerLetter) { n++; el.textContent = text.slice(0, i) + rand(LOWER); }
    else { i++; n = 0; el.textContent = text.slice(0, i); }
    el._scrambleTimer = setTimeout(step, tickMs);
  };
  el.textContent = "";
  step();
}

/**
 * Decode scramble (product categories list, stack slider title): every character starts
 * random (A-Z0-9) and settles left to right over `durationMs`, updating every `tickMs`.
 * `render(strings)` receives the current frame for each input string.
 */
export function decodeScramble(strings, render, { durationMs = 450, tickMs = 30 } = {}) {
  const steps = Math.max(1, Math.round(durationMs / tickMs));
  let k = 0;
  const id = setInterval(() => {
    k++;
    const p = k / steps;
    render(strings.map((s) => {
      const settled = Math.floor(p * s.length);
      let out = "";
      for (let i = 0; i < s.length; i++) out += s[i] === " " ? " " : i < settled ? s[i] : rand(UPPER_NUM);
      return out;
    }));
    if (k >= steps) { clearInterval(id); render(strings.slice()); }
  }, tickMs);
  return () => clearInterval(id);
}

/**
 * Hover scramble for short labels (nav links, pills): every character cycles through random
 * glyphs and resolves left to right. Keeps the element width stable.
 */
export function hoverScramble(el, text = el.textContent, { durationMs = 320, tickMs = 24 } = {}) {
  if (el._hoverStop) el._hoverStop();
  el._hoverStop = decodeScramble([text], ([s]) => { el.textContent = s; }, { durationMs, tickMs });
}

/** Scramble-on-view for every `.animated-scramble-label` (threshold .25, once). */
export function initScrambleLabels(root = document) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      const target = e.target._scrambleTarget;
      typeScramble(target, e.target._scrambleText);
    });
  }, { threshold: 0.25 });

  root.querySelectorAll(".animated-scramble-label").forEach((label) => {
    if (label.closest(".hero-split")) return; // hero labels are hover-driven
    const target = [...label.children].reverse().find((c) => !c.classList.contains("animated-scramble-label__indicator")) || label;
    const text = (target.textContent || "").trim();
    if (!text) return;
    label._scrambleTarget = target;
    label._scrambleText = text;
    target.textContent = " ";
    io.observe(label);
  });
}
