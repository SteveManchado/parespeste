// Tiras que se deslizan de lado (botones de la partida, pestañas de la tienda, selectores…):
// si hay más contenido a un lado, ese borde se desvanece (clases x-more-l / x-more-r) para que
// se note que hay más opciones. En computador, la rueda del ratón también las desliza de lado
// y aparecen flechas ‹ › en el borde que tiene más; en el celular, la tira «se asoma» una vez
// (se desliza un poco y vuelve) la primera vez que aparece con más contenido.

/** Las tiras con scroll horizontal del juego (ver globals.css). */
export const HSCROLL =
  '.seats, .layout-picker, .emote-bar, .shop-tabs, .shop-toolbar .selects, .shop-toolbar .chips, .look-pick, .fav-picker, .my-area .actions';

function mark(el: Element) {
  const e = el as HTMLElement;
  const max = e.scrollWidth - e.clientWidth;
  const can = max > 2 && getComputedStyle(e).overflowX !== 'visible';
  e.classList.toggle('x-more-l', can && e.scrollLeft > 2);
  e.classList.toggle('x-more-r', can && e.scrollLeft < max - 2);
}

// ---------- flechas (computador) ----------

type Arrows = { l: HTMLButtonElement; r: HTMLButtonElement };

function makeArrow(dir: -1 | 1, el: HTMLElement): HTMLButtonElement {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = `x-arrow ${dir < 0 ? 'l' : 'r'}`;
  b.textContent = dir < 0 ? '‹' : '›';
  b.tabIndex = -1; // con teclado ya se puede recorrer la tira con Tab
  b.setAttribute('aria-hidden', 'true');
  b.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    el.scrollBy({ left: dir * Math.max(120, el.clientWidth * 0.7), behavior: 'smooth' });
  });
  return b;
}

/** ¿Se ve este punto de la tira, o lo tapa algo (una ventana encima)? */
function visibleAt(el: HTMLElement, x: number, y: number, layer: HTMLElement): boolean {
  if (x < 0 || y < 0 || x > window.innerWidth || y > window.innerHeight) return false;
  const hit = document.elementsFromPoint(x, y).find((n) => !layer.contains(n));
  return !!hit && (hit === el || el.contains(hit));
}

function place(el: HTMLElement, a: Arrows, layer: HTMLElement) {
  const r = el.getBoundingClientRect();
  const y = r.top + r.height / 2;
  const show = (b: HTMLButtonElement, on: boolean, x: number) => {
    const ok = on && r.width > 80 && visibleAt(el, x, y, layer);
    b.style.display = ok ? '' : 'none';
    if (ok) {
      b.style.left = `${x}px`;
      b.style.top = `${y}px`;
    }
  };
  show(a.l, el.classList.contains('x-more-l'), r.left + 16);
  show(a.r, el.classList.contains('x-more-r'), r.right - 16);
}

/** Se asoma una vez: se desliza un poco y vuelve, para que se note que se mueve. */
function nudge(el: HTMLElement) {
  if (el.scrollLeft > 2 || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  el.scrollBy({ left: 56, behavior: 'smooth' });
  setTimeout(() => el.scrollLeft > 2 && el.scrollBy({ left: -el.scrollLeft, behavior: 'smooth' }), 520);
}

export function installScrollHints(): () => void {
  let raf = 0;
  const seen = new WeakSet<Element>();
  const nudged = new WeakSet<Element>();
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const layer = document.createElement('div');
  layer.className = 'x-arrows';
  document.body.appendChild(layer);
  const arrows = new Map<HTMLElement, Arrows>();

  const refresh = (el: HTMLElement) => {
    mark(el);
    const more = el.classList.contains('x-more-r');
    if (fine.matches) {
      let a = arrows.get(el);
      if (!a && (more || el.classList.contains('x-more-l'))) {
        a = { l: makeArrow(-1, el), r: makeArrow(1, el) };
        layer.append(a.l, a.r);
        arrows.set(el, a);
      }
      if (a) place(el, a, layer);
    } else if (more && !nudged.has(el) && el.getBoundingClientRect().top < window.innerHeight) {
      nudged.add(el);
      setTimeout(() => nudge(el), 600);
    }
  };
  const ro = new ResizeObserver((entries) => entries.forEach((en) => refresh(en.target as HTMLElement)));
  const scan = () => {
    raf = 0;
    // tiras que ya no están: fuera sus flechas
    for (const [el, a] of arrows) {
      if (!el.isConnected) {
        a.l.remove();
        a.r.remove();
        arrows.delete(el);
      }
    }
    document.querySelectorAll<HTMLElement>(HSCROLL).forEach((el) => {
      if (!seen.has(el)) {
        seen.add(el);
        ro.observe(el);
      }
      refresh(el);
    });
  };
  const later = () => {
    if (!raf) raf = requestAnimationFrame(scan);
  };
  const onScroll = (e: Event) => {
    const el = e.target;
    if (el instanceof HTMLElement && el.matches(HSCROLL)) refresh(el);
    else later(); // se movió la página o una caja: las flechas siguen a su tira
  };
  // rueda vertical → desliza de lado (solo si la tira no tiene scroll vertical propio)
  const onWheel = (e: WheelEvent) => {
    if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    const el = (e.target as Element | null)?.closest?.(HSCROLL) as HTMLElement | null;
    if (!el || el.scrollWidth <= el.clientWidth + 2 || el.scrollHeight > el.clientHeight + 2) return;
    const max = el.scrollWidth - el.clientWidth;
    if ((e.deltaY < 0 && el.scrollLeft <= 0) || (e.deltaY > 0 && el.scrollLeft >= max - 1)) return; // en el borde: que baje la página
    el.scrollLeft += e.deltaY;
    e.preventDefault();
  };
  const mo = new MutationObserver(later);
  mo.observe(document.body, { childList: true, subtree: true });
  document.addEventListener('scroll', onScroll, { capture: true, passive: true });
  document.addEventListener('wheel', onWheel, { passive: false });
  window.addEventListener('resize', later);
  scan();
  return () => {
    cancelAnimationFrame(raf);
    layer.remove();
    mo.disconnect();
    ro.disconnect();
    document.removeEventListener('scroll', onScroll, { capture: true });
    document.removeEventListener('wheel', onWheel);
    window.removeEventListener('resize', later);
  };
}
