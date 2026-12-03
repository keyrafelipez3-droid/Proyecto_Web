'use client';

import { useReducedMotion } from 'motion/react';

const CAMINO = 'M 20 446 C 150 430, 150 384, 240 362 C 320 342, 300 318, 418 318';

function Pino({ x, y, a = 1, tono = 0 }: { x: number; y: number; a?: number; tono?: number }) {
  const oscuro = ['#22391f', '#2a4426', '#1d311b'][tono];
  const luz = ['#5f7d3c', '#6b8743', '#557236'][tono];
  return (
    <g transform={`translate(${x} ${y}) scale(${a})`}>
      <rect x={-1.6} y={-6} width={3.2} height={8} fill="#3a2a1e" />
      <path d="M0 -58 L-12 -30 L-7 -31 L-16 -12 L-10 -13 L-19 4 L19 4 L10 -13 L16 -12 L7 -31 L12 -30 Z" fill={oscuro} />
      <path d="M0 -58 L12 -30 L7 -31 L16 -12 L10 -13 L19 4 L6 4 L4 -12 L8 -30 Z" fill={luz} opacity="0.55" />
    </g>
  );
}

function Camion() {
  return (
    <g transform="translate(-24 -26)">
      <ellipse cx="24" cy="27" rx="25" ry="3.5" fill="#1d1510" opacity="0.25" />
      <rect x="0" y="2" width="32" height="20" rx="2.5" fill="#c02126" />
      <rect x="0" y="2" width="32" height="5" rx="2" fill="#a81b20" />
      <path d="M32 9 h8 q4 0 6 4 l2 4 v5 h-16 z" fill="#d23a2f" />
      <path d="M35 11 h5 q2.4 0 3.6 2.4 l1.4 3 h-10 z" fill="#bcd6e3" />
      <rect x="44" y="18" width="4" height="2.5" rx="1" fill="#ffe4a3" />
      <circle cx="9" cy="23" r="4" fill="#2e1f16" />
      <circle cx="9" cy="23" r="1.6" fill="#c9c3ba" />
      <circle cx="38" cy="23" r="4" fill="#2e1f16" />
      <circle cx="38" cy="23" r="1.6" fill="#c9c3ba" />
    </g>
  );
}

export function IlustracionAndina() {
  const reducir = useReducedMotion();
  return (
    <svg className="bv-andina" viewBox="0 0 600 460" role="img" aria-label="Un camión del banco lleva alimentos por un camino entre montañas hasta el almacén">
      <defs>
        <linearGradient id="an-cielo" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fbf1dd" />
          <stop offset="0.55" stopColor="#f7deac" />
          <stop offset="1" stopColor="#efc27a" />
        </linearGradient>
        <radialGradient id="an-sol" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#fffaf0" />
          <stop offset="0.35" stopColor="#fff1cf" stopOpacity="0.95" />
          <stop offset="1" stopColor="#ffe2a0" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="an-lejos" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e4b25f" />
          <stop offset="1" stopColor="#d49c4c" />
        </linearGradient>
        <linearGradient id="an-medio" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#59744a" />
          <stop offset="1" stopColor="#3f5a37" />
        </linearGradient>
        <linearGradient id="an-valle" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8fa65a" />
          <stop offset="1" stopColor="#6d8a45" />
        </linearGradient>
        <filter id="an-grano" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch" />
          <feColorMatrix values="0 0 0 0 0.18  0 0 0 0 0.12  0 0 0 0 0.08  0 0 0 0.9 0" />
          <feComposite operator="in" in2="SourceGraphic" />
        </filter>
        <clipPath id="an-marco">
          <rect width="600" height="460" />
        </clipPath>
      </defs>

      <g clipPath="url(#an-marco)">
        <rect width="600" height="460" fill="url(#an-cielo)" />
        <g className="bv-andina-sol">
          <circle cx="455" cy="150" r="120" fill="url(#an-sol)" />
          <circle cx="455" cy="150" r="34" fill="#fffaf0" />
        </g>

        <path d="M0 238 L52 196 L88 214 L150 150 L198 196 L232 176 L288 222 L340 168 L392 214 L430 186 L470 214 L528 160 L600 210 L600 300 L0 300 Z" fill="url(#an-lejos)" opacity="0.9" />
        <path d="M150 150 L176 176 L166 182 L198 196 L170 205 Z M340 168 L362 192 L352 198 L392 214 L360 222 Z M528 160 L552 182 L540 188 L600 210 L560 216 Z" fill="#f2cd87" opacity="0.8" />

        <path d="M0 262 L70 176 L104 204 L176 112 L222 166 L252 150 L318 238 L0 300 Z" fill="url(#an-medio)" />
        <path d="M176 112 L198 142 L186 146 L222 166 L204 178 L190 158 L196 196 L170 140 Z M70 176 L86 196 L78 200 L104 204 L90 214 Z" fill="#c9a85a" opacity="0.75" />
        <path d="M286 300 L372 206 L414 236 L470 182 L530 238 L600 214 L600 320 Z" fill="#4c6a3e" />
        <path d="M470 182 L486 204 L478 208 L506 226 L488 232 Z M372 206 L388 222 L380 226 L414 236 L396 244 Z" fill="#b8a258" opacity="0.7" />

        <path d="M0 292 C 90 262, 190 286, 300 300 C 420 314, 520 288, 600 296 L600 460 L0 460 Z" fill="url(#an-valle)" />
        <path d="M0 330 C 120 304, 220 330, 330 336 C 460 344, 540 318, 600 326 L600 460 L0 460 Z" fill="#7d9a4d" opacity="0.7" />
        <path d="M0 380 C 80 360, 150 392, 240 400 L0 460 Z" fill="#5d7a3c" />
        <path d="M600 372 C 520 360, 470 392, 430 420 L600 460 Z" fill="#5d7a3c" />

        <path d={CAMINO} fill="none" stroke="#e1b552" strokeWidth="30" strokeLinecap="round" />
        <path d={CAMINO} fill="none" stroke="#3b3431" strokeWidth="24" strokeLinecap="round" />
        <path d={CAMINO} fill="none" stroke="#f4efe6" strokeWidth="1.6" strokeDasharray="9 9" strokeLinecap="round" />

        <g transform="translate(400 262)">
          <ellipse cx="62" cy="58" rx="86" ry="8" fill="#2a1d14" opacity="0.18" />
          <rect x="0" y="16" width="118" height="42" fill="#fbf3e4" />
          <path d="M-8 18 L59 -10 L126 18 Z" fill="#c02126" />
          <path d="M59 -10 L126 18 L118 18 L59 -4 Z" fill="#8f1a1d" opacity="0.6" />
          {[0, 1, 2].map((i) => (
            <g key={i} transform={`translate(${10 + i * 34} 28)`}>
              <rect width="26" height="30" fill={i === 0 ? '#3d3632' : '#7d7a76'} />
              {i !== 0 && [6, 12, 18, 24].map((y) => <rect key={y} x="0" y={y} width="26" height="1" fill="#5f5b57" />)}
              {i === 0 && (
                <g>
                  <rect x="5" y="18" width="7" height="12" fill="#e2b25c" />
                  <rect x="13" y="22" width="8" height="8" fill="#c99542" />
                </g>
              )}
            </g>
          ))}
          <rect x="0" y="16" width="118" height="5" fill="#f39900" />
          <rect x="-6" y="57" width="132" height="4" fill="#9d8f7e" />
        </g>

        <Pino x={30} y={360} a={1.5} tono={0} />
        <Pino x={58} y={372} a={1.2} tono={1} />
        <Pino x={14} y={398} a={1.8} tono={2} />
        <Pino x={384} y={312} a={0.7} tono={1} />
        <Pino x={540} y={318} a={0.8} tono={0} />
        <Pino x={562} y={330} a={1.1} tono={1} />
        <Pino x={584} y={372} a={1.6} tono={2} />
        <Pino x={238} y={296} a={0.55} tono={0} />
        <Pino x={252} y={298} a={0.45} tono={1} />
        <Pino x={530} y={308} a={0.6} tono={2} />

        <g>
          {reducir ? (
            <g transform="translate(240 362) scale(0.85)">
              <Camion />
            </g>
          ) : (
            <g>
              <animateMotion dur="11s" repeatCount="indefinite" path={CAMINO} rotate="0" calcMode="spline" keyTimes="0;1" keySplines="0.45 0 0.55 1" />
              <g>
                <animateTransform attributeName="transform" type="scale" values="1.25;0.55" dur="11s" repeatCount="indefinite" calcMode="spline" keyTimes="0;1" keySplines="0.45 0 0.55 1" />
                <Camion />
              </g>
            </g>
          )}
        </g>

        <rect width="600" height="460" fill="#fff" filter="url(#an-grano)" opacity="0.14" style={{ mixBlendMode: 'multiply' }} />
      </g>
    </svg>
  );
}
