# Global Reuse — guia de uso da logo

## 1. A logo
- **Ideia:** o O de GLOBAL é feito de três arcos que se perseguem. É o ciclo de reaproveitamento dentro do próprio nome. Sozinho, esse O é o símbolo da marca.
- **Versões:**
  - **Principal:** horizontal, com o nome e o subtítulo (`gr-horizontal`).
  - **Empilhada:** símbolo em cima, para placas, embalagens e lugares altos (`gr-stacked`).
  - **Só o nome:** sem subtítulo, para espaços estreitos (`gr-wordmark`).
  - **Só o símbolo:** favicon, ícone de app, selo e adesivo (`gr-symbol`).
- **Arquivos:**
  - **Telas:** use os SVG (ou PNG) desta pasta.
  - **Gráfica:** peça a versão em PDF ou vetor com as cores convertidas (ver item 4).

## 2. Área de proteção
Deixe em volta da logo, em todos os lados, um espaço livre igual à **espessura do traço do O**. Esse espaço cresce e diminui junto com a logo. Nada de texto, borda ou foto dentro dele.

## 3. Tamanho mínimo
| Versão | Tela | Impressão |
|---|---|---|
| Horizontal com subtítulo | 160 px de largura | 40 mm |
| Só o nome | 90 px de largura | 22 mm |
| Símbolo | 16 px (use `gr-symbol-small` / `web/favicon.svg`) | 5 mm |

Abaixo do mínimo da versão com subtítulo, use a versão só com o nome: o subtítulo some em tamanhos pequenos.

## 4. Cores
| Nome | HEX | RGB | CMYK (aprox.) |
|---|---|---|---|
| Verde Global | #1F9D55 | 31 157 85 | 80 0 46 38 |
| Preto | #0B0B0B | 11 11 11 | 0 0 0 96 |
| Branco | #FFFFFF | 255 255 255 | 0 0 0 0 |

O CMYK é uma conversão aproximada; confirme em prova de cor com a gráfica e defina o Pantone equivalente.

**Combinações aprovadas:**
- letras pretas e O verde sobre branco ou fundo claro;
- letras brancas e O verde sobre preto;
- tudo preto, tudo branco ou tudo verde, quando só existir uma cor (carimbo, gravação, plotagem).

## 5. Tipografia
- **Nome:** Fractul SemiBold, já convertida em contorno nos arquivos. A Fractul é uma fonte comercial (Fontfabric), e é preciso licenciá-la para uso da marca. A alternativa é redesenhar as letras.
- **Subtítulo e rótulos:** Geist Mono, maiúsculas espaçadas. A licença é OFL, livre para uso comercial.

## 6. Não faça
- Não estique nem achate a logo.
- Não troque as cores fora da paleta.
- Não gire a logo nem os arcos do O.
- Não aplique sombra, contorno, degradê ou efeito 3D.
- Não mude o tamanho ou a posição das partes da logo entre si.
- Não use sobre fundo poluído sem uma faixa de fundo liso.
- Não redigite o nome em outra fonte.

## 7. Arquivos
- `gr-*.svg`: originais vetoriais.
- `variants/`: horizontal em preto, branco e verde, com PNG.
- `web/`: favicon (`favicon.ico`, `favicon.svg`), ícones de app, `site.webmanifest` e `head-snippet.html`.
- `board.html` e `slides/`: apresentação com aplicações.
- **Para recriar tudo:** `python tools/brand/build_kit.py`.

**Antes do uso comercial:**
- faça uma busca de anterioridade da marca no INPI;
- licencie a fonte Fractul.
