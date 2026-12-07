"""Monta dist/kfc-loading.html (arquivo único) e dist/kfc-site/ (projeto com arquivos separados)."""
import base64, os, shutil, zipfile

ROOT = os.path.dirname(os.path.abspath(__file__))
SRC, BUILD, DIST = (os.path.join(ROOT, d) for d in ('src', 'build', 'dist'))
os.makedirs(DIST, exist_ok=True)

html = open(os.path.join(SRC, 'index.html'), encoding='utf-8').read()
css = open(os.path.join(SRC, 'style.css'), encoding='utf-8').read()
app = open(os.path.join(SRC, 'app.js'), encoding='utf-8').read()
logo_b64 = base64.b64encode(open(os.path.join(BUILD, 'logo.webp'), 'rb').read()).decode()
logo_js = f'window.KFC_LOGO_SRC="data:image/webp;base64,{logo_b64}";'
import json
HERO = os.path.join(BUILD, 'hero2')
hero_meta = json.load(open(os.path.join(HERO, 'meta.json')))
b64 = lambda f: 'data:image/webp;base64,' + base64.b64encode(open(os.path.join(HERO, f), 'rb').read()).decode()
hero_single = 'window.KFC_HERO=' + json.dumps({'bucket': b64('bucket.webp'), 'drums': [b64('drum0.webp'), b64('drum1.webp')], 'crumbs': b64('crumbs.webp'), 'meta': hero_meta}, separators=(',', ':')) + ';'
hero_proj = 'window.KFC_HERO=' + json.dumps({'bucket': 'img/hero-balde.webp', 'drums': ['img/hero-coxa-1.webp', 'img/hero-coxa-2.webp'], 'crumbs': 'img/hero-migalhas.webp', 'meta': hero_meta}, separators=(',', ':')) + ';'
# cardápio: fotos reais dos produtos usados em menu-data.js
FOTOS = os.path.join(BUILD, 'fotos')
fotos_meta = json.load(open(os.path.join(FOTOS, 'meta.json')))
menu_data = open(os.path.join(SRC, 'menu-data.js'), encoding='utf-8').read()
menu_js = open(os.path.join(SRC, 'menu.js'), encoding='utf-8').read()
import re
used = sorted(set(re.findall(r"imagem:\s*'([^']+)'", menu_data)))
fb64 = lambda f: 'data:image/webp;base64,' + base64.b64encode(open(os.path.join(FOTOS, f), 'rb').read()).decode()
def menu_assets(path):
    out = {k: {'foto': path(f'{k}.webp'), 'thumb': path(f'{k}-thumb.webp'), 'w': fotos_meta[k]['w'], 'h': fotos_meta[k]['h'], 'mode': fotos_meta[k]['mode']} for k in used}
    return 'window.KFC_MENU_ASSETS=' + json.dumps(out, separators=(',', ':')) + ';'
menu_single = menu_assets(fb64)
menu_proj = menu_assets(lambda f: f'img/menu/{f}')

# 1) arquivo único
html_single = html.replace('img/historia.webp', 'data:image/webp;base64,' + base64.b64encode(open(os.path.join(BUILD, 'historia.webp'), 'rb').read()).decode())
single = (html_single.replace('<!--STYLE-->', f'<style>\n{css}</style>')
              .replace('<!--LOGO-->', f'<script>{logo_js}</script>').replace('<!--HERO-->', f'<script>{hero_single}</script>')
              .replace('<!--SCRIPTS-->', f'<script>\n{app}</script>\n<script>\n{menu_data}</script>\n<script>{menu_single}</script>\n<script>\n{menu_js}</script>'))
open(os.path.join(DIST, 'kfc-loading.html'), 'w', encoding='utf-8').write(single)

# 2) projeto separado
proj = os.path.join(DIST, 'kfc-site')
shutil.rmtree(proj, ignore_errors=True)
for d in ('css', 'js', 'img'):
    os.makedirs(os.path.join(proj, d))
open(os.path.join(proj, 'css', 'style.css'), 'w', encoding='utf-8').write(css)
open(os.path.join(proj, 'js', 'app.js'), 'w', encoding='utf-8').write(app)
open(os.path.join(proj, 'js', 'logo-data.js'), 'w', encoding='utf-8').write(
    '// Logo em base64: permite ler os pixels no canvas mesmo abrindo o arquivo direto (file://)\n' + logo_js + '\n')
shutil.copy(os.path.join(BUILD, 'logo.webp'), os.path.join(proj, 'img', 'logo.webp'))
shutil.copy(os.path.join(BUILD, 'historia.webp'), os.path.join(proj, 'img', 'historia.webp'))
os.makedirs(os.path.join(proj, 'img', 'menu'))
for k in used:
    for f in (f'{k}.webp', f'{k}-thumb.webp'):
        shutil.copy(os.path.join(FOTOS, f), os.path.join(proj, 'img', 'menu', f))
open(os.path.join(proj, 'js', 'menu-data.js'), 'w', encoding='utf-8').write(menu_data)
open(os.path.join(proj, 'js', 'menu.js'), 'w', encoding='utf-8').write(menu_js)
open(os.path.join(proj, 'js', 'menu-assets.js'), 'w', encoding='utf-8').write(
    '// Fotos do cardápio (quadro e lista)\n' + menu_proj + '\n')
for a_, b_ in (('bucket.webp', 'hero-balde.webp'), ('drum0.webp', 'hero-coxa-1.webp'), ('drum1.webp', 'hero-coxa-2.webp'), ('crumbs.webp', 'hero-migalhas.webp')):
    shutil.copy(os.path.join(HERO, a_), os.path.join(proj, 'img', b_))
open(os.path.join(proj, 'js', 'hero-data.js'), 'w', encoding='utf-8').write('// Imagens da hero (balde, coxinhas e migalhas)\n' + hero_proj + '\n')
shutil.copy(os.path.join(BUILD, 'logo-transparente.png'), os.path.join(proj, 'img', 'logo-transparente.png'))
page = (html.replace('<!--STYLE-->', '<link rel="stylesheet" href="css/style.css">')
            .replace('<!--LOGO-->', '<script src="js/logo-data.js"></script>').replace('<!--HERO-->', '<script src="js/hero-data.js"></script>')
            .replace('<!--SCRIPTS-->', '<script src="js/app.js"></script>\n<script src="js/menu-data.js"></script>\n<script src="js/menu-assets.js"></script>\n<script src="js/menu.js"></script>'))
open(os.path.join(proj, 'index.html'), 'w', encoding='utf-8').write(page)

zpath = os.path.join(DIST, 'kfc-site.zip')
with zipfile.ZipFile(zpath, 'w', zipfile.ZIP_DEFLATED) as z:
    for base, _, files in os.walk(proj):
        for f in files:
            full = os.path.join(base, f)
            z.write(full, os.path.join('kfc-site', os.path.relpath(full, proj)))

for f in ('kfc-loading.html', 'kfc-site.zip'):
    print(f, round(os.path.getsize(os.path.join(DIST, f)) / 1024), 'KB')
