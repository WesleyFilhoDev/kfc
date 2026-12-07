'use client';
/*
 * Liga os scripts do site (loading, hero, história e cardápio) depois que a página monta.
 * Os scripts em lib/kfc/ são os mesmos do site original: rodam uma única vez, ao serem importados.
 */
import { useEffect } from 'react';
import { KFC_LOGO_SRC, KFC_HERO, menuAssets } from '@/lib/kfc/assets';

let iniciado = false;

export default function KfcMotor() {
  useEffect(() => {
    if (iniciado) return;
    iniciado = true;
    window.KFC_LOGO_SRC = KFC_LOGO_SRC;
    window.KFC_HERO = KFC_HERO;
    (async () => {
      await import('@/lib/kfc/app.js');        // loading + abertura da home + hero + história
      await import('@/lib/kfc/menu-data.js');  // window.KFC_MENU
      window.KFC_MENU_ASSETS = menuAssets(window.KFC_MENU.produtos);
      await import('@/lib/kfc/menu.js');       // cardápio
    })();
  }, []);
  return null;
}
