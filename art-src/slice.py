"""Corta las cuadrículas 4x4 de art-src/, quita el fondo verde y guarda WebP con transparencia.
Uso: python art-src/slice.py  (desde la raíz del repo)
Las hojas que todavía no existen se saltan. Al final escribe apps/web/lib/artManifest.ts con el arte disponible:
la tienda solo muestra los cosméticos que ya tienen dibujo."""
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
  ('art-src/avatares-1.jpg', 'apps/web/public/art/avatars', False, 200,
   'sock cat dog fox frog panda monkey raccoon bear bunny koala pig robot alien unicorn dragon'),
  ('art-src/avatares-2.jpg', 'apps/web/public/art/avatars', False, 200,
   'ninja skunk flamingo octopus owl penguin hamster turtle sloth hedgehog axolotl capybara chick whale ghost cactus'),
  ('art-src/reacciones.jpg', 'apps/web/public/art/reactions', False, 144,
   'laugh sick scream smirk sock clap sob fire vomit skull crown soap skunk melt fly love'),
  # extras: un nombre con carpeta (peste/zombi) va a su propia subcarpeta
  ('art-src/extras.jpg', 'apps/web/public/art', False, 340,
   'peste/clasica peste/zombi peste/radiactiva peste/dorada backs/cesto backs/cuadros backs/lunares backs/galaxia '
   'backs/pixel backs/arcoiris backs/dorado frames/madera frames/burbujas frames/arcoiris frames/corona frames/neon'),
  # ---- tienda ampliada (prompts en art-src/PROMPTS-tienda.md) ----
  # los avatares nuevos se guardan como «@nombre»: el nombre debe tener 7 letras o menos
  ('art-src/avatares-3', 'apps/web/public/art/avatars', False, 200,
   'lion tiger cow sheep giraffe hippo otter seal crab parrot bat lemur llama mouse duck deer'),
  ('art-src/avatares-4', 'apps/web/public/art/avatars', False, 200,
   'avocado cupcake sushi taco pizza donut onigiri boba toast berry shroom egg cone cookie pickle popcorn'),
  ('art-src/avatares-5', 'apps/web/public/art/avatars', False, 200,
   'wizard witch vampire mummy pumpkin yeti mermaid phoenix kraken astro ufo moon star planet comet fairy'),
  ('art-src/avatares-6', 'apps/web/public/art/avatars', False, 200,
   'chef pirate knight cowboy sleuth dj gamer rocker clown hero painter washer soap iron pin puppet'),
  ('art-src/dorsos-1', 'apps/web/public/art/backs', False, 340,
   'vaquero punto escoces floral sandia cielo oceano bosque otono copos sakura fuego circuito cuaderno azulejo origami'),
  ('art-src/dorsos-2', 'apps/web/public/art/backs', False, 340,
   'navidad halloween corazones pascua caramelo arcade vaporwave safari marinero jabon dinos tesoro luna aurora vitral diamante'),
  ('art-src/marcos-1', 'apps/web/public/art/frames', False, 340,
   'flores baston donut nubes estrellas fuego hielo rayo pixel calcetines moscas corazones gemas cactus galaxia dragon'),
  ('art-src/pestes-1', 'apps/web/public/art/peste', False, 340,
   'pirata vampiro fantasma arcoiris hielo fuego pixel robot momia navidad calabaza galaxia chicle pantano disco cristal'),
]

# celdas sueltas que miran al revés y hay que voltear
FLIP_CELLS = {'peste/zombi', 'peste/radiactiva'}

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

def find(path):
    if os.path.splitext(path)[1]:
        return path if os.path.exists(path) else None
    for ext in ('.png', '.jpg', '.jpeg', '.webp'):
        if os.path.exists(path + ext):
            return path + ext
    return None

for path, outdir, flip, height, names in SHEETS:
    path = find(path)
    if not path:
        continue
    sheet = Image.open(path)
    W, H = sheet.size
    cw, ch = W / 4, H / 4
    for i, name in enumerate(names.split()):
        c, rw = i % 4, i // 4
        cell = sheet.crop((round(c * cw), round(rw * ch), round((c + 1) * cw), round((rw + 1) * ch)))
        im = key(cell)
        if flip or name in FLIP_CELLS:
            im = ImageOps.mirror(im)
        bbox = im.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox()
        im = im.crop(bbox)
        scale = height / im.height
        im = im.resize((max(1, round(im.width * scale)), height), Image.LANCZOS)
        out = os.path.join(outdir, name + '.webp')
        os.makedirs(os.path.dirname(out), exist_ok=True)
        im.save(out, 'WEBP', quality=86, method=6)
        print(name, im.size)

# ---- lista del arte disponible (la usa la tienda) ----
ART = 'apps/web/public/art'
def listed(folder):
    d = os.path.join(ART, folder)
    return sorted(f[:-5] for f in os.listdir(d) if f.endswith('.webp') and not f.endswith('-sm.webp')) if os.path.isdir(d) else []
lines = ['// Generado por art-src/slice.py: no editar a mano.', '// Arte disponible en public/art (la tienda esconde lo que aún no tiene dibujo).', '']
for var, folder in (('AVATARS', 'avatars'), ('BACKS', 'backs'), ('FRAMES', 'frames'), ('PESTES', 'peste')):
    names = ', '.join(repr(n) for n in listed(folder))
    lines.append(f'export const {var} = new Set<string>([{names}]);')
open('apps/web/lib/artManifest.ts', 'w', encoding='utf8', newline='\n').write('\n'.join(lines) + '\n')
print('manifest ok')
