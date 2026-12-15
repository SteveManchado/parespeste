"""Fase E del rediseño: corta las 7 imágenes de art-src/fase-e/ (prompts en PROMPTS-fase-E.md).
Uso: python art-src/fase_e.py  (desde la raíz del repo)
Marcos y texturas → public/art/partida/{,night/}; lavadoras y tendederos igual; iconos → public/art/icons."""
from PIL import Image, ImageFilter
import numpy as np, os, json
from scipy import ndimage

SRC = 'art-src/fase-e'
OUT = 'apps/web/public/art/partida'
ICONS = 'apps/web/public/art/icons'

def key(img):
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

def solid(im, thr=24):
    return np.asarray(im.getchannel('A')) > thr

def bbox(mask):
    ys, xs = np.nonzero(mask)
    return int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1

def biggest(im, thr=24):
    a = np.asarray(im).copy()
    lab, n = ndimage.label(a[..., 3] > thr)
    if n > 1:
        sizes = ndimage.sum(np.ones_like(lab), lab, range(1, n + 1))
        keep = ndimage.binary_dilation(lab == (1 + int(np.argmax(sizes))), iterations=3)
        a[..., 3] = np.where(keep, a[..., 3], 0)
    return Image.fromarray(a, 'RGBA')

def save(im, path, q=88):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    im.save(path, 'WEBP', quality=q, method=6)
    print(path, im.size)

info = {}

# ---------- marcos (3x3) ----------
FRAMES = ['barra', 'dock', 'plate', 'plate-turn', 'plate-off', 'panel', 'cesto', 'tela', 'forro']
FRAME_W = 480
for suffix, sub in (('', ''), ('-noche', 'night/')):
    sheet = Image.open(f'{SRC}/marcos{suffix}.jpg')
    W, H = sheet.size
    for i, name in enumerate(FRAMES):
        c, r = i % 3, i // 3
        cell = sheet.crop((round(c * W / 3), round(r * H / 3), round((c + 1) * W / 3), round((r + 1) * H / 3)))
        im = key(cell)
        if name in ('tela', 'forro'):
            # textura: el cuadro entero, sin el borde
            x0, y0, x1, y1 = bbox(solid(im, 200))
            im = im.crop((x0 + 6, y0 + 6, x1 - 6, y1 - 6)).convert('RGB').resize((256, 256), Image.LANCZOS)
            save(im, f'{OUT}/{sub}{name}.webp', 90)
            continue
        thr = 235 if name == 'plate-turn' else 120   # el brillo dorado pega chispas al marco
        im = biggest(im, thr)          # fuera brillos y chispas sueltas
        im = im.crop(bbox(solid(im, thr)))
        im = im.resize((FRAME_W, round(im.height * FRAME_W / im.width)), Image.LANCZOS)
        save(im, f'{OUT}/{sub}{name}.webp')
        info[f'{sub}{name}'] = im.size

# ---------- lavadoras: las tres en el mismo lienzo ----------
# la caja de cada una es la del cuerpo (sin la puerta abierta) más el mismo margen a los dos
# lados, así la lavadora queda en el mismo sitio y del mismo tamaño en los tres estados
for suffix, sub in (('', ''), ('-noche', 'night/')):
    im = key(Image.open(f'{SRC}/lavadoras{suffix}.jpg'))
    m = solid(im, 120)
    W = im.width
    cols = m.any(axis=0)
    # tramos de columnas con dibujo
    runs, start = [], None
    for x in range(W):
        if cols[x] and start is None: start = x
        if not cols[x] and start is not None: runs.append((start, x)); start = None
    if start is not None: runs.append((start, W))
    runs = [r for r in runs if r[1] - r[0] > 200]
    assert len(runs) == 3, runs
    y0, y1 = bbox(m)[1], bbox(m)[3]
    # ancho del cuerpo: el de la primera (cerrada)
    bw = runs[0][1] - runs[0][0]
    pad = 140
    for (a, b), name in zip(runs, ('washer', 'washer-spin', 'washer-open')):
        right = b if name != 'washer-spin' else b - (b - a - bw) // 2
        left = right - bw
        # solo esta lavadora: lo que cae fuera de su tramo (la puerta de la vecina) se borra
        own = im.copy()
        al = np.asarray(own.getchannel('A')).copy()
        al[:, :max(0, a - 4)] = 0
        al[:, b + 4:] = 0
        own.putalpha(Image.fromarray(al))
        box = own.crop((left - pad, y0 - 12, right + pad, y1 + 12))
        box = box.resize((round(box.width * 480 / box.height), 480), Image.LANCZOS)
        save(box, f'{OUT}/{sub}{name}.webp')
        info['washer'] = box.size

# ---------- tendederos ----------
for suffix, sub in (('', ''), ('-noche', 'night/')):
    im = key(Image.open(f'{SRC}/tendederos{suffix}.jpg'))
    m = solid(im, 120)
    rows = m.any(axis=1)
    H = im.height
    bands, start = [], None
    for y in range(H):
        if rows[y] and start is None: start = y
        if not rows[y] and start is not None: bands.append((start, y)); start = None
    bands = [b for b in bands if b[1] - b[0] > 100]
    assert len(bands) == 2, bands
    for (t, b), name, pegs in zip(bands, ('tendedero', 'tendedero-corto'), (8, 5)):
        x0, _, x1, _ = bbox(m[t:b])
        crop = im.crop((x0, t, x1, b))
        width = 1600 if pegs == 8 else 1200
        crop = crop.resize((width, round(crop.height * width / crop.width)), Image.LANCZOS)
        save(crop, f'{OUT}/{sub}{name}.webp')
        if suffix:
            continue
        # pinzas: manchas en la franja justo encima de la cuerda, quitando los postes de los extremos
        cm = solid(crop, 120)
        Wc, Hc = crop.size
        lab, n = ndimage.label(cm)
        objs = ndimage.find_objects(lab)
        pins = []
        for sl in objs:
            ys, xs = sl
            h, w = ys.stop - ys.start, xs.stop - xs.start
            if 0.25 * Hc < h < 0.7 * Hc and w < 0.06 * Wc:
                pins.append((xs.start + xs.stop) / 2 / Wc)
        info[name] = {'size': crop.size, 'pins': sorted(round(p, 4) for p in pins)}

# ---------- iconos (5x5, con líneas de cuadrícula: se recorta un margen) ----------
NAMES = ('fly popcorn victim party bubbles hide react wave heart arrow-left arrow-right chevron-down back more '
         'lay-fila lay-abanico lay-escalera lay-circulo lay-monton lay-desorden lay-libre').split()
sheet = Image.open(f'{SRC}/iconos-nuevos.jpg')
cw = sheet.width / 5
for i, name in enumerate(NAMES):
    c, r = i % 5, i // 5
    cell = sheet.crop((round(c * cw) + 14, round(r * cw) + 14, round((c + 1) * cw) - 14, round((r + 1) * cw) - 14))
    im = key(cell)
    im = im.crop(bbox(solid(im, 24)))
    side = 136
    sc = side / max(im.size)
    im = im.resize((max(1, round(im.width * sc)), max(1, round(im.height * sc))), Image.LANCZOS)
    canvas = Image.new('RGBA', (160, 160), (0, 0, 0, 0))
    canvas.alpha_composite(im, ((160 - im.width) // 2, (160 - im.height) // 2))
    save(canvas, f'{ICONS}/{name}.webp', 90)

json.dump(info, open('art-src/fase-e/medidas.json', 'w'), indent=1)
