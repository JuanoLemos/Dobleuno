import { useId } from 'react';

import { cn } from '../lib/cn.js';

interface SigilProps {
  size?: 'mini' | 'full';
  className?: string;
  /** Si se pasa, usa una imagen en lugar del SVG inline. */
  brandSrc?: string;
}

const LADO = { mini: 32, full: 96 } as const;

const TINTA = '#1E2B30';
const PAPEL = '#E4E2D5';
const CARMIN = '#9B2335';

/**
 * El sigilo de dobleUno: dos dados en planta, cada uno con un punto carmín (el doble
 * uno), dentro de un sello redondo con anillo graduado de mapa. Ver doc/marca/brief.md.
 *
 * Es el mismo dibujo que public/sigil.svg, del que salen los íconos de la PWA y del APK.
 * El tamaño final lo puede pisar `className` (por ejemplo `h-28 w-auto`).
 */
export function Sigil({ size = 'mini', className, brandSrc }: SigilProps) {
  const raya = `raya-${useId().replace(/:/g, '')}`;
  const lado = LADO[size];

  if (brandSrc) {
    return (
      <img
        src={brandSrc}
        alt="dobleUno"
        className={cn('sigil-mark', className)}
        width={lado}
        height={lado}
        loading="eager"
        decoding="sync"
      />
    );
  }
  return (
    <svg
      className={cn('sigil-mark', className)}
      width={lado}
      height={lado}
      viewBox="0 0 120 120"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <pattern id={raya} width="2.4" height="2.4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="2.4" stroke={TINTA} strokeWidth="0.8" />
        </pattern>
      </defs>
      <circle cx="60" cy="60" r="57" fill={PAPEL} />
      <circle cx="60" cy="60" r="53" fill="none" stroke={TINTA} strokeWidth="4" strokeDasharray="5.55 5.55" />
      <circle cx="60" cy="60" r="55" fill="none" stroke={TINTA} strokeWidth="1" />
      <circle cx="60" cy="60" r="51" fill="none" stroke={TINTA} strokeWidth="1" />
      <g transform="rotate(-12 45 52)">
        <rect x="30" y="37" width="32" height="32" rx="4" fill={`url(#${raya})`} transform="translate(4 4)" />
        <rect x="28" y="35" width="32" height="32" rx="4" fill={PAPEL} stroke={TINTA} strokeWidth="2" />
        <circle cx="44" cy="51" r="5" fill={CARMIN} />
      </g>
      <g transform="rotate(10 76 70)">
        <rect x="62" y="56" width="32" height="32" rx="4" fill={`url(#${raya})`} transform="translate(4 4)" />
        <rect x="60" y="54" width="32" height="32" rx="4" fill={PAPEL} stroke={TINTA} strokeWidth="2" />
        <circle cx="76" cy="70" r="5" fill={CARMIN} />
      </g>
    </svg>
  );
}
