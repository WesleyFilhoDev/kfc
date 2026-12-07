"""Fotos reais dos produtos para o cardápio (sem modelos 3D).

- Fotos com fundo transparente: recorte refinado + ampliação com nitidez (a cor e a luz da foto
  ficam como estão).
- Fotos com fundo branco (combos): mantém a foto inteira, com as sombras naturais. No site elas
  entram com mix-blend-mode: multiply sobre o palco claro, então o branco some sem recorte.
Gera build/fotos/{id}.webp (quadro), {id}-thumb.webp (lista) e meta.json.
uso: python3 -I cut_fotos.py
"""
import json, os, sys
import numpy as np, cv2
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cut_menu import PRODUCTS, cutout, upscale, fill
from scipy import ndimage as ndi

UP = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'originais') + os.sep   # fotos originais do projeto
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'build', 'fotos')
os.makedirs(OUT, exist_ok=True)
TARGET = 1000          # largura máxima da foto no quadro (px)
meta = {}


def save(img, pid, mode):
    """img: RGBA (alpha) ou RGB (fundo branco)"""
    im = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8), 'RGBA' if img.shape[-1] == 4 else 'RGB')
    im.save(f'{OUT}/{pid}.webp', 'WEBP', quality=86, method=6)
    th = im.resize((360, round(im.height * 360 / im.width)), Image.LANCZOS)
    th.save(f'{OUT}/{pid}-thumb.webp', 'WEBP', quality=82, method=6)
    meta[pid] = {'w': im.width, 'h': im.height, 'mode': mode}
    print(f'  {pid}: {im.width}x{im.height} {mode} {os.path.getsize(f"{OUT}/{pid}.webp") // 1024} KB')


def sharpen(rgb, f):
    blur = cv2.GaussianBlur(rgb, (0, 0), max(0.6, f * 0.45))
    return np.clip(rgb + 0.55 * (rgb - blur), 0, 255)


# ---------------------------------------------------------------- lanches e balde (recorte)
for pid in ['crunch-salad', 'crunch', 'coronel', 'coronel-cheese', 'kentucky', 'balde']:
    fname, loose, core, extra = PRODUCTS[pid]
    col, a, gray, off = cutout(fname, loose, core)
    c2, a2, f = upscale(col, a, gray, 1)
    save(np.dstack([c2, a2 * 255]), pid, 'alpha')

# ---------------------------------------------------------------- foto com fundo transparente (dupla, WOW Box)
def from_alpha(fid, pid, drop=()):
    src = np.asarray(Image.open(UP + fid).convert('RGBA')).astype(np.float32)
    a = src[..., 3] / 255
    m = Image.new('L', (a.shape[1], a.shape[0]), 255); d = ImageDraw.Draw(m)
    for p in drop: d.polygon(p, fill=0)
    a = (a * (np.asarray(m) / 255)).astype(np.float32)
    col = fill(src[..., :3], a > 0.95).astype(np.float32)
    ys, xs = np.where(a > 0.02)
    y0, y1, x0, x1 = max(0, ys.min() - 4), ys.max() + 5, max(0, xs.min() - 4), xs.max() + 5
    gray = cv2.cvtColor(src[..., :3].astype(np.uint8), cv2.COLOR_RGB2GRAY).astype(np.float32) / 255
    c2, a2, f = upscale(col[y0:y1, x0:x1], a[y0:y1, x0:x1], gray[y0:y1, x0:x1], 2)
    save(np.dstack([c2, a2 * 255]), pid, 'alpha')


from_alpha('dupla-crunch-salad.png', 'dupla-crunch')
from_alpha('combo-wow-box.png', 'cb-wow', drop=[[(0, 0), (165, 0), (165, 172), (0, 172)], [(0, 440), (62, 440), (62, 528), (0, 528)]])

# ---------------------------------------------------------------- fotos com fundo branco (2 por 1, balde de tiras)
def from_white(fid, pid, paint=()):
    rgb = np.asarray(Image.open(UP + fid).convert('RGB')).astype(np.float32)
    im = Image.fromarray(rgb.astype(np.uint8)); d = ImageDraw.Draw(im)
    for p in paint: d.polygon(p, fill=(255, 255, 255))                 # tira textos da arte (ex.: "2 por 1")
    rgb = np.asarray(im).astype(np.float32)
    hsv = cv2.cvtColor((rgb / 255).astype(np.float32), cv2.COLOR_RGB2HSV)
    content = ((rgb.min(-1) < 244) | (hsv[..., 1] > 0.06))
    content = ndi.binary_opening(content, iterations=1)
    ys, xs = np.where(content)
    pad = 14
    y0, y1, x0, x1 = max(0, ys.min() - pad), min(rgb.shape[0], ys.max() + pad), max(0, xs.min() - pad), min(rgb.shape[1], xs.max() + pad)
    crop = rgb[y0:y1, x0:x1]
    f = min(2.0, TARGET / crop.shape[1])
    if f > 1.05:
        crop = cv2.resize(crop, (round(crop.shape[1] * f), round(crop.shape[0] * f)), interpolation=cv2.INTER_LANCZOS4)
        crop = sharpen(crop, f)
    # bordas da foto 100% brancas (no palco, com multiply, a borda some por completo)
    h, w = crop.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w]
    edge = np.minimum(np.minimum(xx, w - 1 - xx), np.minimum(yy, h - 1 - yy)).astype(np.float32)
    k = np.clip(edge / 10, 0, 1)[..., None]
    crop = crop * k + 255 * (1 - k)
    save(crop, pid, 'white')


from_white('combo-2-por-1.png', 'cb-dois', paint=[[(985, 570), (1340, 570), (1340, 705), (985, 705)]])
from_white('combo-balde-tiras.png', 'cb-tiras')

json.dump(meta, open(f'{OUT}/meta.json', 'w'), indent=1)
print('ok')
