import { KFC_LOGO_SRC } from '@/lib/kfc/assets';

export default function Header() {
  return (
    <header className="site-header">
      <div className="wrap">
        <a className="brand" href="#" aria-label="KFC — início"><img data-logo src={KFC_LOGO_SRC} alt="KFC" /></a>
        <nav className="nav" aria-label="Principal">
          <a href="#cardapio">Cardápio</a>
          <a href="#cardapio" data-tab="combos">Promoções</a>
          <a href="#historia">Nossa história</a>
          <a href="#pedir">Delivery</a>
        </nav>
        <div className="actions">
          <a className="btn btn-ghost" href="#">Entrar</a>
          <a className="btn btn-red" href="#pedir">Peça agora</a>
        </div>
        <button className="menu-toggle" type="button" aria-label="Abrir menu"><span></span><span></span><span></span></button>
      </div>
    </header>
  );
}
