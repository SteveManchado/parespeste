"""Corta art-src/fase-e/iconos-faltan.jpg (prompt en PROMPTS-iconos.md): rejilla de 4 × 3 sobre verde.
Uso: python art-src/iconos_faltan.py  (desde la raíz del repo) → apps/web/public/art/icons/*.webp (160 px)"""
from PIL import Image, ImageFilter
import numpy as np, os

SRC = 'art-src/fase-e/iconos-faltan.jpg'
ICONS = 'apps/web/public/art/icons'
NAMES = ['flag-es', 'flag-en', 'flag-pt', 'flag-fr',
         'flag-it', 'flag-de', 'arcade', 'stop',
         'point', 'rotate', 'frame', 'picture']

def key(img):
    # el mismo quitado de verde que slice.py y fase_e.py
    a = np.asarray(img.convert('RGB')).astype(np.float32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    spill = g - np.maximum(r, b)
    alpha = np.clip(1 - (spill - 40) / 90, 0, 1)
    g2 = np.where(spill > 0, np.minimum(g, np.maximum(r, b) + 10), g)
    out = np.dstack([r, g2, b, alpha * 255]).clip(0, 255).astype(np.uint8)
    im = Image.fromarray(out, 'RGBA')
    al = im.getchannel('A').filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.7))
    im.putalpha(al)
    return im

sheet = Image.open(SRC)
cw, ch = sheet.width / 4, sheet.height / 3
for i, name in enumerate(NAMES):
    c, r = i % 4, i // 4
    cell = sheet.crop((round(c * cw) + 10, round(r * ch) + 10, round((c + 1) * cw) - 10, round((r + 1) * ch) - 10))
    im = key(cell)
    ys, xs = np.nonzero(np.asarray(im.getchannel('A')) > 24)
    im = im.crop((int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1))
    side = 140 if name.startswith('flag') else 136
    sc = side / max(im.size)
    im = im.resize((max(1, round(im.width * sc)), max(1, round(im.height * sc))), Image.LANCZOS)
    canvas = Image.new('RGBA', (160, 160), (0, 0, 0, 0))
    canvas.alpha_composite(im, ((160 - im.width) // 2, (160 - im.height) // 2))
    os.makedirs(ICONS, exist_ok=True)
    canvas.save(f'{ICONS}/{name}.webp', 'WEBP', quality=90, method=6)
    print(name, im.size)
