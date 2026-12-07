import { img } from '@/lib/kfc/assets';

const LINHA_DO_TEMPO = [
  ['1930', 'À beira da estrada', 'Aos 40 anos, Harland começa a servir frango frito para quem passava pelo seu posto em Corbin, no Kentucky.'],
  ['1935', 'Nasce o Coronel', 'O governo do Kentucky dá a ele o título honorário de Coronel, que vira seu nome para o mundo.'],
  ['1939', 'A receita original', 'Ele chega à mistura de 11 ervas e especiarias e ao preparo na panela de pressão.'],
  ['1952', 'A primeira franquia', 'O amigo Pete Harman abre o primeiro Kentucky Fried Chicken, perto de Salt Lake City.'],
  ['1956', 'Pé na estrada', 'Aos 65 anos, vende o restaurante e roda o país apresentando a receita, cozinha por cozinha.'],
  ['1957', 'Nasce o balde', 'O balde de frango aparece pela primeira vez e vira o jeito de dividir a mesa.'],
];

export default function Historia() {
  return (
    <section className="story" id="historia">
      <div className="story-hero">
        <figure className="story-photo">
          <img src={img('historia.webp')} alt="Harland Sanders, o Coronel, em frente a um dos primeiros restaurantes Kentucky Fried Chicken" loading="lazy" decoding="async" />
        </figure>
        <div className="wrap story-copy">
          <p className="eyebrow reveal-on-scroll">Nossa história · desde 1930</p>
          <h2 className="reveal-on-scroll" style={{ '--i': 1 }}>Aos 65 anos, quando todo mundo para, <em>ele pegou a estrada.</em></h2>
          <p className="story-lead reveal-on-scroll" style={{ '--i': 2 }}>Harland Sanders não nasceu Coronel. Começou servindo frango frito para viajantes num posto de beira de estrada em Corbin, no Kentucky. Em 1956, vendeu o restaurante, colocou a panela de pressão no carro e saiu de cidade em cidade com uma aposentadoria de 105 dólares por mês e uma única certeza: a receita dele merecia ser provada.</p>
        </div>
      </div>

      <div className="wrap">
        <div className="story-stats">
          <div className="stat reveal-on-scroll"><b>1930</b><span>o primeiro frango servido à beira da estrada</span></div>
          <div className="stat reveal-on-scroll" style={{ '--i': 1 }}><b data-count="11">11</b><span>ervas e especiarias, num segredo guardado até hoje</span></div>
          <div className="stat reveal-on-scroll" style={{ '--i': 2 }}><b data-count="65">65</b><span>anos de idade quando ele decidiu recomeçar</span></div>
        </div>

        <ol className="timeline">
          {LINHA_DO_TEMPO.map(([ano, titulo, texto], i) => (
            <li key={ano} className="reveal-on-scroll" style={{ '--i': i }}><time>{ano}</time><h3>{titulo}</h3><p>{texto}</p></li>
          ))}
        </ol>

        <div className="story-end reveal-on-scroll">
          <p>Quase um século depois, o frango ainda leva o mesmo tempero, empanado à mão e frito na hora. <strong>Porque nunca é tarde para criar algo que o mundo inteiro vai querer provar.</strong></p>
          <a className="btn btn-red" href="#cardapio">Provar a receita original</a>
        </div>
      </div>
    </section>
  );
}
