"""Calcula el color principal de cada calcetín ilustrado y lo guarda en apps/web/lib/sockTint.ts.
Uso: python art-src/tints.py  (después de slice.py)"""
import glob, os, colorsys, json
from collections import Counter
from PIL import Image

out = {}
for f in sorted(glob.glob('apps/web/public/art/socks/*.webp')):
    im = Image.open(f).convert('RGBA')
    im.thumbnail((80, 80))
    cnt = Counter()
    for r, g, b, a in im.get_flattened_data():
        if a < 220:
            continue
        h, l, s = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
        if l < 0.25 or l > 0.9 or s < 0.22:
            continue  # contorno, blancos y grises
        cnt[(round(h * 24) % 24)] += 1 + s  # agrupa por tono, premia lo saturado
    name = os.path.basename(f)[:-5]
    if not cnt:
        out[name] = '#b8b0c8'
        continue
    hue = cnt.most_common(1)[0][0]
    px = [(r, g, b) for r, g, b, a in im.get_flattened_data() if a >= 220]
    sel = [p for p in px if (lambda hls: hls[1] >= 0.25 and hls[1] <= 0.9 and hls[2] >= 0.22 and round(hls[0] * 24) % 24 == hue)(colorsys.rgb_to_hls(*(c / 255 for c in p)))]
    r, g, b = (sum(c[i] for c in sel) // len(sel) for i in range(3))
    out[name] = '#%02x%02x%02x' % (r, g, b)

# Muchos calcetines comparten tono (amarillos, rojos…). Para distinguirlos mejor, cada carta
# recibe un tono propio repartido por todo el círculo de color.
def hue_of(hexc):
    r, g, b = (int(hexc[i:i + 2], 16) / 255 for i in (1, 3, 5))
    return colorsys.rgb_to_hls(r, g, b)[0] * 360
names = sorted((n for n in out if n != 'peste'), key=lambda n: hue_of(out[n]))
N = len(names)
best = min(range(0, 360, 2), key=lambda off: sum(min(abs(hue_of(out[n]) - (off + i * 360 / N) % 360), 360 - abs(hue_of(out[n]) - (off + i * 360 / N) % 360)) for i, n in enumerate(names)))
# Paso 8 (coprimo con N): calcetines de color parecido quedan con tonos de carta muy distintos.
for i, n in enumerate(names):
    h = ((best + (i * 8 % N) * 360 / N) % 360) / 360
    l = 0.62 if i % 2 else 0.72
    r, g, b = colorsys.hls_to_rgb(h, l, 0.78)
    out[n] = '#%02x%02x%02x' % (round(r * 255), round(g * 255), round(b * 255))
out['peste'] = '#a9b27a'

with open('apps/web/lib/sockTint.ts', 'w', encoding='utf8') as fh:
    fh.write('// Generado por art-src/tints.py: color principal de cada calcetín ilustrado.\n')
    fh.write('export const SOCK_TINT: Record<string, string> = ' + json.dumps(out, indent=2) + ';\n')
print(out)
