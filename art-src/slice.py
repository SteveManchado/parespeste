"""Corta las cuadrículas 4x4 de art-src/, quita el fondo verde y guarda WebP con transparencia.
Uso: python art-src/slice.py  (desde la raíz del repo)"""
from PIL import Image, ImageFilter, ImageOps
import numpy as np, os

SHEETS = [
  ('art-src/socks-1.jpg', 'apps/web/public/art/socks', False, 340,
   'peste fresita aguacate gatito pizza estrellado arcoiris abuelo futbolero navideno calabaza dino corazones cohete pinguino lunes'),
  # en la hoja 2 la punta mira a la derecha: se voltea para que coincida con la hoja 1
  ('art-src/socks-2.jpg', 'apps/web/public/art/socks', True, 340,
   'rana pina fantasma pulpo hongo taco gamer unicornio abeja sandia panda rock donut nube tortuga cactus'),
  ('art-src/ui.jpg', 'apps/web/public/art/ui', False, 320,
   'fly-happy fly-laugh fly-sad fly-sleep washer drawer basket back trophy gift fluff medal stink bubbles clothesline emblem'),
]

def key(img):
    a = np.asarray(img.convert('RGB')).astype(np.float32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    spill = g - np.maximum(r, b)              # cuánto «más verde» que el resto
    alpha = np.clip(1 - (spill - 40) / 90, 0, 1)   # >130: fondo; <40: objeto
    # quitar el halo verde de los bordes
    g2 = np.where(spill > 0, np.minimum(g, np.maximum(r, b) + 10), g)
    out = np.dstack([r, g2, b, alpha * 255]).clip(0, 255).astype(np.uint8)
    im = Image.fromarray(out, 'RGBA')
    # suavizar el borde del alfa un pelín
    al = im.getchannel('A').filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.7))
    im.putalpha(al)
    return im

for path, outdir, flip, height, names in SHEETS:
    sheet = Image.open(path)
    W, H = sheet.size
    cw, ch = W / 4, H / 4
    for i, name in enumerate(names.split()):
        c, rw = i % 4, i // 4
        cell = sheet.crop((round(c * cw), round(rw * ch), round((c + 1) * cw), round((rw + 1) * ch)))
        im = key(cell)
        if flip:
            im = ImageOps.mirror(im)
        bbox = im.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox()
        im = im.crop(bbox)
        scale = height / im.height
        im = im.resize((max(1, round(im.width * scale)), height), Image.LANCZOS)
        im.save(os.path.join(outdir, name + '.webp'), 'WEBP', quality=86, method=6)
        print(name, im.size)
