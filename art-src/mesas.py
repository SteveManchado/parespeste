"""Optimiza los fondos de mesa de art-src/ a WebP (grande para escritorio, pequeño para celular).
Uso: python art-src/mesas.py"""
import glob, os
from PIL import Image
for f in sorted(glob.glob('art-src/mesa-*.*')):
    name = os.path.splitext(os.path.basename(f))[0].replace('mesa-', '')
    im = Image.open(f).convert('RGB')
    for suffix, w in (('', 1920), ('-sm', 960)):
        x = im.copy()
        x.thumbnail((w, w))
        x.save(f'apps/web/public/art/mesas/{name}{suffix}.webp', 'WEBP', quality=80, method=6)
    print(name, im.size)
