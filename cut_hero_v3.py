"""Hero v3: balde (PNG com transparência) ampliado + 2 coxinhas e migalhas recortadas da foto.
uso: python3 cut_hero_v3.py originais/balde.png originais/coxinhas.png
"""
import json, os, sys
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as ndi

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'build', 'hero2')
os.makedirs(OUT, exist_ok=True)


def fill(img, known):
    res = img * known[..., None]; k = known.astype(np.float32).copy()
    for s in (1, 2, 4, 8, 16, 32):
        num = np.stack([ndi.gaussian_filter(res[..., c] * k, s) for c in range(3)], -1)
        den = ndi.gaussian_filter(k, s)
        new = (den > 1e-4) & (k < 0.5)
        res[new] = (num / np.maximum(den, 1e-6)[..., None])[new]; k[new] = 1
    return res


def enhance(img, F, amount=0.8, grain=2.6, seed=1):
    blur = cv2.GaussianBlur(img, (0, 0), F * 0.55)
    out = img + amount * (img - blur)
    lab = cv2.cvtColor(np.clip(out / 255, 0, 1).astype(np.float32), cv2.COLOR_RGB2LAB)
    if grain:
        g = cv2.GaussianBlur(np.random.default_rng(seed).normal(0, 1, lab.shape[:2]).astype(np.float32), (0, 0), 0.7) * grain
        lab[..., 0] = np.clip(lab[..., 0] + g * (0.4 + lab[..., 0] / 100), 0, 100)
    return np.clip(cv2.cvtColor(lab, cv2.COLOR_LAB2RGB) * 255, 0, 255)


def save(rgb, a, path, q=90):
    ys, xs = np.where(a > 0.01)
    y0, y1, x0, x1 = max(0, ys.min() - 3), ys.max() + 4, max(0, xs.min() - 3), xs.max() + 4
    im = Image.fromarray(np.dstack([np.clip(rgb[y0:y1, x0:x1], 0, 255), np.clip(a[y0:y1, x0:x1], 0, 1) * 255]).astype(np.uint8), 'RGBA')
    im.save(path, 'WEBP', quality=q, method=6)
    return im, (x0, y0)


# =================================================================== BALDE
src = np.asarray(Image.open(sys.argv[1]).convert('RGBA')).astype(np.float32)
FB = 2.2
a1 = src[..., 3] / 255
rgb1 = fill(src[..., :3], a1 > 0.95)                      # cor das bordas puxada do interior (sem halo)
Hb, Wb = round(a1.shape[0] * FB), round(a1.shape[1] * FB)
rgb_b = cv2.resize(rgb1, (Wb, Hb), interpolation=cv2.INTER_LANCZOS4)
rgb_b = enhance(rgb_b, FB, amount=0.55, grain=0)
ab = np.clip(cv2.resize(a1, (Wb, Hb), interpolation=cv2.INTER_CUBIC), 0, 1)
t = np.clip((ab - 0.08) / 0.84, 0, 1); ab = t * t * (3 - 2 * t)
bucket, _ = save(rgb_b, ab, os.path.join(OUT, 'bucket.webp'), 90)
pv = Image.new('RGBA', bucket.size, (228, 0, 43, 255)); pv.alpha_composite(bucket); pv.convert('RGB').save(os.path.join(OUT, 'check_bucket.png'))

# =================================================================== COXINHAS
A = np.asarray(Image.open(sys.argv[2]).convert('RGB')).astype(np.float32)
H, W = A.shape[:2]
U8 = A.astype(np.uint8)
TOP_L = [(95, 85), (120, 55), (170, 44), (240, 50), (290, 70), (340, 68), (372, 60), (402, 80), (406, 116), (392, 136), (340, 136), (290, 142), (240, 176), (200, 196), (150, 172), (110, 162), (92, 126)]
TOP_C = [(122, 96), (160, 70), (230, 72), (270, 98), (300, 96), (352, 86), (360, 104), (300, 118), (250, 140), (200, 163), (150, 150), (120, 126)]
BOT_L = [(158, 238), (190, 204), (240, 194), (290, 178), (320, 148), (345, 134), (382, 140), (400, 175), (392, 207), (350, 216), (312, 236), (302, 266), (302, 302), (250, 322), (198, 324), (162, 302), (155, 270)]
BOT_C = [(186, 240), (240, 216), (292, 206), (338, 168), (358, 176), (330, 206), (292, 222), (286, 280), (240, 304), (196, 300), (180, 270)]


def pmask(pts):
    im = Image.new('L', (W, H), 0); ImageDraw.Draw(im).polygon(pts, fill=1); return np.asarray(im).astype(bool)


m = np.full((H, W), cv2.GC_BGD, np.uint8)
for L, C in ((TOP_L, TOP_C), (BOT_L, BOT_C)):
    m[pmask(L)] = cv2.GC_PR_FGD; m[pmask(C)] = cv2.GC_FGD
bgd, fgd = np.zeros((1, 65), np.float64), np.zeros((1, 65), np.float64)
cv2.grabCut(U8, m, None, bgd, fgd, 8, cv2.GC_INIT_WITH_MASK)
fg = (m == cv2.GC_FGD) | (m == cv2.GC_PR_FGD)
fg = ndi.binary_opening(fg, iterations=1)
fg = ndi.binary_fill_holes(fg)

FD = 2.5
guide1 = cv2.cvtColor(U8, cv2.COLOR_RGB2GRAY).astype(np.float32) / 255
HD, WD = round(H * FD), round(W * FD)
guideD = cv2.resize(guide1, (WD, HD), interpolation=cv2.INTER_CUBIC)
drums = []
for i, L in enumerate((TOP_L, BOT_L)):
    region = fg & ndi.binary_dilation(pmask(L), iterations=3)
    lab, n = ndi.label(region)
    if n > 1:
        sizes = ndi.sum(region, lab, range(1, n + 1)); region = lab == 1 + int(np.argmax(sizes))
    a = cv2.ximgproc.guidedFilter(guide1, region.astype(np.float32), 2, 2e-3)
    a = np.clip(a, 0, 1)
    col = fill(A, ndi.binary_erosion(region, iterations=2))
    rgb = enhance(cv2.resize(col, (WD, HD), interpolation=cv2.INTER_LANCZOS4), FD, amount=0.85, grain=2.4, seed=10 + i)
    aD = np.clip(cv2.resize(a, (WD, HD), interpolation=cv2.INTER_CUBIC), 0, 1)
    aD = np.clip(cv2.ximgproc.guidedFilter(guideD, aD, 3, 1e-3), 0, 1)
    t = np.clip((aD - 0.1) / 0.8, 0, 1); aD = t * t * (3 - 2 * t)
    im, _ = save(rgb, aD, os.path.join(OUT, f'drum{i}.webp'), 90)
    drums.append(im)
    pv = Image.new('RGBA', im.size, (228, 0, 43, 255)); pv.alpha_composite(im); pv.convert('RGB').save(os.path.join(OUT, f'check_drum{i}.png'))

# =================================================================== MIGALHAS (partículas douradas)
ratio = A[..., 1] / (A[..., 0] + 12); V = A.max(-1)
hsv = cv2.cvtColor((A / 255).astype(np.float32), cv2.COLOR_RGB2HSV)
score = np.clip((ratio - 0.26) / 0.16, 0, 1) * np.clip((V - 95) / 60, 0, 1) * (hsv[..., 1] > 0.55)
drum_all = ndi.binary_dilation(fg, iterations=4)
lab, n = ndi.label((score > 0.35) & ~drum_all, structure=np.ones((3, 3)))
FC = 2.5
colC = fill(A, score > 0.6)
rgbC = enhance(cv2.resize(colC, (round(W * FC), round(H * FC)), interpolation=cv2.INTER_LANCZOS4), FC, amount=0.5, grain=0)
sprites = []
for i, sl in enumerate(ndi.find_objects(lab), 1):
    mm = lab[sl] == i
    area = int(mm.sum())
    if area < 3 or area > 600: continue
    y0, y1 = max(0, sl[0].start - 2), min(H, sl[0].stop + 2); x0, x1 = max(0, sl[1].start - 2), min(W, sl[1].stop + 2)
    reg = ndi.binary_dilation(lab == i, iterations=2)[y0:y1, x0:x1]
    aC = np.where(reg, score[y0:y1, x0:x1], 0).astype(np.float32)
    aCu = np.clip(cv2.resize(aC, (round((x1 - x0) * FC), round((y1 - y0) * FC)), interpolation=cv2.INTER_CUBIC), 0, 1)
    Y0, X0 = round(y0 * FC), round(x0 * FC)
    rgbS = rgbC[Y0:Y0 + aCu.shape[0], X0:X0 + aCu.shape[1]]
    if rgbS.shape[:2] != aCu.shape: continue
    sprites.append((Image.fromarray(np.dstack([rgbS, aCu * 255]).astype(np.uint8), 'RGBA'), area))
sprites.sort(key=lambda s: -s[1])
sprites = sprites[:90]
order = sorted(range(len(sprites)), key=lambda i: -sprites[i][0].height)
AW = 512; x = y = rowh = 0; place = {}
for i in order:
    s = sprites[i][0]
    if x + s.width > AW: x = 0; y += rowh + 2; rowh = 0
    place[i] = (x, y); x += s.width + 2; rowh = max(rowh, s.height)
atlas = Image.new('RGBA', (AW, y + rowh), (0, 0, 0, 0)); meta = []
for i, (s, area) in enumerate(sprites):
    ax, ay = place[i]; atlas.alpha_composite(s, (ax, ay)); meta.append([ax, ay, s.width, s.height, area])
atlas.save(os.path.join(OUT, 'crumbs.webp'), 'WEBP', quality=90, method=6)
pa = Image.new('RGBA', atlas.size, (228, 0, 43, 255)); pa.alpha_composite(atlas); pa.convert('RGB').save(os.path.join(OUT, 'check_atlas.png'))

json.dump({'drums': [[d.width, d.height] for d in drums], 'bucket': list(bucket.size), 'crumbs': meta, 'scale': FD},
          open(os.path.join(OUT, 'meta.json'), 'w'))
for f in ('bucket.webp', 'drum0.webp', 'drum1.webp', 'crumbs.webp'):
    print(f, os.path.getsize(os.path.join(OUT, f)) // 1024, 'KB', Image.open(os.path.join(OUT, f)).size)
print('crumbs', len(meta))
