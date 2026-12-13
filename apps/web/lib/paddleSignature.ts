import { createHmac, timingSafeEqual } from 'node:crypto';

// Solo servidor: comprueba que un aviso de pago viene de verdad de Paddle.

/** Cabecera «Paddle-Signature: ts=…;h1=…»: HMAC-SHA256 de «ts:cuerpo» con el secreto. */
export function verifyPaddle(raw: string, header: string | null, secret: string, now = Date.now()): boolean {
  if (!header) return false;
  const parts = header.split(';').map((p) => p.trim());
  const ts = parts.find((p) => p.startsWith('ts='))?.slice(3);
  const sigs = parts.filter((p) => p.startsWith('h1=')).map((p) => p.slice(3));
  if (!ts || !/^\d+$/.test(ts) || !sigs.length) return false;
  if (Math.abs(now / 1000 - Number(ts)) > 300) return false; // avisos viejos (repetidos) no valen
  const expected = Buffer.from(createHmac('sha256', secret).update(`${ts}:${raw}`).digest('hex'));
  return sigs.some((s) => {
    const got = Buffer.from(s);
    return got.length === expected.length && timingSafeEqual(got, expected);
  });
}
