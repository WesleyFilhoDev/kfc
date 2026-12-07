/*!
 * app.js — loading "pichado" + chuva de coxinhas (foto real) + abertura da home
 * Ajuste os tempos em CFG.
 */
(function () {
  'use strict';

  const CFG = {
    sprayDelay: 0.3,     // s até começar a pichar
    sprayBlack: 1.25,    // s pichando a parte preta da logo
    sprayRed: 0.8,       // s pichando as letras vermelhas
    rainDelay: 0.45,     // pausa com a logo pronta antes da chuva
    fillDuration: 2.4,   // s para a pilha encher a tela
    holdFull: 0.25,      // pausa com a tela cheia
    pieceSize: 0.21,     // tamanho da coxinha (× √(largura·altura) da tela); menor = mais coxinhas
    gravity: 6.5         // gravidade (× altura da tela por s²)
  };

  const $ = s => document.querySelector(s);
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rand = Math.random;
  const gauss = () => { let u = 0, v = 0; while (!u) u = rand(); while (!v) v = rand(); const m = Math.sqrt(-2 * Math.log(u)); return [m * Math.cos(TAU * v), m * Math.sin(TAU * v)]; };
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isSmall = Math.min(innerWidth, innerHeight) < 600 || /Mobi|Android/i.test(navigator.userAgent);
  const lowEnd = isSmall || (navigator.hardwareConcurrency || 8) <= 4;

  const loader = $('#loader'), paint = $('#paint'), can = $('#can'), mist = $('#mist'), pctEl = $('#pct'), skipBtn = $('#skip'), pileCanvas = $('#pile');
  const state = window.__kfc = { phase: 'boot', progress: 0 };

  /* ---------- carregamento real dos assets (a pilha só fecha quando tudo carregou) */
  let assetsLoaded = false;
  Promise.all([
    new Promise(r => (document.readyState === 'complete' ? r() : addEventListener('load', r, { once: true }))),
    document.fonts ? document.fonts.ready : Promise.resolve()
  ]).then(() => { assetsLoaded = true; });
  setTimeout(() => { assetsLoaded = true; }, 9000);

  function setProgress(p) {
    state.progress = Math.max(state.progress, p);
    if (pctEl) pctEl.textContent = String(Math.round(state.progress * 100)).padStart(2, '0');
  }

  /* ================================================================ SPRAY */
  function mkCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return { c, ctx: c.getContext('2d', { willReadFrequently: false }) }; }

  function createSpray(img) {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const vw = innerWidth, vh = innerHeight;
    const aspect = img.naturalHeight / img.naturalWidth;
    const cssW = Math.round(Math.min(vw * 0.8, (vh * 0.6) / aspect, 560));
    const cssLogoH = cssW * aspect, cssH = Math.round(cssLogoH * 1.2);
    const cssTop = Math.max(12, (vh - cssLogoH) / 2 - vh * 0.025), cssLeft = (vw - cssW) / 2;
    Object.assign(paint.style, { width: cssW + 'px', height: cssH + 'px', left: cssLeft + 'px', top: cssTop + 'px' });
    const W = paint.width = Math.round(cssW * dpr), H = paint.height = Math.round(cssH * dpr);
    const LH = Math.round(cssLogoH * dpr);
    const ctx = paint.getContext('2d');
    const k = cssW / W; // px do canvas -> px css

    // camadas: logo completa, só preto, só vermelho
    const full = mkCanvas(W, H); full.ctx.drawImage(img, 0, 0, W, LH);
    const src = full.ctx.getImageData(0, 0, W, LH).data;
    const layers = { b: mkCanvas(W, H), r: mkCanvas(W, H) };
    const bd = layers.b.ctx.createImageData(W, LH), rd = layers.r.ctx.createImageData(W, LH);
    const GS = Math.max(2, Math.round(W / 200)), gw = Math.ceil(W / GS), gh = Math.ceil(LH / GS);
    const grid = { b: new Uint8Array(gw * gh), r: new Uint8Array(gw * gh) };
    for (let i = 0, p = 0, n = W * LH; i < n; i++, p += 4) {
      const a = src[p + 3]; if (!a) continue;
      const red = src[p] > 120, t = red ? rd.data : bd.data;
      t[p] = src[p]; t[p + 1] = src[p + 1]; t[p + 2] = src[p + 2]; t[p + 3] = a;
      if (a > 110) { const x = i % W, y = (i / W) | 0; grid[red ? 'r' : 'b'][((y / GS) | 0) * gw + ((x / GS) | 0)] = 1; }
    }
    layers.b.ctx.putImageData(bd, 0, 0); layers.r.ctx.putImageData(rd, 0, 0);
    const masks = { b: mkCanvas(W, H), r: mkCanvas(W, H) };
    const tmp = mkCanvas(W, H), fx = mkCanvas(W, H);

    // "bico" do spray: ponto macio
    const soft = mkCanvas(64, 64), sg = soft.ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    sg.addColorStop(0, 'rgba(255,255,255,1)'); sg.addColorStop(0.45, 'rgba(255,255,255,.55)'); sg.addColorStop(1, 'rgba(255,255,255,0)');
    soft.ctx.fillStyle = sg; soft.ctx.fillRect(0, 0, 64, 64);

    const R = W * 0.05;
    // trajetos em zigue-zague, só por onde existe tinta
    function plan(g, x0, x1) {
      let top = -1, bot = -1;
      for (let y = 0; y < gh; y++) for (let x = x0; x < x1; x++) if (g[y * gw + x]) { if (top < 0) top = y; bot = y; break; }
      if (top < 0) return [];
      const pts = [], step = R * 0.95; let flip = false;
      for (let yc = top * GS + R * 0.45; yc <= (bot + 1) * GS + R * 0.3; yc += step) {
        const ya = Math.max(0, Math.floor((yc - step * 0.6) / GS)), yb = Math.min(gh - 1, Math.floor((yc + step * 0.6) / GS));
        let mn = 1e9, mx = -1e9;
        for (let y = ya; y <= yb; y++) for (let x = x0; x < x1; x++) if (g[y * gw + x]) { if (x < mn) mn = x; if (x > mx) mx = x; }
        if (mx < mn) continue;
        let a = mn * GS - R * 0.2, b = (mx + 1) * GS + R * 0.2;
        if (flip) [a, b] = [b, a];
        pts.push([a, yc + (rand() - 0.5) * R * 0.15], [b, yc + (rand() - 0.5) * R * 0.15]); flip = !flip;
      }
      return pts;
    }
    const half = (gw / 2) | 0;
    const strokes = [
      { layer: 'b', pts: plan(grid.b, 0, gw), dur: CFG.sprayBlack },
      { layer: 'r', pts: plan(grid.r, 0, half), dur: CFG.sprayRed / 2 },
      { layer: 'r', pts: plan(grid.r, half, gw), dur: CFG.sprayRed / 2 }
    ].filter(s => s.pts.length > 1);
    strokes.forEach(s => { s.len = 0; for (let i = 1; i < s.pts.length; i++) s.len += Math.hypot(s.pts[i][0] - s.pts[i - 1][0], s.pts[i][1] - s.pts[i - 1][1]); });

    // escorridos: pontos na borda de baixo da tinta
    const drips = [];
    (function findDrips() {
      for (const L of ['b', 'r']) {
        const cand = [], g = grid[L];
        for (let y = 2; y < gh - 3; y++) for (let x = 1; x < gw - 1; x++) {
          if (!(g[y * gw + x] && g[(y - 1) * gw + x] && g[y * gw + x - 1] && g[y * gw + x + 1])) continue;
          let free = true;
          for (let yy = y + 1; yy < gh; yy++) if (grid.b[yy * gw + x] || grid.r[yy * gw + x]) { free = false; break; }
          if (free) cand.push([x * GS + GS / 2, (y + 1) * GS - 1]);
        }
        const want = L === 'b' ? 6 : 6, minD = W * 0.07, chosen = [];
        for (let tries = 0; tries < 400 && chosen.length < want && cand.length; tries++) {
          const c = cand[(rand() * cand.length) | 0];
          if (chosen.every(o => Math.hypot(o[0] - c[0], o[1] - c[1]) > minD)) chosen.push(c);
        }
        chosen.forEach(([x, y]) => drips.push({ x, y, layer: L, color: L === 'b' ? '#0d0d0d' : '#f8002d', w: (1.4 + rand() * 1.9) * dpr, len: W * (0.025 + rand() * 0.085), dur: 1.2 + rand() * 1.4, t0: -1 }));
      }
    })();

    let si = 0, dist = 0, seg = 1, segPos = 0, lastEmit = 0, done = false, finalT = -1, time = 0;
    let nozzle = strokes.length ? strokes[0].pts[0].slice() : [W / 2, LH / 2];
    const canPos = [nozzle[0] * k + W * k * 0.35, nozzle[1] * k + 260];

    function emit(x, y, L) {
      const m = masks[L].ctx;
      m.globalAlpha = 0.3; m.drawImage(soft.c, x - R, y - R, R * 2, R * 2);
      m.globalAlpha = 0.9; m.fillStyle = '#fff'; m.beginPath();
      for (let i = 0; i < 9; i++) { const g = gauss(), px = x + g[0] * R * 0.5, py = y + g[1] * R * 0.5, pr = (0.5 + rand() * 1.4) * dpr; m.moveTo(px + pr, py); m.arc(px, py, pr, 0, TAU); }
      m.fill();
      // névoa que vaza para fora do desenho
      const f = fx.ctx; f.globalAlpha = L === 'b' ? 0.09 : 0.11; f.fillStyle = L === 'b' ? '#111' : '#f8002d'; f.beginPath();
      for (let i = 0; i < 5; i++) { const g = gauss(), px = x + g[0] * R * 1.05, py = y + g[1] * R * 1.05, pr = (0.35 + rand() * 0.9) * dpr; f.moveTo(px + pr, py); f.arc(px, py, pr, 0, TAU); }
      f.fill();
      for (const d of drips) if (d.t0 < 0 && d.layer === L && Math.abs(d.x - x) < R * 0.9 && Math.abs(d.y - y) < R * 0.9) d.t0 = time + 0.15 + rand() * 0.35;
    }

    function advance(dt) {
      if (si >= strokes.length) return false;
      const s = strokes[si], speed = s.len / s.dur;
      let move = speed * dt;
      const stepLen = R * 0.16;
      while (move > 0 && si < strokes.length) {
        const st = strokes[si], a = st.pts[seg - 1], b = st.pts[seg];
        const sl = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-6;
        const take = Math.min(move, sl - segPos);
        segPos += take; move -= take; dist += take;
        nozzle = [a[0] + (b[0] - a[0]) * segPos / sl, a[1] + (b[1] - a[1]) * segPos / sl];
        while (dist - lastEmit >= stepLen) { lastEmit += stepLen; emit(nozzle[0] + (rand() - 0.5) * 2, nozzle[1] + (rand() - 0.5) * 2, st.layer); }
        if (segPos >= sl - 1e-6) {
          seg++; segPos = 0;
          if (seg >= st.pts.length) { si++; seg = 1; dist = 0; lastEmit = 0; if (si < strokes.length) { nozzle = strokes[si].pts[0].slice(); return true; } }
        }
      }
      return si < strokes.length;
    }

    function drawDrips() {
      for (const d of drips) {
        if (d.t0 < 0 || time < d.t0) continue;
        const p = clamp((time - d.t0) / d.dur, 0, 1), L = d.len * (1 - Math.pow(1 - p, 2.4));
        if (L < 0.5) continue;
        ctx.globalAlpha = 0.95; ctx.fillStyle = d.color;
        ctx.beginPath();
        ctx.moveTo(d.x - d.w * 0.6, d.y - d.w * 1.5); ctx.lineTo(d.x + d.w * 0.6, d.y - d.w * 1.5);
        ctx.lineTo(d.x + d.w * 0.42, d.y + L); ctx.lineTo(d.x - d.w * 0.42, d.y + L); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.arc(d.x, d.y + L, d.w * (0.55 + 0.25 * p), 0, TAU); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    function compose() {
      ctx.clearRect(0, 0, W, H);
      ctx.drawImage(fx.c, 0, 0);
      for (const L of ['b', 'r']) {
        const t = tmp.ctx;
        t.globalCompositeOperation = 'copy'; t.drawImage(masks[L].c, 0, 0);
        t.globalCompositeOperation = 'source-in'; t.drawImage(layers[L].c, 0, 0);
        t.globalCompositeOperation = 'source-over';
        ctx.drawImage(tmp.c, 0, 0);
      }
      if (finalT >= 0) { ctx.globalAlpha = clamp((time - finalT) / 0.35, 0, 1); ctx.drawImage(full.c, 0, 0); ctx.globalAlpha = 1; }
      drawDrips();
    }

    return {
      get done() { return done; },
      totalDur: strokes.reduce((a, s) => a + s.dur, 0),
      update(dt) {
        time += dt;
        const active = advance(dt);
        if (!active && !done) { done = true; finalT = time; }
        // lata acompanha o bico
        const tx = nozzle[0] * k + 16, ty = nozzle[1] * k + 6;
        const ex = done ? cssW + 160 : tx, ey = done ? cssH + 220 : ty;
        const f = Math.min(1, dt * (done ? 5 : 24));
        canPos[0] += (ex - canPos[0]) * f; canPos[1] += (ey - canPos[1]) * f;
        can.style.transform = `translate(${cssLeft + canPos[0]}px, ${cssTop + canPos[1]}px) rotate(${-18 + Math.sin(time * 30) * 1.5}deg)`;
        mist.style.transform = `translate(${cssLeft + nozzle[0] * k}px, ${cssTop + nozzle[1] * k}px)`;
        mist.classList.toggle('on', active);
        compose();
      },
      finish() { finalT = finalT < 0 ? time - 1 : finalT; done = true; time += 5; drips.forEach(d => { if (d.t0 < 0) d.t0 = time - 10; }); compose(); },
      hideCan() { can.classList.add('gone'); mist.classList.remove('on'); }
    };
  }

  /* ========================================================= CHUVA DE COXINHAS */
  function createRain() {
    // coxinhas da foto real (as mesmas da hero), já recortadas
    const srcs = (window.KFC_HERO && window.KFC_HERO.drums) || [];
    const imgs = srcs.map(s => { const i = new Image(); i.decoding = 'async'; i.src = s; return i; });
    if (!imgs.length) return null;
    const ctx = pileCanvas.getContext('2d');
    // ORDEM ÚNICA DE EMPILHAMENTO: a ordem em que cada coxinha pousa. Ela vale do começo
    // ao fim (chuva, tela cheia e queda), então nenhuma coxinha "pula" por cima de outra.
    const stack = [];
    const under = document.createElement('canvas'), uctx = under.getContext('2d');   // fundo dourado dos vãos
    const layer = document.createElement('canvas'), lctx = layer.getContext('2d');   // coxinhas já assentadas
    let W = 0, H = 0, dpr = 1, L = 200, sprites = null, blob = null, inLayer = 0;
    const US = 0.25;                                                // os vãos são degradês suaves: 1/4 da resolução basta

    // cada variação (foto × tom) é preparada uma vez no tamanho certo, com sombra de contato
    const TONES = [0.82, 0.91, 1];
    const S = 1.18;                                                 // maior escala usada
    function bake() {
      sprites = [];
      imgs.forEach((img, vi) => {
        const iw = img.naturalWidth, ih = img.naturalHeight, k = L * dpr * S / Math.max(iw, ih);
        const w = Math.round(iw * k), h = Math.round(ih * k), pad = Math.round(26 * dpr);
        // reduz em duas etapas (mais nítido que de uma vez)
        const mid = document.createElement('canvas'); mid.width = w * 2; mid.height = h * 2;
        const mc = mid.getContext('2d'); mc.imageSmoothingQuality = 'high'; mc.drawImage(img, 0, 0, w * 2, h * 2);
        TONES.forEach((tone, ti) => {
          const c = document.createElement('canvas'); c.width = w + pad * 2; c.height = h + pad * 2;
          const cc = c.getContext('2d'); cc.imageSmoothingQuality = 'high';
          cc.shadowColor = 'rgba(60, 24, 6, .26)'; cc.shadowBlur = 9 * dpr; cc.shadowOffsetY = 3 * dpr;
          cc.drawImage(mid, pad, pad, w, h);
          cc.shadowColor = 'transparent';
          if (tone < 1) { cc.globalCompositeOperation = 'source-atop'; cc.fillStyle = `rgba(40, 14, 2, ${(1 - tone).toFixed(2)})`; cc.fillRect(0, 0, c.width, c.height); }
          sprites.push(c);
        });
      });
      // mancha dourada que fica atrás de cada coxinha e fecha os vãos da pilha
      const R = Math.ceil(L * 0.46 * S * dpr * US);
      blob = document.createElement('canvas'); blob.width = blob.height = R * 2;
      const bc = blob.getContext('2d'), g = bc.createRadialGradient(R, R, 0, R, R, R);
      g.addColorStop(0, 'rgba(122, 56, 14, 1)'); g.addColorStop(0.62, 'rgba(110, 48, 12, .9)'); g.addColorStop(1, 'rgba(100, 42, 10, 0)');
      bc.fillStyle = g; bc.fillRect(0, 0, R * 2, R * 2);
    }
    function size() {
      dpr = Math.min(devicePixelRatio || 1, lowEnd ? 1.5 : 2);
      W = innerWidth; H = innerHeight;
      for (const c of [pileCanvas, layer]) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
      under.width = Math.max(1, Math.round(W * dpr * US)); under.height = Math.max(1, Math.round(H * dpr * US));
      L = clamp(Math.sqrt(W * H) * CFG.pieceSize, 105, 270);
    }
    size();

    // alvos espalhados pela tela; a pilha sobe de baixo para cima
    const dx = L * 0.34, dy = L * 0.27, targets = [];
    let row = 0;
    for (let y = H + L * 0.12; y > -L * 0.12; y -= dy, row++) {
      for (let x = -L * 0.12 + (row % 2) * dx * 0.5; x < W + L * 0.12; x += dx) {
        targets.push({ x: x + (rand() - 0.5) * dx * 0.9, y: y + (rand() - 0.5) * dy * 0.9, ord: (H - y) / H + rand() * 0.12 });
      }
    }
    targets.sort((p, q) => p.ord - q.ord);
    const N = targets.length, G = CFG.gravity * H;
    const pieces = targets.map((t, i) => {
      const f = i / N, s = 0.86 + rand() * 0.3, r = rand();
      return {
        tx: t.x, ty: t.y, f, s, vi: (rand() * imgs.length) | 0, ti: r < 0.25 ? 0 : r < 0.6 ? 1 : 2, flip: rand() < 0.5 ? -1 : 1,
        rest: rand() * TAU, spin: (3 + rand() * 5) * (rand() < 0.5 ? -1 : 1), wob: (rand() - 0.5) * 2,
        x0: t.x + (rand() - 0.5) * L * 0.8, y0: -L * (0.7 + rand() * 1.2), vy0: 200 + rand() * 300,
        spawnT: f * CFG.fillDuration * 0.94 + rand() * 0.06, st: 0, bounced: false, x: 0, y: 0, a: 0
      };
    });
    function draw(c2, p) {
      const sp = sprites[p.vi * TONES.length + p.ti], k = p.s / S, cs = Math.cos(p.a) * k, sn = Math.sin(p.a) * k;
      c2.setTransform(cs * p.flip, sn * p.flip, -sn, cs, p.x * dpr, p.y * dpr);
      c2.drawImage(sp, -sp.width / 2, -sp.height / 2);
    }
    function drawBlob(c2, p) {          // sempre no canvas dos vãos (1/4 da resolução)
      const k = p.s / S;
      c2.setTransform(k, 0, 0, k, p.x * dpr * US, p.y * dpr * US);
      c2.drawImage(blob, -blob.width / 2, -blob.height / 2);
    }
    function rebuild() {       // depois de mudar o tamanho da tela
      for (const c of [uctx, lctx]) { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, c.canvas.width, c.canvas.height); }
      stack.forEach((p, i) => { drawBlob(uctx, p); if (i < inLayer) draw(lctx, p); });
    }

    let t = 0, phase = 'rain', landed = 0, fullAt = -1, ready = false, dropT = 0;
    Promise.all(imgs.map(i => i.decode().catch(() => {}))).then(() => { bake(); ready = true; });
    return {
      count: N,
      get phase() { return phase; },
      get landed() { return landed; },
      startDrop() {
        if (phase === 'drop' || phase === 'done') return;
        phase = 'drop';
        // o "chão" abre: todas caem com gravidade; a base solta um instante antes,
        // cada uma com um leve desvio para o lado e um giro próprio
        for (const p of stack) {
          p.delay = reduceMotion ? 0 : clamp(1 - p.ty / H, 0, 1) * 0.12 + rand() * 0.07;
          p.vy = rand() * 0.12 * H;
          p.vx = ((p.x - W / 2) / W * 0.22 + (rand() - 0.5) * 0.1) * H;
          p.dSpin = (rand() - 0.5) * 3.2;
        }
      },
      update(dt) {
        if (!ready) return;
        t += dt;
        ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, pileCanvas.width, pileCanvas.height);
        if (phase === 'rain' || phase === 'full') {
          // 1) física: quem cai, quem pousa
          for (const p of pieces) {
            if (p.st === 0) {
              if (t < p.spawnT) continue;
              p.st = 1; p.x = p.x0; p.y = p.y0; p.vy = p.vy0; p.a = p.rest - p.spin * 0.4;
            }
            if (p.st === 1) {
              p.vy += G * dt; p.y += p.vy * dt;
              const pr = clamp((p.y - p.y0) / (p.ty - p.y0), 0, 1);
              p.x = p.x0 + (p.tx - p.x0) * pr;
              p.a = p.rest - p.spin * 0.4 * (1 - pr) * (1 - pr);
              if (p.y >= p.ty) {
                p.y = p.ty;
                if (!p.bounced && p.vy > 0.5 * H) { p.vy = -p.vy * 0.18; p.bounced = true; }
                else { p.st = 2; p.landT = t; p.vy = 0; p.x = p.tx; landed++; stack.push(p); drawBlob(uctx, p); }
              }
            }
          }
          // 2) quem já parou de balançar entra na camada fixa, sempre na ordem em que pousou
          while (inLayer < stack.length && t - stack[inLayer].landT > 0.32) {
            const p = stack[inLayer++]; p.a = p.rest; p.st = 5; draw(lctx, p);
          }
          // 3) desenho: vãos → coxinhas paradas → as que ainda balançam → as que estão caindo
          ctx.setTransform(1, 0, 0, 1, 0, 0);
          ctx.drawImage(under, 0, 0, pileCanvas.width, pileCanvas.height); ctx.drawImage(layer, 0, 0);
          for (let i = inLayer; i < stack.length; i++) {
            const p = stack[i], k = t - p.landT;
            p.a = p.rest + p.wob * 0.12 * Math.exp(-k * 9) * Math.sin(k * 30);
            draw(ctx, p);
          }
          for (const p of pieces) if (p.st === 1) draw(ctx, p);
          if (landed === N && phase === 'rain') { phase = 'full'; fullAt = t; }
          // tela cheia: segura um instante e só abre quando o site terminou de carregar
          if (phase === 'full' && t - fullAt > CFG.holdFull + 0.35 && inLayer === N && assetsLoaded) this.onFull && this.onFull();
        } else if (phase === 'drop') {
          // o primeiro quadro da queda é idêntico ao último da tela cheia (mesma ordem, mesmos vãos)
          dropT += dt;
          const g = G, fade = reduceMotion ? 0 : clamp(1 - dropT / 0.28, 0, 1);
          let alive = 0;
          for (const p of stack) {
            if (dropT > p.delay) { p.vy += g * dt; p.y += p.vy * dt; p.x += p.vx * dt; p.a += p.dSpin * dt; }
            if (p.y - L < H) alive++;
          }
          if (fade > 0) {                       // os vãos acompanham as coxinhas e somem em ~0,3 s
            uctx.setTransform(1, 0, 0, 1, 0, 0); uctx.clearRect(0, 0, under.width, under.height);
            for (const p of stack) if (p.y - L < H) drawBlob(uctx, p);
            ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = fade;
            ctx.drawImage(under, 0, 0, pileCanvas.width, pileCanvas.height); ctx.globalAlpha = 1;
          }
          for (const p of stack) if (p.y - L < H) draw(ctx, p);
          if (!alive) { phase = 'done'; this.onDone && this.onDone(); }
        }
      },
      resize() { size(); if (ready) { bake(); rebuild(); } },
      dispose() { for (const c of [pileCanvas, layer, under]) c.width = c.height = 1; sprites = null; blob = null; }
    };
  }

  /* ================================================================= FLUXO */
  let spray = null, rain = null, finished = false;

  function revealHome() {
    document.body.classList.remove('is-loading');
    document.body.classList.add('is-ready');
    state.phase = 'home';
    startHome();
  }

  function finishLoader(fast) {
    if (finished) return; finished = true;
    if (fast || !rain) {
      loader.classList.add('fade-out');
      revealHome();
      setTimeout(() => { loader.remove(); if (rain) { rain.dispose(); rain = null; } }, 600);
      return;
    }
    // tela cheia: some a parede e o "chão" abre — as coxinhas caem revelando a home
    loader.classList.add('covered');
    state.phase = 'drop';
    setProgress(1);
    revealHome();
    rain.onDone = () => {
      loader.style.display = 'none';
      const r_ = rain; rain = null;
      (window.requestIdleCallback || (f => setTimeout(f, 200)))(() => { r_.dispose(); loader.remove(); }, { timeout: 1500 });
    };
    rain.startDrop();
  }

  async function boot() {
    const img = new Image();
    img.src = window.KFC_LOGO_SRC || 'img/logo.webp';
    try { await img.decode(); } catch (e) { finishLoader(true); return; }

    if (reduceMotion) {
      spray = createSpray(img); spray.finish(); spray.hideCan(); prepareHero();
      setProgress(1);
      setTimeout(() => finishLoader(true), 900);
      return;
    }

    spray = createSpray(img);
    state.phase = 'spray';
    let last = performance.now(), clock = 0, rainStartAt = -1;
    skipBtn && skipBtn.addEventListener('click', () => { if (rain && rain.phase !== 'rain') return; prepareHero(); finishLoader(true); });
    addEventListener('resize', () => rain && rain.resize());

    function frame(now) {
      if (finished && !rain) return;
      const dt = Math.min(0.05, (now - last) / 1000); last = now; clock += dt;

      if (clock > CFG.sprayDelay && !spray.done) {
        spray.update(dt);
        setProgress(0.35 * clamp((clock - CFG.sprayDelay) / spray.totalDur, 0, 1));
      } else if (spray.done && !finished) {
        spray.update(dt); // escorridos continuam
        if (rainStartAt < 0) { rainStartAt = clock + CFG.rainDelay; spray.hideCan(); prepareHero(); }
        if (clock >= rainStartAt && !rain) {
          rain = createRain();
          if (rain) { state.phase = 'rain'; rain.onFull = () => finishLoader(false); }
          else { state.phase = 'nofx'; setTimeout(() => finishLoader(true), 500); rainStartAt = Infinity; }
        }
      }
      if (rain) {
        rain.update(dt);
        if (!finished) setProgress(0.35 + 0.65 * (rain.landed / rain.count) * (assetsLoaded ? 1 : 0.99));
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  /* ================================================================== HOME */
  let homeStarted = false;
  function startHome() {
    if (homeStarted) return; homeStarted = true;

    // revelar seções ao rolar
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.15 });
    document.querySelectorAll('.reveal-on-scroll').forEach(el => io.observe(el));

    prepareHero().start();
    storyFx();
  }

  /* ---------- hero: balde flutuando + coxinhas e migalhas voando pela tela (2D, leve, sem WebGL)
   * Tudo que é pesado (decodificar imagens, gerar as versões desfocadas) roda DURANTE o loading,
   * em pedaços pequenos; na transição só a animação é iniciada. */
  let heroCtl = null;
  function prepareHero() { if (!heroCtl) heroCtl = createHero(); return heroCtl; }

  function createHero() {
    const ctl = { start() {} };
    const D = window.KFC_HERO, hero = $('.hero'), stage = $('.float-stage'), pile = $('.float-pile'), shadow = $('.float-shadow');
    if (!D || !hero || !stage) return ctl;
    const back = $('#crumbs-back'), front = $('#crumbs-front'), cb = back.getContext('2d'), cf = front.getContext('2d');
    const copy = $('.hero-copy');
    const r = (() => { let s = 98765; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })();
    const between = (a, b) => a + r() * (b - a);
    const load = src => { const i = new Image(); i.decoding = 'async'; i.src = src; return i.decode().then(() => i, () => null); };
    const nextFrame = () => new Promise(res => requestAnimationFrame(() => res()));
    let begin = null, started = false;
    ctl.start = () => { if (started) return; started = true; if (begin) begin(); };

    Promise.all([load(D.bucket), load(D.drums[0]), load(D.drums[1]), load(D.crumbs)]).then(async ([bimg, d0, d1, atlas]) => {
      // balde já decodificado entra no lugar do <img> (nada de decodificação na hora da transição)
      const old = pile.querySelector('img');
      if (bimg) { bimg.alt = old.alt; bimg.draggable = false; old.replaceWith(bimg); }
      const sprites = [d0, d1].filter(Boolean);
      if (!sprites.length) return;
      const mobile = innerWidth < 820;

      // ---- profundidades: longe (desfocada, atrás), meio (nítida), perto (grande, desfocada, na frente)
      const LAYERS = {
        far:  { n: mobile ? 3 : 6, s: [0.34, 0.5],  blur: 2.4, tint: 0.34, speed: [12, 20], d: 0.35, front: false },
        mid:  { n: mobile ? 4 : 7, s: [0.6, 0.92],  blur: 0,   tint: 0,    speed: [20, 32], d: 0.75, front: false },
        near: { n: mobile ? 1 : 2, s: [1.1, 1.4],   blur: 3.0, tint: 0,    speed: [30, 42], d: 1.4,  front: true }
      };
      const flyers = [];
      for (const [name, L] of Object.entries(LAYERS)) for (let i = 0; i < L.n; i++) {
        flyers.push({
          layer: name, L, sp: (flyers.length + i) % sprites.length, flip: r() < 0.5 ? -1 : 1, s: between(L.s[0], L.s[1]),
          fx: r(), fy: r(), x: 0, y: 0, speed: between(L.speed[0], L.speed[1]), drift: between(0.15, 0.45) * (r() < 0.75 ? 1 : -1),
          rot: r() * TAU, vr: between(0.08, 0.28) * (r() < 0.5 ? -1 : 1), sway: between(10, 26), swf: between(0.25, 0.55), ph: r() * TAU,
          rx: 0, ry: 0, vx: 0, vy: 0, dim: 0, born: flyers.length * 0.09, cache: null
        });
      }
      // migalhas douradas
      const CR = atlas ? D.meta.crumbs : [];
      const crumbs = Array.from({ length: CR.length ? (mobile ? 40 : 75) : 0 }, (_, i) => {
        const c = CR[(r() * Math.min(CR.length, 70)) | 0], d = r();
        return { c, d: 0.3 + d * 1.3, front: d > 0.82, fx: r(), fy: r(), speed: between(8, 26) * (0.5 + d), sway: between(4, 14), swf: between(0.3, 0.9), ph: r() * TAU, rot: r() * TAU, vr: between(-1.2, 1.2), sc: between(0.7, 1.25) * (0.55 + d * 0.9), rx: 0, ry: 0, vx: 0, vy: 0, born: 0.3 + r() * 1.2 };
      });

      let W = 0, H = 0, dpr = 1, BW = 260, cbox = null, bcx = 0, bcy = 0, sbox = null;
      function randX(f) {
        if (f.layer !== 'near') return between(-0.05, 1.05) * W;
        if (mobile) return (r() < 0.5 ? between(-0.14, 0.06) : between(0.94, 1.14)) * W;
        return between(0.64, 1.06) * W;
      }
      function bake(img, w, h, blur, tint) {
        // reduz e amplia de volta = desfoque barato e compatível com todo navegador
        const k = blur ? Math.max(0.02, 1 / blur) : dpr;
        const cw = Math.max(8, Math.round(w * k)), ch = Math.max(8, Math.round(h * k));
        let srcI = img;
        if (blur) {
          const mid = document.createElement('canvas'); mid.width = cw * 2; mid.height = ch * 2;
          const mc = mid.getContext('2d'); mc.imageSmoothingQuality = 'high'; mc.drawImage(img, 0, 0, cw * 2, ch * 2); srcI = mid;
        }
        const c = document.createElement('canvas'); c.width = cw; c.height = ch;
        const cc = c.getContext('2d'); cc.imageSmoothingQuality = 'high'; cc.drawImage(srcI, 0, 0, cw, ch);
        if (tint) { cc.globalCompositeOperation = 'source-atop'; cc.fillStyle = `rgba(112,0,20,${tint})`; cc.fillRect(0, 0, cw, ch); }
        return c;
      }
      function blurred(f) {
        const img = sprites[f.sp], w = BW * f.s * img.naturalWidth / sprites[0].naturalWidth, h = w * img.naturalHeight / img.naturalWidth;
        f.w = w; f.h = h;
        f.src = bake(img, w, h, f.L.blur, f.L.tint);
        f.dark = f.layer === 'near' ? null : bake(img, w, h, f.L.blur, Math.max(0.55, f.L.tint + 0.3));
      }
      let bakedBW = 0, bakedDpr = 0;
      function measure() {
        const hr = hero.getBoundingClientRect(), sr = stage.getBoundingClientRect(), cr = copy.getBoundingClientRect();
        const first = !W;
        dpr = Math.min(devicePixelRatio || 1, 2); W = hr.width; H = hr.height;
        const cw = Math.round(W * dpr), ch = Math.round(H * dpr);
        for (const c of [back, front]) if (c.width !== cw || c.height !== ch) { c.width = cw; c.height = ch; }
        BW = clamp(W * (mobile ? 0.36 : 0.2), 120, 300);
        // o .hero-art entra com translate (animação .reveal): desconta para medir a posição final
        const lift0 = parseFloat(getComputedStyle(stage.parentElement).translate.split(' ')[1]) || 0;
        sbox = { x: sr.left - hr.left, y: sr.top - hr.top - lift0, w: sr.width, h: sr.height };
        bcx = sbox.x + sbox.w / 2; bcy = sbox.y + sbox.h / 2;
        cbox = { x: cr.left - hr.left - 30, y: cr.top - hr.top - 30, w: cr.width + 60, h: cr.height + 60 };
        if (first) {
          for (const f of flyers) { f.x = f.layer === 'near' ? randX(f) : f.fx * W; f.y = f.fy * H; }
          for (const c of crumbs) { c.x = c.fx * W; c.y = c.fy * H; }
        }
        for (const c of crumbs) { c.w = c.c[2] / D.meta.scale * (BW / 304) * c.sc * 2.2; c.h = c.w * c.c[3] / c.c[2]; }
        return BW !== bakedBW || dpr !== bakedDpr;
      }
      async function bakeAll(spread) {
        bakedBW = BW; bakedDpr = dpr;
        for (const f of flyers) { blurred(f); if (spread) await nextFrame(); }   // uma coxinha por frame: sem travadas
      }

      let mx = 0, my = 0, tmx = 0, tmy = 0, lift = 0, over = false, pulse = 0, ptr = null, visible = true;
      hero.addEventListener('pointermove', e => {
        const hr = hero.getBoundingClientRect(), x = e.clientX - hr.left, y = e.clientY - hr.top;
        ptr = { x, y };
        tmx = clamp((x - W / 2) / (W / 2), -1, 1); tmy = clamp((y - H / 2) / (H / 2), -1, 1);
        over = x > sbox.x + sbox.w * 0.08 && x < sbox.x + sbox.w * 0.92 && y > sbox.y + sbox.h * 0.05 && y < sbox.y + sbox.h * 0.98;
        stage.style.cursor = over ? 'pointer' : '';
      }, { passive: true });
      hero.addEventListener('pointerleave', () => { ptr = null; tmx = tmy = 0; over = false; });
      hero.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') { pulse = 1; } });

      function spring(o, tx, ty, dt) {
        o.vx += ((tx - o.rx) * 50 - o.vx * 8) * dt; o.vy += ((ty - o.ry) * 50 - o.vy * 8) * dt;
        o.rx += o.vx * dt; o.ry += o.vy * dt;
      }
      function repel(x, y, R, force) {
        if (!ptr) return [0, 0];
        const dx = x - ptr.x, dy = y - ptr.y, dist = Math.hypot(dx, dy) || 1;
        if (dist > R) return [0, 0];
        const p = (1 - dist / R) ** 2 * force; return [dx / dist * p, dy / dist * p];
      }
      function burst(x, y, k) {   // balde "levanta": empurra o que está em volta para fora
        if (lift < 0.01) return [0, 0];
        const dx = x - bcx, dy = y - bcy, dist = Math.hypot(dx, dy) || 1, R = Math.max(W, H) * 0.55;
        if (dist > R) return [0, 0];
        const p = (1 - dist / R) * lift * k; return [dx / dist * p, dy / dist * p];
      }

      let t = 0, last = performance.now();
      function loop(now) {
        if (!visible || document.hidden) { last = now; return; }
        const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
        const e = 1 - Math.exp(-dt * 4);
        mx += (tmx - mx) * e; my += (tmy - my) * e;
        pulse = Math.max(0, pulse - dt * 1.3);
        lift += ((over ? 1 : 0) + pulse - lift) * (1 - Math.exp(-dt * 6));

        // balde
        const bob = Math.sin(t * 1.25) * 10, sway = Math.sin(t * 0.6) * 5, rot = Math.sin(t * 0.8) * 1.6;
        pile.style.transform = `translate3d(${(sway + mx * 12).toFixed(2)}px, ${(bob - lift * 20 + my * 8).toFixed(2)}px, 0) rotateX(${(-my * 7).toFixed(2)}deg) rotateY(${(mx * 10).toFixed(2)}deg) rotate(${(rot + mx * 1.5).toFixed(2)}deg) scale(${(1 + lift * 0.05).toFixed(4)})`;
        const up_ = (bob + 10) / 20 * 0.14 + lift * 0.18;
        shadow.style.transform = `translateX(${(sway * 0.6 + mx * 8).toFixed(2)}px) scale(${(1 - up_).toFixed(3)}, ${(1 - up_ * 0.6).toFixed(3)})`;
        shadow.style.opacity = (0.95 - up_ * 1.6).toFixed(3);

        cb.setTransform(1, 0, 0, 1, 0, 0); cb.clearRect(0, 0, back.width, back.height);
        cf.setTransform(1, 0, 0, 1, 0, 0); cf.clearRect(0, 0, front.width, front.height);

        // migalhas
        if (atlas) for (const c of crumbs) {
          c.y -= c.speed * dt; c.x += Math.sin(t * c.swf + c.ph) * 6 * dt;
          if (c.y < -20) { c.y = H + 20; c.x = r() * W; }
          const x0 = c.x + Math.sin(t * c.swf + c.ph) * c.sway + mx * 22 * c.d, y0 = c.y + my * 14 * c.d;
          const [px, py] = repel(x0, y0, 120, 60 * c.d), [bx, by] = burst(x0, y0, 50 * c.d);
          spring(c, px + bx, py + by, dt);
          const a = clamp((t - c.born) / 1.2, 0, 1) * (c.d < 0.6 ? 0.7 : 1);
          if (!a) continue;
          const ctx = c.front ? cf : cb, rr = c.rot + t * c.vr, cs = Math.cos(rr), sn = Math.sin(rr);
          ctx.globalAlpha = a;
          ctx.setTransform(cs * dpr, sn * dpr, -sn * dpr, cs * dpr, (x0 + c.rx) * dpr, (y0 + c.ry) * dpr);
          ctx.drawImage(atlas, c.c[0], c.c[1], c.c[2], c.c[3], -c.w / 2, -c.h / 2, c.w, c.h);
        }

        // coxinhas voando: sobem em diagonal, giram devagar e voltam por baixo (loop infinito)
        for (const f of flyers) {
          f.y -= f.speed * dt; f.x += f.speed * f.drift * dt;
          const m = Math.max(f.w, f.h) * 0.7;
          if (f.y < -m) { f.y = H + m; f.x = randX(f); }
          if (f.layer === 'near') { if (f.x > W + m) { f.y = H + m; f.x = randX(f); } }
          else if (f.x > W + m) f.x = -m; else if (f.x < -m) f.x = W + m;
          const x0 = f.x + Math.sin(t * f.swf + f.ph) * f.sway + mx * 34 * f.L.d;
          const y0 = f.y + Math.cos(t * f.swf * 0.8 + f.ph) * f.sway * 0.5 + my * 22 * f.L.d;
          const [px, py] = repel(x0, y0, 150 + f.w * 0.3, 90 * f.L.d), [bx, by] = burst(x0, y0, 70 * f.L.d);
          spring(f, px + bx, py + by, dt);
          // atrás do texto escurece (sem ficar transparente) para o título continuar legível
          const inCopy = !f.L.front && x0 > cbox.x && x0 < cbox.x + cbox.w && y0 > cbox.y && y0 < cbox.y + cbox.h;
          f.dim += ((inCopy ? 1 : 0) - f.dim) * (1 - Math.exp(-dt * 3));
          const a = clamp((t - f.born) / 1.1, 0, 1);
          if (!a) continue;
          const ctx = f.L.front ? cf : cb, rr = f.rot + t * f.vr + f.rx * 0.003, cs = Math.cos(rr), sn = Math.sin(rr);
          const sc = 0.7 + 0.3 * clamp((t - f.born) / 1.1, 0, 1);
          ctx.globalAlpha = a;
          ctx.setTransform(cs * dpr * f.flip * sc, sn * dpr * f.flip * sc, -sn * dpr * sc, cs * dpr * sc, (x0 + f.rx) * dpr, (y0 + f.ry) * dpr);
          ctx.drawImage(f.src, -f.w / 2, -f.h / 2, f.w, f.h);
          if (f.dark && f.dim > 0.01) { ctx.globalAlpha = a * f.dim; ctx.drawImage(f.dark, -f.w / 2, -f.h / 2, f.w, f.h); }
        }
        requestAnimationFrame(loop);
      }

      measure();
      await bakeAll(true);
      const run = () => requestAnimationFrame(t0 => { last = t0; loop(t0); });
      addEventListener('resize', () => { clearTimeout(measure._t); measure._t = setTimeout(() => { if (measure()) bakeAll(false); }, 150); });
      document.addEventListener('visibilitychange', () => { if (!document.hidden && visible && started) run(); });
      begin = () => {
        new IntersectionObserver(es => { const v = es[0].isIntersecting; if (v && !visible) { visible = true; run(); } visible = v; }).observe(hero);
        setTimeout(measure, 1700);   // depois da animação de entrada, mede a posição final do balde
        if (reduceMotion) { t = 5; flyers.forEach(f => f.born = 0); crumbs.forEach(c => c.born = 0); loop(performance.now()); visible = false; return; }
        run();
      };
      if (started) begin();
    });
    return ctl;
  }

  /* ---------- nossa história: foto aproxima devagar e os números contam ao aparecer */
  function storyFx() {
    const s = $('#historia'); if (!s) return;
    new IntersectionObserver((es, io) => {
      if (!es[0].isIntersecting) return;
      io.disconnect(); s.classList.add('in');
      s.querySelectorAll('[data-count]').forEach(el => {
        const to = +el.dataset.count; if (reduceMotion) return;
        const t0 = performance.now(), dur = 1400;
        const step = now => { const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3); el.textContent = Math.round(to * e); if (k < 1) requestAnimationFrame(step); };
        el.textContent = '0'; requestAnimationFrame(step);
      });
    }, { threshold: 0.25 }).observe(s);
  }

  /* menu mobile */
  const toggle = $('.menu-toggle');
  toggle && toggle.addEventListener('click', () => document.body.classList.toggle('nav-open'));

  boot();
})();
