# Site KFC: guia do projeto para o Claude Code

Site de uma página, sem framework, em HTML, CSS e JavaScript puros. O `build.py` gera duas saídas:
- `dist/kfc-loading.html`: o site inteiro num arquivo só, com imagens em base64.
- `dist/kfc-site/`: o projeto em arquivos separados, para subir num servidor.

Todo o texto do site está em português do Brasil, e os comentários do código também. Mantenha assim.

## Comandos
- Gerar o site: `python3 build.py` (só Python, sem dependências). Rode depois de qualquer mudança em `src/` ou `build/`.
- Ver o site: abrir `dist/kfc-loading.html` no navegador, ou rodar `python3 -m http.server 8000 -d dist/kfc-site`.
- Reprocessar imagens a partir de `originais/` (exige `pip install -r requirements.txt`):
  - `python3 cut_fotos.py`: fotos do cardápio → `build/fotos/`. O recorte de cada lanche fica em `PRODUCTS`, no `cut_menu.py`.
  - `python3 cut_hero_v3.py originais/balde.png originais/coxinhas.png`: balde, coxinhas e migalhas da hero e do loading → `build/hero2/`.
  - `python3 cut_extras.py`: logo e foto da história → `build/`.

## Fluxo
`originais/` (fotos enviadas) → `cut_*.py` → `build/` (imagens prontas) → `build.py` → `dist/`

## Estrutura de `src/`
- `index.html`: marcação de todas as seções. Os marcadores `<!--STYLE-->`, `<!--LOGO-->`, `<!--HERO-->` e `<!--SCRIPTS-->` são substituídos pelo `build.py`.
- `style.css`: todo o estilo, organizado por seção.
- `app.js`: loading (pichação da logo + chuva de coxinhas), abertura da home, hero animada e seção Nossa história.
- `menu-data.js`: categorias, produtos, textos e preços do cardápio.
- `menu.js`: abas do cardápio, lista de opções e quadro com a foto do produto.

## Seções da página, em ordem
1. **Loading:** a logo é pichada com spray numa parede. Depois, coxinhas de foto real caem e enchem a tela, e cada uma cai sozinha para revelar a home.
2. **Hero:** balde flutuando e reagindo ao mouse, com coxinhas e migalhas voando em 3 profundidades.
3. **Cardápio (`#cardapio`):** abas Hambúrgueres, Baldes e Combos. Quadro com a foto real do produto num palco claro, com movimento suave, e lista de opções ao lado.
4. **Nossa história (`#historia`):** foto do Coronel, copy, números que contam ao aparecer e linha do tempo de 1930 a 1957.
5. **Como pedir (`#pedir`), faixa do app e rodapé.**

Navbar: Cardápio · Promoções (abre a aba Combos, via `data-tab`) · Nossa história · Delivery.

## Onde ajustar
- Tempos do loading e tamanho das coxinhas: `CFG`, no início de `app.js`. Com um `pieceSize` menor, caem mais coxinhas.
- Quantidade de coxinhas voando na hero: `LAYERS`, em `createHero()` no `app.js`.
- Movimento do produto no quadro do cardápio: `SWAY`, em `menu.js`.
- Produtos, preços e categorias: `menu-data.js`. A imagem de cada produto vem de `build/fotos/{imagem}.webp`.
- Texto da história e linha do tempo: seção `#historia` em `index.html`.

## Decisões já tomadas com o cliente (não desfazer sem pedir)
- **Cardápio:** usa as **fotos reais** dos produtos. Os modelos 3D e o giro 360° foram testados e **rejeitados**. O produto só balança e flutua de leve.
- **Loading:** usa a **foto real** das coxinhas (o mesmo recorte da hero). Não há biblioteca 3D no projeto.
- **Loading, ordem de desenho:** existe **uma única ordem de empilhamento**, o array `stack`, preenchido na ordem em que cada coxinha pousa. Ela vale para a chuva, a tela cheia e a queda. Desenhar em outra ordem faz coxinhas "pularem" por cima de outras, o que o cliente viu como um "carregamento passando sobre as imagens".
- **Loading, o que não fazer:**
  - Não colocar um fundo que sobe atrás da pilha. Isso parecia uma sombra preta passando.
  - Não trocar o canvas por camadas ou imagens na hora da queda, porque cria corte reto e "carregamento duplo".
  - Os vãos entre as coxinhas são manchas douradas (`under`, a 1/4 da resolução), desenhadas da mesma forma na chuva e na queda, para que o primeiro quadro da queda seja idêntico ao da tela cheia.
- **Loading, abertura da tela:** a tela cheia só abre quando o site terminou de carregar (`assetsLoaded`). A chuva enche de uma vez, sem parar no meio.
- **Transição para a home sem travar:** a hero é preparada durante o loading (`prepareHero`), e o cardápio só inicia cerca de 1,5 s depois de a home abrir.
- **Preços:** são ilustrativos, exceto o da Dupla Crunch Salad (R$ 23,90, tirado do cartaz).

## Como conferir uma mudança
Abra no navegador. Para verificar animações quadro a quadro, como a transição do loading, use o Playwright com o relógio pausado:
```js
await page.clock.install({ time: 0 });
await page.goto('file:///…/dist/kfc-loading.html');
await page.clock.pauseAt(500);
await page.clock.runFor(33);            // avança 1 quadro; repita e tire screenshots
// window.__kfc.phase: 'spray' → 'rain' → 'home'   ·   window.__kfc.progress: 0..1
```
