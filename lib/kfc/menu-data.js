/*!
 * menu-data.js — produtos do cardápio (edite aqui nomes, textos e preços)
 *
 * imagem: id da foto do produto (public/img/menu/{imagem}.webp, gerada por ferramentas/cut_fotos.py)
 * copias: mostra o selo "2x" na lista
 * Preços ilustrativos, exceto a Dupla Crunch Salad (R$ 23,90, do cartaz enviado).
 */
window.KFC_MENU = {
  categorias: [
    { id: 'hamburgueres', nome: 'Hambúrgueres' },
    { id: 'baldes', nome: 'Baldes' },
    { id: 'combos', nome: 'Combos' }
  ],
  produtos: [
    { id: 'crunch-salad', categoria: 'hamburgueres', imagem: 'crunch-salad', tag: 'Mais pedido',
      nome: 'Crunch Salad', resumo: 'Filé extra crocante com salada',
      desc: 'Filé de frango extra crocante, molho cheddar, alface, tomate, repolho roxo e maionese de ervas no pão com gergelim.',
      preco: 'R$ 16,90' },
    { id: 'crunch-cheese', categoria: 'hamburgueres', imagem: 'crunch', tag: 'Clássico',
      nome: 'Crunch Cheese', resumo: 'Filé crocante e cheddar',
      desc: 'Filé de frango crocante, fatia de queijo cheddar e molho especial no pão com gergelim.',
      preco: 'R$ 14,90' },
    { id: 'coronel', categoria: 'hamburgueres', imagem: 'coronel', tag: 'Tradicional',
      nome: 'Coronel', resumo: 'Filé empanado, alface e molho',
      desc: 'Filé de frango empanado na receita original, alface fresca e molho especial no pão com gergelim.',
      preco: 'R$ 15,90' },
    { id: 'coronel-cheese', categoria: 'hamburgueres', imagem: 'coronel-cheese', tag: 'Novidade',
      nome: 'Coronel Cheese', resumo: 'Dois filés, bacon e molho de queijo',
      desc: 'Dois filés crocantes, bacon, queijo cheddar, molho de queijo, alface e tomate. Pra quem chega com fome.',
      preco: 'R$ 24,90' },
    { id: 'kentucky', categoria: 'hamburgueres', imagem: 'kentucky', tag: 'Premium',
      nome: 'Kentucky Chicken Sandwich', resumo: 'Filé gigante, picles e maionese',
      desc: 'Filé extra crocante que sai do pão, picles e maionese cremosa no pão brioche.',
      preco: 'R$ 22,90' },

    { id: 'balde-original', categoria: 'baldes', imagem: 'balde', tag: 'Pra dividir',
      nome: 'Balde Original 8 pedaços', resumo: '8 pedaços na receita original',
      desc: 'Pedaços de frango empanados à mão e fritos na hora, na receita original de 11 ervas e especiarias.',
      preco: 'R$ 64,90' },

    { id: 'wow-box', categoria: 'combos', imagem: 'cb-wow', tag: 'Mais vendido',
      nome: 'WOW Box', resumo: 'Lanche, batata, tira, molho e refri',
      desc: 'Crunch Salad, batata frita, uma tira crocante, molho cheddar e lata de refrigerante, tudo numa caixa só.',
      preco: 'R$ 29,90' },
    { id: 'combo-2-por-1', categoria: 'combos', imagem: 'cb-dois', tag: '2 por 1',
      nome: 'Combo 2 por 1', resumo: '2 lanches, 2 batatas e 2 refris',
      desc: 'Dois sanduíches de filé crocante com cheddar e molho de cebola, duas batatas e dois refrigerantes. Pague um, leve dois.',
      preco: 'R$ 34,90' },
    { id: 'balde-tiras', categoria: 'combos', imagem: 'cb-tiras', tag: 'Pra dividir',
      nome: 'Combo Balde de Tiras', resumo: 'Tiras crocantes, batata e lata',
      desc: 'Balde de tiras de frango empanadas na hora, batata frita e lata de refrigerante.',
      preco: 'R$ 32,90' },
    { id: 'dupla-crunch-salad', categoria: 'combos', imagem: 'dupla-crunch', copias: 2, tag: 'Promo',
      nome: 'Dupla Crunch Salad', resumo: '2 sanduíches por um preço',
      desc: 'Dois Crunch Salad: filé extra crocante, molho cheddar, salada e maionese de ervas. Um pra você e outro pra você também.',
      preco: 'R$ 23,90' }
  ]
};
