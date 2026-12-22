// Global Reuse prototype (Registix template) — entry point.
// Order mirrors the original app: smooth scroll + preloader first, then every section.
import { ScrollTrigger, afterPreloader } from "./core/env.js";
import { initSmoothScroll } from "./core/smooth-scroll.js";
import { initScrambleLabels } from "./core/scramble.js";
import { initPreloader } from "./components/preloader.js";
import { initNav } from "./components/nav.js";
import { initHeroSplit } from "./components/hero-split.js";
import { initRotatingText } from "./components/rotating-text.js";
import { initKeyframeSlider } from "./components/keyframe-slider.js";
import { initCycle } from "./components/cycle.js";
import { initLazyMedia } from "./components/lazy-media.js";
import { initVideoDock } from "./components/video-dock.js";
import { initTabs } from "./components/tabs.js";
import { initLogoMarquee } from "./components/logo-marquee.js";
import { initTestimonials } from "./components/testimonials.js";
import { initProductCategories } from "./components/product-categories.js";
import { initStories } from "./components/stories.js";
import { initStackSlider } from "./components/stack-slider.js";
import { initMatrixGrids } from "./components/matrix-grid.js";
import { initFooter } from "./components/footer.js";
import { initStats, initFaq, initForm } from "./components/proto.js";

const safe = (name, fn) => { try { fn(); } catch (e) { console.error(`[clone] ${name} failed`, e); } };

initSmoothScroll();
safe("preloader", initPreloader);
safe("nav", initNav);
safe("hero", initHeroSplit);
safe("matrix", initMatrixGrids);
safe("lazy media", initLazyMedia);

afterPreloader(() => {
  safe("scramble labels", initScrambleLabels);
  safe("rotating text", initRotatingText);
  safe("keyframe slider", initKeyframeSlider);
  safe("video dock", initVideoDock);
  safe("tabs", initTabs);
  safe("cycle", initCycle);
  safe("logo marquee", initLogoMarquee);
  safe("testimonials", initTestimonials);
  safe("product categories", initProductCategories);
  safe("stories", initStories);
  safe("stack slider", initStackSlider);
  safe("footer", initFooter);
  safe("stats", initStats);
  safe("faq", initFaq);
  safe("form", initForm);
  requestAnimationFrame(() => ScrollTrigger.refresh());
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
});
