// Builds index.html for the Global Reuse prototype from template.html (the Registix clone DOM).
// Run: bun tools/adapt.ts   (from the globalreuse-proto folder)
// The template's layout, CSS and media are reused as placeholders; every text comes from CONTENT below.
import { chromium } from "C:/Users/celio/.claude/skills/reanimate/scripts/node_modules/playwright/index.mjs";
import { pathToFileURL } from "url";
import { writeFileSync, existsSync } from "fs";
import { resolve } from "path";

const WHATSAPP = "https://wa.me/5511930380140";

const CONTENT = {
  title: "Global Reuse — Compra de ativos e gerenciamento de resíduos corporativos",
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
(CONTENT as any).catImgs = CAT_FILES.map((f) => (existsSync(`assets/gr/${f}.jpg`) ? f : null));
for (const h of CONTENT.hero as any[]) h.imgOk = !!h.img && ["surface", "reveal"].every((k) => existsSync(`assets/gr/${h.img}-${k}.jpg`));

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
  $(".preloader-container")?.remove();

  // ── nav
  $$(".twostep-nav__desktop-links .twostep-nav__desktop-link").forEach((a, i) => { const l = C.nav.links[i]; if (!l) return a.closest("li")?.remove(); setText(a, l[0]); a.setAttribute("href", l[1]); });
  $$(".twostep-nav__li .twostep-nav__link").forEach((a, i) => { const l = C.nav.links[i]; if (!l) return a.closest("li")?.remove(); setText($(".twostep-nav__link-span", a), l[0]); a.setAttribute("href", l[1]); });
  $$(".twostep-nav__desktop-buttons a, .twostep-nav__buttons-list a").forEach((a, i, all) => { const l = C.nav.buttons[i % 2]; setText(a, l[0]); a.setAttribute("href", l[1]); });
  const wordmark = `<svg class="gr-wordmark" viewBox="0 0 520 60" xmlns="http://www.w3.org/2000/svg"><text x="0" y="48" font-family="Fractul, sans-serif" font-weight="600" font-size="58" letter-spacing="1" fill="currentColor">GLOBAL REUSE</text></svg>`;
  $$(".twostep-nav__logo .logo-svg").forEach((el) => (el.innerHTML = wordmark));
  const mono = `<svg class="gr-monogram" viewBox="0 0 40 40" width="30" xmlns="http://www.w3.org/2000/svg"><rect x="1" y="1" width="38" height="38" fill="none" stroke="currentColor" stroke-width="2"/><text x="20" y="27" text-anchor="middle" font-family="Fractul, sans-serif" font-weight="600" font-size="17" fill="currentColor">GR</text></svg>`;
  $$(".twostep-nav__logo-icon > div").forEach((el) => (el.innerHTML = mono));

  // ── hero split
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
    div.innerHTML = C.rotating.lines.map((l) => `<div class="rotating-line" style="display: block; text-align: center; width: 100%;">${esc(l).replace("{w}", `<span data-rotating-words="${esc(C.rotating.words)}" data-rotating-longest-word="${esc(longest)}">${esc(longest)}</span>`)}</div>`).join("");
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
    acc.forEach((li, i) => { const s = C.process.steps[i]; if (!s) return li.remove(); setText($(".keyframe-slider__accordion-label", li), s[0]); setText($(".keyframe-slider__accordion-content", li), s[1]); });
    const idx = $$(".keyframe-slider__index-item", kf);
    while (idx.length < C.process.steps.length) { const c = idx[idx.length - 1].cloneNode(true) as HTMLElement; idx[idx.length - 1].after(c); idx.push(c); }
    idx.forEach((it, i) => { it.classList.toggle("is--active", i === 0); setText($(".keyframe-slider__index-num", it), String(i + 1).padStart(2, "0")); });
    setText($(".keyframe-slider__subtitle > span", kf), C.process.steps[0][0]);
    $$(".keyframe-slider__title-text", kf).forEach((t, i) => (i ? t.remove() : setText(t, C.process.steps[0][1])));
    setText($(".mini-video-dock__meta " + LBL, kf), C.process.dock);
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
    if (logo) logo.innerHTML = `<div class="gr-logo" aria-label="Global Reuse">${[...C.footer.logo].map((c) => (c === " " ? `<span class="gr-logo__gap"></span>` : `<span class="logo-letter">${c}</span>`)).join("")}</div>`;
  }

  // ── floating WhatsApp
  const wa = document.createElement("a");
  wa.className = "gr-whatsapp h6"; wa.href = C.cta.button[1]; wa.target = "_blank"; wa.rel = "noopener";
  wa.innerHTML = `<span class="gr-whatsapp__dot"></span>WhatsApp`;
  document.body.appendChild(wa);

  // ── prototype stylesheet
  const link = document.createElement("link"); link.rel = "stylesheet"; link.href = "css/proto.css";
  document.head.appendChild(link);

  return "<!DOCTYPE html>\n" + document.documentElement.outerHTML;
}, CONTENT);

writeFileSync("index.html", html);
console.log("index.html", html.length, "bytes");
await b.close();
