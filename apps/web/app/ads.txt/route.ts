import { ADSENSE_PUB } from '@/lib/config';

// Google lee /ads.txt del dominio principal (v3d1.com); este repite la misma línea.
export function GET() {
  const client = (process.env.NEXT_PUBLIC_ADSENSE_CLIENT || ADSENSE_PUB).replace(/^ca-/, '');
  const body = client ? `google.com, ${client}, DIRECT, f08c47fec0942fa0\n` : '# Sin AdSense configurado todavía\n';
  return new Response(body, { headers: { 'Content-Type': 'text/plain' } });
}
