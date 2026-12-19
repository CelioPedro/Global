// Video preloader (Preloader.vue, "video-mode").
// 1. #app is pushed down 25dvh, the video frame slides in from yPercent 120.
// 2. the preloader video plays to its end.
// 3. frame leaves to yPercent -120 (0.7s power2.inOut), short hold,
//    then the whole container goes to y -100% while #app comes back to 0 (0.9s power2.inOut).
// 4. body.preloader-complete + "preloader-complete" event.
import { gsap } from "../core/env.js";
import { lockScroll } from "../core/smooth-scroll.js";

const VIDEO_ENTER = 0.8;   // s   frame entrance
const VIDEO_OUT = 0.7;     // s   (ql = 700ms)
const LOGO_HOLD = 0.3;     // s   hold between video out and container exit
const CONTAINER_OUT = 0.9; // s   (nr = 900ms)
const APP_OFFSET = "25dvh"; // Vm

/** Skip the preloader on repeat visits within the same tab (set to false to always play). */
const ONCE_PER_SESSION = false;

export function initPreloader() {
  const container = document.querySelector(".preloader-container");
  const frame = container?.querySelector(".video-preloader__layer-one");
  const video = container?.querySelector(".preloader-video");
  const app = document.getElementById("app");

  const finish = () => {
    lockScroll(false);
    container && (container.style.display = "none");
    gsap.set(app, { clearProps: "transform" });
    document.body.classList.add("preloader-ready", "preloader-complete");
    document.dispatchEvent(new CustomEvent("preloader-complete"));
  };

  const skip = !container || !video || window.matchMedia("(prefers-reduced-motion: reduce)").matches
    || (ONCE_PER_SESSION && sessionStorage.getItem("preloader-seen"));
  document.body.classList.remove("preloader-complete");
  if (skip) { finish(); return; }
  sessionStorage.setItem("preloader-seen", "1");

  window.scrollTo(0, 0);
  lockScroll(true);
  container.style.cssText = "";
  gsap.set(container, { y: 0, display: "block" });
  gsap.set(app, { y: APP_OFFSET });
  gsap.set(frame, { yPercent: 120 });
  gsap.to(frame, { yPercent: 0, duration: VIDEO_ENTER, ease: "power2.out" });

  let ended = false;
  const out = () => {
    if (ended) return;
    ended = true;
    gsap.timeline({ onComplete: finish })
      .to(frame, { yPercent: -120, duration: VIDEO_OUT, ease: "power2.inOut" })
      .to({}, { duration: LOGO_HOLD })
      .to(container, { y: "-100%", duration: CONTAINER_OUT, ease: "power2.inOut" })
      .to(app, { y: 0, duration: CONTAINER_OUT, ease: "power2.inOut" }, "<");
  };

  video.muted = true;
  video.currentTime = 0;
  video.addEventListener("ended", out, { once: true });
  video.addEventListener("timeupdate", () => {
    if (Number.isFinite(video.duration) && video.currentTime >= video.duration - 0.06) out();
  });
  video.play().then(() => {
    // safety net: duration + 100ms, like the original
    if (Number.isFinite(video.duration)) setTimeout(out, video.duration * 1000 + 100);
  }).catch(() => setTimeout(out, 250));
  setTimeout(out, 15000); // never block the page
}
