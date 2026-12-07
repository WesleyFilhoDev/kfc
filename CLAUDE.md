# Site KFC: guia do projeto para o Claude Code

Site de uma página em **Next.js** (App Router), exportado como site estático (`output: 'export'`, saída em `out/`).
A marcação está em componentes React; as animações (loading, hero, história e cardápio) são os scripts originais em `lib/kfc/`, ligados pelo componente `KfcMotor`.
Deploy: Vercel (detecta o Next.js; `vercel.json`) e GitHub Pages (`.github/workflows/pages.yml`, com `NEXT_PUBLIC_BASE_PATH=/kfc`).

Todo o texto do site está em português do Brasil, e os comentários do código também. Mantenha assim.

## Comandos
- Instalar: `npm ci`
- Desenvolver: `npm run dev` (http://localhost:3000)
- Gerar o site: `npm run build` → `out/`. Ver: `npx serve out`.
- Reprocessar imagens a partir de `ferramentas/originais/` (exige `pip install -r ferramentas/requirements.txt`):
  - `python3 ferramentas/cut_fotos.py`: fotos do cardápio → `ferramentas/build/fotos/`. O recorte de cada lanche fica em `PRODUCTS`, no `cut_menu.py`.
  - `python3 ferramentas/cut_hero_v3.py ferramentas/originais/balde.png ferramentas/originais/coxinhas.png`: balde, coxinhas e migalhas → `ferramentas/build/hero2/`.
  - `python3 ferramentas/cut_extras.py`: logo e foto da história → `ferramentas/build/`.
  - Depois, `python3 ferramentas/publicar.py` copia tudo para `public/img/` e os metadados para `lib/kfc/`.

## Fluxo
`ferramentas/originais/` → `cut_*.py` → `ferramentas/build/` → `publicar.py` → `public/img/` → `npm run build` → `out/`

## Estrutura
- `app/layout.jsx`: `<html>`, título, cor do tema e fontes. `app/page.jsx`: monta as seções.
- `app/globals.css`: todo o estilo, organizado por seção.
- `components/`: uma seção por arquivo (Loader, Header, Hero, Cardapio, Historia, ComoPedir, FaixaApp, Footer) e o `KfcMotor`, que importa os scripts.
- `lib/kfc/app.js`: loading (pichação da logo + chuva de coxinhas), abertura da home, hero animada e seção Nossa história.
- `lib/kfc/menu-data.js`: categorias, produtos, textos e preços do cardápio.
- `lib/kfc/menu.js`: abas do cardápio, lista de opções e quadro com a foto do produto.
- `lib/kfc/assets.js`: caminhos das imagens (logo, hero, fotos do cardápio), com o `basePath`.
- Os scripts de `lib/kfc/` manipulam o DOM diretamente e rodam uma vez. Não transformar essas partes em estado React: o React não deve re-renderizar o loading, a hero nem o cardápio.

## Seções da página, em ordem
1. **Loading:** a logo é pichada com spray numa parede. Depois, coxinhas de foto real caem e enchem a tela, e cada uma cai sozinha para revelar a home.
2. **Hero:** balde flutuando e reagindo ao mouse, com coxinhas e migalhas voando em 3 profundidades.
3. **Cardápio (`#cardapio`):** abas Hambúrgueres, Baldes e Combos. Quadro com a foto real do produto num palco claro, com movimento suave, e lista de opções ao lado.
4. **Nossa história (`#historia`):** foto do Coronel, copy, números que contam ao aparecer e linha do tempo de 1930 a 1957.
5. **Como pedir (`#pedir`), faixa do app e rodapé.**

Navbar: Cardápio · Promoções (abre a aba Combos, via `data-tab`) · Nossa história · Delivery.

## Onde ajustar
- Tempos do loading e tamanho das coxinhas: `CFG`, no início de `lib/kfc/app.js`. Com um `pieceSize` menor, caem mais coxinhas.
- Quantidade de coxinhas voando na hero: `LAYERS`, em `createHero()` no `lib/kfc/app.js`.
- Movimento do produto no quadro do cardápio: `SWAY`, em `lib/kfc/menu.js`.
- Produtos, preços e categorias: `lib/kfc/menu-data.js`. A imagem de cada produto vem de `public/img/menu/{imagem}.webp`.
- Texto da história e linha do tempo: `components/Historia.jsx`.

## Decisões já tomadas com o cliente (não desfazer sem pedir)
- **Cardápio:** usa as **fotos reais** dos produtos. Os modelos 3D e o giro 360° foram testados e **rejeitados**. O produto só balança e flutua de leve.
- **Loading:** usa a **foto real** das coxinhas (o mesmo recorte da hero). Não há biblioteca 3D no projeto.
- **Next.js:** a aplicação foi migrada para Next.js mantendo os textos, imagens, transições e scripts de animação idênticos ao site original.
- **Loading, ordem de desenho:** existe **uma única ordem de empilhamento**, o array `stack`, preenchido na ordem em que cada coxinha pousa. Ela vale para a chuva, a tela cheia e a queda. Desenhar em outra ordem faz coxinhas "pularem" por cima de outras, o que o cliente viu como um "carregamento passando sobre as imagens".
- **Loading, o que não fazer:**
  - Não colocar um fundo que sobe atrás da pilha. Isso parecia uma sombra preta passando.
  - Não trocar o canvas por camadas ou imagens na hora da queda, porque cria corte reto e "carregamento duplo".
  - Os vãos entre as coxinhas são manchas douradas (`under`, a 1/4 da resolução), desenhadas da mesma forma na chuva e na queda, para que o primeiro quadro da queda seja idêntico ao da tela cheia.
- **Loading, abertura da tela:** a tela cheia só abre quando o site terminou de carregar (`assetsLoaded`). A chuva enche de uma vez, sem parar no meio.
- **Transição para a home sem travar:** a hero é preparada durante o loading (`prepareHero`), e o cardápio só inicia cerca de 1,5 s depois de a home abrir.
- **Preços:** são ilustrativos, exceto o da Dupla Crunch Salad (R$ 23,90, tirado do cartaz).

## Como conferir uma mudança
Rode `npm run build` e sirva `out/` (`npx serve out`). Para verificar animações quadro a quadro, como a transição do loading, use o Playwright com o relógio pausado:
```js
await page.clock.install({ time: 0 });
await page.goto('http://localhost:3000/');
await page.clock.pauseAt(500);
await page.clock.runFor(33);            // avança 1 quadro; repita e tire screenshots
// window.__kfc.phase: 'spray' → 'rain' → 'home'   ·   window.__kfc.progress: 0..1
```
