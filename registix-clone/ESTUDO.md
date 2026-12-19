# Estudo aprofundado — registix.com (home)

Engenharia reversa da home de https://www.registix.com/ feita a partir do bundle de produção (Nuxt 3), do DOM hidratado, do payload do CMS e de capturas quadro a quadro. Serve de mapa para **editar** o clone e para **implementar componentes novos** no mesmo sistema.

> Uso: material de estudo/local. Marca, textos, fotos, vídeos e fontes pertencem à Registix e aos respectivos licenciadores — não publique este clone como se fosse o site deles.

---

## 1. Arquitetura do original

| Camada | O que o site usa | Como ficou no clone |
|---|---|---|
| Framework | Nuxt 3 (Vue 3, SSR + hidratação), CSS com escopo `data-v-xxxx` | HTML estático gerado do DOM hidratado; os atributos `data-v-*` foram mantidos para o CSS continuar casando |
| CMS | Sanity (página montada por uma lista de "sections") | `data/content.json` (modelo completo da página e `siteSettings`) |
| Animação | GSAP 3.14.1 + ScrollTrigger, SplitText, Observer, Draggable | os mesmos plugins em `js/vendor/`, com a lógica reescrita em ES modules (`js/components/*`) |
| Scroll suave | Lenis 1.3.17 (`duration 1.2`, easing `min(1, 1.001 − 2^(−10t))`, `smoothWheel`) acionado pelo `gsap.ticker`, com `lagSmoothing(0)` | `js/core/smooth-scroll.js` |
| Mídia | imagens Sanity CDN, vídeos MP4 em r2.dev, vídeos de fundo Vimeo | baixados em `assets/` (fontes 1,1 MB, imagens ~3,4 MB, vídeos 40 MB); só os iframes do Vimeo continuam remotos |
| Breakpoint | desktop `≥ 1000px` (há também regras a partir de 700px e 2275px) | igual (`DESKTOP_BP` em `js/core/env.js`) |

### Estrutura de pastas do clone

```
registix-clone/
├── index.html                 ← página (gerada; ver §7 antes de editar à mão)
├── css/
│   ├── base/fonts.css         ← @font-face (Fractul, Monument Grotesk, FK Grotesk Mono…)
│   ├── base/base.css          ← reset, tokens (:root), utilitários (.wrapper, .h1–.h6, .pad-*, .bevel-*)
│   ├── components/*.css       ← 1 arquivo por componente usado na home (24)
│   ├── library/*.css          ← 50 componentes do site que NÃO aparecem na home (não linkados)
│   ├── lenis.css              ← CSS recomendado do Lenis
│   └── clone.css              ← extras do clone (modal de vídeo, cursor de arrastar)
├── js/
│   ├── vendor/                ← gsap, ScrollTrigger, SplitText, Observer, Draggable, lenis
│   ├── core/env.js            ← gsap, ScrollTrigger, $, $$, isDesktop, reducedMotion, afterPreloader, state
│   ├── core/smooth-scroll.js  ← initSmoothScroll(), lockScroll()
│   ├── core/scramble.js       ← typeScramble, decodeScramble, hoverScramble, initScrambleLabels
│   ├── components/*.js        ← um módulo por componente (ver §4)
│   └── main.js                ← ordem de inicialização
├── data/content.json          ← conteúdo do CMS
└── assets/{fonts,img,video}/  (+ _sources.json: URL original de cada arquivo)
```

### Ordem de inicialização (`js/main.js`)

1. `initSmoothScroll()` (Lenis travado enquanto o preloader roda).
2. Na hora: **preloader**, **nav**, **hero split**, **matrix grid**.
3. Depois do evento `preloader-complete` (`afterPreloader`): labels scramble → texto rotativo → keyframe slider → mini video dock → abas → marquee → depoimentos → categorias → stories → stack slider → footer → `ScrollTrigger.refresh()`.

Cada `init` roda dentro de `safe()`: se um componente quebrar, os outros continuam.

---

## 2. Design tokens

### Cores (`css/base/base.css` › `:root`)

| Token | Valor | Uso |
|---|---|---|
| `--red` | `#e44620` | cor da marca: CTA, ícones, marcadores, barras de progresso |
| `--black` | `#000` | fundos escuros (hero Vendors, keyframe slider, footer) |
| `--white` | `#fff` | fundos claros |
| `--light-grey` | `#f5f5f5` | fundo padrão da página (`--background-color`) |
| `--nav` | `#141414` | pílula da navegação |
| `--dark-grey` | `#1c2b2b` (a última declaração vence `#1a1a1a`) | botão "Buy inventory" |
| `--mid-grey` | `#968d88` | textos secundários |
| `--border-color` | `#0003` | linhas finas (vira `#444` em temas escuros) |
| `--text-color` | `#151515` (inline no `<html>`) | texto base |

### Tipografia

| Família | Papel |
|---|---|
| **Fractul** 400/600 | títulos (`.h1`–`.h5`, classe `.fractul`), "Vendors/Buyers", itens de lista |
| **Monument Grotesk** | corpo de texto |
| **FK Grotesk Mono** / **Geist Mono** | labels em caixa alta, nav, tags, botões (efeito scramble) |
| Quentin, Rengat, Stark Sans | declaradas em `fonts.css`, usadas só em páginas fora da home |

As fontes são as do site (`assets/fonts`). Algumas são licenças comerciais/trial: para uso próprio, troque em `fonts.css` por fontes licenciadas.

### Grid e espaçamento

- `--unit-grid`: **40px** (< 700px) → **60px** (≥ 700px) → **4.16667vw** (≥ 1000px, ou seja 1/24 da largura) → `2275px/24` (≥ 2275px). Quase tudo é múltiplo disso (`calc(var(--unit-grid) * n)`).
- `--unit: clamp(10px, 1vw, 20px)`, `--gutter` fluido entre 15 e 20px.
- `.wrapper`: `max-width: var(--size-container-max)`, padding lateral `--wrapper-padding` (= 1 unit-grid no desktop).
- Utilitários `pad-1`, `pad-md-2`, `pad-top-bottom` controlam o padding vertical das seções via variáveis (`--tabs-padding-top` etc. inline em cada seção, vindas do CMS).
- Chanfros: `bevel-top-left`, `bevel-bottom-right` com `--bevel: calc(var(--unit-grid) * .666)` (clip-path).

### Easings recorrentes

| Nome | Onde |
|---|---|
| `power2.inOut` / `cubic-bezier(.65,0,.35,1)` | preloader, fade de imagens das abas |
| `power4.out` | encolhimento da nav |
| `power4.inOut` | largura do texto rotativo, linhas dos depoimentos |
| `[.22,1,.36,1]` (expo-out suave) | máscara raio-X do hero |
| `expo.out` | letras do logo do footer |
| `back.out(1.4)` / `back.inOut(3)` | altura das linhas das categorias / "scatter" das stories |

---

## 3. Página: seções na ordem

Offsets medidos em 1440×900, iguais no original e no clone:

| y (px) | Seção | Classe raiz | CSS | JS |
|---|---|---|---|---|
| 0 | Hero split Vendors/Buyers | `.hero-split` | `hero-split.css` | `hero-split.js` |
| 900 | Texto com palavra rotativa | `.text-section` | `text-section.css` | `rotating-text.js` |
| 1620 | Keyframe slider "How it works" (fixado, 2250px de scroll) | `.keyframe-slider` | `keyframe-slider.css`, `mini-video-dock.css` | `keyframe-slider.js`, `video-dock.js` |
| 3870 | Abas Reverse Logistics / Recovery / Direct Returns | `.tabs-section` | `tabs-section.css` | `tabs.js` |
| 4590 | Marquee de logos em duas faixas inclinadas | `.logo-marquee-section` | `logo-marquee.css` | `logo-marquee.js` |
| 5153 | Depoimentos | `.testimonials-section` | `testimonial-lines.css` | `testimonials.js` |
| 5933 | Categorias de produto (modelos 3D em vídeo) | `.product-categories` | `product-categories-3.css` | `product-categories.js` |
| 6981 | "Moving the Industry Forward" (stories) | `.stories-section` | `stories-section.css` | `stories.js` |
| 7761 | Partnerships + pilha de cartas | `.small-stack` | `small-stack.css`, `stories-stack-mobile.css` | `stack-slider.js` |
| 8667 | CTA "Let's move your business forward" | `.cta-section` | `cta-section.css` | — (vídeo de fundo) |
| 9267 | Footer + logo gigante | `.footer` | `footer.css`, `logo*.css` | `footer.js` |
| fixo | Navegação | `.twostep-nav` | `twostep-nav.css`, `notch.css` | `nav.js` |
| fixo | Fundo de pontos que reage ao mouse | `.matrix-grid` | `matrix-grid.css` | `matrix-grid.js` |
| overlay | Preloader em vídeo | `.preloader-container` | `video-preloader.css` | `preloader.js` |

---

## 4. Componentes: comportamento e números

Tempos em segundos, salvo indicação.

### 4.1 Preloader (`preloader.js`)
- No início `#app` fica em `y: 25dvh` e o quadro do vídeo (`preloader-v8.mp4`) entra com `yPercent 120 → 0`.
- Quando o vídeo termina: o quadro sai para `yPercent −120` (0.7, `power2.inOut`); depois o container vai a `y: −100%` enquanto `#app → y 0` (0.9, `power2.inOut`).
- Ao final dispara `window` `preloader-complete` e adiciona `body.preloader-complete`. **Todo componente que depende de scroll espera esse evento** (`afterPreloader(fn)`).

### 4.2 Navegação (`nav.js`)
- A largura máxima interpola de `--max-nav-width` (1200) até a largura compacta medida (mínimo 800, +24px) nos primeiros **1200px de scroll** (`power4.out`).
- Wordmark "REGISTIX": opacidade 1 → 0 entre 0 e 40% desse trajeto; ícone do cavalo: 0 → 1 entre 40 e 100%.
- Hover nos links: **scramble** de 320ms com ticks de 24ms, charset `A–Z0–9` (`hoverScramble`).

### 4.3 Hero split (`hero-split.js`)
- Duas metades em flex; no hover a metade ativa vai a `flex 1.05` e a outra a `.95` (transição CSS).
- **Raio-X**: uma segunda imagem (versão "x-ray") é revelada por um `mask-image: radial-gradient` que segue o mouse. Raio = `100dvh × scale`; `scale` entra com 0.4 `power2.out` e sai com 0.4 `power2.in`. A borda começa em 20% do raio e usa 20 paradas com a curva `[.22,1,.36,1]` para ficar suave.
- O subtítulo ("Reverse logistics and recovery specialists" / "Leaders in home improvement and appliances") é digitado com `typeScramble`. As tags ficam vermelhas.
- No scroll, `--hero-split-scroll-pad` vai de 0 → 1 entre `top top` e `center top` (scrub): o hero "descola" das bordas. Só no desktop (`matchMedia`).

### 4.4 Labels scramble (`core/scramble.js`)
- `AnimatedScrambleLabel`: efeito de digitação; cada letra passa por 1 caractere minúsculo aleatório; tick de 15ms; dispara uma vez com IntersectionObserver `threshold .25`.
- `decodeScramble` (lista de specs das categorias): 450ms, tick de 30ms.

### 4.5 Texto rotativo (`rotating-text.js`)
- Palavras: `retailers`, `OEMs`, `global brands` (do CMS); troca a cada **1.75s**.
- A largura do slot anima em 0.7 `power4.inOut`; um bloco vermelho faz o *wipe*: `scaleX 0 → 1` (0.35 `power2.in`, origem à esquerda), troca a palavra, `scaleX 1 → 0` (0.35 `power2.out`, origem à direita).

### 4.6 Keyframe slider (`keyframe-slider.js`)
- Fixado (pin) com `min-height: calc(100svh + innerHeight × slides / 2)`, `scrub: 1`, `pinSpacing: false`.
- `active = floor(progress × n)`; barras de progresso vertical (`scaleY`) e inferior (`scaleX`); marcadores dos índices 01/02/03 com 0.3 `power2.out`.
- Título: troca *out-in* com opacidade em 0.35. Vídeo do palete em loop com autoplay; o mini video dock (botão vermelho de play) abre o vídeo completo do Vimeo (`https://vimeo.com/1198789071`) num modal (`clone.css`).

### 4.7 Abas (`tabs.js`)
- Máquina de estados por atributos `data-leaving` → `data-expanding` → `data-entering` no `<li>`: **fade-out 250ms → expand 200ms → fade-in 250ms**. O CSS faz o resto (`grid-template-rows 0fr → 1fr`, rotação do ícone +/−).
- Imagem à direita: crossfade de 0.6 com `cubic-bezier(.65,0,.35,1)` e `scale 1.05 → 1`. As URLs vêm de `data-images` na `<section>`.

### 4.8 Marquee de logos (`logo-marquee.js`)
- Duas faixas (clara e escura) inclinadas, com `margin-left −10%` e `width 120%`.
- Velocidade: `15 × (larguraDaColeção / vw) × multiplicador` segundos por volta, loop em `xPercent −100`.
- A direção inverte conforme o sentido do scroll; um deslocamento extra de `x ±10vw` acompanha o scroll (scrub).

### 4.9 Depoimentos (`testimonials.js`)
- SplitText divide a citação em linhas dentro de máscaras.
- Saída: linhas `yPercent −110`, 0.6 `power4.inOut`, stagger total 0.25. Entrada: `110 → 0`, 0.7, stagger 0.4, começando em `">-=0.3"`.
- Imagem grande: `scale 1 → 1.05`. Autoplay a cada **10s** (atributo `data-*`). Setas ← →.

### 4.10 Categorias de produto (`product-categories.js`)
- 8 categorias; troca em 600ms com classes de slot `is--outgoing-up` / `is--incoming-from-below`.
- A altura da linha ativa abre com 0.5 `back.out(1.4)`; a lista de specs (overlay `.product-categories__video-list-overlay`) é decodificada com scramble (450ms/30ms).
- Os modelos são vídeos `assets/video/model-*.mp4`, com `currentTime` sincronizado na troca. As listas vêm de `data-lists`.

### 4.11 Stories (`stories.js`)
- Cartões duplicados para loop infinito (`wrap` em x). Autoscroll a `dt/10` px por frame.
- Arrasto via `Observer` + `quickTo` (0.5 `power3`), inércia 0.8 com decaimento `0.94^(dt/16)`.
- Ao arrastar os cartões se espalham (rotação aleatória de ±10 e `scale .95`, `back.inOut(3)`). O autoscroll volta após 3000ms parado.

### 4.12 Stack slider / Partnerships (`stack-slider.js`)
- Poses por distância do ativo: `xPercent 0 / ±24 / ±42 / ±54`, `scale 1 / .9 / .8 / .65`, rotação 0 (modo embutido). Transição 0.5 `power3.out`.
- `Draggable`: troca de carta se o arrasto passar de 10% da largura. Labels: Carolina Panthers, JR Motorsports, Registix Reserve, Charlotte FC, Panthers Golf Classic (de `data-labels`).

### 4.13 Matrix grid (`matrix-grid.js`)
- Fundo de pontos; `quickTo` em `--xpercent`/`--ypercent` (0.4 `power2.out`) a cada `pointermove`, criando um leve parallax.

### 4.14 Footer (`footer.js`)
- Reveal "por baixo": o conteúdo interno vai de `yPercent −25 → 0` e uma camada escura de `opacity 1 → 0`, com scrub de `clamp(top bottom)` até `clamp(top top)`.
- Logo gigante: 9 letras sobem de `y 45 → 0`, 1.2 `expo.out`, stagger 0.04, disparado por IntersectionObserver. Links com `[data-footer-scramble]` fazem scramble no hover.

---

## 5. Como editar

### Textos e imagens
- **Rápido**: edite direto no `index.html` (procure o texto). Os componentes JS leem o DOM no carregamento, então a mudança vale na hora.
- Listas que vivem em atributos (não no corpo do HTML):
  - imagens das abas → `data-images` em `<section class="tabs-section …">`;
  - specs das categorias → `data-lists` em `.product-categories`;
  - nomes das cartas → `data-labels` em `.stories-stack-mobile`;
  - palavras rotativas → atributo `data-rotating-words="retailers, OEMs, global brands"` dentro de `.text-section`.
- `data/content.json` é a fonte de verdade do CMS. Se você regenerar o HTML (§7), ele é reaplicado pelo `finalize.py`.

### Cores e tipografia
Altere os tokens em `css/base/base.css` (`:root`). Os componentes usam as variáveis (`var(--red)` etc.), então uma troca de `--red` muda a marca inteira.

### Tempos e easings
Cada módulo em `js/components/` declara os números no topo ou dentro do `gsap.to(...)`. Os valores da §4 são exatamente os do original; mude-os ali.

### Remover uma seção
Apague o `<section>` no `index.html`. O `init` correspondente não encontra o elemento e sai sem erro.

---

## 6. Como implementar componentes novos

1. **Reaproveite a biblioteca**: `css/library/` tem o CSS de 50 componentes do mesmo sistema que não estão na home (`faq-section`, `cards-section`, `horizontal-scroll-gallery`, `logo-wall`, `team-section`, `news-section`, `sticky-features`, `word-reveal`, `zoom-scroller`, `spiral-gallery`, `contact-form-section`…). Cada arquivo traz o comentário `/* Vue scope data-v-XXXX */`: use esse atributo no seu markup (`data-v-XXXX=""` em cada elemento) e linke o CSS no `<head>`.
2. **Markup**: siga o padrão BEM (`.bloco__elemento.is--estado`), dentro de `<div class="page-section"><section …><div class="wrapper">…`.
3. **JS**: crie `js/components/meu-componente.js` exportando `initMeuComponente()`. Use `$`, `$$`, `gsap`, `ScrollTrigger` e `isDesktop` de `core/env.js`, depois registre em `main.js` dentro de `afterPreloader` com `safe()`.
4. **Consistência**: tamanhos em `calc(var(--unit-grid) * n)`, labels em FK Grotesk Mono caixa alta com `AnimatedScrambleLabel` (classe `animated-scramble-label` e `initScrambleLabels` cuida do resto), títulos em `.h3/.h4 .fractul`, acentos em `--red`.
5. **Responsivo**: tudo abaixo de 1000px usa os ramos `@media (max-width: 999px)` e as variantes `*-mobile` (ex.: `keyframe-slider__mobile` é um acordeão). Use `gsap.matchMedia()` para lógica só desktop.

---

## 7. Pipeline de regeneração (`.reanimate/registix/tools/`)

| Script | O que faz |
|---|---|
| `snapshot.ts` | abre o site, salva todas as respostas (`snap/mirror/`), o DOM hidratado (`rendered.html`), seções e screenshots de referência |
| `build.py` | limpa scripts/trackers, extrai o CSS em ordem, baixa os assets para `assets/`, desembrulha o pin-spacer, injeta `<!DOCTYPE html>` e os scripts |
| `split_css.py` | separa o CSS em `base/`, `components/` (só os escopos presentes no HTML) e `library/` |
| `finalize.py` | injeta `data-images`, `data-lists`, `data-labels`, remove estilos inline de runtime do GSAP |
| `rebuild.sh` | roda os três acima em sequência (preserva `js/`, `data/`, `css/clone.css`) |
| `shots.ts`, `sections.ts`, `interact.ts`, `probe.ts` | screenshots por posição de scroll, offsets das seções, teste de interações, inspeção de estilos computados |

⚠️ `rebuild.sh` **sobrescreve** `index.html` e o CSS gerado: edições manuais nesses arquivos se perdem. Edite depois do rebuild, ou leve a mudança para os scripts.

---

## 8. Fidelidade medida e desvios residuais

Comparação de 12 posições de scroll (0 → 9241px) em 1440×900 contra o site original:

| Métrica | Resultado |
|---|---|
| Altura total da página | 10141px = original |
| Offset de cada seção | idêntico ao original (tabela §3) |
| Mismatch médio de pixels | **8.0%** (era 27.8% antes da correção do DOCTYPE) |
| Quadros com conteúdo estático (hero, abas, depoimentos, footer) | **0.2 – 1.3%** |
| Erros de console | 0 |

O que ainda difere, e por quê:
- **Conteúdo dependente de tempo** (é a maior parte dos 8%): frame dos vídeos 3D, posição do marquee, palavra rotativa, slide do depoimento e posição do autoscroll das stories variam conforme o instante da captura, nos dois sites.
- **Nav no topo**: no clone a wordmark "REGISTIX" aparece em y=0 (comportamento do código original). A screenshot de referência mostra o ícone porque foi tirada depois de rolar a página.
- **Vimeo**: os vídeos de fundo/modal continuam carregando de `player.vimeo.com` (precisa de internet).
- **Fontes**: os arquivos são os do site; confirme a licença antes de qualquer uso público.
- **Rotas internas**: os links do menu apontam para páginas que não foram clonadas (só a home).
