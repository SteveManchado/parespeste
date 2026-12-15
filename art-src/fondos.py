"""Optimiza los fondos de sala de art-src/ a WebP (grande para escritorio, pequeño para celular)
y actualiza la lista de fondos disponibles en apps/web/lib/artManifest.ts.

Entrada: art-src/fondo-<clave>-dia.(jpg|png) y art-src/fondo-<clave>-noche.(jpg|png)
Salida:  apps/web/public/art/fondos-sala/<clave>-<dia|noche>.webp (+ -sm.webp)
Uso (desde la raíz del repo): python art-src/fondos.py"""
import glob, os, re
from PIL import Image

OUT = 'apps/web/public/art/fondos-sala'
os.makedirs(OUT, exist_ok=True)
for f in sorted(glob.glob('art-src/fondo-*-dia.*') + glob.glob('art-src/fondo-*-noche.*')):
    name = os.path.splitext(os.path.basename(f))[0].replace('fondo-', '', 1)
    im = Image.open(f).convert('RGB')
    for suffix, w in (('', 1920), ('-sm', 960)):
        x = im.copy()
        x.thumbnail((w, w))
        x.save(f'{OUT}/{name}{suffix}.webp', 'WEBP', quality=80, method=6)
    print(name, im.size)

# lista de fondos con dibujo (la sala solo ofrece los que tienen versión de día)
def keys(variant):
    return sorted(m.group(1) for f in os.listdir(OUT) if (m := re.fullmatch(rf'([a-z0-9-]+)-{variant}\.webp', f)))
path = 'apps/web/lib/artManifest.ts'
src = open(path, encoding='utf8').read()
src = re.sub(r"\nexport const SCENES_(DAY|NIGHT) = .*", '', src).rstrip('\n') + '\n'
for var, variant in (('SCENES_DAY', 'dia'), ('SCENES_NIGHT', 'noche')):
    src += f"export const {var} = new Set<string>([{', '.join(repr(k) for k in keys(variant))}]);\n"
open(path, 'w', encoding='utf8', newline='\n').write(src)
print('manifest ok:', keys('dia'), keys('noche'))
