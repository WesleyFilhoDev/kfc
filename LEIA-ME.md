# Site KFC: loading pichado + chuva de coxinhas 3D + hero

Este é o estado salvo em 03/12/2026 (cardápio com fotos reais), migrado para **Next.js** em 07/12/2026 sem mudar textos, fotos nem transições.

## O que já está pronto
- **Loading:** a logo é pichada com spray numa parede, com lata, névoa e escorridos. Em seguida caem coxinhas de **foto real** (o mesmo recorte da hero) até encher a tela, que só abre quando o site terminou de carregar. Aí cada coxinha cai sozinha, com gravidade, revelando a home.
- **Hero:** o balde em alta flutua e reage ao mouse. As coxinhas da foto voam pela tela em 3 profundidades, junto com migalhas douradas e luzes desfocadas no fundo.
- **Transição:** foi otimizada. A hero é preparada durante o loading, os cards são imagens prontas e a barra de rolagem é fixa, então a página não pula.
- **Cardápio:** abas Hambúrgueres / Baldes / Combos. O quadro mostra a **foto real** do produto sobre uma base, num palco claro de estúdio, com um movimento suave e contínuo. Ao lado (embaixo, no celular) fica a lista de opções.
  - Fotos com fundo branco (combos 2 por 1 e Balde de Tiras) entram com as sombras naturais, sem recorte.
  - Hambúrgueres: Crunch Salad, Crunch Cheese, Coronel, Coronel Cheese, Kentucky Chicken Sandwich.
  - Baldes: Balde Original 8 pedaços. Combos: WOW Box, Combo 2 por 1, Combo Balde de Tiras, Dupla Crunch Salad.
- **Nossa história:** seção depois do cardápio, com a foto do Coronel em destaque (aproxima devagar ao aparecer), a copy, três números (1930, 11, 65) que contam ao entrar na tela e uma linha do tempo de 1930 a 1957. Também está no menu do topo e no rodapé.
- **Home:** além do cardápio e da história, a seção "Como você quer pedir?", a faixa do app e o rodapé.

## Estrutura
```
app/            layout.jsx (título, fontes), page.jsx (seções), globals.css (estilo)
components/     uma seção por arquivo + KfcMotor (liga as animações)
lib/kfc/        app.js (loading, hero, história), menu.js (cardápio), menu-data.js (produtos), assets.js (imagens)
public/img/     imagens prontas do site
ferramentas/    fotos originais e scripts Python que recortam as imagens (cut_*.py, publicar.py)
```

## Comandos
- Instalar: `npm ci`
- Desenvolver: `npm run dev` e abrir http://localhost:3000
- Gerar o site: `npm run build` (saída estática em `out/`)
- Refazer as imagens: rodar o `cut_*.py` desejado em `ferramentas/` e depois `python3 ferramentas/publicar.py`

## Deploy
- **Vercel:** importar o repositório; o Next.js é detectado sozinho (`vercel.json`).
- **GitHub Pages:** automático a cada push na `main` (`.github/workflows/pages.yml`).

## Ajustes rápidos
- **Tempos do loading e tamanho das coxinhas:** `CFG`, no início de `lib/kfc/app.js` (`pieceSize` controla o tamanho; menor = mais coxinhas).
- **Quantidade de coxinhas voando:** `LAYERS`, dentro de `createHero()` em `lib/kfc/app.js`.
- **Produtos, preços e categorias:** `lib/kfc/menu-data.js`. Os preços são ilustrativos, exceto o da Dupla Crunch Salad (R$ 23,90, do cartaz).
- **Produto novo:** adicionar a foto em `ferramentas/cut_fotos.py` (com fundo transparente ou branco), rodar o `publicar.py` e adicionar o item em `lib/kfc/menu-data.js`.
- **Movimento do produto no quadro:** `SWAY`, em `lib/kfc/menu.js`.
- **Texto e linha do tempo da história:** `components/Historia.jsx` (foto em `public/img/historia.webp`).
