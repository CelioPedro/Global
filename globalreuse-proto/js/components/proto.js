// Global Reuse prototype: behaviour for the sections added on top of the Registix template.
// • Stats: numbers count up once in view (1.6s power3.out) with the scramble feel of the labels.
// • FAQ: one item open at a time (CSS grid-rows 0fr → 1fr transition).
// • Form: 2 steps with validation, progress bar, and a local "thank you" state (sends nothing).
import { gsap, $, $$, reducedMotion } from "../core/env.js";

const fmt = (n, thousands) => (thousands ? Math.round(n).toLocaleString("pt-BR") : String(Math.round(n)));

export function initStats() {
  const nums = $$("[data-count]");
  if (!nums.length) return;
  const io = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return;
    io.unobserve(e.target);
    const el = e.target, to = +el.dataset.count, suf = el.dataset.suffix || "", th = el.dataset.thousands === "true";
    if (reducedMotion()) { el.textContent = fmt(to, th) + suf; return; }
    const o = { v: 0 };
    gsap.to(o, { v: to, duration: 1.6, ease: "power3.out", onUpdate: () => (el.textContent = fmt(o.v, th) + suf) });
  }), { threshold: 0.4 });
  nums.forEach((n) => io.observe(n));
}

export function initFaq() {
  const items = $$(".gr-faq__item");
  items.forEach((item) => $(".gr-faq__q", item).addEventListener("click", () => {
    const open = item.getAttribute("data-open") !== "true";
    items.forEach((o) => { o.setAttribute("data-open", "false"); $(".gr-faq__q", o).setAttribute("aria-expanded", "false"); });
    item.setAttribute("data-open", String(open));
    $(".gr-faq__q", item).setAttribute("aria-expanded", String(open));
  }));
}

export function initForm() {
  const form = $("[data-gr-form]");
  if (!form) return;
  let step = 1;
  const steps = $$("[data-step]", form);
  const set = (n) => {
    step = n;
    form.setAttribute("data-step-current", String(n));
    steps.forEach((s) => s.classList.toggle("is--active", +s.dataset.step === n));
    $("[data-progress]", form).style.width = `${n * 50}%`;
    $("[data-step-num]", form).textContent = `0${n} / 02`;
    $("[data-next]", form).textContent = n === 2 ? "Solicitar avaliação →" : "Continuar →";
    if (!reducedMotion()) gsap.from($$(".gr-form__field", steps[n - 1]), { y: 12, autoAlpha: 0, duration: 0.4, stagger: 0.06, ease: "power2.out" });
  };
  const valid = () => {
    let ok = true;
    $$("input, select", steps[step - 1]).forEach((f) => {
      const bad = !f.value.trim() || (f.type === "email" && !/^\S+@\S+\.\S+$/.test(f.value));
      f.closest(".gr-form__field").classList.toggle("is--error", bad);
      if (bad) ok = false;
    });
    return ok;
  };
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!valid()) return;
    if (step === 1) return set(2);
    form.classList.add("is--done");
  });
  $("[data-back]", form).addEventListener("click", () => set(1));
  set(1);
}
