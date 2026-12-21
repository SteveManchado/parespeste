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
  # pack de reacciones 2026 (prompts en art-src/PROMPTS-reacciones.md); «-» = celda repetida que no se usa
  ('art-src/reacciones-2', 'apps/web/public/art/reactions', False, 144,
   'eyes facepalm gasp mock eyeroll think sleep angry party cool shush grimace plead boom salute clown'),
  ('art-src/reacciones-3', 'apps/web/public/art/reactions', False, 144,
   'thumbup thumbdn pray flex wave crossed you popcorn goat salt siren target thief hurry flag confetti'),
  ('art-src/reacciones-4', 'apps/web/public/art/reactions', False, 144,
   '- hearteye anxious - - pout - - - - - relief adore hearts wink yay'),
  # ---- rediseño de interfaz (prompts en art-src/PROMPTS-interfaz.md) ----
  ('art-src/iconos-1', 'apps/web/public/art/icons', False, 160,
   'play friends shop profile settings rules tutorial day night language close check plus search link copy'),
  ('art-src/iconos-2', 'apps/web/public/art/icons', False, 160,
   'pelusa premium star sparkles gold silver bronze trophy crown gift lock unlock level tryon mirror cookie'),
  ('art-src/iconos-3', 'apps/web/public/art/icons', False, 160,
   'leave seat bot spectate chat invite bell muted sound mic narrator stream signal bug warning edit'),
  ('art-src/iconos-4', 'apps/web/public/art/icons', False, 160,
   'steal take discard dice shuffle rematch waiting timer pause hurry target fairplay rotate stink sock basket'),
  ('art-src/partida-1', 'apps/web/public/art/partida', False, 240,
   'washer washer-spin washer-open drawer counter pill-pairs pill-cards timer-ring '
   'plate plate-turn plate-off btn-primary btn-secondary btn-danger badge toast'),
  ('art-src/extras.jpg', 'apps/web/public/art', False, 340,
   'peste/clasica peste/zombi peste/radiactiva peste/dorada backs/cesto backs/cuadros backs/lunares backs/galaxia '
   'backs/pixel backs/arcoiris backs/dorado frames/madera frames/burbujas frames/arcoiris frames/corona frames/neon'),
  # ---- tienda ampliada (prompts en art-src/PROMPTS-tienda.md) ----
  # los avatares nuevos se guardan como «@nombre»: el nombre debe tener 7 letras o menos
  ('art-src/avatares-5', 'apps/web/public/art/avatars', False, 200,
   'wizard witch vampire mummy pumpkin yeti mermaid phoenix kraken astro ufo moon star planet comet fairy'),
  ('art-src/avatares-6', 'apps/web/public/art/avatars', False, 200,
   'chef pirate knight cowboy sleuth dj gamer rocker clown hero painter washer soap iron pin puppet'),
  # variante femenina de avatares-6 (mismo orden, prefijo «f»)
  ('art-src/avatares-6-2', 'apps/web/public/art/avatars', False, 200,
   'fchef fpirate fknight fcowboy fsleuth fdj fgamer frocker fclown fhero fpaint fwasher fsoap firon fpin fpuppet'),
  ('art-src/dorsos-2', 'apps/web/public/art/backs', False, 340,
   'navidad halloween corazones pascua caramelo arcade vaporwave safari marinero jabon dinos tesoro luna aurora vitral diamante'),
  ('art-src/marcos-1', 'apps/web/public/art/frames', False, 340,
   'flores baston donut nubes estrellas fuego hielo rayo pixel calcetines moscas corazones gemas cactus galaxia dragon'),
  # ---- colección de lujo (prompts en art-src/PROMPTS-lujo.md): fondo magenta ----
  ('art-src/dorsos-lujo', 'apps/web/public/art/backs', False, 340,
   'obsidiana marmol terciopelo zafiro esmeralda rubi perla prisma engranajes porcelana holografico dragon-oro corona-real constelacion fenix leyenda'),
  ('art-src/marcos-lujo', 'apps/web/public/art/frames', False, 340,
   'aro-oro diamantes perlas zafiros rubies esmeraldas sol mandala planetas copos vortice leyenda laurel corona-real fenix reloj'),
  ('art-src/pestes-1', 'apps/web/public/art/peste', False, 340,
   'pirata vampiro fantasma arcoiris hielo fuego pixel robot momia navidad calabaza galaxia chicle pantano disco cristal'),
  # ---- lanzamiento Pack Pijamada: hoja mixta (cada celda dice su carpeta) ----
  ('art-src/pijamada-1', 'apps/web/public/art', False, 340,
   'avatars/sheep avatars/teddy avatars/pillow avatars/pjcat avatars/slipper avatars/cocoa avatars/lamp avatars/sleepy '
   'backs/pijama backs/plumas backs/edredon frames/almohadas frames/luces frames/ovejas peste/pijama peste/dormida'),
  # ---- medias nuevas (prompts en art-src/PROMPTS-medias.md); todas con la punta a la izquierda ----
  # versión especial de las 31 (la celda de La Peste va vacía)
  ('art-src/socks-especial-1', 'apps/web/public/art/socks-especial', False, 340,
   '- fresita aguacate gatito pizza estrellado arcoiris abuelo futbolero navideno calabaza dino corazones cohete pinguino lunes'),
  ('art-src/socks-especial-2', 'apps/web/public/art/socks-especial', True, 340,
   'rana pina fantasma pulpo hongo taco gamer unicornio abeja sandia panda rock donut nube tortuga cactus'),
  # épicas y legendarias: hojas de 3×3
  ('art-src/socks-epic', 'apps/web/public/art/socks', True, 340,
   'dragon astronauta sirena robot ninja volcan galaxia pirata mago', 3),
  ('art-src/socks-legend', 'apps/web/public/art/socks', True, 340,
   'corona medalla fenix reloj libro mosca-dorada diamante arcoiris-cosmico perdido', 3),
  # ---- medias nuevas 2 (prompts en art-src/PROMPTS-medias-2.md) ----
  ('art-src/socks-3', 'apps/web/public/art/socks', False, 340,
   'limon cereza zanahoria helado sushi galleta perrito conejo osito zorro buho caracol mariquita margarita otono girasol'),
  ('art-src/socks-4', 'apps/web/public/art/socks', False, 340,
   'marinero musica paraguas cupcake palomitas ballena flamenco oveja capibara camaleon tiburon faro bonsai patineta lavadora tren'),
  ('art-src/socks-5', 'apps/web/public/art/socks', False, 340,
   'vampiro yeti caballero hada ovni momia vikingo genio trofeo lavadora-oro tesoro escarabajo sol-luna cometa pegaso grifo'),
  ('art-src/socks-especial-3', 'apps/web/public/art/socks-especial', False, 340,
   'limon cereza zanahoria helado sushi galleta perrito conejo osito zorro buho caracol mariquita margarita otono girasol'),
  ('art-src/socks-especial-4', 'apps/web/public/art/socks-especial', False, 340,
   'marinero musica paraguas cupcake palomitas ballena flamenco oveja capibara camaleon tiburon faro bonsai patineta lavadora tren'),
  ('art-src/socks-especial-5', 'apps/web/public/art/socks-especial', False, 340,
   'vampiro yeti caballero hada ovni momia vikingo genio trofeo lavadora-oro tesoro escarabajo sol-luna cometa pegaso grifo'),
  # especiales de las épicas y legendarias que ya existían (El calcetín perdido no cabe: se queda sin dibujo propio)
  ('art-src/socks-especial-viejas', 'apps/web/public/art/socks-especial', False, 340,
   'dragon astronauta sirena robot ninja volcan galaxia pirata mago corona medalla fenix reloj libro diamante arcoiris-cosmico'),
  # ---- modo arcade (prompts en art-src/PROMPTS-arcade.md) ----
  ('art-src/arcade-1', 'apps/web/public/art/arcade', False, 200,
   'bottle bottle-dry bottle-open bottle-empty genio centrifugado gancho remojo candado radar trueque card-bottle slot-empty slot-full seat-badge snatch'),
  ('art-src/arcade-2', 'apps/web/public/art/arcade', False, 240,
   'washer-drawer washer-frenzy washer-out washer-in smoke twin-sock pairs-fan whirl splash hook lens shield pop bolt zzz clash'),
  ('art-src/arcade-3', 'apps/web/public/art/arcade', False, 200,
   'flag-1 flag-2 flag-3 flag-4 duel pip pip-win pip-loss trophy flag-lost pass ghost badge'),
]
# los avatares van más pequeños que el resto (como en sus hojas propias)
AVATAR_HEIGHT = 200

# celdas sueltas que miran al revés y hay que voltear
# (peste/dormida además lleva la burbuja «zzz» devuelta a su lectura normal: ver el commit que la giró)
FLIP_CELLS = {'peste/dormida'}

def key(img):
    a = np.asarray(img.convert('RGB')).astype(np.float32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    # fondo magenta (#FF00FF) en vez de verde: se nota en las esquinas (las hojas de lujo lo usan)
    k = max(4, min(a.shape[0], a.shape[1]) // 40)
    corners = np.concatenate([a[:k, :k].reshape(-1, 3), a[:k, -k:].reshape(-1, 3), a[-k:, :k].reshape(-1, 3), a[-k:, -k:].reshape(-1, 3)])
    cr, cg, cb = corners.mean(axis=0)
    if cr > 170 and cb > 170 and cg < 100:
        spill = np.minimum(r, b) - g          # cuánto «más magenta» que el resto
        # más estricto que con el verde: los rosas y lilas del dibujo se quedan opacos
        alpha = np.clip(1 - (spill - 100) / 90, 0, 1)
        # junto al fondo (y en los huecos chicos, p. ej. entre diamantes) se corta más fuerte:
        # ahí un tono magenta es halo, no dibujo; los morados de dentro no se tocan
        from scipy import ndimage
        hue = np.abs(r - b) < 70                      # magenta, no violeta ni rojo
        near = ndimage.binary_dilation(spill > 100, iterations=7)
        edge = near & hue
        alpha = np.where(edge, np.minimum(alpha, np.clip(1 - (spill - 45) / 55, 0, 1)), alpha)
        thr = np.where(near, 25, 100)
        cut = np.clip(spill - thr, 0, None)
        out = np.dstack([r - cut, g, b - cut, alpha * 255]).clip(0, 255).astype(np.uint8)
    else:
        spill = g - np.maximum(r, b)              # cuánto «más verde» que el resto
        alpha = np.clip(1 - (spill - 40) / 90, 0, 1)   # >130: fondo; <40: objeto
        # quitar el halo verde de los bordes
        g2 = np.where(spill > 0, np.minimum(g, np.maximum(r, b) + 10), g)
        # en los brillos semitransparentes (halos dorados) el verde del fondo se mezcla y queda lima:
        # ahí el verde no puede pasar al rojo ni al azul, así el halo queda dorado (o celeste)
        from scipy import ndimage
        near = ndimage.binary_dilation(alpha < 0.9, iterations=14)
        lime = near & (r > 140) & (g > r) & (b < r * 0.75)
        g2 = np.where(lime, r * 0.97, g2)
        out = np.dstack([r, g2, b, alpha * 255]).clip(0, 255).astype(np.uint8)
    im = Image.fromarray(out, 'RGBA')
    # suavizar el borde del alfa un pelín
    al = im.getchannel('A').filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.7))
    im.putalpha(al)
    return im

def biggest(im):
    """Deja solo la mancha más grande (quita pedazos de la insignia vecina que se cuelan en la celda)."""
    from scipy import ndimage
    a = np.asarray(im).copy()
    lab, n = ndimage.label(a[..., 3] > 24)
    if n > 1:
        sizes = ndimage.sum(np.ones_like(lab), lab, range(1, n + 1))
        keep = ndimage.binary_dilation(lab == (1 + int(np.argmax(sizes))), iterations=2)
        a[..., 3] = np.where(keep, a[..., 3], 0)
    return Image.fromarray(a, 'RGBA')

def find(path):
    if os.path.splitext(path)[1]:
        return path if os.path.exists(path) else None
    for ext in ('.png', '.jpg', '.jpeg', '.webp'):
        if os.path.exists(path + ext):
            return path + ext
    return None

import sys
ONLY = sys.argv[1:]  # opcional: cortar solo estas hojas, p. ej. «python art-src/slice.py reacciones-2»
for path, outdir, flip, height, names, *grid in SHEETS:
    n = grid[0] if grid else 4
    if ONLY and not any(o in path for o in ONLY):
        continue
    path = find(path)
    if not path:
        continue
    sheet = Image.open(path)
    W, H = sheet.size
    cw, ch = W / n, H / n
    for i, name in enumerate(names.split()):
        if name == '-':
            continue
        c, rw = i % n, i // n
        cell = sheet.crop((round(c * cw), round(rw * ch), round((c + 1) * cw), round((rw + 1) * ch)))
        im = key(cell)
        if flip or name in FLIP_CELLS:
            im = ImageOps.mirror(im)
        if outdir.endswith('reactions'):
            im = biggest(im)
        bbox = im.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox()
        im = im.crop(bbox)
        h = AVATAR_HEIGHT if name.startswith('avatars/') else height
        scale = h / im.height
        im = im.resize((max(1, round(im.width * scale)), h), Image.LANCZOS)
        out = os.path.join(outdir, name + '.webp')
        os.makedirs(os.path.dirname(out), exist_ok=True)
        im.save(out, 'WEBP', quality=86, method=6)
        print(name, im.size)

# ---- piezas anchas sueltas (una por imagen): se recortan enteras y se guardan a este ancho ----
WIDE = [
  ('art-src/partida-mano', 'apps/web/public/art/partida/mano', 1600),
  ('art-src/partida-tendedero', 'apps/web/public/art/partida/tendedero', 1600),
  ('art-src/partida-barra', 'apps/web/public/art/partida/barra', 1600),
  ('art-src/partida-dock', 'apps/web/public/art/partida/dock', 1600),
  ('art-src/partida-panel', 'apps/web/public/art/partida/panel', 1100),
]

# ---- stickers sueltos del arcade (uno por imagen): se recortan enteros y se guardan a este alto ----
TALL = [
  ('art-src/arcade-duende', 'apps/web/public/art/arcade/duende', 200),
  ('art-src/arcade-ciclo', 'apps/web/public/art/arcade/ciclo', 200),
]
for src, out, height in TALL:
    if ONLY and not any(o in src for o in ONLY):
        continue
    src = find(src)
    if not src:
        continue
    im = key(Image.open(src))
    im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox())
    im = im.resize((max(1, round(im.width * height / im.height)), height), Image.LANCZOS)
    im.save(out + '.webp', 'WEBP', quality=86, method=6)
    print(out, im.size)
for src, out, width in WIDE:
    if ONLY and not any(o in src for o in ONLY):
        continue
    src = find(src)
    if not src:
        continue
    im = key(Image.open(src))
    im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox())
    im = im.resize((width, max(1, round(im.height * width / im.width))), Image.LANCZOS)
    os.makedirs(os.path.dirname(out), exist_ok=True)
    im.save(out + '.webp', 'WEBP', quality=88, method=6)
    print(out, im.size)

# ---- tarjetas de modo (escenas completas, sin fondo verde): solo se escalan ----
for name in ('clasico', 'arcade', 'duelo', 'equipos'):
    src = find(f'art-src/modo-{name}')
    if not src or (ONLY and not any(o in src for o in ONLY)):
        continue
    im = Image.open(src).convert('RGB')
    im = im.resize((800, round(im.height * 800 / im.width)), Image.LANCZOS)
    os.makedirs('apps/web/public/art/modos', exist_ok=True)
    im.save(f'apps/web/public/art/modos/{name}.webp', 'WEBP', quality=84, method=6)
    print('modo', name, im.size)

# ---- legendarias: el halo de luz se mezcló con el verde del fondo; se vuelve dorado ----
if not ONLY or any('legend' in o for o in ONLY):
    for name in 'corona medalla fenix reloj libro mosca-dorada diamante arcoiris-cosmico perdido'.split():
        p = f'apps/web/public/art/socks/{name}.webp'
        if not os.path.exists(p):
            continue
        a = np.asarray(Image.open(p).convert('RGBA')).astype(np.float32)
        r, g, b, al = a[..., 0], a[..., 1], a[..., 2], a[..., 3]
        lime = (g >= r - 6) & (g > b + 25) & (al < 255)
        gold = np.array([255, 226, 140], np.float32)
        k = np.clip((g - b - 25) / 40, 0, 1)[..., None] * lime[..., None]
        a[..., :3] = a[..., :3] * (1 - k) + gold * k
        Image.fromarray(a.clip(0, 255).astype(np.uint8), 'RGBA').save(p, 'WEBP', quality=86, method=6)
    print('halos dorados ok')
    # la Mosca dorada no es una media: es un estilo de La Peste (se confundía con una carta mala)
    src = 'apps/web/public/art/socks/mosca-dorada.webp'
    if os.path.exists(src):
        os.makedirs('apps/web/public/art/peste', exist_ok=True)
        os.replace(src, 'apps/web/public/art/peste/mosca-dorada.webp')
        print('mosca-dorada -> peste')

# ---- lista del arte disponible (la usa la tienda) ----
ART = 'apps/web/public/art'
def listed(folder):
    d = os.path.join(ART, folder)
    return sorted(f[:-5] for f in os.listdir(d) if f.endswith('.webp') and not f.endswith('-sm.webp')) if os.path.isdir(d) else []
lines = ['// Generado por art-src/slice.py: no editar a mano.', '// Arte disponible en public/art (la tienda esconde lo que aún no tiene dibujo).', '']
for var, folder in (('AVATARS', 'avatars'), ('BACKS', 'backs'), ('FRAMES', 'frames'), ('PESTES', 'peste')):
    names = ', '.join(repr(n) for n in listed(folder))
    lines.append(f'export const {var} = new Set<string>([{names}]);')
# los fondos de sala los lista art-src/fondos.py: se conservan
import re as _re
_old = open('apps/web/lib/artManifest.ts', encoding='utf8').read() if os.path.exists('apps/web/lib/artManifest.ts') else ''
lines += _re.findall(r'export const SCENES_(?:DAY|NIGHT) = .*', _old)
open('apps/web/lib/artManifest.ts', 'w', encoding='utf8', newline='\n').write('\n'.join(lines) + '\n')
print('manifest ok')
