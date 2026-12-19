# Imagens por IA — Global Reuse

Guia para gerar todas as mídias próprias do site: estilo, ferramentas, fluxo e um prompt pronto para cada espaço do layout.

Os prompts estão em inglês porque os modelos de imagem respondem melhor assim. Troque só o que está entre `[colchetes]`.

---

## 1. Duas famílias visuais (e só duas)

O site do Registix parece "caro" porque **toda imagem pertence a uma de duas linguagens**, sempre com a mesma luz. Vamos copiar essa disciplina.

| Família | Onde entra | Aparência |
|---|---|---|
| **A — Render de estúdio** | hero (pares raio-X), categorias, ciclo/"Como funciona" | objeto isolado, fundo liso (cinza claro `#f5f5f5` ou preto), luz de estúdio suave, sombra de contato, sem pessoas |
| **B — Fotografia documental** | abas de serviços, depoimentos, cases, setores, CTA | operação real num galpão brasileiro, luz natural de claraboia, pessoas com EPI, câmera na mão, cores dessaturadas |

Nada de ilustração, isométrico, ícone 3D colorido ou "foto de banco" sorridente olhando para a câmera.

### Bloco de estilo — cole no fim de todo prompt da família A

```
studio product render, isolated on seamless [light grey #f5f5f5 | pure black] background,
soft large overhead softbox, subtle contact shadow, three-quarter view from slightly above,
85mm lens, f/8, ultra sharp, physically based materials, neutral color grading,
no text, no logos, no brand names, no people, centered composition, generous empty space around the object
```

### Bloco de estilo — cole no fim de todo prompt da família B

```
documentary photography inside a Brazilian industrial warehouse, natural daylight from skylights,
metal roof, epoxy concrete floor with yellow safety lines, workers in hard hats, reflective vests
and safety boots, candid moment, nobody looking at the camera, shot on 35mm, f/2.8,
slightly desaturated colors, realistic skin and hands, no text, no visible logos or brands
```

### Regras de coerência (valem para tudo)

- **Sem marcas de terceiros** em nada: carcaças, caixas e uniformes lisos. Se a IA escrever logos ou letras, apague com edição (inpainting).
- **Uniforme da Global Reuse:** colete refletivo **verde** (cor de destaque do site) e capacete branco. Mantenha igual em todas as fotos B.
- **Contexto brasileiro:** caminhões com placa Mercosul (desfocada), galpão de telha metálica, pessoas brasileiras de perfis variados.
- **Pessoas a meia distância, de costas ou de lado.** É onde a IA erra menos (rostos e mãos).
- **Nenhum documento legível** (MTR, CDF, certificados): papéis desfocados ou de longe. Documento falso legível é um risco de credibilidade.
- **Mesma hora do dia** em todas as fotos B (manhã clara) e **mesma luz** em todos os renders A.

---

## 2. Ferramentas e fluxo

| Tarefa | Ferramenta recomendada | Por quê |
|---|---|---|
| Fotorrealismo (A e B) | Midjourney (versão atual) ou Flux Pro | melhor textura de material e luz |
| **Segunda imagem alinhada** (pares do hero) | Flux Kontext, Gemini Image ("Nano Banana") ou GPT Image em modo edição | editam a imagem enviada mantendo câmera e enquadramento |
| Apagar logos, letras, dedos extras | o mesmo editor, com seleção (inpainting) | correção local |
| Ampliar para 2560 px ou mais | Topaz Gigapixel, Magnific ou o upscale do próprio gerador | o hero precisa de ≥ 2560 px de largura |
| Vídeos curtos (loops) | Kling, Runway ou Veo, a partir da imagem final | vídeo a partir de imagem mantém o visual aprovado |

### Fluxo para os pares raio-X do hero (o mais delicado)

1. Gere a imagem **normal** (camada de cima) até ficar perfeita.
2. Envie essa imagem ao editor e peça **só a troca de material**, com o prompt de "reveal" abaixo. Nunca gere a segunda do zero: ela não vai alinhar.
3. Confira o alinhamento: coloque as duas no protótipo (`assets/gr/…`) e passe o mouse. Se o objeto "pular" na borda da lanterna, refaça a edição ou corrija com inpainting.
4. Amplie as duas **com as mesmas configurações**.

### Fluxo para vídeos

Gere a imagem final, aprove, e só então anime ("image to video"). Movimentos lentos e de câmera (giro de 15–30°, avanço suave) funcionam; ações complexas de pessoas e máquinas costumam deformar.

---

## 3. Prompt por espaço do site

Tamanhos = proporção usada no layout atual. Nomes de arquivo sugeridos para facilitar a troca depois.

### 3.1 Hero — "Vender" (fundo preto) · 16:9 · ≥ 2560×1430

`hero-vender-surface.jpg` (camada de cima)
```
A tidy industrial lot on a wooden pallet arrangement: a used CNC lathe, a stack of sealed
cardboard boxes of idle inventory, an industrial air compressor and a pallet of steel parts,
grouped left to right with space between them, all clean but visibly used,
[bloco A com fundo pure black]
```

`hero-vender-reveal.jpg` (camada de baixo — edição da imagem acima)
```
Keep the exact same image, camera, framing, object positions and background.
Change only the materials: every housing, box and casing becomes a translucent grey
x-ray glass material with bright fresnel edges, revealing the realistic internal parts
(motors, gears, spindles, wiring, the products inside the boxes). Monochrome grey,
subtle warm tint on cardboard, no new objects, no text.
```

### 3.2 Hero — "Destinar" (fundo cinza claro) · 16:9 · ≥ 2560×1430

`hero-destinar-surface.jpg`
```
Corporate IT assets ready for certified disposal: a server rack, a stack of closed laptops,
two desktop monitors, a crate of hard drives and a network switch, arranged left to right
on a light grey floor, clean and used,
[bloco A com fundo light grey #f5f5f5]
```

`hero-destinar-reveal.jpg`
```
Keep the exact same image, camera, framing, object positions and background.
Change only the materials: casings become translucent x-ray glass with fresnel edges,
revealing circuit boards, hard drive platters, cables, fans and batteries inside.
Monochrome grey with a subtle green tint on circuit boards, no new objects, no text.
```

> **Alternativa "explodido"** (em vez de raio-X): no reveal, peça
> `the same objects disassembled and neatly sorted by material in the same footprint — steel, aluminum, copper cables, circuit boards, plastics — knolling layout`.
> Conta a história "o que tem dentro vira valor", mas é mais difícil de alinhar.

### 3.3 Categorias "Materiais que compramos" · 1:1 · 1400×1400 (8 imagens + loop opcional)

Um prompt-base, troque só o objeto:
```
[OBJETO], [bloco A com fundo light grey #f5f5f5]
```

| Arquivo | [OBJETO] |
|---|---|
| `cat-linha-branca.jpg` | a used stainless steel double-door refrigerator and a front-load washing machine side by side |
| `cat-estoque-parado.jpg` | a shrink-wrapped pallet of plain unbranded cardboard boxes, slightly dusty |
| `cat-equipamentos.jpg` | a set of used industrial power tools and a welding machine on a steel workbench cart |
| `cat-lotes-mistos.jpg` | a mixed pallet with office chairs, a printer, cable reels and assorted boxes, neatly stacked |
| `cat-eletronicos-ti.jpg` | a stack of laptops, a desktop tower, monitors and a crate of hard drives |
| `cat-sucata-metalica.jpg` | a compact steel bin filled with sorted metal scrap: copper cables, aluminum profiles, steel offcuts |
| `cat-mobiliario.jpg` | used corporate office furniture: a meeting table, ergonomic chairs and a metal filing cabinet |
| `cat-maquinas-pesadas.jpg` | a used compact excavator and an industrial forklift, worn yellow paint without any logos |

Loop (opcional, a partir de cada imagem):
```
slow 20-degree turntable rotation of the object, camera static, studio lighting unchanged,
seamless loop, 4 seconds
```

### 3.4 "Como funciona" / ciclo completo · vídeo 16:9, fundo preto, avançado pelo scroll

O vídeo do Registix é um palete que muda conforme o scroll. O nosso conta o ciclo em 4 quadros-chave. Gere 4 imagens com **a mesma câmera** (use a 1ª como referência nas outras) e depois um vídeo entre elas ("first frame / last frame", em Kling ou Runway).

| Quadro | Prompt (+ bloco A, fundo pure black) |
|---|---|
| 1 Entrada | a pallet of mixed used equipment (laptops, a small motor, boxes) wrapped in stretch film, front view |
| 2 Avaliação | the same pallet, stretch film removed, items spread out with small green inspection tags attached |
| 3 Proposta / separação | the same items split into two groups: on the left working equipment neatly packed for resale, on the right items for recycling |
| 4 Destinação | left group boxed and sealed for resale, right group transformed into neat stacks of sorted raw materials (copper, aluminum, plastic pellets, steel) |

### 3.5 Abas de serviços · 3:2 · 3000×2000 (3 imagens, família B)

| Aba | Prompt (+ bloco B) |
|---|---|
| Compra de ativos | a technical appraiser with a tablet inspecting a used CNC machine on a factory floor, a colleague measuring it, medium shot from the side |
| ITAD e LGPD | a technician in a clean IT room removing hard drives from a server rack and placing them into a locked transport case, close-medium shot, focus on hands and drives |
| Documentação | a logistics supervisor checking a clipboard next to a loaded truck at a warehouse dock, papers out of focus and unreadable |

### 3.6 Depoimentos — imagem grande · 16:9 · 2000×1120 (família B)

```
wide shot of a large organized recycling warehouse: rows of sorted pallets, a forklift moving a pallet,
two workers walking away from the camera, depth and scale, morning light,
[bloco B]
```

### 3.7 "Conteúdo e cases" · 3:2 · 2000×1333 (8 imagens, família B)

| Card | Prompt (+ bloco B) |
|---|---|
| Data center desmobilizado | team disconnecting and removing server racks from an empty data center aisle, cables coiled on the floor |
| MTR e CDF | a truck being weighed on an industrial scale at the warehouse gate, driver handing a folder to a supervisor |
| Sanitização de dados | an industrial hard drive shredder with shredded metal fragments in a bin, close-up |
| R2v3 | a clean electronics sorting line with workers separating circuit boards into labeled bins without readable text |
| 3 filiais ao mesmo tempo | three trucks parked side by side at a loading dock, being loaded with pallets |
| Reuso antes de reciclar | refurbished laptops lined up on a test bench with screens on showing a plain blue screen |
| Estoque parado | a worker counting shrink-wrapped pallets of boxes in a distribution center aisle |
| Planta industrial em 7 dias | a crane lifting a large industrial machine out of a factory hall, workers guiding it |

### 3.8 Setores atendidos · 3:2 (5 cartas, família B)

| Setor | Prompt (+ bloco B, adaptando o ambiente) |
|---|---|
| Indústria de manufatura | metalworking factory floor with idle machines covered in protective film, ready to be removed |
| Tecnologia e escritórios | an emptied corporate office with laptops and monitors collected on carts |
| Varejo e logística | a distribution center with returned goods on pallets being sorted |
| Construção e mineração | a construction site yard with used equipment, steel offcuts and a dumpster of scrap metal |
| Óleo e gás | an industrial yard with used valves, pipes and pumps neatly grouped for removal |

### 3.9 CTA final — vídeo de fundo · 16:9 · loop 6–8 s

Imagem:
```
a white truck with a green stripe leaving a warehouse dock at early morning, loaded with wrapped pallets,
low angle, soft haze, [bloco B]
```
Vídeo:
```
the truck slowly drives out of frame to the right, slight handheld camera, haze in the light beams,
no other movement, 8 seconds
```

---

## 4. O que evitar (cole como "negative prompt" quando a ferramenta aceitar)

```
text, letters, logo, brand name, watermark, signature, readable documents, cartoon, illustration,
3D isometric icon, oversaturated, HDR, glossy stock photo, people smiling at camera, extra fingers,
deformed hands, duplicated objects, floating objects
```

---

## 5. Checklist antes de aprovar uma imagem

- [ ] Pertence claramente à família A ou B (luz e fundo iguais às outras da mesma família)?
- [ ] Nenhuma marca, letra ou documento legível?
- [ ] Mãos, rostos, rodas e cabos sem deformação ao ver em 100%?
- [ ] Coerente com o que a Global Reuse realmente compra e faz (nada de lixo doméstico, nada de pessoas manuseando resíduo sem EPI)?
- [ ] No tamanho certo (hero ≥ 2560 px, categorias 1400×1400)?
- [ ] Par do hero alinhado quando testado com a lanterna do mouse?

> **Transparência:** imagens geradas por IA servem bem para ambientação e para objetos genéricos. Fotos que representam *a operação da Global Reuse* (equipe, galpão, caminhões) devem, idealmente, ser trocadas por fotos reais com o tempo, para o site não mostrar uma estrutura que a empresa não tem.
