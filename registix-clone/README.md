# Clone local — registix.com (home)

Clone de estudo da home de https://www.registix.com/ (HTML + CSS + GSAP/Lenis, sem framework).

## Rodar

O site usa ES modules, então precisa ser servido por HTTP (abrir o `index.html` direto com `file://` não funciona):

```powershell
python -m http.server 5180
```

Depois abra http://localhost:5180/ (largura ≥ 1000px para a versão desktop).

## Onde mexer

- Textos e imagens: `index.html` (+ atributos `data-images`, `data-lists`, `data-labels`, `data-rotating-words`)
- Cores, fontes, grid: `css/base/base.css` (`:root`)
- Estilo de um componente: `css/components/<componente>.css`
- Animações: `js/components/<componente>.js`, com a ordem de inicialização em `js/main.js`
- Conteúdo original do CMS: `data/content.json`

O estudo completo (arquitetura, tokens, cada componente com tempos e easings, como criar componentes novos, pipeline e fidelidade) está em [ESTUDO.md](ESTUDO.md).

> Marca, textos, mídia e fontes são da Registix e dos respectivos licenciadores. Use só para estudo local.
