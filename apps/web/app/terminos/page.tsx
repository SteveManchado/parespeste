import type { Metadata } from 'next';
import { Footer, TopNav } from '@/components/bits';

export const metadata: Metadata = { title: 'Términos' };

export default function Terminos() {
  return (
    <>
      <TopNav />
      <main className="shell">
        <article className="prose panel">
          <h1>Términos de uso</h1>
          <p className="muted">Revisa y adapta este texto antes de publicar.</p>
          <ul>
            <li>ParesPeste es gratuito. Los cosméticos son solo visuales y no dan ventaja en el juego.</li>
            <li>Las compras premium dan acceso a contenido digital. Por ser contenido digital entregado de inmediato, se rigen por la política de reembolsos del proveedor de pagos.</li>
            <li>No está permitido usar el chat para insultar, acosar, hacer spam o compartir contenido inapropiado. Podemos sacar a quien no respete esto.</li>
            <li>No está permitido hacer trampa, automatizar jugadas ni atacar el servicio.</li>
            <li>El servicio se ofrece «tal cual» y puede cambiar o interrumpirse.</li>
          </ul>
        </article>
      </main>
      <Footer />
    </>
  );
}
