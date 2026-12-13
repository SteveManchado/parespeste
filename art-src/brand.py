"""Kit de marca y set «Slime dorado»: quita el fondo magenta y genera todos los tamaños.
Uso: python art-src/brand.py  (desde la raíz del repo). Prompts en art-src/PROMPTS-logo.md.

Entra:  art-src/brand/logo-*.jpg, art-src/slime-dorado.jpg, art-src/mesa-slime.jpg
Sale:   iconos y OG en apps/web/app, logos en apps/web/public/brand, arte de tienda en apps/web/public/art
        y el kit para redes, correo y Paddle en brand/ (no se sirve en la web)."""
from PIL import Image, ImageDraw, ImageFilter, ImageOps
import numpy as np, os
from scipy import ndimage

SRC = 'art-src/brand'
WEB = 'apps/web'
PUB = f'{WEB}/public'
KIT = 'brand'
CREAM = (255, 246, 234)


def src(name):
    return Image.open(f'{SRC}/{name}.jpg').convert('RGB')


def key(img):
    """Fondo magenta (#FF00FF) -> transparente, sin halo rosado en los bordes."""
    a = np.asarray(img.convert('RGB')).astype(np.float32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    spill = np.minimum(r, b) - g  # cuánto «más magenta» que verde
    alpha = np.clip(1 - (spill - 45) / 100, 0, 1)  # >145: fondo; <45: dibujo
    edge = alpha < 0.98
    cap = g + 12
    r2 = np.where(edge & (spill > 0), np.minimum(r, cap), r)
    b2 = np.where(edge & (spill > 0), np.minimum(b, cap), b)
    out = np.dstack([r2, g, b2, alpha * 255]).clip(0, 255).astype(np.uint8)
    im = Image.fromarray(out, 'RGBA')
    al = im.getchannel('A').filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.7))
    im.putalpha(al)
    return im


def trim(im, pad=0):
    bbox = im.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox()
    im = im.crop(bbox)
    if pad:
        im = ImageOps.expand(im, pad, fill=(0, 0, 0, 0))
    return im


def fit_h(im, h):
    return im.resize((max(1, round(im.width * h / im.height)), h), Image.LANCZOS)


def fit_box(im, w, h):
    s = min(w / im.width, h / im.height)
    return im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)


def on(bg_size, color, im, box_frac=1.0):
    """Pega `im` centrado sobre un fondo liso, ocupando como mucho `box_frac` del lienzo."""
    W, H = bg_size
    bg = Image.new('RGBA', (W, H), color + (255,))
    im = fit_box(im, round(W * box_frac), round(H * box_frac))
    bg.alpha_composite(im, ((W - im.width) // 2, (H - im.height) // 2))
    return bg


def cover(im, w, h):
    """Escala y recorta al centro hasta llenar w×h."""
    s = max(w / im.width, h / im.height)
    im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    x, y = (im.width - w) // 2, (im.height - h) // 2
    return im.crop((x, y, x + w, y + h))


def cells(img, cols, rows):
    W, H = img.size
    cw, ch = W / cols, H / rows
    for i in range(cols * rows):
        c, r = i % cols, i // cols
        yield img.crop((round(c * cw), round(r * ch), round((c + 1) * cw), round((r + 1) * ch)))


def save(im, path, **kw):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    if path.endswith('.webp'):
        im.save(path, 'WEBP', quality=88, method=6, **kw)
    elif path.endswith('.jpg'):
        im.convert('RGB').save(path, 'JPEG', quality=88, optimize=True, progressive=True)
    else:
        im.save(path, optimize=True, **kw)
    print(path, im.size)


def dots(size, step, r, color=(183, 166, 245), alpha=110):
    """Fondo crema con lunares lila, como el del icono de la app."""
    im = Image.new('RGBA', (size, size), CREAM + (255,))
    layer = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    off = step / 2
    y = off
    while y < size + step:
        x = off
        while x < size + step:
            d.ellipse((x - r, y - r, x + r, y + r), fill=color + (alpha,))
            x += step
        y += step
    im.alpha_composite(layer)
    return im


# ---------------- logo ----------------
symbol = trim(key(src('logo-simbolo')))
horizontal = trim(key(src('logo-horizontal')))
horizontal_night = trim(key(src('logo-horizontal-noche')))
stacked = trim(key(src('logo-apilado')))
fav = trim(key(src('logo-favicon')))



def compact(im, h=160, text_frac=0.58):
    """Logo para la cabecera: calcetín más chico y nombre más grande (se lee mejor a 40 px de alto)."""
    a = np.asarray(im.getchannel('A')) > 24
    cols = a.any(axis=0)
    # el hueco vacío más ancho separa el calcetín del nombre
    best, start = (0, 0), None
    for x, on in enumerate(list(cols) + [True]):
        if not on and start is None:
            start = x
        elif on and start is not None:
            if x - start > best[1] - best[0]:
                best = (start, x)
            start = None
    mark, word = trim(im.crop((0, 0, best[0], im.height))), trim(im.crop((best[1], 0, im.width, im.height)))
    mark, word = fit_h(mark, h), fit_h(word, round(h * text_frac))
    gap = round(h * 0.06)
    out = Image.new('RGBA', (mark.width + gap + word.width, h), (0, 0, 0, 0))
    out.alpha_composite(mark, (0, 0))
    out.alpha_composite(word, (mark.width + gap, (h - word.height) // 2 + round(h * 0.04)))
    return out


save(compact(horizontal), f'{PUB}/brand/logo.webp')
save(compact(horizontal_night), f'{PUB}/brand/logo-night.webp')
save(fit_h(stacked, 480), f'{PUB}/brand/logo-stacked.webp')
save(fit_h(symbol, 256), f'{PUB}/brand/symbol.webp')

# favicon (versión simplificada, se lee a 16 px) e icono PNG para navegadores modernos
fav_sq = Image.new('RGBA', (256, 256), (0, 0, 0, 0))
f = fit_box(fav, 246, 246)
fav_sq.alpha_composite(f, ((256 - f.width) // 2, (256 - f.height) // 2))
fav_sq.save(f'{WEB}/app/favicon.ico', sizes=[(16, 16), (32, 32), (48, 48)])
print(f'{WEB}/app/favicon.ico')
sym_sq = Image.new('RGBA', (192, 192), (0, 0, 0, 0))
s = fit_box(symbol, 184, 184)
sym_sq.alpha_composite(s, ((192 - s.width) // 2, (192 - s.height) // 2))
save(sym_sq, f'{WEB}/app/icon.png')

# icono de app (fondo crema con lunares, a sangre: el sistema redondea las esquinas)
app_icon = src('logo-icono-app')
save(app_icon.resize((180, 180), Image.LANCZOS), f'{WEB}/app/apple-icon.png')
save(app_icon.resize((192, 192), Image.LANCZOS), f'{PUB}/icon-192.png')
save(app_icon.resize((512, 512), Image.LANCZOS), f'{PUB}/icon-512.png')
# maskable: el dibujo cabe entero en el círculo seguro del 80 %
mask = dots(512, 22, 4.2)
s = fit_box(symbol, 300, 300)
mask.alpha_composite(s, ((512 - s.width) // 2, (512 - s.height) // 2 + 6))
save(mask.convert('RGB'), f'{PUB}/icon-maskable.png')

# vista previa al compartir (1200×630)
og = cover(src('logo-og'), 1200, 630)
save(og, f'{WEB}/app/opengraph-image.jpg')
save(og, f'{WEB}/app/twitter-image.jpg')
# invitación a sala: el código se escribe encima en app/sala/[code]/opengraph-image.tsx
save(cover(src('logo-og-sala'), 1200, 630), f'{WEB}/assets/og-sala.png')

# animación de carga: 8 cuadros (4×2) en una tira horizontal, todos con el mismo recorte
frames = [key(c) for c in cells(src('logo-loader'), 4, 2)]
boxes = [f.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox() for f in frames]
union = (min(b[0] for b in boxes), min(b[1] for b in boxes), max(b[2] for b in boxes), max(b[3] for b in boxes))
FH = 160
crops = [fit_h(f.crop(union), FH) for f in frames]
FW = crops[0].width
strip = Image.new('RGBA', (FW * 8, FH), (0, 0, 0, 0))
for i, c in enumerate(crops):
    strip.alpha_composite(c, (i * FW, 0))
save(strip, f'{PUB}/brand/loader.webp')
print('loader frame', FW, FH)

# ---------------- kit fuera de la web (redes, correo, Paddle) ----------------
save(src('logo-avatar').resize((1080, 1080), Image.LANCZOS), f'{KIT}/redes-avatar.png')
banner = src('logo-banner')
save(cover(banner, 1500, 500), f'{KIT}/banner-x-1500x500.png')
save(cover(banner, 960, 540), f'{KIT}/banner-discord-960x540.png')
save(banner, f'{KIT}/banner-ancho.png')


def extend(im, w, h, fade=160):
    """Lleva un banner ancho a w×h sin recortar: lo escala al ancho y rellena arriba con el color
    del cielo y abajo con el del pasto (tomados de sus bordes), fundidos con el dibujo."""
    im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    a = np.asarray(im).astype(np.float32)
    sky = tuple(int(v) for v in np.median(a[:12].reshape(-1, 3), axis=0))
    grass = tuple(int(v) for v in np.median(a[-12:].reshape(-1, 3), axis=0))
    top = (h - im.height) // 2
    out = Image.new('RGB', (w, h), sky)
    out.paste(grass, (0, top + im.height // 2, w, h))
    m = Image.new('L', im.size, 255)
    d = ImageDraw.Draw(m)
    for i in range(fade):
        v = round(255 * (i / fade) ** 0.8)
        d.line((0, i, w, i), fill=v)
        d.line((0, im.height - 1 - i, w, im.height - 1 - i), fill=v)
    out.paste(im, (0, top), m)
    return out


yt = extend(banner, 2560, 1440)
save(yt, f'{KIT}/banner-youtube-2560x1440.png')
# también en la web, para usarlo en correos y enlaces (https://…/brand/banner.jpg)
save(yt, f'{PUB}/brand/banner.jpg')
save(Image.open(f'{KIT}/correo-cabecera-600x200.png'), f'{PUB}/brand/correo-cabecera.png')
save(on((600, 200), CREAM, horizontal, 0.82).convert('RGB'), f'{KIT}/correo-cabecera-600x200.png')
save(on((1200, 400), (255, 255, 255), horizontal, 0.84).convert('RGB'), f'{KIT}/paddle-logo.png')
save(on((512, 512), (255, 255, 255), symbol, 0.86).convert('RGB'), f'{KIT}/paddle-icono-512.png')
save(trim(horizontal, 24), f'{KIT}/logo-horizontal.png')
save(trim(horizontal_night, 24), f'{KIT}/logo-horizontal-noche.png')
save(trim(stacked, 24), f'{KIT}/logo-apilado.png')
save(trim(symbol, 24), f'{KIT}/logo-simbolo.png')
save(src('logo-icono-app').resize((1024, 1024), Image.LANCZOS), f'{KIT}/icono-app-1024.png')

# una tinta: mitad izquierda ciruela sobre blanco, mitad derecha blanco sobre ciruela
mono = src('logo-una-tinta')
W, H = mono.size
left = np.asarray(mono.crop((0, 0, W // 2, H)).convert('L')).astype(np.float32)
right = np.asarray(mono.crop((W // 2, 0, W, H)).convert('L')).astype(np.float32)
a_plum = np.clip((235 - left) / (235 - 70), 0, 1) * 255
a_white = np.clip((right - 75) / (235 - 75), 0, 1) * 255
plum = Image.new('RGBA', (W // 2, H), (59, 47, 74, 0)); plum.putalpha(Image.fromarray(a_plum.astype(np.uint8)))
white = Image.new('RGBA', (W - W // 2, H), (255, 255, 255, 0)); white.putalpha(Image.fromarray(a_white.astype(np.uint8)))
save(trim(plum, 24), f'{KIT}/logo-una-tinta-ciruela.png')
save(trim(white, 24), f'{KIT}/logo-una-tinta-blanco.png')

for name, c in zip(['navidad', 'halloween', 'sanvalentin', 'verano'], cells(src('logo-temporadas'), 2, 2)):
    save(trim(key(c), 24), f'{KIT}/temporada-{name}.png')
for name, c in zip(['feliz', 'risa', 'triste', 'dormida', 'sorpresa', 'guino'], cells(src('logo-mosca-expresiones'), 3, 2)):
    save(trim(key(c), 24), f'{KIT}/mosca-{name}.png')

# ---------------- set «Slime dorado» para la tienda ----------------
ART = f'{PUB}/art'
sheet = Image.open('art-src/slime-dorado.jpg').convert('RGB')
c_frame, c_back, c_sock, c_peste, c_avatar, c_react = [key(c) for c in cells(sheet, 3, 2)]

# marco: el agujero va centrado y ocupa lo mismo que en los demás marcos (≈72 % del ancho);
# el slime de arriba sobresale, así que se ancla por abajo como la corona (ver .fr-slime en globals.css)
a = np.asarray(c_frame.getchannel('A')) > 24
lab, _ = ndimage.label(~a)
edge_labels = set(np.unique(np.r_[lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
hole = np.isin(lab, [l for l in np.unique(lab) if l > 0 and l not in edge_labels])
ys, xs = np.where(hole)
cx, cy = (xs.min() + xs.max()) / 2, (ys.min() + ys.max()) / 2
side = max(xs.max() - xs.min(), ys.max() - ys.min()) / 0.72
top = min(c_frame.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox()[1], cy - side / 2)
fr = c_frame.crop((round(cx - side / 2), round(top), round(cx + side / 2), round(cy + side / 2)))
save(fr.resize((340, round(340 * fr.height / fr.width)), Image.LANCZOS), f'{ART}/frames/slime.webp')

save(fit_h(trim(c_back), 340), f'{ART}/backs/slime.webp')
save(fit_h(trim(c_peste), 340), f'{ART}/peste/slime.webp')
save(fit_h(trim(c_avatar), 200), f'{ART}/avatars/slime.webp')
# calcetín y reacción: quedan listos aquí, todavía no se usan en el juego
save(trim(c_sock, 12), 'art-src/slime/calcetin.png')
save(trim(c_react, 12), 'art-src/slime/reaccion.png')

# mesa (mismo formato que art-src/mesas.py)
mesa = Image.open('art-src/mesa-slime.jpg').convert('RGB')
for suffix, w in (('', 1920), ('-sm', 960)):
    x = mesa.copy()
    x.thumbnail((w, w))
    save(x, f'{ART}/mesas/slime{suffix}.webp')
