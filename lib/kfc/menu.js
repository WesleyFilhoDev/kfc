/*!
 * menu.js — cardápio por categoria com a foto real do produto num quadro
 * Dados: menu-data.js (KFC_MENU) + fotos (KFC_MENU_ASSETS, montado em lib/kfc/assets.js).
 * O produto aparece exatamente como na foto, sobre a base, com um movimento suave e contínuo.
 */
(function () {
  'use strict';

  const DATA = window.KFC_MENU, ASSETS = window.KFC_MENU_ASSETS || {};
  const $ = (s, el = document) => el.querySelector(s);
  const section = $('#cardapio');
  if (!DATA || !section) return;

  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = { out: k => 1 - Math.pow(1 - k, 3), back: k => 1 + 2.2 * Math.pow(k - 1, 3) + 1.2 * Math.pow(k - 1, 2), in: k => k * k };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const tabsEl = $('.menu-tabs', section), ink = $('.tab-ink', section), listEl = $('.menu-list', section);
  const stage = $('.stage', section), photoStage = $('.photo-stage', section), view = $('.stage-view', section);
  const table = $('.turntable', section), shadow = $('.stage-shadow', section);
  const I = {
    tag: $('.si-tag', section), name: $('.si-name', section), desc: $('.si-desc', section),
    price: $('.si-price', section), count: $('.stage-count', section), add: $('.si-add', section)
  };

  const byCat = id => DATA.produtos.filter(p => p.categoria === id);
  let cat = DATA.categorias[0].id, sel = null;

  /* ------------------------------------------------------------ abas */
  DATA.categorias.forEach((c, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.role = 'tab'; b.id = 'tab-' + c.id; b.textContent = c.nome;
    b.setAttribute('aria-controls', 'menu-panel'); b.dataset.cat = c.id;
    b.innerHTML = `${c.nome} <span class="tab-n">${byCat(c.id).length}</span>`;
    b.addEventListener('click', () => setCategory(c.id, true));
    tabsEl.appendChild(b);
  });
  tabsEl.addEventListener('keydown', e => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const ids = DATA.categorias.map(c => c.id), i = ids.indexOf(cat);
    const n = ids[(i + (e.key === 'ArrowRight' ? 1 : -1) + ids.length) % ids.length];
    setCategory(n, true); $('#tab-' + n).focus();
  });
  function moveInk() {
    const b = $(`[data-cat="${cat}"]`, tabsEl); if (!b) return;
    ink.style.width = b.offsetWidth + 'px';
    ink.style.transform = `translateX(${b.offsetLeft}px)`;
  }

  /* ------------------------------------------------------------ lista */
  function buildList() {
    const items = byCat(cat);
    listEl.innerHTML = '';
    items.forEach((p, i) => {
      const a = ASSETS[p.imagem] || {};
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'opt'; b.dataset.id = p.id; b.style.setProperty('--i', i);
      b.innerHTML = `<span class="opt-img">${a.thumb ? `<img src="${a.thumb}" alt="" loading="lazy" decoding="async"${a.mode === 'white' ? ' class="on-white"' : ''}>` : ''}${p.copias > 1 ? `<i class="opt-x">${p.copias}x</i>` : ''}</span>
        <span class="opt-txt"><b>${p.nome}</b><small>${p.resumo || ''}</small></span>
        <span class="opt-price">${p.preco}</span>`;
      b.addEventListener('click', () => { select(p.id, true); reveal(b); });
      listEl.appendChild(b);
    });
    if (items.length < 3) {
      const s = document.createElement('div');
      s.className = 'opt opt-soon'; s.style.setProperty('--i', items.length);
      s.innerHTML = '<span class="opt-img"></span><span class="opt-txt"><b>Mais opções em breve</b><small>Novidades chegando nesta categoria</small></span>';
      listEl.appendChild(s);
    }
  }

  function setCategory(id, user) {
    if (id === cat && sel) return;
    cat = id;
    tabsEl.querySelectorAll('[role=tab]').forEach(b => { const on = b.dataset.cat === id; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; });
    moveInk();
    listEl.setAttribute('aria-labelledby', 'tab-' + id);
    buildList();
    listEl.scrollTo({ left: 0, top: 0 });
    const first = byCat(id)[0];
    if (first) select(first.id, user);
    // carrega antes as fotos desta categoria
    if (viewer) byCat(id).forEach(p => viewer.preload(p));
  }

  /* ------------------------------------------------------------ informações */
  function reveal(b) {   // leva a opção escolhida para o centro da lista (sem rolar a página)
    if (!b) return;
    if (listEl.scrollWidth > listEl.clientWidth + 2) listEl.scrollTo({ left: b.offsetLeft - (listEl.clientWidth - b.offsetWidth) / 2, behavior: 'smooth' });
    else if (listEl.scrollHeight > listEl.clientHeight + 2) listEl.scrollTo({ top: b.offsetTop - (listEl.clientHeight - b.offsetHeight) / 2, behavior: 'smooth' });
  }
  function select(id, user) {
    const p = DATA.produtos.find(x => x.id === id); if (!p) return;
    const same = sel && sel.id === id;
    sel = p;
    listEl.querySelectorAll('.opt[data-id]').forEach(b => { const on = b.dataset.id === id; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    const items = byCat(cat), n = items.indexOf(p) + 1;
    I.count.innerHTML = `<b>${String(n).padStart(2, '0')}</b> / ${String(items.length).padStart(2, '0')}`;
    if (same) return;
    I.tag.textContent = p.tag || ''; I.tag.hidden = !p.tag;
    I.name.textContent = p.nome; I.desc.textContent = p.desc; I.price.textContent = p.preco;
    I.add.textContent = 'Adicionar'; I.add.classList.remove('done');
    if (!reduce) [I.tag, I.name, I.desc, I.price.parentElement].forEach((el, i) =>
      el.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 520, delay: 60 + i * 55, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' }));
    photoStage.setAttribute('aria-label', 'Foto do produto: ' + p.nome);
    if (viewer) viewer.show(p);
  }
  I.add.addEventListener('click', () => {
    I.add.textContent = 'Adicionado ✓'; I.add.classList.add('done');
    clearTimeout(I.add._t); I.add._t = setTimeout(() => { I.add.textContent = 'Adicionar'; I.add.classList.remove('done'); }, 1600);
  });

  /* ============================================================ FOTO DO PRODUTO */
  let viewer = null;
  function createViewer() {
    const cache = {};
    const load = p => {
      if (cache[p.id]) return cache[p.id];
      const a = ASSETS[p.imagem] || {};
      return (cache[p.id] = new Promise((res, rej) => {
        const im = new Image(); im.decoding = 'async'; im.src = a.foto;
        im.decode().then(() => res({ img: im, w: im.naturalWidth, h: im.naturalHeight, mode: a.mode || 'alpha' }), rej);
      }));
    };
    let queue = Promise.resolve();
    const preload = p => { queue = queue.then(() => load(p).catch(() => {})).then(() => new Promise(r => setTimeout(r, 30))); };

    let frame = null, cur = null, give = 0, giveVel = 0, t = 0;
    const SWAY = reduce ? 0 : 9;            // movimento suave da foto (graus)

    function layout() {
      const sr = stage.getBoundingClientRect(), vr = view.getBoundingClientRect(), tr = table.getBoundingClientRect();
      const bottom = tr.top + tr.height * 0.5 - sr.top;
      frame = { cx: vr.left - sr.left + vr.width / 2, bottom, maxW: vr.width * (vr.width < 500 ? 0.86 : 0.8), maxH: Math.max(80, (bottom - (vr.top - sr.top)) * 0.95) };
      for (const el of photoStage.children) place(el);
    }
    function place(el) {
      const d = el._d; if (!d || !frame) return;
      const k = Math.min(frame.maxW / d.w, frame.maxH / d.h);
      const w = d.w * k, h = d.h * k, sink = d.mode === 'white' ? 0.06 * h : 0.015 * h;   // a foto com fundo branco traz a própria sombra
      Object.assign(el.style, { width: w + 'px', height: h + 'px', left: (frame.cx - w / 2) + 'px', top: (frame.bottom - h + sink) + 'px' });
    }

    function show(p) {
      const old = cur;
      const tok = cur = { p, el: null };
      if (old && old.el) {
        const el = old.el;
        el.animate([{ opacity: 1, transform: el.style.transform }, { opacity: 0, transform: el.style.transform + ' translateY(14px) scale(.94)' }], { duration: reduce ? 1 : 320, easing: 'ease-in', fill: 'forwards' })
          .finished.then(() => el.remove(), () => el.remove());
      }
      load(p).then(d => {
        if (cur !== tok) return;
        const el = document.createElement('div');
        el.className = 'ph' + (d.mode === 'white' ? ' on-white' : '');
        const im = d.img.cloneNode(); im.alt = ''; im.draggable = false; el.appendChild(im);
        el._d = d;
        photoStage.appendChild(el); place(el);
        tok.el = el;
        stage.classList.toggle('photo-white', d.mode === 'white');
        give = reduce ? 0 : -18; giveVel = 0;          // entra virando de leve e assenta
        if (!reduce) el.animate([{ opacity: 0, filter: 'blur(6px)' }, { opacity: 1, filter: 'blur(0)' }], { duration: 520, easing: 'cubic-bezier(.2,.8,.2,1)' });
      }, () => {});
    }

    let visible = false, last = 0, raf = 0;
    function loop(now) {
      raf = 0;
      if (!visible || document.hidden) return;
      const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now; t += dt;
      giveVel += (-give * 26 - giveVel * 7.5) * dt; give += giveVel * dt;
      const yaw = Math.sin(t * 0.55) * SWAY + give, lift = reduce ? 0 : Math.sin(t * 1.6);
      if (cur && cur.el) cur.el.style.transform = `perspective(1600px) translateY(${(-3 * lift).toFixed(2)}px) rotateY(${yaw.toFixed(2)}deg)`;
      shadow.style.transform = `translateX(-50%) scale(${(1 + lift * 0.03).toFixed(3)})`;
      table.style.setProperty('--spin', `${yaw}deg`);
      raf = requestAnimationFrame(loop);
    }
    const run = () => { if (!raf && visible && !document.hidden) { last = 0; raf = requestAnimationFrame(loop); } };
    new IntersectionObserver(es => { visible = es[0].isIntersecting; run(); }, { rootMargin: '80px' }).observe(stage);
    document.addEventListener('visibilitychange', run);
    addEventListener('resize', () => { clearTimeout(layout._t); layout._t = setTimeout(layout, 100); });
    if (window.ResizeObserver) new ResizeObserver(() => layout()).observe(stage);
    layout();
    return { show, preload, layout };
  }

  /* ------------------------------------------------------------ início */
  setCategory(cat, false);
  // links que abrem uma aba do cardápio (ex.: "Promoções" → Combos)
  document.querySelectorAll('a[data-tab]').forEach(a => a.addEventListener('click', () => {
    if (DATA.categorias.some(c => c.id === a.dataset.tab)) setCategory(a.dataset.tab, true);
    document.body.classList.remove('nav-open');
  }));
  addEventListener('resize', moveInk);
  document.fonts && document.fonts.ready.then(moveInk);

  // as fotos só são preparadas depois do loading e quando o cardápio se aproxima da tela
  function boot() {
    viewer = createViewer();
    stage.classList.add('ready');
    viewer.show(sel);
    byCat(cat).forEach(p => viewer.preload(p));
    const idle = window.requestIdleCallback || (f => setTimeout(f, 1200));
    idle(() => DATA.produtos.forEach(p => viewer.preload(p)));
  }
  function whenReady(cb) {
    if (document.body.classList.contains('is-ready')) return cb();
    const mo = new MutationObserver(() => { if (document.body.classList.contains('is-ready')) { mo.disconnect(); cb(); } });
    mo.observe(document.body, { attributes: true, attributeFilter: ['class'] });
  }
  whenReady(() => setTimeout(() => {   // espera a pilha do loading terminar de cair
    const io = new IntersectionObserver(es => { if (es[0].isIntersecting) { io.disconnect(); boot(); } }, { rootMargin: '400px' });
    io.observe(stage);
  }, 1500));
})();
