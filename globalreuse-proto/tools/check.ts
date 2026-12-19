// Smoke test for the prototype: form steps, FAQ toggle, footer. Screenshots go to ../.reanimate/globalreuse/check/.
import { chromium } from "C:/Users/celio/.claude/skills/reanimate/scripts/node_modules/playwright/index.mjs";
const out = "../.reanimate/globalreuse/check";
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
const errs: string[] = [];
p.on("pageerror", (e) => errs.push(String(e)));
p.on("console", (m) => m.type() === "error" && errs.push(m.text()));
await p.goto("http://localhost:5181/");
await p.waitForTimeout(9000);

// drive the form through the DOM (Lenis fights Playwright's own scroll-into-view)
const form = await p.evaluate(async () => {
  const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
  const q = (s: string) => document.querySelector(s) as HTMLInputElement;
  const next = () => (q("[data-gr-form] [data-next]") as any).click();
  next(); await wait(200);
  const emptyErrors = document.querySelectorAll(".gr-form__field.is--error").length;
  q("#nome").value = "Teste"; q("#empresa").value = "Empresa"; q("#telefone").value = "11999999999";
  next(); await wait(500);
  const step = q("[data-gr-form]").getAttribute("data-step-current");
  q("#email").value = "teste@empresa.com.br"; (q("select[name=material]") as any).selectedIndex = 2; q("#cidade").value = "São Paulo / SP";
  next(); await wait(300);
  return { emptyErrors, stepAfterFirst: step, done: q("[data-gr-form]").classList.contains("is--done") };
});

const faq = await p.evaluate(async () => {
  (document.querySelectorAll(".gr-faq__q")[2] as HTMLElement).click();
  await new Promise((r) => setTimeout(r, 400));
  return [...document.querySelectorAll(".gr-faq__item")].map((i) => i.getAttribute("data-open")).join(",");
});

const formTop = await p.evaluate(() => document.querySelector("#avaliacao")!.getBoundingClientRect().top + scrollY);
await p.mouse.wheel(0, formTop + 150);
await p.waitForTimeout(2500);
await p.screenshot({ path: `${out}/form-done.png` });
await p.mouse.wheel(0, 6000);
await p.waitForTimeout(3000);
await p.screenshot({ path: `${out}/footer.png` });

console.log(JSON.stringify({ form, faq, errors: errs }));
await b.close();
