# Site KFC: loading pichado + chuva de coxinhas 3D + hero

Este é o estado salvo em 03/12/2026 (cardápio com fotos reais), para continuarmos depois.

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
src/            código-fonte (index.html, style.css, app.js,
                menu.js = cardápio e quadro do produto, menu-data.js = produtos)
build/          imagens já processadas (logo, hero2/ = balde+coxinhas+migalhas, fotos/ = fotos do cardápio)
build.py        gera dist/kfc-loading.html (arquivo único) e dist/kfc-site.zip
cut_hero_v3.py  recorta/amplia o balde e as coxinhas da hero (a partir das fotos originais)
cut_menu.py     recorte dos produtos (usado pelo cut_fotos.py)
cut_fotos.py    prepara as fotos do cardápio: recorte, nitidez, miniaturas
```

## Comandos
- Gerar o site: `python3 build.py`
- Refazer as imagens da hero: `python3 -I cut_hero_v3.py balde.png coxinhas.png`
- Refazer as fotos do cardápio: `python3 -I cut_fotos.py` (os recortes dos lanches ficam em PRODUCTS, no cut_menu.py)

## Ajustes rápidos
- **Tempos do loading e tamanho das coxinhas:** `CFG`, no início de `src/app.js` (`pieceSize` controla o tamanho; menor = mais coxinhas).
- **Quantidade de coxinhas voando:** `LAYERS`, dentro de `createHero()` em `src/app.js`.
- **Produtos, preços e categorias:** `src/menu-data.js`. Os preços são ilustrativos, exceto o da Dupla Crunch Salad (R$ 23,90, do cartaz).
- **Produto novo:** adicionar a foto em `cut_fotos.py` (com fundo transparente ou branco), o item em `menu-data.js` e rodar o `build.py`.
- **Movimento do produto no quadro:** `SWAY`, em `src/menu.js`.
- **Texto e linha do tempo da história:** seção `#historia` em `src/index.html` (foto em `build/historia.webp`).
