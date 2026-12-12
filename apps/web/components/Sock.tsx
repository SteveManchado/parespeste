import { getSock, PESTE_ID, type SockDef } from '@pp/engine';
import { tr } from '@/lib/i18n';

// Calcetín dibujado en SVG a partir de su definición (color, patrón y motivo).
const SOCK_PATH =
  'M30 6 h40 a6 6 0 0 1 6 6 v62 c0 6 -2 10 -6 14 l-22 22 c-10 10 -26 10 -34 2 c-8 -8 -8 -22 2 -32 l12 -12 v-56 a6 6 0 0 1 6 -6 z';

function Pattern({ s, pid }: { s: SockDef; pid: string }) {
  const a = s.accent;
  switch (s.pattern) {
    case 'stripes':
      return (
        <pattern id={pid} width="12" height="14" patternUnits="userSpaceOnUse">
          <rect width="12" height="7" fill={a} opacity="0.9" />
        </pattern>
      );
    case 'vstripes':
      return (
        <pattern id={pid} width="12" height="12" patternUnits="userSpaceOnUse">
          <rect width="5" height="12" fill={a} opacity="0.85" />
        </pattern>
      );
    case 'dots':
      return (
        <pattern id={pid} width="13" height="13" patternUnits="userSpaceOnUse">
          <circle cx="6.5" cy="6.5" r="2.6" fill={a} />
        </pattern>
      );
    case 'zigzag':
      return (
        <pattern id={pid} width="16" height="12" patternUnits="userSpaceOnUse">
          <path d="M0 8 L4 4 L8 8 L12 4 L16 8" stroke={a} strokeWidth="2.6" fill="none" />
        </pattern>
      );
    case 'argyle':
      return (
        <pattern id={pid} width="20" height="24" patternUnits="userSpaceOnUse">
          <path d="M10 0 L20 12 L10 24 L0 12 Z" fill={a} opacity="0.7" />
        </pattern>
      );
    case 'checks':
      return (
        <pattern id={pid} width="14" height="14" patternUnits="userSpaceOnUse">
          <rect width="7" height="7" fill={a} opacity="0.8" />
          <rect x="7" y="7" width="7" height="7" fill={a} opacity="0.8" />
        </pattern>
      );
    case 'hearts':
      return (
        <pattern id={pid} width="16" height="16" patternUnits="userSpaceOnUse">
          <path d="M8 13 L3 8 a2.6 2.6 0 0 1 5 -3 a2.6 2.6 0 0 1 5 3 Z" fill={a} />
        </pattern>
      );
    case 'stars':
      return (
        <pattern id={pid} width="18" height="18" patternUnits="userSpaceOnUse">
          <path d="M9 3 L10.6 7.4 L15 7.6 L11.5 10.4 L12.8 15 L9 12.3 L5.2 15 L6.5 10.4 L3 7.6 L7.4 7.4 Z" fill={a} />
        </pattern>
      );
    case 'waves':
      return (
        <pattern id={pid} width="20" height="12" patternUnits="userSpaceOnUse">
          <path d="M0 6 Q5 1 10 6 T20 6" stroke={a} strokeWidth="2.4" fill="none" />
        </pattern>
      );
    default:
      return null;
  }
}

export function Sock({ kind, skin = 'clasica', size }: { kind: string; skin?: string; size?: number }) {
  let s = getSock(kind);
  const isPeste = kind === PESTE_ID;
  if (isPeste && skin === 'radiactiva') s = { ...s, base: '#c6f03a', accent: '#5a7d00' };
  if (isPeste && skin === 'zombi') s = { ...s, base: '#9a8bb5', accent: '#5f4f7a', motif: '🧟' };
  const pid = `p-${kind}-${skin}`;
  const cid = `c-${kind}-${skin}`;
  return (
    <svg viewBox="0 0 100 120" width={size} aria-label={tr(s.name)} role="img">
      <defs>
        <Pattern s={s} pid={pid} />
        <clipPath id={cid}>
          <path d={SOCK_PATH} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${cid})`}>
        <rect width="100" height="120" fill={s.base} />
        {s.pattern !== 'plain' && <rect width="100" height="120" fill={`url(#${pid})`} />}
        {/* puño, talón y punta */}
        <rect x="0" y="0" width="100" height="16" fill={s.accent} opacity="0.95" />
        <rect x="0" y="5" width="100" height="2" fill="#fff" opacity="0.35" />
        <circle cx="74" cy="84" r="15" fill={s.accent} opacity="0.9" />
        <circle cx="16" cy="104" r="16" fill={s.accent} opacity="0.9" />
      </g>
      <path d={SOCK_PATH} fill="none" stroke="rgba(59,47,74,0.55)" strokeWidth="3" strokeLinejoin="round" />
      <circle cx="44" cy="52" r="17" fill="rgba(255,255,255,0.85)" />
      <text x="44" y="53" fontSize="22" textAnchor="middle" dominantBaseline="central">
        {s.motif}
      </text>
      {isPeste && (
        <g stroke={skin === 'radiactiva' ? '#d4ff3a' : '#6f8a1d'} strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.85">
          <path d="M82 22 q6 -6 0 -12 q-6 -6 0 -12">
            <animateTransform attributeName="transform" type="translate" values="0 2;0 -2;0 2" dur="1.6s" repeatCount="indefinite" />
          </path>
          <path d="M92 34 q6 -6 0 -12 q-6 -6 0 -12">
            <animateTransform attributeName="transform" type="translate" values="0 -2;0 2;0 -2" dur="1.3s" repeatCount="indefinite" />
          </path>
        </g>
      )}
    </svg>
  );
}

export function sockName(kind: string) {
  return getSock(kind).name;
}
