// Builds index.html for the Global Reuse prototype from template.html (the Registix clone DOM).
// Run: bun tools/adapt.ts   (from the globalreuse-proto folder)
// The template's layout, CSS and media are reused as placeholders; every text comes from CONTENT below.
import { chromium } from "C:/Users/celio/.claude/skills/reanimate/scripts/node_modules/playwright/index.mjs";
import { pathToFileURL } from "url";
import { writeFileSync, readFileSync, existsSync, readdirSync, mkdirSync } from "fs";
import { resolve, dirname, relative, join } from "path";

const WHATSAPP = "https://wa.me/5511930380140";

const CONTENT = {
  title: "Global Reuse — Compra de ativos e gerenciamento de resíduos corporativos",
  description: "Compramos máquinas, estoques parados e ativos de TI da sua empresa e damos a destinação correta, com documentação e rastreabilidade em todo o Brasil.",
  nav: {
    links: [["Serviços", "#servicos"], ["Como funciona", "#como-funciona"], ["Setores", "#setores"], ["Quem somos", "#faq"]],
    buttons: [["Avaliação gratuita", "#avaliacao"], ["WhatsApp", WHATSAPP]],
  },
  hero: [
    { title: "Vender", subtitle: "Compramos ativos, máquinas e estoques da sua empresa", pills: ["Máquinas usadas", "Estoque parado"], href: "#servicos", img: "hero-vender" },
    { title: "Destinar", subtitle: "Destinação certificada com MTR, CDF e LGPD", pills: ["ITAD", "Logística reversa"], href: "#como-funciona", img: "hero-destinar" },
  ],
  rotating: {
    words: "máquinas paradas, estoque obsoleto, sucata metálica, ativos de TI",
    lines: ["Transformamos {w}", "em caixa para a sua empresa, com", "destinação documentada e rastreável."],
  },
  stats: [
    { n: 499, suffix: "+", label: "Empresas atendidas" },
    { n: 9978, suffix: "+", label: "Toneladas destinadas", thousands: true },
    { n: 10, suffix: "+", label: "Anos de experiência" },
    { n: 100, suffix: "%", label: "Documentação completa" },
  ],
  process: {
    dock: "Como funciona",
    steps: [
      ["Entrada dos dados", "Você nos envia a lista ou o inventário dos itens, fotos e o local da retirada. Leva poucos minutos."],
      ["Avaliação técnica", "Analisamos valor de mercado, logística e a documentação aplicável a cada material do lote."],
      ["Proposta formal", "Em até 48 horas úteis você recebe uma proposta por escrito, com condições, prazos e pagamento."],
      ["Retirada e pagamento", "Retiramos com equipe própria, pagamos conforme combinado e entregamos NF, MTR e CDF."],
    ],
  },
  tabs: [
    ["Compra de ativos", "Avaliamos e compramos equipamentos industriais, máquinas, estoques parados e lotes mistos em todo o Brasil, com proposta formal em até 48h úteis e pagamento na retirada."],
    ["ITAD e LGPD", "Disposição segura de ativos de TI: sanitização de dados certificada por mídia, conformidade com a LGPD, revenda do que tem valor e reciclagem responsável do restante."],
    ["Documentação", "MTR, CDF, notas de retorno e laudos quando a operação exige. Cada etapa é rastreável e pronta para auditoria, alinhada à PNRS, IBAMA, CETESB, SIGOR e R2v3."],
  ],
  marquee: {
    title: "Conformidade com os principais órgãos e padrões",
    badges: ["IBAMA", "CONAMA", "CETESB", "SIGOR", "R2v3", "PNRS", "LGPD", "MTR", "CDF"],
  },
  testimonials: [
    ["“A Global Reuse resolveu toda a desmobilização do nosso data center em menos de uma semana, com toda a documentação que precisávamos para auditoria.”", "Carlos M., Gerente de TI", "Empresa de Tecnologia"],
    ["“Precisávamos de sanitização de dados certificada para atender à LGPD. A Global Reuse entregou os certificados individuais por mídia, exatamente como o compliance exigia.”", "Fernanda R., Diretora de Compliance", "Instituição Financeira"],
    ["“Contratamos o gerenciamento de resíduos de 3 filiais ao mesmo tempo. A logística foi impecável e recebemos toda a documentação em tempo recorde.”", "Roberto S., Coordenador de Facilities", "Rede de Varejo"],
  ],
  categories: {
    label: "Materiais que compramos",
    // one per media slot. The template has 8 (fridge, palette, strimmers, gm-pallet, coffee, grill, couch, excavator);
    // extra items get a cloned row + slot, so every item needs its own image in assets/gr (see CAT_FILES)
    items: [
      ["Linha branca e eletro", "Refrigeradores, lavadoras e eletrodomésticos de lojas, assistências e centros de distribuição.", ["Refrigeradores", "Lavadoras e secadoras", "Freezers", "Fogões e fornos", "Lotes de assistência técnica"]],
      ["Estoque parado", "Lotes encalhados, obsoletos e materiais de almoxarifado com baixa fiscal documentada.", ["Estoque obsoleto", "Itens de almoxarifado", "Sobras de produção", "Devoluções", "Embalagens fechadas"]],
      ["Equipamentos e ferramentas", "Ferramentas profissionais, motores, compressores e geradores avaliados tecnicamente.", ["Ferramentas elétricas", "Compressores", "Geradores", "Motores", "Bombas e esteiras"]],
      ["Lotes mistos", "Paletes com categorias variadas, avaliados em conjunto para uma única proposta.", ["Paletes mistos", "Materiais de reforma", "Sobras de obra", "Mercadoria avariada", "Itens diversos"]],
      ["Eletroeletrônicos e TI", "Notebooks, servidores e eletrônicos corporativos com sanitização de dados (ITAD).", ["Notebooks e desktops", "Servidores e storage", "Redes e telecom", "Celulares corporativos", "Periféricos"]],
      ["Sucata metálica", "Ferrosos e não ferrosos com pesagem aberta e documentação ambiental conforme a operação.", ["Aço e ferro", "Alumínio", "Cobre e latão", "Inox", "Cabos e fios"]],
      ["Mobiliário corporativo", "Desmobilização de escritórios, plantas e filiais, com inventário de cada item.", ["Mesas e estações", "Cadeiras", "Armários e arquivos", "Divisórias", "Equipamentos de copa"]],
      ["Máquinas industriais", "Tornos, injetoras, prensas, CNC e linhas produtivas com desmontagem e logística.", ["Tornos e CNC", "Injetoras", "Prensas", "Linhas produtivas", "Compressores industriais"]],
      ["Máquinas pesadas", "Máquinas de obra e movimentação de carga, retiradas com transporte especializado.", ["Escavadeiras", "Empilhadeiras", "Retroescavadeiras", "Pás carregadeiras", "Guindastes e plataformas"]],
    ],
  },
  stories: {
    title: "Conteúdo e cases",
    news: [
      ["Case", "Data center desmobilizado em menos de uma semana", "Ler o case"],
      ["Guia", "MTR e CDF: o que sua empresa precisa saber", "Ler o guia"],
      ["ITAD", "Sanitização de dados com certificado por mídia", "Saiba mais"],
      ["Guia", "R2v3: o padrão mundial de reciclagem responsável", "Ler o guia"],
      ["Case", "3 filiais atendidas ao mesmo tempo, com toda a documentação", "Ler o case"],
      ["Economia circular", "Reuso antes de reciclar: como geramos valor", "Saiba mais"],
      ["Guia", "Como vender o estoque parado da sua empresa", "Ler o guia"],
      ["Case", "Desmobilização de planta industrial em 7 dias úteis", "Ler o case"],
    ],
  },
  sectors: {
    title: "Setores atendidos",
    text: "Indústria, saúde, tecnologia, varejo, construção e energia. Atendemos plantas, CDs, filiais e obras em todo o Brasil, conforme o porte de cada lote.",
    button: ["Ver todos os setores", "#setores"],
    labels: ["Indústria de manufatura", "Tecnologia e escritórios", "Varejo e logística", "Construção e mineração", "Óleo e gás"],
  },
  faq: [
    ["Quem pode vender materiais ou equipamentos para a Global Reuse?", "Atendemos apenas empresas e organizações. Compramos e retiramos ativos, estoque e sucata gerados na indústria, em reformas ou em desmobilizações, sempre com NF e cadastro compatível."],
    ["Quais materiais vocês avaliam?", "Equipamentos industriais, máquinas operatrizes, sucata ferrosa e não ferrosa, estoque parado, ativos corporativos e resíduos industriais com destinação correta conforme a PNRS."],
    ["O que são MTR e CDF?", "MTR é o Manifesto de Transporte de Resíduos e CDF é o Certificado de Destinação Final. São os documentos de rastreamento obrigatórios quando o material é resíduo sujeito a transporte e destino licenciados."],
    ["A Global Reuse atende ao padrão internacional R2v3?", "Sim. A operação é alinhada às diretrizes do R2v3 (Responsible Recycling), referência mundial em reciclagem responsável de eletrônicos, em conjunto com PNRS, IBAMA, CETESB e SIGOR."],
    ["Qual o prazo da proposta e da retirada?", "A proposta por escrito sai em até 48 horas úteis. Da aprovação ao pagamento na retirada, a maioria dos lotes leva de 3 a 7 dias úteis, conforme cidade e volume."],
    ["Qual a abrangência de atendimento?", "Todo o Brasil, com maior presença no Sudeste, Sul e Nordeste e parcerias estaduais de transporte quando necessário."],
  ],
  form: {
    label: "Avaliação gratuita",
    title: "Solicite sua avaliação",
    bullets: ["Atendimento exclusivo para empresas", "MTR e CDF quando a operação exige", "Proposta formal em até 48h úteis", "Pagamento combinado na retirada", "Cobertura em todo o território nacional"],
  },
  // full cycle (tools/blender/cycle_world.py): [title, text, route]
  cycle: {
    label: "Ciclo completo",
    title: "Da coleta à destinação final",
    text: "Cada etapa é documentada e rastreável, para a destinação correta e lucrativa dos materiais da sua empresa.",
    hint: "Role para percorrer o ciclo",
    steps: [
      ["Geração e coleta", "Coletamos resíduos industriais e equipamentos obsoletos na sua empresa.", "Coleta"],
      ["Central de processamento", "Triagem rigorosa, teste de funcionalidade e descaracterização segura de dados e marcas.", "Triagem"],
      ["Avaliação para reúso e recuperação", "Equipamentos em funcionamento ou recondicionáveis são testados e certificados para prolongar a vida útil.", "Rota de reúso"],
      ["Mercado secundário", "Os ativos são revendidos: receita adicional para a sua empresa e estímulo à economia circular.", "Rota de reúso"],
      ["Desmontagem e separação", "Desmontagem completa e separação por tipo: plásticos, metais ferrosos e não ferrosos.", "Rota de reciclagem"],
      ["Parceiros de reciclagem certificados", "Encaminhamento seguro para parceiros que cumprem rigorosos padrões ambientais e legais.", "Rota de reciclagem"],
      ["Produção de insumos", "Os materiais viram matéria-prima secundária de alta qualidade.", "Rota de reciclagem"],
      ["Indústria de manufatura", "Os insumos reciclados entram na fabricação de novos produtos, e o ciclo recomeça.", "Destinação final"],
    ],
    end: ["Economia circular", "Menos resíduos, mais valor para o planeta."],
    pillars: ["Segurança", "Sustentabilidade", "Valor para sua empresa", "Conformidade", "Parceria"],
  },
  cta: { text: "Vamos dar o destino certo aos seus ativos", button: ["Falar no WhatsApp", WHATSAPP] },
  footer: {
    copy: ["©2026 Global Reuse", "Compra de ativos e gerenciamento de resíduos corporativos"],
    menus: [
      ["Fale conosco", null, ["(11) 93038-0140", "Atendimento comercial", "Todo o Brasil"]],
      ["Conecte", [["WhatsApp", WHATSAPP], ["LinkedIn", "#"], ["Instagram", "#"]]],
      ["Serviços", [["Compra de máquinas", "#servicos"], ["Estoque parado", "#servicos"], ["Sucata metálica", "#servicos"], ["ITAD", "#servicos"], ["Logística reversa", "#servicos"]]],
      ["Empresa", [["Quem somos", "#faq"], ["Como funciona", "#como-funciona"], ["Setores", "#setores"], ["Contato", "#avaliacao"]]],
    ],
    logo: "GLOBAL REUSE",
  },
};

// category slots in template order: fridge, palette, strimmers, gm-pallet, coffee, grill, couch, excavator
const CAT_FILES = ["cat-linha-branca", "cat-estoque-parado", "cat-equipamentos", "cat-lotes-mistos", "cat-eletronicos-ti", "cat-sucata-metalica", "cat-mobiliario", "cat-maquinas-industriais", "cat-maquinas-pesadas"];
(CONTENT as any).kfVideo = existsSync("assets/gr/video/como-funciona.mp4") ? "assets/gr/video/como-funciona.mp4" : null;
// one turntable per "Como funciona" step (tools/blender); used when at least two exist
const STEP_VIDEOS = ["etapa-1-palete", "etapa-2-lote-ti", "etapa-3-compressor", "etapa-4-sucata"].map((n) => `assets/gr/video/${n}.mp4`);
(CONTENT as any).kfSteps = STEP_VIDEOS.every((f) => existsSync(f)) ? STEP_VIDEOS : [];
(CONTENT as any).kfStepsMobile = STEP_VIDEOS.map((f) => ({ src: f.replace(".mp4", "-m.mp4"), poster: f.replace(".mp4", "-poster.jpg") }));
if (!(CONTENT as any).kfStepsMobile.every((s: any) => existsSync(s.src) && existsSync(s.poster))) (CONTENT as any).kfStepsMobile = [];
(CONTENT as any).cycleTimeline = existsSync("assets/gr/cycle3d/cycle.json") ? readFileSync("assets/gr/cycle3d/cycle.json", "utf8") : null;
// brand artwork from assets/brand/final (python tools/brand/build_kit.py)
const BRAND = "assets/brand/final";
(CONTENT as any).brand = {
  wordmark: readFileSync(`${BRAND}/site-wordmark.svg`, "utf8"),
  symbol: readFileSync(`${BRAND}/site-symbol.svg`, "utf8"),
  o: readFileSync(`${BRAND}/site-o.svg`, "utf8"),
  head: `<link rel="icon" href="${BRAND}/web/favicon.ico" sizes="48x48"><link rel="icon" href="${BRAND}/web/favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="${BRAND}/web/apple-touch-icon.png"><link rel="manifest" href="${BRAND}/web/site.webmanifest"><meta name="theme-color" content="#0B0B0B">`,
};
(CONTENT as any).kfDock = existsSync("assets/gr/video/como-funciona-dock.mp4") ? "assets/gr/video/como-funciona-dock.mp4" : null;
// true = "Como funciona" keeps the original template videos (dark pallet + Vimeo mini player); false = our Blender renders
const KF_ORIGINAL_VIDEO = true;
(CONTENT as any).kfOriginal = KF_ORIGINAL_VIDEO;
if (KF_ORIGINAL_VIDEO) Object.assign(CONTENT as any, { kfVideo: null, kfSteps: [], kfDock: null });
(CONTENT as any).catImgs = CAT_FILES.map((f) => (existsSync(`assets/gr/${f}.jpg`) ? f : null));
for (const h of CONTENT.hero as any[]) h.imgOk = !!h.img && ["surface", "reveal"].every((k) => existsSync(`assets/gr/${h.img}-${k}.jpg`));

// loading plan (CARREGAMENTO.md): WebP copies made by tools/optimize_assets.py, intro artwork + CSS
const webps = ["assets/gr", "assets/img"].flatMap((d) => readdirSync(d).filter((f) => f.endsWith(".webp")).map((f) => `${d}/${f}`));
(CONTENT as any).perf = {
  webp: webps,
  introSvg: readFileSync("assets/brand/final/site-intro.svg", "utf8"),
  introCss: readFileSync("css/intro.css", "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s*\n\s*/g, ""),
};

const b = await chromium.launch();
const ctx = await b.newContext({ javaScriptEnabled: false });
const p = await ctx.newPage();
await p.goto(pathToFileURL(resolve("template.html")).href);

const html = await p.evaluate((C) => {
  const $ = (s: string, r: ParentNode = document) => r.querySelector(s) as HTMLElement | null;
  const $$ = (s: string, r: ParentNode = document) => [...r.querySelectorAll(s)] as HTMLElement[];
  const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  /** Replace the first non-empty text node inside el with txt and blank the others. */
  const setText = (el: Element | null, txt: string) => {
    if (!el) return;
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let n: Node | null, first = true;
    while ((n = w.nextNode())) {
      if (!n.textContent!.trim()) continue;
      n.textContent = first ? txt : "";
      first = false;
    }
    if (first) el.appendChild(document.createTextNode(txt));
    // scramble effects replay the text stored here (footer titles, copyright)
    el.querySelectorAll("[data-original-title]").forEach((n) => n.setAttribute("data-original-title", txt));
    if (el.hasAttribute("data-original-title")) el.setAttribute("data-original-title", txt);
  };
  /** Rebuild a btn-animate-chars label (one span per character, staggered). */
  const setChars = (a: Element | null, txt: string, href?: string) => {
    if (!a) return;
    const box = $(".btn-animate-chars__text", a);
    if (box) box.innerHTML = [...txt].map((c, i) => `<span style="transition-delay: ${(i * 0.01).toFixed(2)}s;${c === " " ? " white-space: pre;" : ""}">${esc(c)}</span>`).join("");
    if (href) a.setAttribute("href", href);
  };
  const LBL = ".animated-scramble-label > span:not(.animated-scramble-label__indicator)";
  const section = (type: string) => $(`.page-section[data-section-type="${type}"]`) || null;

  document.documentElement.lang = "pt-BR";
  document.title = C.title;
  // favicon + app icons (assets/brand/final/web)
  document.querySelectorAll('link[rel~="icon"], link[rel="apple-touch-icon"], link[rel="manifest"]').forEach((n) => n.remove());
  document.head.insertAdjacentHTML("beforeend", C.brand.head);
  $('meta[name="description"]')?.setAttribute("content", C.description);
  $(".preloader-container")?.remove();

  // ── nav
  $$(".twostep-nav__desktop-links .twostep-nav__desktop-link").forEach((a, i) => { const l = C.nav.links[i]; if (!l) return a.closest("li")?.remove(); setText(a, l[0]); a.setAttribute("href", l[1]); });
  $$(".twostep-nav__li .twostep-nav__link").forEach((a, i) => { const l = C.nav.links[i]; if (!l) return a.closest("li")?.remove(); setText($(".twostep-nav__link-span", a), l[0]); a.setAttribute("href", l[1]); });
  $$(".twostep-nav__desktop-buttons a, .twostep-nav__buttons-list a").forEach((a, i, all) => { const l = C.nav.buttons[i % 2]; setText(a, l[0]); a.setAttribute("href", l[1]); });
  // logo: assets/brand/final (tools/brand/build_kit.py) — letters in currentColor, the cycle O in the accent colour
  const wordmark = C.brand.wordmark;
  $$(".twostep-nav__logo .logo-svg").forEach((el) => (el.innerHTML = wordmark));
  const mono = C.brand.symbol;
  $$(".twostep-nav__logo-icon > div").forEach((el) => (el.innerHTML = mono));

  // ── hero split
  // the template was captured scrolled (pad 1): start flush so the hero does not jump before the JS runs
  $(".hero-split")?.style.setProperty("--hero-split-scroll-pad", "0");
  $$(".hero-split__side").forEach((side, i) => {
    const h = C.hero[i]; if (!h) return;
    side.setAttribute("data-subtitle", h.subtitle);
    side.setAttribute("href", h.href);
    setText($(".hero-split__title", side), h.title);
    $$(".hero-split__categories .pill", side).forEach((pill, k) => (h.pills[k] ? setText(pill, h.pills[k]) : pill.remove()));
    // own images (assets/gr/<img>-surface.jpg / -reveal.jpg), only when both files exist
    if (h.imgOk) {
      const sur = $(".hero-split__xray-surface", side), rev = $(".hero-split__xray-reveal", side);
      if (sur) sur.style.backgroundImage = `url("assets/gr/${h.img}-surface.jpg")`;
      if (rev) rev.style.backgroundImage = `url("assets/gr/${h.img}-reveal.jpg")`;
    }
  });

  // ── rotating statement
  const rot = $("[data-rotating-title]");
  if (rot) {
    const parent = rot.parentElement!;
    parent.querySelectorAll(":scope > .rotating-line").forEach((n) => n.remove());
    const div = document.createElement("div"); div.className = rot.className; div.setAttribute("data-rotating-title", "");
    rot.replaceWith(div);
    parent.querySelectorAll(":scope > p:empty").forEach((n) => n.remove());
    const longest = C.rotating.words.split(",").map((w) => w.trim()).sort((a, b) => b.length - a.length)[0];
    div.innerHTML = C.rotating.lines.map((l) => `<div class="rotating-line" style="display: block; text-align: center; width: 100%;">${esc(l).replace("{w}", `<span data-rotating-words="${esc(C.rotating.words)}" data-rotating-longest-word="${esc(longest)}">${esc(longest)}</span>`)}</div>`).join(" "); // the space matters on phones, where the lines flow as one paragraph
  }

  // ── stats (new section, after the statement)
  const textSec = $(".text-section")?.closest(".page-section");
  if (textSec) {
    const stats = document.createElement("div");
    stats.className = "page-section";
    stats.setAttribute("data-section-type", "grStats");
    stats.innerHTML = `<section class="gr-stats"><div class="wrapper"><ul class="gr-stats__list">${C.stats.map((s) => `<li class="gr-stats__item"><span class="gr-stats__marker"></span><span class="gr-stats__num fractul" data-count="${s.n}" data-suffix="${s.suffix}"${s.thousands ? ' data-thousands="true"' : ""}>0${s.suffix}</span><span class="gr-stats__label h6">${esc(s.label)}</span></li>`).join("")}</ul></div></section>`;
    textSec.after(stats);
  }

  // ── keyframe slider → 4-step process
  const kf = $(".keyframe-slider");
  if (kf) {
    kf.closest(".page-section")?.setAttribute("id", "como-funciona");
    const acc = $$(".keyframe-slider__accordion-item", kf);
    while (acc.length < C.process.steps.length) { const c = acc[acc.length - 1].cloneNode(true) as HTMLElement; acc[acc.length - 1].after(c); acc.push(c); }
    acc.forEach((li, i) => {
      const btn = $(".keyframe-slider__accordion-trigger", li), panel = $(".keyframe-slider__accordion-panel", li);
      btn?.setAttribute("id", `keyframe-accordion-trigger-${i}`); btn?.setAttribute("aria-controls", `keyframe-accordion-panel-${i}`);
      panel?.setAttribute("id", `keyframe-accordion-panel-${i}`); panel?.setAttribute("aria-labelledby", `keyframe-accordion-trigger-${i}`);
    });
    acc.forEach((li, i) => { const s = C.process.steps[i]; if (!s) return li.remove(); setText($(".keyframe-slider__accordion-label", li), s[0]); setText($(".keyframe-slider__accordion-content", li), s[1]); });
    const idx = $$(".keyframe-slider__index-item", kf);
    while (idx.length < C.process.steps.length) { const c = idx[idx.length - 1].cloneNode(true) as HTMLElement; idx[idx.length - 1].after(c); idx.push(c); }
    idx.forEach((it, i) => { it.classList.toggle("is--active", i === 0); setText($(".keyframe-slider__index-num", it), String(i + 1).padStart(2, "0")); });
    setText($(".keyframe-slider__subtitle > span", kf), C.process.steps[0][0]);
    $$(".keyframe-slider__title-text", kf).forEach((t, i) => (i ? t.remove() : setText(t, C.process.steps[0][1])));
    setText($(".mini-video-dock__meta " + LBL, kf), C.process.dock);
    // own turntable render (tools/blender) replaces the Registix pallet video
    if (C.kfVideo) $$(".keyframe-slider__video", kf).forEach((v) => v.setAttribute("src", C.kfVideo));
    // per-step videos: stack one <video> per step; keyframe-slider.js fades the active one in
    if (C.kfSteps.length > 1) {
      const first = $(".keyframe-slider__video", kf);
      if (first) {
        first.setAttribute("src", C.kfSteps[0]);
        let prev = first;
        C.kfSteps.slice(1).forEach((src: string) => {
          const v = first.cloneNode(true) as HTMLElement;
          v.setAttribute("src", src); v.style.opacity = "0";
          prev.after(v); prev = v;
        });
      }
    }
    // keyframe-slider.js loads and plays these on desktop only, so phones do not download them
    $$(".keyframe-slider__video", kf).forEach((v) => { v.removeAttribute("autoplay"); v.setAttribute("preload", "none"); });
    // phones: light versions (720px) above the accordion, one per step, loaded when the step opens
    const mob = $(".keyframe-slider__mobile", kf);
    if (mob && C.kfStepsMobile.length && !C.kfOriginal) {
      const stage = document.createElement("div");
      stage.className = "gr-kf-stage"; stage.setAttribute("aria-hidden", "true");
      stage.innerHTML = C.kfStepsMobile.map((s: any, i: number) => `<video class="gr-kf-stage__video${i ? "" : " is--active"}" src="${s.src}" poster="${s.poster}" muted loop playsinline preload="none"></video>`).join("");
      mob.prepend(stage);
    }
    // mini player: Registix Vimeo preview → our close-up loop; click opens our full video
    if (C.kfDock) {
      const dock = $(".mini-video-dock", kf), fr = $(".mini-video-dock__video-wrapper iframe", kf);
      if (dock) dock.setAttribute("data-video-url", C.kfVideo || C.kfDock);
      if (fr) {
        const v = document.createElement("video");
        v.className = "gr-dock-video"; v.src = C.kfDock;
        ["loop", "playsinline"].forEach((a) => v.setAttribute(a, "")); v.preload = "none"; // started by keyframe-slider.js (desktop)
        v.muted = true; v.setAttribute("muted", "");
        fr.replaceWith(v);
      }
    }
  }

  // ── tabs → service pillars
  const tabs = $(".tabs-section");
  if (tabs) {
    tabs.closest(".page-section")?.setAttribute("id", "servicos");
    $$(".tabs-section__info-item", tabs).forEach((li, i) => { const t = C.tabs[i]; if (!t) return; setText($(".tabs-section__item-label", li), t[0]); setText($(".tabs-section__content p", li), t[1]); });
    const imgs = JSON.parse(tabs.getAttribute("data-images") || "[]");
    imgs.forEach((im: any, i: number) => (im.alt = C.tabs[i]?.[0] || im.alt));
    tabs.setAttribute("data-images", JSON.stringify(imgs));
  }

  // ── full cycle (new section, after the service tabs): scroll-driven trip through a rendered 3D world
  const tabsSec = $(".tabs-section")?.closest(".page-section");
  if (tabsSec && C.cycleTimeline) {
    const Y = C.cycle, sec = document.createElement("div");
    sec.className = "page-section"; sec.id = "ciclo"; sec.setAttribute("data-section-type", "grCycle");
    const two = (n: number) => String(n).padStart(2, "0");
    sec.innerHTML = `<section class="gr-cycle" data-cycle data-src="assets/gr/cycle3d" data-timeline="${esc(C.cycleTimeline)}"><div class="gr-cycle__pin">
      <div class="gr-cycle__media" aria-hidden="true"><picture><source media="(max-width: 999px)" srcset="assets/gr/cycle3d/poster-m.jpg"><img class="gr-cycle__poster" src="assets/gr/cycle3d/poster-d.jpg" alt="" loading="lazy" decoding="async"></picture><canvas class="gr-cycle__canvas"></canvas></div><div class="gr-cycle__shade" aria-hidden="true"></div>
      <div class="gr-cycle__panels">
        <div class="gr-cycle__panel is--active"><span class="gr-cycle__tag h6"><i></i>${esc(Y.label)}</span><h2 class="gr-cycle__title gr-cycle__title--big fractul">${esc(Y.title)}</h2><p class="gr-cycle__text">${esc(Y.text)}</p><span class="gr-cycle__hint h6">${esc(Y.hint)} ↓</span></div>
        ${Y.steps.map((s, i) => `<div class="gr-cycle__panel"><span class="gr-cycle__tag h6"><i></i>${two(i + 1)} / ${two(Y.steps.length)} · ${esc(s[2])}</span><h3 class="gr-cycle__title fractul">${esc(s[0])}</h3><p class="gr-cycle__text">${esc(s[1])}</p></div>`).join("")}
        <div class="gr-cycle__panel"><span class="gr-cycle__tag h6"><i></i>${esc(Y.label)}</span><h3 class="gr-cycle__title gr-cycle__title--big fractul">${esc(Y.end[0])}</h3><p class="gr-cycle__text">${esc(Y.end[1])}</p><ul class="gr-cycle__pillars h6">${Y.pillars.map((p) => `<li>${esc(p)}</li>`).join("")}</ul></div>
      </div>
      <ol class="gr-cycle__nav">${Y.steps.map((s, i) => `<li><button type="button" class="gr-cycle__dot h6" aria-label="Etapa ${i + 1}: ${esc(s[0])}">${two(i + 1)}</button></li>`).join("")}</ol>
      <span class="gr-cycle__bar" aria-hidden="true"></span>
    </div></section>`;
    tabsSec.after(sec);
  }

  // ── marquee → compliance badges
  setText($(".logo-marquee-section__title " + LBL), C.marquee.title);
  $$(".logo-marquee__collection").forEach((col, r) => $$(".logo-marquee__item", col).forEach((it, k) => {
    it.innerHTML = `<span class="gr-badge fractul">${esc(C.marquee.badges[(k + r * 4) % C.marquee.badges.length])}</span>`;
  }));

  // ── testimonials
  $$("[data-testimonial-item]").forEach((item, i) => {
    const t = C.testimonials[i];
    if (!t) return item.remove();
    const txt = $("[data-testimonial-text]", item); if (txt) txt.textContent = t[0];
    // the template's <p> held block lines, which the parser hoisted out: rebuild the author block
    const box = $("[data-testimonial-split]", item)?.parentElement;
    if (box) {
      const v = [...box.attributes].find((a) => a.name.startsWith("data-v-"))?.name || "";
      box.innerHTML = [t[1], t[2]].map((x, k) => `<p data-testimonial-split="" class="testimonial-lines__p${k ? " is--faded" : ""}" ${v}="">${esc(x)}</p>`).join("");
    }
  });

  // ── product categories
  const pc = $(".product-categories");
  if (pc) {
    setText($(".product-categories__tabs-col " + LBL, pc), C.categories.label);
    // more items than the template has rows/slots → clone the last row and media slot
    for (let n = $$(".product-categories__accordion-item", pc).length; n < C.categories.items.length; n++) {
      const rows = $$(".product-categories__accordion-item", pc), row = rows[rows.length - 1];
      const r2 = row.cloneNode(true) as HTMLElement;
      r2.setAttribute("data-active", "false"); r2.classList.remove("is--active");
      r2.querySelectorAll("[id]").forEach((e) => e.setAttribute("id", e.id + "-" + n));
      row.after(r2);
      const slots = $$(".product-categories__media-slot", pc), sl = slots[slots.length - 1];
      const s2 = sl.cloneNode(true) as HTMLElement;
      s2.classList.remove("is--center"); s2.classList.add("is--below");
      sl.after(s2);
    }
    $$(".product-categories__accordion-item", pc).forEach((row, i) => { const c = C.categories.items[i]; if (!c) return; setText($(".product-categories__tab", row), c[0]); setText($(".product-categories__accordion-text", row), c[1]); });
    pc.setAttribute("data-lists", JSON.stringify(C.categories.items.map((c) => c[2].map((s) => s.toUpperCase()))));
    const ov = $(".product-categories__video-list-overlay", pc);
    if (ov) ov.innerHTML = C.categories.items[0][2].map((s) => `<li class="product-categories__video-list-item">${esc(s.toUpperCase())}</li>`).join("");
    // own still images (assets/gr/cat-*.jpg) replace the template's 3D videos slot by slot
    $$(".product-categories__media-slot", pc).forEach((slot, i) => {
      const f = C.catImgs[i]; const v = $("video", slot); if (!f || !v) return;
      const img = document.createElement("img");
      img.className = "product-categories__video-player gr-cat-img";
      img.src = `assets/gr/${f}.jpg`; img.alt = C.categories.items[i]?.[0] || "";
      v.replaceWith(img);
    });
  }

  // ── stories → content & cases
  const st = $(".stories-section");
  if (st) {
    setText($(".stories-section__title " + LBL, st), C.stories.title);
    $$(".stories-section__card.news-item", st).forEach((card, i) => {
      const n = C.stories.news[i % C.stories.news.length];
      setText($(".stories-section__news-category", card), n[0]);
      setText($(".stories-section__news-title", card), n[1]);
      const a = $(".stories-section__news-link", card);
      if (a) { a.setAttribute("href", "#"); a.removeAttribute("target"); setText(a.querySelector("span"), n[2]); }
    });
  }

  // ── neutral placeholder photos (warehouse shots from the template) instead of sports / Registix branding
  const NEUTRAL = ["a6149f8a8f-3000x2000-w2000.jpg", "cd508eb0ee-2000x1118-w2000.jpg", "bb4720383c-3000x2000-w2000.jpg", "5c1b4b6e8b-2000x1197-w2000.jpg", "6f877e1279-3000x2000-w2000.jpg"];
  $$(".testimonial-lines__large-img").forEach((img, i) => img.setAttribute("src", "assets/img/" + NEUTRAL[(i + 1) % NEUTRAL.length]));
  $$(".flick-card img, .stories-section__img").forEach((img, i) => img.setAttribute("src", "assets/img/" + NEUTRAL[i % NEUTRAL.length]));

  // ── small stack → sectors
  const ss = $(".small-stack");
  if (ss) {
    ss.closest(".page-section")?.setAttribute("id", "setores");
    setText($(".small-stack__title", ss), C.sectors.title);
    setText($(".small-stack__description p", ss), C.sectors.text);
    setChars($(".small-stack .btn-animate-chars"), C.sectors.button[0], C.sectors.button[1]);
    const sm = $(".stories-stack-mobile", ss);
    sm?.setAttribute("data-labels", JSON.stringify(C.sectors.labels));
    setText($(".stories-stack-mobile__carousel-title-text", ss), C.sectors.labels[0]);
  }

  // ── FAQ + form (new sections, before the CTA)
  const ctaSec = $(".cta-section")?.closest(".page-section");
  if (ctaSec) {
    const faq = document.createElement("div");
    faq.className = "page-section"; faq.id = "faq"; faq.setAttribute("data-section-type", "grFaq");
    faq.innerHTML = `<section class="gr-faq"><div class="wrapper gr-faq__inner"><div class="gr-faq__intro"><span class="animated-scramble-label h6"><span>Dúvidas frequentes</span></span><h2 class="gr-faq__title h3 fractul">Perguntas frequentes</h2><p class="gr-faq__lead">Não encontrou sua resposta? Fale com a nossa equipe comercial.</p><a class="gr-link" href="${C.cta.button[1]}">Falar no WhatsApp ↗</a></div><ul class="gr-faq__list">${C.faq.map((q, i) => `<li class="gr-faq__item" data-open="${i === 0}"><button type="button" class="gr-faq__q h5 fractul" aria-expanded="${i === 0}"><span>${esc(q[0])}</span><span class="gr-faq__icon" aria-hidden="true"><span></span><span class="is--h"></span></span></button><div class="gr-faq__a"><div><p>${esc(q[1])}</p></div></div></li>`).join("")}</ul></div></section>`;
    const form = document.createElement("div");
    form.className = "page-section"; form.id = "avaliacao"; form.setAttribute("data-section-type", "grForm");
    const field = (id: string, label: string, type = "text", ph = "") => `<label class="gr-form__field"><span class="h6">${label}</span><input id="${id}" name="${id}" type="${type}" placeholder="${ph}" required></label>`;
    form.innerHTML = `<section class="gr-form"><div class="wrapper gr-form__inner"><div class="gr-form__intro"><span class="animated-scramble-label h6"><span>${esc(C.form.label)}</span></span><h2 class="gr-form__title chunky-heading">${esc(C.form.title)}</h2><ul class="gr-form__bullets">${C.form.bullets.map((t) => `<li><span class="gr-form__tick"></span>${esc(t)}</li>`).join("")}</ul></div>
      <form class="gr-form__panel bevel-top-left" data-gr-form novalidate>
        <div class="gr-form__head"><span class="h6">Preencha em 30 segundos · resposta em até 24h</span><span class="h6 gr-form__step-num" data-step-num>01 / 02</span></div>
        <div class="gr-form__progress"><span data-progress></span></div>
        <fieldset class="gr-form__step is--active" data-step="1">${field("nome", "Nome do responsável", "text", "Seu nome")}${field("empresa", "Empresa", "text", "Nome da empresa")}${field("telefone", "Telefone", "tel", "(11) 99999-9999")}</fieldset>
        <fieldset class="gr-form__step" data-step="2">${field("email", "E-mail corporativo", "email", "voce@empresa.com.br")}<label class="gr-form__field"><span class="h6">O que deseja vender ou destinar</span><select name="material" required><option value="">Selecione</option>${C.categories.items.map((c) => `<option>${esc(c[0])}</option>`).join("")}<option>Outros</option></select></label>${field("cidade", "Cidade / UF", "text", "São Paulo / SP")}</fieldset>
        <div class="gr-form__done" data-done><span class="h6">Recebido</span><p class="h4 fractul">Obrigado! Nossa equipe retorna em até 24h.</p><p class="gr-form__note">Protótipo: este formulário não envia dados.</p></div>
        <div class="gr-form__actions"><button type="button" class="gr-form__back h6" data-back>← Voltar</button><button type="submit" class="gr-form__submit h6" data-next>Continuar →</button></div>
        <p class="gr-form__safe h6">Sem compromisso · seus dados estão seguros</p>
      </form></div></section>`;
    ctaSec.before(faq, form);
  }

  // ── CTA
  setText($(".cta-section__subtitle p"), C.cta.text);
  setChars($(".cta-section .btn-animate-chars"), C.cta.button[0], C.cta.button[1]);

  // ── footer
  const ft = $(".footer");
  if (ft) {
    const sub = $$(".footer-menus > .h6 > .subdued", ft);
    sub.forEach((el, i) => setText(el, C.footer.copy[i] || ""));
    $$(".footer-menu-item", ft).forEach((item, i) => {
      const m = C.footer.menus[i] as any; if (!m) return item.remove();
      setText($(".footer-menu-title", item), m[0]);
      const block = $(".footer-menu-content-link", item);
      if (block && m[2]) { block.setAttribute("href", C.cta.button[1]); const pEl = $("p", block); if (pEl) pEl.innerHTML = m[2].map(esc).join("<br>"); }
      const links = $$("a.footer-menu-link", item);
      if (m[1]) links.forEach((a, k) => { const l = m[1][k]; if (!l) return a.parentElement?.remove(); setText(a, l[0]); a.setAttribute("href", l[1]); a.removeAttribute("target"); });
    });
    const logo = $(".footer-logo .logo", ft);
    if (logo) logo.innerHTML = `<div class="gr-logo" aria-label="Global Reuse">${[...C.footer.logo].map((c) => (c === " " ? `<span class="gr-logo__gap"></span>` : `<span class="logo-letter">${c === "O" && !(logo as any)._o ? ((logo as any)._o = 1, C.brand.o) : c}</span>`)).join("")}</div>`;
  }

  // ── floating WhatsApp
  const wa = document.createElement("a");
  wa.className = "gr-whatsapp h6"; wa.href = C.cta.button[1]; wa.target = "_blank"; wa.rel = "noopener";
  wa.innerHTML = `<span class="gr-whatsapp__dot"></span>WhatsApp`;
  document.body.appendChild(wa);

  // ── the template's story video shows the Registix wall sign: use our scrap-bin render
  const story = C.kfStepsMobile[3];
  if (story) $$(".stories-section__video").forEach((v) => { v.setAttribute("src", story.src); v.setAttribute("poster", story.poster); v.setAttribute("muted", ""); });

  // ── loading plan (CARREGAMENTO.md) ──────────────────────────────────────────────────────────────────────
  const hasWebp = new Set(C.perf.webp);
  const toWebp = (u: string) => { const w = u.replace(/\.jpe?g$/i, ".webp"); return hasWebp.has(w) ? w : u; };
  const bgUrl = (el: HTMLElement) => el.style.backgroundImage.match(/url\("?([^")]+)"?\)/)?.[1];
  // photos: WebP where there is one; everything below the hero loads on demand
  $$("img").forEach((img) => {
    const s = img.getAttribute("src"); if (s) img.setAttribute("src", toWebp(s));
    if (!img.closest(".hero-split")) { img.setAttribute("loading", "lazy"); img.setAttribute("decoding", "async"); }
  });
  $$("[data-images]").forEach((el) => {
    const arr = JSON.parse(el.getAttribute("data-images") || "[]");
    arr.forEach((i: any) => (i.src = toWebp(i.src)));
    el.setAttribute("data-images", JSON.stringify(arr));
  });
  $$(".hero-split__xray-surface, .hero-split__xray-reveal").forEach((el) => { const u = bgUrl(el); if (u) el.style.backgroundImage = `url("${toWebp(u)}")`; });
  // the hero's surface images are the largest paint: let the browser fetch them first, with the title fonts
  const meta = document.querySelector('meta[name="viewport"]') || document.querySelector("meta[charset]");
  const pre = [
    ...$$(".hero-split__xray-surface").map((el) => bgUrl(el)).filter(Boolean).map((u) => `<link rel="preload" as="image" href="${u}" fetchpriority="high">`),
    `<link rel="preload" as="font" type="font/woff2" href="assets/fonts/Fractul-SemiBold.woff2" crossorigin>`,
    `<link rel="preload" as="font" type="font/woff2" href="assets/fonts/ABCMonumentGrotesk-Regular.woff2" crossorigin>`,
  ].join("");
  // intro: inline CSS + a tiny script that decides before the first paint whether it shows (every load; ?intro=0 skips it)
  // every load starts at the top: a restored scroll position or a leftover #anchor would throw the page
  // to another section when the intro ends (and to the wrong spot: the cycle only gets its height then)
  const introHead = `<style id="gr-intro-css">${C.perf.introCss}</style>` +
    `<script>document.documentElement.classList.add(/[?&]intro=0/.test(location.search)?"gr-intro-seen":"gr-intro-on");` +
    `history.scrollRestoration="manual";location.hash&&history.replaceState(null,"",location.pathname+location.search);` +
    `setTimeout(function(){if(!document.body.classList.contains("preloader-complete")){var i=document.querySelector(".gr-intro");i&&i.remove();document.documentElement.classList.remove("gr-intro-on")}},9000)</script>` +
    `<noscript><style>.gr-intro{display:none}html.gr-intro-on{overflow:auto}</style></noscript>`;
  meta ? meta.insertAdjacentHTML("afterend", introHead + pre) : document.head.insertAdjacentHTML("afterbegin", introHead + pre);
  document.body.insertAdjacentHTML("afterbegin", `<div class="gr-intro" aria-hidden="true">${C.perf.introSvg}<span class="gr-intro__status">Carregando</span><span class="gr-intro__bar"></span></div>`);
  // home links: relative, so they work under a sub-path (GitHub Pages /Global/globalreuse-proto/)
  $$('a[href="/"]').forEach((a) => a.setAttribute("href", "./"));
  // videos: no autoplay downloads; js/components/lazy-media.js plays them while they are on screen
  $$(".stories-section__video, .keyframe-slider__video, .gr-dock-video").forEach((v) => {
    v.removeAttribute("autoplay"); v.setAttribute("preload", "none"); v.setAttribute("data-gr-lazy-video", ""); v.setAttribute("muted", "");
  });
  // Vimeo embeds (CTA background, "Como funciona" mini player): created about one screen before they show
  $$('iframe[src*="vimeo.com"]').forEach((f) => { f.setAttribute("data-gr-lazy-src", f.getAttribute("src")!); f.removeAttribute("src"); });
  // the captured template marks the page as already loaded: the intro decides that now
  document.body.classList.remove("preloader-complete", "preloader-ready");
  // template leftovers: hidden tracking frames and HubSpot anchors
  $$('iframe[owner="archetype"], iframe[height="1"][width="1"], #hs-web-interactives-top-anchor, #hs-web-interactives-bottom-anchor').forEach((x) => x.remove());

  // ── leftovers only screen readers (or a broken image) would show: template names, links and English labels
  $$(".stories-section__card-hit").forEach((x) => { x.setAttribute("href", "#"); x.removeAttribute("target"); x.setAttribute("aria-label", "Ver conteúdo"); });
  $$("[data-testimonial-item] img, .testimonial-lines__large-img").forEach((x) => x.setAttribute("alt", ""));
  $$('iframe[title="GPP Locator"], iframe[name="__gppLocator"]').forEach((x) => x.remove());
  const ARIA: Record<string, string> = { "Next model": "Próxima categoria", "Previous model": "Categoria anterior", "Next slide": "Próximo", "Previous slide": "Anterior", "Product categories accordion": "Categorias de produtos", "Toggle menu": "Abrir ou fechar menu", "next testimonial": "Próximo depoimento", "previous testimonial": "Depoimento anterior" };
  $$("[aria-label]").forEach((x) => { const v = ARIA[x.getAttribute("aria-label")!]; if (v) x.setAttribute("aria-label", v); });

  // ── prototype stylesheet
  // three.js for the cycle section (ES modules, loaded on demand)
  const im = document.createElement("script"); im.type = "importmap";
  im.textContent = JSON.stringify({ imports: { three: "./js/vendor/three/build/three.module.js", "three/addons/": "./js/vendor/three/examples/jsm/" } });
  document.querySelector('script[type="module"]')?.before(im);

  const link = document.createElement("link"); link.rel = "stylesheet"; link.href = "css/proto.css";
  document.head.appendChild(link);

  return "<!DOCTYPE html>\n" + document.documentElement.outerHTML;
}, CONTENT);

// ── bundles: one stylesheet (url() paths rewritten) and one JS entry (code-split: three.js stays on demand)
const links = [...html.matchAll(/<link rel="stylesheet" href="([^"]+)">/g)];
let css = "";
for (const [, href] of links) {
  const dir = dirname(href);
  css += readFileSync(href, "utf8").replace(/url\((['"]?)(?!data:|https?:|#)([^'")]+)\1\)/g, (_m, q, u) => `url(${q}${relative("css", join(dir, u)).replace(/\\/g, "/")}${q})`) + "\n";
}
writeFileSync("css/bundle.css", css);
let out = html;
links.forEach(([tag], i) => (out = out.replace(tag, i === 0 ? '<link rel="stylesheet" href="css/bundle.css">' : "")));
mkdirSync("js/dist", { recursive: true });
const built = await Bun.build({ entrypoints: ["js/main.js"], outdir: "js/dist", splitting: true, format: "esm", minify: true, external: ["three", "three/addons/*"] });
if (!built.success) throw new AggregateError(built.logs, "js bundle failed");
out = out.replace('src="js/main.js"', 'src="js/dist/main.js"');
writeFileSync("index.html", out);
console.log("index.html", out.length, "bytes ·", links.length, "stylesheets → css/bundle.css", (css.length / 1024).toFixed(0), "KB ·", built.outputs.length, "js files");
await b.close();
