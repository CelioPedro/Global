# Protótipo — Global Reuse no layout Registix

Protótipo local para avaliar a direção visual: estrutura, tipografia e animações do clone do Registix com o conteúdo real da Global Reuse. **Fotos, vídeos e renders são provisórios** (vêm do clone) e precisam ser substituídos antes de qualquer uso público.

## Rodar

```powershell
python -m http.server 5181
```

Abra http://localhost:5181/ numa janela com pelo menos 1000px de largura.

## Como está montado

- `template.html`: o DOM do clone do Registix, sem alterações.
- `tools/adapt.ts`: gera o `index.html` a partir do template. **Todo o texto está no objeto `CONTENT` no topo do arquivo**: edite ali e rode `bun tools/adapt.ts`.
- `css/proto.css`: cor de destaque (`--red`, hoje o verde #1f9d55), fonte mono com acentos e as seções novas (números, FAQ, formulário, WhatsApp).
- `js/components/proto.js`: contadores, FAQ e formulário em 2 etapas (não envia nada).
- `tools/check.ts`: teste rápido do formulário, do FAQ e do rodapé.

## Mapa de seções

| Registix | Global Reuse |
|---|---|
| Hero Vendors / Buyers | Vender / Destinar |
| Frase com palavra rotativa | "Transformamos [máquinas paradas / estoque obsoleto / sucata metálica / ativos de TI] em caixa…" |
| — | **Números** (499+ empresas, 9.978 t, 10+ anos, 100%) |
| Keyframe slider (3 passos) | Como funciona, em 4 etapas |
| Abas | Compra de ativos / ITAD e LGPD / Documentação |
| Marquee de logos | Selos: IBAMA, CONAMA, CETESB, SIGOR, R2v3, PNRS, LGPD, MTR, CDF |
| Depoimentos | Os 3 depoimentos do site |
| Categorias com modelo 3D | 8 tipos de material |
| Stories | Conteúdo e cases (títulos sugeridos: o blog ainda não tem posts) |
| Partnerships + pilha de cartas | Setores atendidos |
| — | **FAQ** (as 6 perguntas do site) |
| — | **Formulário de avaliação** em 2 etapas |
| CTA com vídeo | "Vamos dar o destino certo aos seus ativos" → WhatsApp |
| Footer + logo gigante | Contato, serviços, empresa, "GLOBAL REUSE" |
| Preloader em vídeo | removido |

## Provisório (trocar antes de publicar)

- Todas as fotos e vídeos: são do Registix (galpões, renders 3D, vídeo do CTA e do "Como funciona").
- Logo: wordmark em texto ("GLOBAL REUSE" / "GR"), não o logo oficial.
- Fontes Fractul e Monument Grotesk: comerciais, só para estudo; precisam de licença ou substituição.
- Títulos dos cards de conteúdo, links de LinkedIn/Instagram e o envio do formulário.
