"""Copia as imagens prontas de ferramentas/build/ para o site Next.js.
uso: python3 ferramentas/publicar.py   (depois de rodar algum cut_*.py)

build/logo.webp, logo-transparente.png, historia.webp → public/img/
build/hero2/ (balde, coxinhas, migalhas)              → public/img/hero-*.webp  + lib/kfc/hero-meta.json
build/fotos/ (fotos do cardápio)                      → public/img/menu/        + lib/kfc/fotos-meta.json
"""
import os, shutil

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.dirname(AQUI)
BUILD = os.path.join(AQUI, 'build')
IMG = os.path.join(RAIZ, 'public', 'img')
LIB = os.path.join(RAIZ, 'lib', 'kfc')
os.makedirs(os.path.join(IMG, 'menu'), exist_ok=True)

for f in ('logo.webp', 'logo-transparente.png', 'historia.webp'):
    shutil.copy(os.path.join(BUILD, f), os.path.join(IMG, f))

HERO = os.path.join(BUILD, 'hero2')
for a, b in (('bucket.webp', 'hero-balde.webp'), ('drum0.webp', 'hero-coxa-1.webp'), ('drum1.webp', 'hero-coxa-2.webp'), ('crumbs.webp', 'hero-migalhas.webp')):
    shutil.copy(os.path.join(HERO, a), os.path.join(IMG, b))
shutil.copy(os.path.join(HERO, 'meta.json'), os.path.join(LIB, 'hero-meta.json'))

FOTOS = os.path.join(BUILD, 'fotos')
for f in os.listdir(FOTOS):
    if f.endswith('.webp'):
        shutil.copy(os.path.join(FOTOS, f), os.path.join(IMG, 'menu', f))
shutil.copy(os.path.join(FOTOS, 'meta.json'), os.path.join(LIB, 'fotos-meta.json'))
print('imagens copiadas para public/img e metadados para lib/kfc')
