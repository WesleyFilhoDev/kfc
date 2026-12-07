"""Logo (fundo transparente, tinta preta e vermelha limpas) e foto da seção Nossa história.
uso: python3 cut_extras.py   →  build/logo.webp, build/logo-transparente.png, build/historia.webp
"""
import os
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.abspath(__file__))
ORIG, BUILD = os.path.join(ROOT, 'originais'), os.path.join(ROOT, 'build')
os.makedirs(BUILD, exist_ok=True)

# ---- logo: separa a tinta do fundo branco e reconstrói preto/vermelho puros
src = Image.open(os.path.join(ORIG, 'logo-kfc.png'))
rgba = np.asarray(src.convert('RGBA')).astype(np.float32)
oa, im = rgba[..., 3] / 255.0, rgba[..., :3]
cov = np.clip(1 - im[..., 1] / 255.0, 0, 1)
alpha = cov * oa
alpha[alpha < 0.02] = 0
with np.errstate(divide='ignore', invalid='ignore'):
    ink = (im - (1 - cov[..., None]) * 255) / np.maximum(cov[..., None], 1e-3)
isred = (ink[..., 0] > 110) & (alpha > 0)
out = np.zeros(im.shape[:2] + (4,), np.uint8)
out[..., 0] = np.where(isred, 248, 13); out[..., 1] = np.where(isred, 0, 13); out[..., 2] = np.where(isred, 45, 13)
out[..., 3] = (alpha * 255).round().astype(np.uint8)
img = Image.fromarray(out, 'RGBA')
ys, xs = np.where(np.asarray(img)[..., 3] > 30)
pad = 12
img = img.crop((xs.min() - pad, ys.min() - pad, xs.max() + 1 + pad, ys.max() + 1 + pad))
W = 1000; img = img.resize((W, round(img.height * W / img.width)), Image.LANCZOS)
img.save(os.path.join(BUILD, 'logo-transparente.png'), optimize=True)
img.save(os.path.join(BUILD, 'logo.webp'), 'WEBP', quality=88, method=6)

# ---- foto da história
Image.open(os.path.join(ORIG, 'historia-coronel.png')).convert('RGB').save(os.path.join(BUILD, 'historia.webp'), 'WEBP', quality=84, method=6)
print('ok: logo e historia')
