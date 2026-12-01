/**
 * Studio-grade custom SVG/3D-shaded in-game visual assets replacing plain Unicode emojis
 * inside Slot Machines, Chicken Road, and Cricket Super Over.
 */

export function SlotSymbolArt({ symbol, size = 'md' }: { symbol: string; size?: 'sm' | 'md' | 'lg' }) {
  const cls = size === 'sm' ? 'w-8 h-8' : size === 'lg' ? 'w-12 h-12' : 'w-10 h-10';

  if (symbol === 'WILD' || symbol === 'GARUDA') {
    return (
      <svg viewBox="0 0 64 64" className={cls}>
        <defs>
          <radialGradient id="gCrown" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#fef08a" />
            <stop offset="55%" stopColor="#f59e0b" />
            <stop offset="100%" stopColor="#92400e" />
          </radialGradient>
        </defs>
        <path
          d="M10 46 L14 20 L25 32 L32 14 L39 32 L50 20 L54 46 Z"
          fill="url(#gCrown)"
          stroke="#fef9c3"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <rect x="10" y="46" width="44" height="7" rx="3" fill="#b45309" stroke="#fde047" strokeWidth="1.5" />
        <circle cx="32" cy="36" r="5" fill="#ef4444" stroke="#fecaca" strokeWidth="1.2" />
        <circle cx="20" cy="40" r="3" fill="#22c55e" />
        <circle cx="44" cy="40" r="3" fill="#38bdf8" />
      </svg>
    );
  }

  if (symbol === 'RUBY') {
    return (
      <svg viewBox="0 0 64 64" className={cls}>
        <defs>
          <linearGradient id="gRuby" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#fda4af" />
            <stop offset="45%" stopColor="#e11d48" />
            <stop offset="100%" stopColor="#881337" />
          </linearGradient>
        </defs>
        <polygon points="20,12 44,12 56,28 32,54 8,28" fill="url(#gRuby)" stroke="#fecdd3" strokeWidth="2" />
        <polygon points="24,18 40,18 47,28 32,46 17,28" fill="#fb7185" fillOpacity="0.45" />
        <polygon points="20,12 32,28 44,12" fill="#ffe4e6" fillOpacity="0.4" />
      </svg>
    );
  }

  if (symbol === 'SAPP') {
    return (
      <svg viewBox="0 0 64 64" className={cls}>
        <defs>
          <linearGradient id="gSapp" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#bae6fd" />
            <stop offset="50%" stopColor="#0284c7" />
            <stop offset="100%" stopColor="#1e3a8a" />
          </linearGradient>
        </defs>
        <polygon points="32,8 52,26 44,54 20,54 12,26" fill="url(#gSapp)" stroke="#e0f2fe" strokeWidth="2" />
        <polygon points="32,16 44,28 39,46 25,46 20,28" fill="#7dd3fc" fillOpacity="0.4" />
      </svg>
    );
  }

  if (symbol === 'EMER') {
    return (
      <svg viewBox="0 0 64 64" className={cls}>
        <defs>
          <linearGradient id="gEmer" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#bbf7d0" />
            <stop offset="50%" stopColor="#16a34a" />
            <stop offset="100%" stopColor="#14532d" />
          </linearGradient>
        </defs>
        <rect x="14" y="10" width="36" height="44" rx="8" fill="url(#gEmer)" stroke="#dcfce7" strokeWidth="2" />
        <rect x="21" y="17" width="22" height="30" rx="4" fill="#4ade80" fillOpacity="0.35" stroke="#bbf7d0" strokeWidth="1" />
      </svg>
    );
  }

  if (symbol === 'COIN') {
    return (
      <svg viewBox="0 0 64 64" className={cls}>
        <circle cx="32" cy="32" r="24" fill="#f59e0b" stroke="#fef08a" strokeWidth="2.5" />
        <circle cx="32" cy="32" r="17" fill="#fbbf24" stroke="#b45309" strokeWidth="1.5" />
        <text x="32" y="39" textAnchor="middle" fill="#78350f" fontSize="20" fontWeight="900">₹</text>
      </svg>
    );
  }

  if (symbol === 'JOKER') {
    return (
      <svg viewBox="0 0 64 64" className={cls}>
        <rect x="10" y="6" width="44" height="52" rx="7" fill="#fef08a" stroke="#f59e0b" strokeWidth="2.5" />
        <path d="M18 30 L24 16 L32 25 L40 16 L46 30 Z" fill="#dc2626" stroke="#78350f" strokeWidth="1.5" />
        <text x="32" y="48" textAnchor="middle" fill="#b45309" fontSize="11" fontWeight="900">WILD</text>
      </svg>
    );
  }

  if (symbol === 'SPADE' || symbol === 'HEART' || symbol === 'DIAMOND' || symbol === 'CLUB') {
    const isRed = symbol === 'HEART' || symbol === 'DIAMOND';
    const char = symbol === 'SPADE' ? '♠' : symbol === 'HEART' ? '♥' : symbol === 'DIAMOND' ? '♦' : '♣';
    return (
      <div className="w-full h-full rounded-lg bg-gradient-to-b from-white to-slate-200 border border-amber-400/60 flex items-center justify-center shadow-inner">
        <span className={`text-xl font-black ${isRed ? 'text-rose-600' : 'text-zinc-900'}`}>{char}</span>
      </div>
    );
  }

  // Stylized ornate metallic letter rank (A, K, Q, J, 10)
  const palette =
    symbol === 'A'
      ? 'from-amber-200 via-amber-400 to-orange-600 text-zinc-950'
      : symbol === 'K'
      ? 'from-rose-300 via-rose-500 to-rose-800 text-white'
      : symbol === 'Q'
      ? 'from-purple-300 via-fuchsia-500 to-purple-800 text-white'
      : 'from-sky-300 via-blue-500 to-indigo-800 text-white';

  return (
    <div className={`w-9 h-9 rounded-xl bg-gradient-to-b ${palette} border border-white/40 grid place-items-center shadow-md`}>
      <span className="font-display font-black text-lg leading-none drop-shadow">{symbol}</span>
    </div>
  );
}

export function ChickenMascotSvg({ busted }: { busted?: boolean }) {
  return (
    <svg viewBox="0 0 64 64" className="w-10 h-10 drop-shadow-md">
      {/* Red Comb */}
      <path d="M23 18 C22 10 29 9 31 15 C34 8 42 10 40 19 Z" fill="#ef4444" stroke="#991b1b" strokeWidth="1.5" />
      {/* Body */}
      <ellipse cx="32" cy="39" rx="18" ry="17" fill="#ffffff" stroke="#e2e8f0" strokeWidth="1.5" />
      {/* Wing */}
      <ellipse cx="21" cy="40" rx="6" ry="9" fill="#f1f5f9" stroke="#cbd5e1" strokeWidth="1.2" transform="rotate(-15 21 40)" />
      {/* Eyes */}
      {busted ? (
        <>
          <path d="M24 27 L30 33 M30 27 L24 33" stroke="#0f172a" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M35 27 L41 33 M41 27 L35 33" stroke="#0f172a" strokeWidth="2.4" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="27" cy="29" r="4.5" fill="#fef9c3" stroke="#0f172a" strokeWidth="1.5" />
          <circle cx="38" cy="29" r="4.5" fill="#fef9c3" stroke="#0f172a" strokeWidth="1.5" />
          <circle cx="28" cy="29" r="1.8" fill="#0f172a" />
          <circle cx="39" cy="29" r="1.8" fill="#0f172a" />
        </>
      )}
      {/* Beak */}
      <polygon points="28,34 37,34 32.5,42" fill="#f97316" stroke="#c2410c" strokeWidth="1" />
      {/* Feet */}
      <path d="M26 55 L26 60 M38 55 L38 60" stroke="#f59e0b" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

export function CricketPitchSvg({ phase, mult }: { phase: 'idle' | 'live' | 'out'; mult: number }) {
  const ballProgress = phase === 'idle' ? 0 : Math.min(1, Math.log(Math.max(1, mult)) / 2.2);
  const bx = 95 + ballProgress * 170;
  const by = 115 - Math.sin(ballProgress * Math.PI) * 72;

  return (
    <svg viewBox="0 0 320 160" className="w-full h-40 rounded-2xl">
      <defs>
        <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#07162e" />
          <stop offset="100%" stopColor="#0e3a2f" />
        </linearGradient>
        <linearGradient id="turfGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#15803d" />
          <stop offset="100%" stopColor="#064e3b" />
        </linearGradient>
      </defs>

      {/* Stadium Night Sky */}
      <rect width="320" height="100" fill="url(#skyGrad)" />
      {/* Stadium Floodlight Towers */}
      <rect x="26" y="14" width="38" height="14" rx="3" fill="#fef08a" fillOpacity="0.85" />
      <rect x="256" y="14" width="38" height="14" rx="3" fill="#fef08a" fillOpacity="0.85" />
      <polygon points="45,28 110,100 10,100" fill="#fef08a" fillOpacity="0.06" />
      <polygon points="275,28 310,100 210,100" fill="#fef08a" fillOpacity="0.06" />

      {/* Green Outfield & Pitch Strip */}
      <rect y="95" width="320" height="65" fill="url(#turfGrad)" />
      <polygon points="40,115 280,115 305,155 15,155" fill="#d6b47c" fillOpacity="0.28" stroke="#fef3c7" strokeOpacity="0.25" />

      {/* Wooden Wicket Stumps */}
      <g stroke={phase === 'out' ? '#fb7185' : '#fef3c7'} strokeWidth="2.8" strokeLinecap="round">
        <line x1="58" y1="98" x2={phase === 'out' ? '48' : '58'} y2="132" />
        <line x1="65" y1="98" x2="65" y2="132" />
        <line x1="72" y1="98" x2={phase === 'out' ? '82' : '72'} y2="132" />
      </g>
      {phase !== 'out' && (
        <line x1="57" y1="98" x2="73" y2="98" stroke="#f59e0b" strokeWidth="2.5" />
      )}

      {/* Cricket Bat */}
      <g transform={phase === 'live' ? 'rotate(-38 92 114)' : 'rotate(12 92 114)'}>
        <rect x="89" y="88" width="6" height="14" rx="2" fill="#1e293b" />
        <rect x="86" y="102" width="12" height="32" rx="3" fill="#f59e0b" stroke="#fef3c7" strokeWidth="1" />
      </g>

      {/* Ball Flight Arc */}
      {phase === 'live' && (
        <path
          d={`M 95 115 Q ${(95 + bx) / 2} ${by - 28} ${bx} ${by}`}
          fill="none"
          stroke="#fde047"
          strokeWidth="2.5"
          strokeDasharray="5 4"
        />
      )}

      {/* Leather Cricket Ball */}
      <circle
        cx={phase === 'out' ? 66 : bx}
        cy={phase === 'out' ? 116 : by}
        r="7.5"
        fill="#dc2626"
        stroke="#fca5a5"
        strokeWidth="1.5"
      />
      <path
        d={`M ${(phase === 'out' ? 66 : bx) - 4} ${(phase === 'out' ? 116 : by) - 2} Q ${phase === 'out' ? 66 : bx} ${(phase === 'out' ? 116 : by) + 3} ${(phase === 'out' ? 66 : bx) + 4} ${(phase === 'out' ? 116 : by) - 2}`}
        fill="none"
        stroke="#fef2f2"
        strokeWidth="1.2"
      />
    </svg>
  );
}
