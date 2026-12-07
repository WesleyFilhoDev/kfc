export default function FaixaApp() {
  return (
    <section className="band">
      <div className="wrap">
        <div className="reveal-on-scroll">
          <h2>Bateu a fome?</h2>
          <p>Baixe o app, monte seu pedido e acompanhe tudo até chegar na sua porta.</p>
        </div>
        <div className="cta reveal-on-scroll" style={{ '--i': 1 }}>
          <a className="btn store" href="#">App Store</a>
          <a className="btn store" href="#">Google Play</a>
        </div>
      </div>
    </section>
  );
}
