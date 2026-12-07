export default function Hero() {
  return (
    <section className="hero">
      <canvas className="crumbs" id="crumbs-back" aria-hidden="true"></canvas>
      <div className="wrap hero-grid">
        <div className="hero-copy">
          <p className="eyebrow reveal" style={{ '--i': 0 }}>Receita original · 11 ervas e especiarias</p>
          <h1 className="reveal" style={{ '--i': 1 }}><span>Crocância</span><span>que se <em>ouve.</em></span></h1>
          <p className="lead reveal" style={{ '--i': 2 }}>Frango temperado na receita original, empanado à mão e frito na hora — do jeito que tem que ser.</p>
          <div className="cta reveal" style={{ '--i': 3 }}>
            <a className="btn btn-light" href="#cardapio">Ver cardápio</a>
            <a className="btn btn-line" href="#pedir">Pedir delivery</a>
          </div>
          <ul className="chips reveal" style={{ '--i': 4 }}>
            <li>Empanado à mão</li><li>Frito na hora</li><li>Pra dividir (ou não)</li>
          </ul>
        </div>
        <div className="hero-art reveal" style={{ '--i': 2 }}>
          <div className="float-stage">
            <div className="float-shadow"></div>
            {/* a foto do balde é colocada pelo app.js (prepareHero) */}
            <div className="float-pile"><img alt="Balde de frango frito crocante" draggable="false" /></div>
          </div>
          <div className="badge">Balde 8 pedaços <b>R$ 64,90</b></div>
        </div>
      </div>
      <canvas className="crumbs" id="crumbs-front" aria-hidden="true"></canvas>
    </section>
  );
}
