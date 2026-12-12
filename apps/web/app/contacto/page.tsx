import type { Metadata } from 'next';
import { Footer, TopNav } from '@/components/bits';

export const metadata: Metadata = { title: 'Contacto' };

export default function Contacto() {
  const email = process.env.NEXT_PUBLIC_CONTACT_EMAIL;
  return (
    <>
      <TopNav />
      <main className="shell">
        <article className="prose panel">
          <h1>Contacto</h1>
          <p>¿Encontraste un error, tienes una idea para un calcetín nuevo o quieres colaborar? ¡Escríbenos!</p>
          {email ? (
            <p>
              <a className="btn" href={`mailto:${email}`}>
                ✉️ {email}
              </a>
            </p>
          ) : (
            <p className="muted">Muy pronto pondremos aquí un correo de contacto. Mientras tanto, ¡nos vemos en las salas! 🧦</p>
          )}
        </article>
      </main>
      <Footer />
    </>
  );
}
