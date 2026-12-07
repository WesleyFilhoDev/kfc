const icone = { viewBox: '0 0 48 48', fill: 'none', stroke: 'currentColor', strokeWidth: 2.6, strokeLinecap: 'round', strokeLinejoin: 'round' };

export default function ComoPedir() {
  return (
    <section className="section ways" id="pedir">
      <div className="wrap">
        <div className="sec-head reveal-on-scroll">
          <h2><small>Do seu jeito</small>Como você quer pedir?</h2>
        </div>
        <div className="ways-grid">
          <div className="way reveal-on-scroll" style={{ '--i': 0 }}>
            <svg {...icone}><circle cx="11" cy="34" r="6" /><circle cx="37" cy="34" r="6" /><path d="M17 34h10l5-12h-9M28 14h5l4 20M6 22h11l4 6" /></svg>
            <h3>Delivery</h3>
            <p>Peça pelo site ou app e receba quentinho, com acompanhamento em tempo real.</p>
          </div>
          <div className="way reveal-on-scroll" style={{ '--i': 1 }}>
            <svg {...icone}><path d="M9 16h30l-3 26H12z" /><path d="M17 16v-3a7 7 0 0 1 14 0v3" /></svg>
            <h3>Retirada</h3>
            <p>Faça o pedido antes e retire no balcão sem fila, no horário que preferir.</p>
          </div>
          <div className="way reveal-on-scroll" style={{ '--i': 2 }}>
            <svg {...icone}><path d="M6 30l4-11a4 4 0 0 1 4-3h20a4 4 0 0 1 4 3l4 11v8H6z" /><path d="M6 30h36" /><circle cx="14" cy="36" r="1.5" /><circle cx="34" cy="36" r="1.5" /></svg>
            <h3>Drive-thru</h3>
            <p>Passe de carro, peça na janelinha e siga viagem com o balde no banco do lado.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
