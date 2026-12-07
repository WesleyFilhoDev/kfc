"""Recorta os produtos do cardápio e prepara o giro 360°.

Para cada produto gera, em build/menu/:
  {id}.webp        cor "sem luz" (iluminação original removida) + alpha, ampliada
  {id}-shade.webp  iluminação original (cinza; 128 = 1.0) — fica parada enquanto o produto gira
  {id}-thumb.webp  miniatura com a foto original
  meta.json        tamanho e perfil por linha (centro e raio da silhueta) usados no giro
uso: python3 -I cut_menu.py
"""
import json, os
import numpy as np, cv2
from PIL import Image, ImageDraw
from scipy import ndimage as ndi

UP = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'originais') + os.sep   # fotos originais do projeto
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'build', 'menu')
os.makedirs(OUT, exist_ok=True)
MAXW = 820

PRODUCTS = {
    # id: (arquivo, polígono solto, polígono núcleo, extra)
    'crunch-salad': ('dupla-crunch-salad.png', [(30, 80), (300, 80), (380, 95), (425, 120), (440, 150), (443, 185), (452, 215), (474, 235), (472, 262), (460, 285), (463, 320), (463, 400), (456, 430), (430, 452), (30, 462)], None, {}),
    'crunch': ('crunch-cheese.png', None, None, {}),
    'coronel': ('coronel.png',
                [(10, 135), (140, 128), (300, 123), (420, 133), (500, 178), (522, 238), (556, 276), (556, 342), (532, 392), (497, 442), (400, 460), (200, 462), (80, 452), (28, 402), (4, 340), (8, 278), (58, 188)],
                [(120, 172), (300, 152), (440, 182), (470, 252), (480, 330), (440, 400), (300, 428), (150, 420), (80, 350), (80, 252)], {}),
    'coronel-cheese': ('coronel-cheese.png',
                       [(112, 170), (160, 146), (240, 141), (310, 150), (348, 180), (352, 215), (380, 235), (386, 275), (378, 300), (372, 335), (362, 365), (345, 392), (300, 402), (200, 404), (130, 396), (102, 370), (84, 330), (80, 295), (88, 260), (95, 225), (110, 205)],
                       [(150, 176), (240, 160), (320, 176), (336, 222), (356, 280), (342, 330), (300, 370), (200, 380), (140, 362), (110, 300), (116, 240), (132, 200)], {}),
    'kentucky': ('kentucky.png',
                 [(310, 300), (330, 240), (380, 200), (480, 180), (590, 172), (700, 178), (800, 198), (850, 238), (868, 300), (872, 330), (962, 378), (1020, 418), (1018, 472), (982, 512), (902, 530), (892, 570), (842, 582), (832, 642), (700, 656), (500, 656), (330, 646), (314, 592), (290, 572), (298, 526), (218, 516), (148, 492), (152, 440), (198, 418), (248, 350), (300, 334)],
                 [(350, 262), (480, 207), (700, 207), (830, 262), (850, 332), (950, 420), (960, 470), (850, 510), (820, 600), (600, 628), (350, 618), (332, 530), (232, 490), (202, 452), (262, 380), (332, 332)], {}),
    'balde': ('balde.png', None, None, {'zone': True}),
}
STATIC = {'dupla-crunch': 'dupla-crunch-salad.png'}   # foto com 2 lanches: exibida parada (sem giro)


def fill(img, known):
    res = img * known[..., None]; k = known.astype(np.float32).copy()
    for s in (1, 2, 4, 8, 16, 32):
        num = np.stack([ndi.gaussian_filter(res[..., c] * k, s) for c in range(3)], -1)
        den = ndi.gaussian_filter(k, s)
        new = (den > 1e-4) & (k < 0.5)
        res[new] = (num / np.maximum(den, 1e-6)[..., None])[new]; k[new] = 1
    return res


def poly(pts, shape):
    im = Image.new('L', (shape[1], shape[0]), 0); ImageDraw.Draw(im).polygon(pts, fill=1); return np.asarray(im).astype(bool)


def cutout(fname, loose, core):
    src = np.asarray(Image.open(UP + fname).convert('RGBA')).astype(np.float32)
    rgb = src[..., :3]; H, W = rgb.shape[:2]
    gray = cv2.cvtColor(rgb.astype(np.uint8), cv2.COLOR_RGB2GRAY).astype(np.float32) / 255
    if src[..., 3].min() < 250:                         # já vem recortado
        a = src[..., 3] / 255
        if loose: a = a * poly(loose, (H, W))
        # sombra suave que vem no PNG (cinza escuro, semi-transparente) fica de fora
        hsv = cv2.cvtColor((rgb / 255).astype(np.float32), cv2.COLOR_RGB2HSV)
        a = np.where((a < 0.97) & (hsv[..., 1] < 0.3) & (hsv[..., 2] < 0.5), 0, a)
        t = np.clip((a - 0.3) / 0.6, 0, 1); a = t * t * (3 - 2 * t)
    else:                                               # GrabCut guiado pelos polígonos
        m = np.full((H, W), cv2.GC_BGD, np.uint8)
        m[poly(loose, (H, W))] = cv2.GC_PR_FGD; m[poly(core, (H, W))] = cv2.GC_FGD
        bg_, fg_ = np.zeros((1, 65)), np.zeros((1, 65))
        cv2.grabCut(rgb.astype(np.uint8), m, None, bg_, fg_, 10, cv2.GC_INIT_WITH_MASK)
        fg = (m == cv2.GC_FGD) | (m == cv2.GC_PR_FGD)
        fg = ndi.binary_opening(fg, iterations=1)
        a = np.clip(cv2.ximgproc.guidedFilter(gray, fg.astype(np.float32), 2, 1e-3), 0, 1)
    # só o maior pedaço (tira farelos e respingos soltos) e fecha buracos pequenos
    lab, n = ndi.label(a > 0.5)
    if n > 1:
        main = lab == 1 + int(np.argmax(ndi.sum(np.ones_like(a), lab, range(1, n + 1))))
        a = a * ndi.binary_dilation(main, iterations=3)
        holes, nh = ndi.label(ndi.binary_fill_holes(main) & ~main)
        if nh:
            hs = ndi.sum(np.ones_like(a), holes, range(1, nh + 1))
            a = np.maximum(a, np.isin(holes, [i + 1 for i, v in enumerate(hs) if v < 0.002 * a.size]).astype(np.float32))
    # restos de sombra/fundo semi-transparentes: só fica a borda colada no corpo sólido
    solid = ndi.binary_opening(a > 0.85, iterations=2)
    a = a * ndi.binary_dilation(solid, iterations=2)
    col = fill(rgb, ndi.binary_erosion(a > 0.95, iterations=1))
    ys, xs = np.where(a > 0.02)
    y0, y1, x0, x1 = max(0, ys.min() - 4), min(H, ys.max() + 5), max(0, xs.min() - 4), min(W, xs.max() + 5)
    return col[y0:y1, x0:x1], a[y0:y1, x0:x1], gray[y0:y1, x0:x1], (x0, y0)


def upscale(col, a, gray, seed):
    h, w = a.shape; f = min(3.0, MAXW / w)
    W2, H2 = round(w * f), round(h * f)
    c = cv2.resize(col, (W2, H2), interpolation=cv2.INTER_LANCZOS4)
    blur = cv2.GaussianBlur(c, (0, 0), max(0.6, f * 0.5)); c = np.clip(c + 0.6 * (c - blur), 0, 255)
    if f > 1.3:   # grão fino só quando a ampliação é grande (devolve textura)
        g = cv2.GaussianBlur(np.random.default_rng(seed).normal(0, 1, (H2, W2)).astype(np.float32), (0, 0), 0.7)
        c = np.clip(c + g[..., None] * 2.2, 0, 255)
    g2 = cv2.resize(gray, (W2, H2), interpolation=cv2.INTER_CUBIC)
    a2 = np.clip(cv2.resize(a, (W2, H2), interpolation=cv2.INTER_CUBIC), 0, 1)
    a2 = np.clip(cv2.ximgproc.guidedFilter(g2, a2, max(2, round(f * 1.2)), 1e-4), 0, 1)
    t = np.clip((a2 - 0.08) / 0.84, 0, 1); a2 = t * t * (3 - 2 * t)
    return c, a2, f


def delight(c, a):
    """separa a variação horizontal de luz (que deve ficar parada) da cor (que gira)"""
    H, W = a.shape
    L = (c @ np.array([0.3, 0.59, 0.11], np.float32)) / 255 + 0.02
    M = (a > 0.5).astype(np.float32)
    sx, sy = 0.1 * W, 0.018 * H
    Lb = cv2.GaussianBlur(L * M, (0, 0), sx, sigmaY=sy) / np.maximum(cv2.GaussianBlur(M, (0, 0), sx, sigmaY=sy), 1e-4)
    row = (L * M).sum(1) / np.maximum(M.sum(1), 1)
    row = ndi.gaussian_filter1d(row, sy)[:, None]
    shade = np.where(M > 0, np.clip(Lb / np.maximum(row, 1e-3), 0.72, 1.3), 1.0)
    shade = cv2.GaussianBlur(shade.astype(np.float32), (0, 0), 2)
    flat = np.clip(c / shade[..., None], 0, 255)
    return flat, shade


def profile(a):
    """envelope suave da silhueta por linha. O mapeamento usa o envelope (linhas vizinhas giram
    juntas, sem "riscos"); o recorte fino continua vindo do alpha da foto."""
    H, W = a.shape
    m = ndi.binary_opening(a > 0.5, structure=np.ones((3, 1)))
    BIG = 1e9
    l = np.full(H, BIG); r = np.full(H, -BIG)
    for y in range(H):
        xs = np.flatnonzero(m[y])
        if xs.size: l[y], r[y] = xs[0], xs[-1] + 1
    win = max(3, int(H * 0.015)) | 1
    le = ndi.minimum_filter1d(l, win); re = ndi.maximum_filter1d(r, win)
    ok = le < BIG / 2
    cx = np.where(ok, (le + re) / 2, W / 2); rad = np.where(ok, (re - le) / 2 + 2, 0)
    sg = H * 0.012
    w = ok.astype(float)
    cx = ndi.gaussian_filter1d(cx * w, sg) / np.maximum(ndi.gaussian_filter1d(w, sg), 1e-6)
    rad = np.where(ok, np.maximum(ndi.gaussian_filter1d(rad, sg), rad * 0.98), 0)
    n = min(H, 480); idx = np.linspace(0, H - 1, n).round().astype(int)
    return [round(float(v), 4) for v in (cx / W)[idx]], [round(float(v), 4) for v in (rad / W)[idx]]


if __name__ == '__main__':
    meta = {}
    for i, (pid, (fname, loose, core, extra)) in enumerate(PRODUCTS.items()):
        col, a, gray, off = cutout(fname, loose, core)
        c2, a2, f = upscale(col, a, gray, i)
        thumb = Image.fromarray(np.dstack([c2, a2 * 255]).astype(np.uint8), 'RGBA')
        tw = 360; thumb.resize((tw, round(thumb.height * tw / thumb.width)), Image.LANCZOS).save(f'{OUT}/{pid}-thumb.webp', 'WEBP', quality=80, method=6)
        flat, shade = delight(c2, a2)
        Image.fromarray(np.dstack([flat, a2 * 255]).astype(np.uint8), 'RGBA').save(f'{OUT}/{pid}.webp', 'WEBP', quality=80, method=6)
        sh = cv2.resize(shade, (max(8, a2.shape[1] // 4), max(8, a2.shape[0] // 4)), interpolation=cv2.INTER_AREA)
        Image.fromarray(np.clip(sh / 2 * 255, 0, 255).astype(np.uint8), 'L').save(f'{OUT}/{pid}-shade.webp', 'WEBP', quality=90, method=6)
        cx, rad = profile(a2)
        m = {'w': a2.shape[1], 'h': a2.shape[0], 'cx': cx, 'r': rad}
        if extra.get('zone'):
            # balde: o verso é a frente sem a logo (painel branco liso), para não aparecer espelhada atrás
            Hh, Ww = a2.shape
            rim = int((212 - off[1]) * f)
            lum = flat @ np.array([0.3, 0.59, 0.11], np.float32)
            hsv2 = cv2.cvtColor((np.clip(flat, 0, 255) / 255).astype(np.float32), cv2.COLOR_RGB2HSV)
            yy, xx = np.mgrid[0:Hh, 0:Ww]
            central = (yy > rim) & (np.abs(xx - Ww / 2) < Ww * 0.2)
            ink = central & (a2 > 0.5) & (lum < 150)
            ink = ndi.binary_dilation(ndi.binary_closing(ink, iterations=3), iterations=6)
            known = (a2 > 0.9) & ~ink & (yy > rim) & (hsv2[..., 1] < 0.2)
            backc = flat.copy(); filled = fill(flat, known); backc[ink] = filled[ink]
            Image.fromarray(np.dstack([backc, a2 * 255]).astype(np.uint8), 'RGBA').save(f'{OUT}/{pid}-back.webp', 'WEBP', quality=80, method=6)
            Image.fromarray(np.clip(backc, 0, 255).astype(np.uint8)).save(f'{OUT}/check_back.png')
            m['back'] = True
        meta[pid] = m
        prev = Image.new('RGBA', thumb.size, (228, 0, 43, 255)); prev.alpha_composite(thumb); prev.convert('RGB').save(f'{OUT}/check_{pid}.png')
        print(pid, a2.shape[::-1], 'x%.2f' % f, os.path.getsize(f'{OUT}/{pid}.webp') // 1024, 'KB')

    for pid, fname in STATIC.items():
        src = np.asarray(Image.open(UP + fname).convert('RGBA')).astype(np.float32)
        a = src[..., 3] / 255
        col = fill(src[..., :3], ndi.binary_erosion(a > 0.95, iterations=1))
        ys, xs = np.where(a > 0.02); y0, y1, x0, x1 = ys.min() - 4, ys.max() + 5, xs.min() - 4, xs.max() + 5
        gray = cv2.cvtColor(src[..., :3].astype(np.uint8), cv2.COLOR_RGB2GRAY).astype(np.float32) / 255
        c2, a2, f = upscale(col[y0:y1, x0:x1], a[y0:y1, x0:x1], gray[y0:y1, x0:x1], 9)
        im = Image.fromarray(np.dstack([c2, a2 * 255]).astype(np.uint8), 'RGBA')
        im.save(f'{OUT}/{pid}.webp', 'WEBP', quality=86, method=6)
        im.resize((300, round(im.height * 300 / im.width)), Image.LANCZOS).save(f'{OUT}/{pid}-thumb.webp', 'WEBP', quality=86, method=6)
        meta[pid] = {'w': im.width, 'h': im.height, 'static': True}
        print(pid, im.size, os.path.getsize(f'{OUT}/{pid}.webp') // 1024, 'KB')

    json.dump(meta, open(f'{OUT}/meta.json', 'w'), separators=(',', ':'))
