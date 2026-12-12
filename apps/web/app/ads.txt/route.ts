// Google exige /ads.txt en la raíz del dominio. Se genera a partir de NEXT_PUBLIC_ADSENSE_CLIENT.
export function GET() {
  const client = (process.env.NEXT_PUBLIC_ADSENSE_CLIENT || '').replace(/^ca-/, '');
  const body = client ? `google.com, ${client}, DIRECT, f08c47fec0942fa0\n` : '# Sin AdSense configurado todavía\n';
  return new Response(body, { headers: { 'Content-Type': 'text/plain' } });
}
