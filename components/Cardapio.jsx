// Estrutura do cardápio. Abas, lista e quadro do produto são preenchidos pelo lib/kfc/menu.js.
export default function Cardapio() {
  return (
    <section className="section menu" id="cardapio">
      <div className="wrap">
        <div className="menu-head reveal-on-scroll">
          <h2><small>Cardápio</small>Escolha o seu favorito</h2>
          <div className="menu-tabs" role="tablist" aria-label="Categorias do cardápio">
            <span className="tab-ink" aria-hidden="true"></span>
          </div>
        </div>

        <div className="menu-grid reveal-on-scroll" id="menu-panel" role="tabpanel">
          <div className="stage">
            <div className="stage-light" aria-hidden="true"></div>
            <div className="stage-top">
              <span className="stage-count"></span>
            </div>
            <div className="stage-view">
              <div className="turntable" aria-hidden="true"><i></i></div>
              <div className="stage-shadow" aria-hidden="true"></div>
            </div>
            <div className="photo-stage" role="img"></div>
            <div className="stage-info" aria-live="polite">
              <span className="tag si-tag"></span>
              <h3 className="si-name"></h3>
              <p className="si-desc"></p>
              <div className="si-buy"><strong className="si-price"></strong><button className="btn btn-red si-add" type="button">Adicionar</button></div>
            </div>
          </div>
          <div className="menu-list" aria-label="Opções"></div>
        </div>
      </div>
    </section>
  );
}
