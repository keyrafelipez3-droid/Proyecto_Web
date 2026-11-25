/**
 * Animación del login: un camión trae donaciones desde los Andes hasta la bodega,
 * se descargan las cajas (frutas, granos, leche) y salen corazones hacia las familias.
 * Ciclo de 9 s, sincronizado con los tres textos de abajo. Se detiene si el usuario
 * pidió "reducir movimiento" en su sistema.
 */
export function AnimacionBanco() {
  return (
    <div className="anim-banco" aria-hidden>
      <svg viewBox="0 0 600 400" className="anim-svg" role="presentation">
        <defs>
          <linearGradient id="nieve" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffffff" />
            <stop offset="1" stopColor="#dfeee5" />
          </linearGradient>
          <linearGradient id="bodegaG" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#f7f3ea" />
            <stop offset="1" stopColor="#e6dfcf" />
          </linearGradient>
        </defs>

        {/* Sol */}
        <g className="anim-sol">
          <circle cx="500" cy="80" r="34" fill="#f2c230" />
          {Array.from({ length: 12 }).map((_, i) => (
            <rect key={i} x="497" y="26" width="6" height="14" rx="3" fill="#f2c230" opacity="0.7" transform={`rotate(${i * 30} 500 80)`} />
          ))}
        </g>

        {/* Nubes */}
        <g className="anim-nube" fill="#ffffff" opacity="0.18">
          <ellipse cx="120" cy="70" rx="46" ry="14" />
          <ellipse cx="150" cy="60" rx="30" ry="14" />
        </g>
        <g className="anim-nube lenta" fill="#ffffff" opacity="0.12">
          <ellipse cx="330" cy="110" rx="56" ry="13" />
          <ellipse cx="360" cy="100" rx="30" ry="12" />
        </g>

        {/* Cordillera (inspirada en el Illimani) */}
        <polygon points="0,290 90,170 150,230 230,120 300,215 360,150 450,250 520,190 600,260 600,330 0,330" fill="#2b7350" />
        <polygon points="230,120 205,155 222,150 238,165 252,148 262,152" fill="url(#nieve)" />
        <polygon points="360,150 342,172 356,170 366,182 378,168" fill="url(#nieve)" />
        <polygon points="90,170 74,192 88,189 98,198 108,186" fill="url(#nieve)" />
        <polygon points="0,320 110,240 200,290 300,235 420,300 520,255 600,300 600,340 0,340" fill="#235f42" />

        {/* Bodega */}
        <g>
          <rect x="400" y="230" width="160" height="100" fill="url(#bodegaG)" />
          <polygon points="390,232 480,190 570,232" fill="#d9731a" />
          <rect x="455" y="268" width="50" height="62" rx="3" fill="#6b4a2b" />
          <rect x="459" y="272" width="42" height="58" fill="#7d5a37" className="anim-puerta" />
          <rect x="415" y="250" width="28" height="22" rx="2" fill="#9fc7b1" />
          <rect x="517" y="250" width="28" height="22" rx="2" fill="#9fc7b1" />
          <text x="480" y="223" textAnchor="middle" fontSize="15" fontWeight="800" fill="#ffffff" fontFamily="Segoe UI, sans-serif">
            BODEGA
          </text>
        </g>

        {/* Corazones que salen de la bodega hacia las familias */}
        {[0, 1, 2].map((i) => (
          <path
            key={i}
            className={`anim-corazon c${i}`}
            d="M0 6 C0 -2 10 -2 10 6 C10 -2 20 -2 20 6 C20 14 10 18 10 22 C10 18 0 14 0 6 Z"
            fill="#e8524a"
            transform={`translate(${470 + i * 18 - 18} 196)`}
          />
        ))}

        {/* Camino */}
        <rect x="0" y="330" width="600" height="70" fill="#1a4a33" />
        <line x1="0" y1="365" x2="600" y2="365" stroke="#f2c230" strokeWidth="4" strokeDasharray="26 22" className="anim-linea" />

        {/* Cajas que se descargan */}
        {[
          { c: '#e8524a', d: 'a' },
          { c: '#f2c230', d: 'b' },
          { c: '#ffffff', d: 'c' },
        ].map((b, i) => (
          <g key={i} className={`anim-caja ${b.d}`}>
            <rect x="0" y="0" width="24" height="20" rx="3" fill="#c98b4a" />
            <rect x="0" y="0" width="24" height="5" fill="#b07636" />
            <circle cx="12" cy="12" r="5" fill={b.c} />
          </g>
        ))}

        {/* Camión */}
        <g className="anim-camion">
          <rect x="0" y="262" width="104" height="58" rx="4" fill="#f7f3ea" />
          <rect x="0" y="262" width="104" height="10" fill="#d9731a" />
          <text x="52" y="300" textAnchor="middle" fontSize="13" fontWeight="800" fill="#1d5c3f" fontFamily="Segoe UI, sans-serif">
            DONACIONES
          </text>
          <path d="M104 280 h26 l18 18 v22 h-44 z" fill="#d9731a" />
          <rect x="110" y="285" width="18" height="12" rx="2" fill="#cfe6f5" />
          <g className="anim-rueda" style={{ transformOrigin: '30px 322px' }}>
            <circle cx="30" cy="322" r="13" fill="#222" />
            <circle cx="30" cy="322" r="5" fill="#bbb" />
            <rect x="29" y="310" width="2" height="24" fill="#666" />
          </g>
          <g className="anim-rueda" style={{ transformOrigin: '124px 322px' }}>
            <circle cx="124" cy="322" r="13" fill="#222" />
            <circle cx="124" cy="322" r="5" fill="#bbb" />
            <rect x="123" y="310" width="2" height="24" fill="#666" />
          </g>
        </g>
      </svg>

      <div className="anim-pasos">
        <span className="paso p1">Recibimos donaciones</span>
        <span className="paso p2">Las clasificamos en bodega</span>
        <span className="paso p3">Llegan a quienes más lo necesitan</span>
      </div>
    </div>
  );
}
