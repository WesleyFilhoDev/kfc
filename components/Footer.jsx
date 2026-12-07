import { KFC_LOGO_SRC } from '@/lib/kfc/assets';

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="wrap">
        <div className="foot-grid">
          <div>
            <img className="foot-logo" data-logo src={KFC_LOGO_SRC} alt="KFC" />
            <p>Frango crocante, temperado na receita original.</p>
          </div>
          <div><h4>Cardápio</h4><ul><li><a href="#">Baldes</a></li><li><a href="#">Combos</a></li><li><a href="#">Sanduíches</a></li><li><a href="#">Acompanhamentos</a></li></ul></div>
          <div><h4>Empresa</h4><ul><li><a href="#historia">Nossa história</a></li><li><a href="#">Trabalhe conosco</a></li><li><a href="#">Franquias</a></li></ul></div>
          <div><h4>Ajuda</h4><ul><li><a href="#">Restaurantes</a></li><li><a href="#">Fale conosco</a></li><li><a href="#">Privacidade</a></li></ul></div>
        </div>
        <p className="legal">© 2026 · Preços e itens ilustrativos.</p>
      </div>
    </footer>
  );
}
