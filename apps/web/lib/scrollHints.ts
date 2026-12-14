// Tiras que se deslizan de lado (botones de la partida, pestañas de la tienda, selectores…):
// si hay más contenido a un lado, ese borde se desvanece (clases x-more-l / x-more-r) para que
// se note que hay más opciones. En computador, la rueda del ratón también las desliza de lado.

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

export function installScrollHints(): () => void {
  let raf = 0;
  const seen = new WeakSet<Element>();
  const ro = new ResizeObserver((entries) => entries.forEach((en) => mark(en.target)));
  const scan = () => {
    raf = 0;
    document.querySelectorAll(HSCROLL).forEach((el) => {
      if (!seen.has(el)) {
        seen.add(el);
        ro.observe(el);
      }
      mark(el);
    });
  };
  const later = () => {
    if (!raf) raf = requestAnimationFrame(scan);
  };
  const onScroll = (e: Event) => {
    const el = e.target;
    if (el instanceof Element && el.matches(HSCROLL)) mark(el);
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
    mo.disconnect();
    ro.disconnect();
    document.removeEventListener('scroll', onScroll, { capture: true });
    document.removeEventListener('wheel', onWheel);
    window.removeEventListener('resize', later);
  };
}
