// Mini video dock ("How it works" preview inside the keyframe slider, MiniVideoDockPlayer.vue).
// The preview loops a muted Vimeo background clip; clicking opens the full video in a
// fullscreen overlay (Vimeo player). Esc / click outside closes it.
import { gsap, $$ } from "../core/env.js";
import { lockScroll } from "../core/smooth-scroll.js";

const FULL_VIDEO = "https://player.vimeo.com/video/1198789071?autoplay=1&dnt=1";

export function initVideoDock() {
  $$(".mini-video-dock__preview--clickable").forEach((preview) => {
    preview.style.cursor = "pointer";
    preview.addEventListener("click", () => open(preview.closest("[data-video-url]")?.getAttribute("data-video-url") || FULL_VIDEO));
  });
}

function open(src) {
  const overlay = document.createElement("div");
  overlay.className = "clone-video-modal";
  // local mp4 (own renders) plays in a <video>; anything else is an embed URL (Vimeo)
  const media = /\.mp4(\?|$)/.test(src)
    ? `<video src="${src}" autoplay loop muted playsinline controls style="width:100%;height:100%;object-fit:contain;background:#000"></video>`
    : `<iframe src="${src}" allow="autoplay; fullscreen" allowfullscreen></iframe>`;
  overlay.innerHTML = `<div class="clone-video-modal__frame">${media}</div><button class="clone-video-modal__close" aria-label="Fechar vídeo">×</button>`;
  document.body.appendChild(overlay);
  lockScroll(true);
  gsap.fromTo(overlay, { opacity: 0 }, { opacity: 1, duration: 0.4, ease: "power2.out" });
  gsap.fromTo(overlay.firstElementChild, { scale: 0.9 }, { scale: 1, duration: 0.6, ease: "power3.out" });
  const close = () => {
    document.removeEventListener("keydown", onKey);
    gsap.to(overlay, { opacity: 0, duration: 0.3, onComplete: () => { overlay.remove(); lockScroll(false); } });
  };
  const onKey = (e) => e.key === "Escape" && close();
  document.addEventListener("keydown", onKey);
  overlay.addEventListener("click", (e) => (e.target === overlay || e.target.classList.contains("clone-video-modal__close")) && close());
}
