// Footer reveal (Footer.vue + footer parallax plugin + LogoFooter.vue).
// • Desktop: the footer sits under the CTA; while its wrapper scrolls from
//   "top bottom" to "top top" the inner moves yPercent -25 → 0 and a black overlay fades 1 → 0.
// • The REGISTIX wordmark letters (9 groups) rise from y 45 → 0, 1.2s expo.out, 0.04s apart,
//   every time the logo trigger enters the viewport (reset when it leaves).
// • Footer labels ([data-footer-scramble]) scramble on view.
import { gsap, ScrollTrigger, reducedMotion, $, $$ } from "../core/env.js";
import { typeScramble } from "../core/scramble.js";

export function initFooter() {
  const wrap = $("[data-footer-parallax]");
  if (!wrap) return;
  const inner = $("[data-footer-parallax-inner]", wrap);
  const dark = $("[data-footer-parallax-dark]", wrap);
  document.body.classList.add("footer-ready");

  gsap.matchMedia().add("(min-width: 1000px)", () => {
    inner && gsap.set(inner, { yPercent: -25 });
    const tl = gsap.timeline({ scrollTrigger: { trigger: wrap, start: "clamp(top bottom)", end: "clamp(top top)", scrub: true } });
    inner && tl.to(inner, { yPercent: 0, ease: "linear" });
    dark && tl.fromTo(dark, { opacity: 1 }, { opacity: 0, ease: "linear" }, "<");
    return () => { inner && gsap.set(inner, { yPercent: 0 }); dark && gsap.set(dark, { opacity: 0 }); };
  });

  // wordmark letters
  const letters = $$(".footer-logo .logo-letter", wrap);
  const trigger = $("[data-logo-scroll-trigger]", wrap) || wrap;
  if (letters.length && !reducedMotion()) {
    gsap.set(letters, { y: 45 });
    const tl = gsap.timeline({ paused: true });
    letters.forEach((l, i) => tl.fromTo(l, { y: 45 }, { y: 0, duration: 1.2, ease: "expo.out" }, i * 0.04));
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting) tl.restart();
      else { tl.pause(0); gsap.set(letters, { y: 45 }); }
    }, { threshold: 0.01 }).observe(trigger);
  }

  // label scramble
  const io = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return;
    io.unobserve(e.target);
    typeScramble(e.target, e.target.getAttribute("data-original-title") || e.target.textContent);
  }), { threshold: 0.25 });
  $$("[data-footer-scramble]", wrap).forEach((el) => io.observe(el));
}
