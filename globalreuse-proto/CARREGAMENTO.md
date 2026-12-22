# Carregamento da página: diagnóstico e plano

Medido com `scratchpad/perf.ts` (Chromium, cache desligado):
- **Celular 4G:** iPhone 13, 9 Mbps, 70 ms de latência, CPU 4× mais lenta.
- **Computador:** banda larga.

Só a primeira tela foi medida, sem rolar.

## Antes

| | Celular 4G | Computador |
|---|---|---|
| Primeira pintura (FCP) | 1,0 s | 0,34 s |
| Maior elemento (LCP, imagem do hero) | 2,0 s | 0,43 s |
| `load` | 4,5 s | 1,4 s |
| Baixado nos primeiros segundos | 5,6 MB / 98 pedidos | **26 MB** / 124 pedidos |
| Tarefas longas na thread principal | 1,46 s | 0,07 s |

## Gargalos (do maior para o menor)

1. **Vimeo carregando de cara.**
   - **O quê:** o fundo do CTA e o mini player do "Como funciona" são iframes do Vimeo com reprodução automática. Cada um baixa o player (~350 KB) e começa a transmitir vídeo assim que a página abre, mesmo estando no fim da página.
   - **Peso:** ~18 MB no computador, 1,3 MB no celular.
2. **Vídeos com reprodução automática fora da tela.**
   - **O quê:** os cartões de "Conteúdo e cases" (2 × 620 KB) e o vídeo do "Como funciona" no computador.
3. **Imagens fora da tela sem carregamento sob demanda.**
   - **O quê:** as 9 categorias (1,1 MB em JPG) e a foto da aba de serviços, de 3000 px (300 KB).
4. **Imagem do maior elemento (LCP) com prioridade baixa.**
   - **O quê:** as imagens do hero são fundo de CSS, então o navegador só as descobre depois do CSS e as baixa com prioridade baixa. São 4 × ~170 KB em JPG.
5. **Fontes pesadas.**
   - **O quê:** 5 arquivos TTF/OTF sem compressão (370 KB).
   - **Sobra:** a FK Grotesk Mono quase não é mais usada, porque a Geist Mono a substituiu.
6. **Cascata de arquivos.**
   - **O quê:** 29 CSS e 26 scripts pequenos. Cada um custa uma ida e volta ao servidor, e os scripts encadeiam importações.
7. **Restos do template.**
   - **O quê:** dois iframes ocultos e marcadores da HubSpot no fim do HTML.

## Plano de carregamento

```
FASE 0 · intro (0 → ~1,5 s)       HTML + CSS crítico embutido + logo em SVG embutido
   pré-carrega:                   fonte do título (WOFF2) e as 2 imagens de superfície do hero (WebP, prioridade alta)
   a intro termina quando:        fontes + hero prontos, ou no máximo 4 s; mínimo de 1,4 s (só na 1ª visita da sessão)

FASE 1 · primeira tela            hero, menu, texto de abertura
   CSS em um arquivo; JS em um pacote; nada de vídeo, iframe ou 3D

FASE 2 · ocioso (depois do load)  imagens das próximas 2 seções (carregamento sob demanda nativo)

FASE 3 · sob demanda (perto da tela, ~1 tela antes)
   vídeos do "Como funciona" / cartões     → baixam e tocam só quando visíveis
   3D do ciclo (three.js + cena, ~8 MB)    → já é sob demanda
   Vimeo do CTA e do mini player           → o iframe só é criado perto da seção
```

## O que foi aplicado

- **Intro com a logo:**
  - **Arquivos:** `js/components/preloader.js` e `css/intro.css`, este último embutido no HTML.
  - **Entrada:** começa na primeira pintura, só com CSS. Enquanto fonte e hero carregam, o O em ciclo gira, e a barra verde mostra o progresso real.
  - **Tempo:** mínimo de 1,8 s e máximo de 4 s, uma vez por aba.
  - **Proteções:** com movimento reduzido, vira um esmaecimento curto. Sem JavaScript, a intro não aparece. Se algo falhar, uma trava remove a intro em 9 s.
- **Hero:**
  - imagens em WebP (680 → 184 KB);
  - as duas superfícies pré-carregadas com `fetchpriority="high"`.
- **Fontes:**
  - em WOFF2 (448 → 173 KB);
  - Fractul SemiBold e Monument Regular pré-carregadas.
- **Fotos:**
  - categorias em WebP (1,1 MB → 330 KB);
  - fotos do template em WebP, com até 1600 px;
  - tudo abaixo do hero com `loading="lazy"`.
- **Vídeos e Vimeo sob demanda:**
  - vídeos (`js/components/lazy-media.js`) baixam e tocam só enquanto estão na tela;
  - iframes do Vimeo são criados uma tela antes de aparecer.
- **Ciclo 3D:** carrega 1,5 tela antes, mas só desenha quadros enquanto está visível (economiza processador e bateria).
- **Pacotes:**
  - 29 CSS viram `css/bundle.css`;
  - os scripts do site viram `js/dist/` (`Bun.build`), com o three.js separado e carregado só no ciclo.
- **Limpeza:** saíram os iframes ocultos e os marcadores da HubSpot do template.

Tudo isso é gerado por `bun tools/adapt.ts`. As cópias leves vêm de `python tools/optimize_assets.py`.

## Depois

| | Celular 4G | Computador |
|---|---|---|
| Primeira pintura | 1,15 s | 0,27 s |
| `load` | **1,4 s** (era 4,5 s) | **0,3 s** (era 1,4 s) |
| Baixado na primeira tela | **1,0 MB / 19 pedidos** (era 5,6 MB / 98) | **0,85 MB / 18** (era 26 MB / 124) |
| Tarefas longas | 0,42 s (era 1,46 s) | 0 |
| Pedidos externos (Vimeo) | 0 (eram 20) | 0 (eram 46) |

Com a intro, a pessoa vê a marca a partir de ~0,3 s. A página aparece por baixo assim que fonte e hero estão prontos.

## Próximos passos (não aplicados)
1. **CTA:** trocar o fundo em Vimeo por um vídeo próprio leve, ou imagem com movimento em CSS. É o último vídeo da Registix e ainda custa ~1–18 MB quando a pessoa chega ao fim.
2. **Hospedagem:** servir com compressão Brotli/gzip e cache longo. O CSS (160 KB) e o HTML (136 KB) caem para ~30 KB.
3. **Fontes:** fazer um subconjunto só com latim e português (−40% nas fontes). Remover a FK Grotesk Mono de vez.
4. **CSS crítico:** embutir no HTML o CSS do hero e do menu, e carregar o resto depois.
5. **Ciclo 3D:** gerar texturas em KTX2 para reduzir memória de vídeo nos celulares.
