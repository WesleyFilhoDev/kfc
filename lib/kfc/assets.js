/*!
 * assets.js — caminhos das imagens (logo, hero e fotos do cardápio).
 * Substitui o que o antigo build.py gerava (logo-data.js, hero-data.js e menu-assets.js).
 */
import heroMeta from './hero-meta.json';
import fotosMeta from './fotos-meta.json';

export const BASE = process.env.NEXT_PUBLIC_BASE_PATH || '';
export const img = f => `${BASE}/img/${f}`;

export const KFC_LOGO_SRC = img('logo.webp');

export const KFC_HERO = {
  bucket: img('hero-balde.webp'),
  drums: [img('hero-coxa-1.webp'), img('hero-coxa-2.webp')],
  crumbs: img('hero-migalhas.webp'),
  meta: heroMeta
};

// só as fotos usadas no cardápio (menu-data.js)
export function menuAssets(produtos) {
  const out = {};
  for (const k of [...new Set(produtos.map(p => p.imagem))].sort()) {
    const m = fotosMeta[k];
    out[k] = { foto: img(`menu/${k}.webp`), thumb: img(`menu/${k}-thumb.webp`), w: m.w, h: m.h, mode: m.mode };
  }
  return out;
}
