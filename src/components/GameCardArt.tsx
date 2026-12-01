import type { GameCatalogItem } from '../lib/gameCatalog';
import wingoPoster from '../assets/images/art_wingo_lottery_1796157647713.jpg';
import chickenPoster from '../assets/images/art_chicken_road_1796157648858.jpg';
import vortexPoster from '../assets/images/art_vortex_spiral_1796157649778.jpg';
import fortuneGemsPoster from '../assets/images/art_fortune_gems_1796157649844.jpg';
import goRushPoster from '../assets/images/art_gorush_rocket_1796157651868.jpg';

interface Props {
  game: GameCatalogItem;
  customLogoUrl?: string;
  compact?: boolean;
}

const POSTER_MAP: Record<string, { src: string; tint?: string; overlayBadge?: string }> = {
  wingo30: { src: wingoPoster, overlayBadge: '30S' },
  wingo1: { src: wingoPoster, tint: 'hue-rotate-[28deg] saturate-110', overlayBadge: '1M' },
  wingo3: { src: wingoPoster, tint: 'hue-rotate-[125deg] saturate-115', overlayBadge: '3M' },
  wingo5: { src: wingoPoster, tint: 'hue-rotate-[215deg] saturate-115', overlayBadge: '5M' },
  vortex: { src: vortexPoster },
  chickenroad2: { src: chickenPoster },
  chickenroad: { src: chickenPoster, tint: 'hue-rotate-[215deg] saturate-125' },
  fortunegems: { src: fortuneGemsPoster, tint: 'hue-rotate-[25deg]' },
  fortunegems2: { src: fortuneGemsPoster },
  fortunegems3: { src: fortuneGemsPoster, tint: 'hue-rotate-[-75deg] saturate-110' },
  fortunegaruda: { src: fortuneGemsPoster, tint: 'hue-rotate-[-25deg] brightness-110', overlayBadge: '500X' },
  gorush: { src: goRushPoster },
};

/**
 * Renders real generated 3D poster art (and studio-grade 3D-shaded SVG art for remaining tiles).
 * Admin-uploaded logos in `gameLogos` always override defaults when configured.
 */
export default function GameCardArt({ game, customLogoUrl, compact = false }: Props) {
  if (customLogoUrl) {
    return (
      <div className="relative w-full h-full overflow-hidden">
        <img src={customLogoUrl} alt={game.title} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/45 to-transparent px-1.5 py-1.5">
          <p className="text-[10px] font-extrabold text-white text-center leading-tight truncate uppercase tracking-wide">
            {game.shortTitle}
          </p>
        </div>
      </div>
    );
  }

  const poster = POSTER_MAP[game.id];
  if (poster) {
    return (
      <div className="relative w-full h-full overflow-hidden bg-[#140d09]">
        <img
          src={poster.src}
          alt={game.title}
          referrerPolicy="no-referrer"
          className={`w-full h-full object-cover transition-transform duration-300 group-hover:scale-105 ${poster.tint ?? ''}`}
        />

        {/* Top badges */}
        <div className="absolute inset-x-0 top-0 z-10 flex items-center justify-between px-1.5 pt-1.5">
          {game.badge ? (
            <span className={`px-1.5 py-0.5 rounded text-[8px] font-black uppercase tracking-wider shadow-md ${
              game.badge === 'TOP'
                ? 'bg-orange-500 text-white'
                : game.badge === 'HOT'
                ? 'bg-rose-500 text-white'
                : game.badge === '500X'
                ? 'bg-amber-400 text-zinc-950'
                : 'bg-emerald-500 text-zinc-950'
            }`}>
              {game.badge}
            </span>
          ) : (
            <span />
          )}
          <span className="px-1 py-0.5 rounded bg-black/55 backdrop-blur-xs text-[8px] font-black tracking-wider text-amber-300">
            {poster.overlayBadge ?? game.provider}
          </span>
        </div>

        {/* Bottom title bar */}
        <div className="absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-black/95 via-black/65 to-transparent px-1.5 pb-1.5 pt-4">
          <p className={`font-display font-black text-white text-center leading-tight truncate drop-shadow ${
            compact ? 'text-[9px]' : 'text-[10px]'
          }`}>
            {game.shortTitle}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className={`relative w-full h-full overflow-hidden flex flex-col justify-between ${getCardBg(game.id)}`}>
      {/* Ambient radial light */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_35%,rgba(255,255,255,0.22),transparent_70%)] pointer-events-none" />

      <div className="relative z-10 flex items-center justify-between px-1.5 pt-1.5">
        {game.badge ? (
          <span className="px-1.5 py-0.5 rounded bg-rose-500 text-white text-[8px] font-black uppercase tracking-wider shadow">
            {game.badge}
          </span>
        ) : (
          <span />
        )}
        <span className="px-1 py-0.5 rounded bg-black/45 text-[8px] font-black tracking-wider text-amber-200">
          {game.provider}
        </span>
      </div>

      <div className="relative z-10 flex-1 flex items-center justify-center px-1.5">
        {render3DStyledSvg(game.id, compact)}
      </div>

      <div className="relative z-10 bg-gradient-to-t from-black/95 via-black/60 to-transparent px-1.5 pb-1.5 pt-3">
        <p className={`font-display font-black text-white text-center leading-tight truncate drop-shadow ${
          compact ? 'text-[9px]' : 'text-[10px]'
        }`}>
          {game.shortTitle}
        </p>
      </div>
    </div>
  );
}

function getCardBg(id: string): string {
  switch (id) {
    case 'aviator':
      return 'bg-gradient-to-b from-zinc-800 via-zinc-950 to-black';
    case 'moneycoming':
      return 'bg-gradient-to-b from-amber-600 via-red-800 to-rose-950';
    case 'minesjili':
      return 'bg-gradient-to-b from-blue-500 via-indigo-800 to-slate-950';
    case 'mines':
      return 'bg-gradient-to-b from-rose-800 via-zinc-900 to-black';
    case 'superace':
      return 'bg-gradient-to-b from-lime-500 via-emerald-800 to-green-950';
    case 'cricket':
      return 'bg-gradient-to-b from-sky-800 via-emerald-800 to-green-950';
    case 'motoracing':
      return 'bg-gradient-to-b from-orange-400 via-amber-700 to-stone-950';
    case 'k3':
      return 'bg-gradient-to-b from-amber-300 via-orange-600 to-red-900';
    case 'fived':
      return 'bg-gradient-to-b from-violet-500 via-purple-800 to-indigo-950';
    case 'crash':
      return 'bg-gradient-to-b from-violet-700 via-indigo-950 to-black';
    case 'sunvsmoon':
      return 'bg-gradient-to-b from-amber-500 via-orange-800 to-slate-950';
    case 'trading':
      return 'bg-gradient-to-b from-emerald-600 via-teal-900 to-slate-950';
    default:
      return 'bg-gradient-to-b from-amber-600 to-stone-950';
  }
}

function render3DStyledSvg(id: string, compact: boolean) {
  const sizeClass = compact ? 'w-12 h-12 drop-shadow-lg' : 'w-16 h-16 drop-shadow-xl';

  if (id === 'aviator') {
    return (
      <svg viewBox="0 0 80 80" className={sizeClass}>
        <defs>
          <linearGradient id="avJet" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#fb7185" />
            <stop offset="100%" stopColor="#be123c" />
          </linearGradient>
        </defs>
        <path d="M10 56 Q36 48 68 18" fill="none" stroke="#e11d48" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M22 44 L65 20 L48 50 L40 42 Z" fill="url(#avJet)" stroke="#fecdd3" strokeWidth="1.2" />
        <path d="M35 42 L26 55 L41 47 Z" fill="#9f1239" />
        <circle cx="52" cy="27" r="3" fill="#fff" fillOpacity="0.85" />
      </svg>
    );
  }

  if (id === 'moneycoming') {
    return (
      <svg viewBox="0 0 80 80" className={sizeClass}>
        <defs>
          <linearGradient id="cashG" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#4ade80" />
            <stop offset="100%" stopColor="#15803d" />
          </linearGradient>
        </defs>
        <rect x="14" y="24" width="48" height="30" rx="5" fill="#166534" stroke="#86efac" strokeWidth="1.5" transform="rotate(-10 40 40)" />
        <rect x="18" y="24" width="48" height="30" rx="5" fill="url(#cashG)" stroke="#dcfce7" strokeWidth="1.8" transform="rotate(6 40 40)" />
        <circle cx="42" cy="39" r="10" fill="#14532d" fillOpacity="0.45" />
        <text x="42" y="45" textAnchor="middle" fill="#fef08a" fontSize="18" fontWeight="900">$</text>
        <circle cx="20" cy="22" r="8" fill="#fbbf24" stroke="#fef08a" strokeWidth="1.5" />
        <text x="20" y="25" textAnchor="middle" fill="#78350f" fontSize="7" fontWeight="900">100</text>
      </svg>
    );
  }

  if (id === 'minesjili' || id === 'mines') {
    if (id === 'minesjili') {
      return (
        <svg viewBox="0 0 80 80" className={sizeClass}>
          <defs>
            <radialGradient id="coin3d" cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="60%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#b45309" />
            </radialGradient>
            <radialGradient id="bomb3d" cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#64748b" />
              <stop offset="100%" stopColor="#0f172a" />
            </radialGradient>
          </defs>
          <circle cx="32" cy="40" r="20" fill="url(#coin3d)" stroke="#fef9c3" strokeWidth="2" />
          <polygon points="32,26 36,35 45,36 38,42 40,51 32,46 24,51 26,42 19,36 28,35" fill="#92400e" />
          <circle cx="55" cy="48" r="14" fill="url(#bomb3d)" stroke="#94a3b8" strokeWidth="1.5" />
          <path d="M63 36 L68 27" stroke="#f97316" strokeWidth="3" strokeLinecap="round" />
          <circle cx="69" cy="26" r="3.5" fill="#fef08a" />
        </svg>
      );
    }
    return (
      <svg viewBox="0 0 80 80" className={sizeClass}>
        <defs>
          <radialGradient id="classicBomb" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#52525b" />
            <stop offset="55%" stopColor="#18181b" />
            <stop offset="100%" stopColor="#09090b" />
          </radialGradient>
        </defs>
        <circle cx="39" cy="46" r="21" fill="url(#classicBomb)" stroke="#fb7185" strokeWidth="2" />
        <ellipse cx="32" cy="37" rx="5" ry="3" fill="#ffffff44" transform="rotate(-30 32 37)" />
        <path d="M49 27 Q57 17 64 20" fill="none" stroke="#fbbf24" strokeWidth="3" strokeLinecap="round" />
        <circle cx="65" cy="20" r="4.5" fill="#fef08a" />
      </svg>
    );
  }

  if (id === 'superace') {
    return (
      <svg viewBox="0 0 80 80" className={sizeClass}>
        <rect x="20" y="21" width="38" height="47" rx="6" fill="#ffffff" stroke="#fbbf24" strokeWidth="2.5" />
        <path d="M25 21 L30 10 L40 16 L50 10 L55 21 Z" fill="#ef4444" stroke="#fde047" strokeWidth="2" />
        <text x="39" y="46" textAnchor="middle" fill="#b45309" fontSize="22" fontWeight="900">A</text>
        <text x="39" y="61" textAnchor="middle" fill="#0f172a" fontSize="14">♠</text>
      </svg>
    );
  }

  if (id === 'cricket') {
    return (
      <svg viewBox="0 0 80 80" className={sizeClass}>
        <rect x="24" y="22" width="4" height="40" rx="1.5" fill="#fef3c7" />
        <rect x="33" y="22" width="4" height="40" rx="1.5" fill="#fef3c7" />
        <rect x="42" y="22" width="4" height="40" rx="1.5" fill="#fef3c7" />
        <rect x="46" y="20" width="11" height="38" rx="3" fill="#f59e0b" stroke="#fef3c7" strokeWidth="1.5" transform="rotate(20 51 39)" />
        <circle cx="24" cy="54" r="10" fill="#dc2626" stroke="#fecaca" strokeWidth="1.5" />
      </svg>
    );
  }

  if (id === 'motoracing') {
    return (
      <svg viewBox="0 0 80 80" className={sizeClass}>
        <circle cx="23" cy="54" r="10" fill="#09090b" stroke="#f8fafc" strokeWidth="2.5" />
        <circle cx="55" cy="52" r="10" fill="#09090b" stroke="#f8fafc" strokeWidth="2.5" />
        <path d="M23 54 L36 37 L53 40 L55 52" fill="none" stroke="#fb923c" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="38" cy="26" r="7.5" fill="#fbbf24" stroke="#fff" strokeWidth="1.5" />
        <circle cx="62" cy="58" r="9.5" fill="#22c55e" stroke="#fff" strokeWidth="1.5" />
        <text x="62" y="61" textAnchor="middle" fill="#fff" fontSize="10" fontWeight="900">7</text>
      </svg>
    );
  }

  if (id === 'k3') {
    return (
      <svg viewBox="0 0 80 80" className={sizeClass}>
        <defs>
          <linearGradient id="diceA" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#fed7aa" />
            <stop offset="100%" stopColor="#ea580c" />
          </linearGradient>
        </defs>
        <rect x="16" y="16" width="32" height="32" rx="8" fill="url(#diceA)" stroke="#fff7ed" strokeWidth="2" transform="rotate(-10 32 32)" />
        <circle cx="25" cy="25" r="2.8" fill="#fff" />
        <circle cx="32" cy="32" r="2.8" fill="#fff" />
        <circle cx="39" cy="39" r="2.8" fill="#fff" />
        <rect x="38" y="38" width="25" height="25" rx="6" fill="#e11d48" stroke="#fecdd3" strokeWidth="1.8" transform="rotate(12 50 50)" />
        <circle cx="46" cy="46" r="2.3" fill="#fff" />
        <circle cx="54" cy="54" r="2.3" fill="#fff" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 80 80" className={sizeClass}>
      <circle cx="40" cy="40" r="24" fill="#ffffff22" stroke="#fde04788" strokeWidth="2" />
      <text x="40" y="46" textAnchor="middle" fill="#fff" fontSize="16" fontWeight="900">
        {game.shortTitle.slice(0, 3)}
      </text>
    </svg>
  );
}
