export default function Loader() {
  return (
    <div id="loader" aria-hidden="true">
      <div className="wall"></div>
      <canvas id="paint"></canvas>
      <div id="mist"></div>
      <svg id="can" viewBox="0 0 54 122" aria-hidden="true">
        <defs>
          <linearGradient id="canBody" x1="0" x2="1">
            <stop offset="0" stopColor="#1b1b1b" /><stop offset=".3" stopColor="#5d5d5d" /><stop offset=".48" stopColor="#2d2d2d" /><stop offset="1" stopColor="#101010" />
          </linearGradient>
          <linearGradient id="canTop" x1="0" x2="1">
            <stop offset="0" stopColor="#8a8a8a" /><stop offset=".35" stopColor="#f1f1f1" /><stop offset="1" stopColor="#7a7a7a" />
          </linearGradient>
          <linearGradient id="canLabel" x1="0" x2="1">
            <stop offset="0" stopColor="#9c001d" /><stop offset=".3" stopColor="#ff2b4f" /><stop offset=".5" stopColor="#E4002B" /><stop offset="1" stopColor="#7d0017" />
          </linearGradient>
        </defs>
        <rect x="7" y="4" width="15" height="11" rx="2.5" fill="url(#canTop)" />
        <circle cx="9" cy="9" r="2" fill="#222" />
        <path d="M8 34 Q8 16 27 16 Q46 16 46 34 Z" fill="url(#canTop)" />
        <rect x="5" y="30" width="44" height="88" rx="6" fill="url(#canBody)" />
        <rect x="5" y="50" width="44" height="40" fill="url(#canLabel)" />
        <rect x="5" y="50" width="44" height="3" fill="rgba(255,255,255,.35)" />
        <rect x="13" y="32" width="5" height="84" rx="2.5" fill="rgba(255,255,255,.18)" />
      </svg>
      <div className="loader-ui">Carregando <b id="pct">00</b>%</div>
      <button id="skip" type="button">Pular intro</button>
      <canvas id="pile"></canvas>
    </div>
  );
}
