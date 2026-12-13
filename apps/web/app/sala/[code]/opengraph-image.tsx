import { ImageResponse } from 'next/og';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { normalizeCode } from '@/lib/config';

// Vista previa al compartir el enlace de una sala: la ilustración de invitación con el código escrito
// dentro de la píldora blanca (fondo generado por art-src/brand.py).
export const alt = '¡Ven a jugar ParesPeste conmigo!';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

const bg = readFile(join(process.cwd(), 'assets/og-sala.png')).then((b) => `data:image/png;base64,${b.toString('base64')}`);

export default async function Image({ params }: { params: Promise<{ code: string }> }) {
  const code = normalizeCode((await params).code);
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', position: 'relative' }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={await bg} width={1200} height={630} alt="" style={{ position: 'absolute', left: 0, top: 0 }} />
        {/* la píldora vacía del dibujo: x 166–436, y 558–610 */}
        <div
          style={{
            position: 'absolute',
            left: 166,
            top: 558,
            width: 270,
            height: 52,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 38,
            fontWeight: 700,
            letterSpacing: 8,
            color: '#3b2f4a',
          }}
        >
          {code}
        </div>
      </div>
    ),
    size,
  );
}
