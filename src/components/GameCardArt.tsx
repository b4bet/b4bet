import type { GameCatalogItem } from '../lib/gameCatalog';

interface Props {
  game: GameCatalogItem;
  customLogoUrl?: string;
  compact?: boolean;
}

/**
 * Custom crisp SVG/CSS poster artwork matching every game in the lineup.
 * Admin-uploaded game logos still take priority when configured.
 */
export default function GameCardArt({ game, customLogoUrl, compact = false }: Props) {
  if (customLogoUrl) {
    return (
      <div className="relative w-full h-full overflow-hidden">
        <img src={customLogoUrl} alt={game.title} className="w-full h-full object-cover" />
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/45 to-transparent px-1.5 py-1.5">
          <p className="text-[10px] font-extrabold text-white text-center leading-tight truncate uppercase tracking-wide">
            {game.shortTitle}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className={`relative w-full h-full overflow-hidden flex flex-col justify-between ${getCardBg(game.id)}`}>
      {/* Top micro corner marks */}
      <div className="relative z-10 flex items-center justify-between px-1.5 pt-1.5">
        {game.badge ? (
          <span className={`px-1.5 py-0.5 rounded text-[8px] font-black uppercase tracking-wider shadow-sm ${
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
        <span className="text-[8px] font-black tracking-wider text-amber-200/90 drop-shadow">
          {game.provider}
        </span>
      </div>

      {/* Center custom illustration */}
      <div className="relative z-10 flex-1 flex items-center justify-center px-1.5">
        {renderGameIconSvg(game.id, compact)}
      </div>

      {/* Bottom title ribbon */}
      <div className="relative z-10 bg-gradient-to-t from-black/85 via-black/55 to-transparent px-1.5 pb-1.5 pt-2.5">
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
    case 'wingo30':
      return 'bg-gradient-to-b from-rose-200 via-rose-400 to-rose-700';
    case 'wingo1':
      return 'bg-gradient-to-b from-amber-100 via-orange-300 to-orange-600';
    case 'wingo3':
      return 'bg-gradient-to-b from-emerald-100 via-emerald-400 to-emerald-700';
    case 'wingo5':
      return 'bg-gradient-to-b from-sky-100 via-blue-400 to-indigo-700';
    case 'k3':
      return 'bg-gradient-to-b from-amber-100 via-amber-400 to-orange-700';
    case 'fived':
      return 'bg-gradient-to-b from-violet-200 via-purple-500 to-indigo-900';
    case 'motoracing':
      return 'bg-gradient-to-b from-orange-100 via-amber-400 to-orange-700';
    case 'aviator':
      return 'bg-gradient-to-b from-zinc-800 via-zinc-900 to-black';
    case 'vortex':
      return 'bg-gradient-to-b from-indigo-950 via-purple-900 to-slate-950';
    case 'chickenroad2':
      return 'bg-gradient-to-b from-lime-400 via-green-600 to-emerald-900';
    case 'chickenroad':
      return 'bg-gradient-to-b from-pink-500 via-rose-600 to-fuchsia-900';
    case 'fortunegems2':
      return 'bg-gradient-to-b from-indigo-900 via-violet-950 to-slate-950';
    case 'fortunegems':
      return 'bg-gradient-to-b from-fuchsia-600 via-purple-800 to-indigo-950';
    case 'fortunegems3':
      return 'bg-gradient-to-b from-teal-700 via-emerald-900 to-slate-950';
    case 'gorush':
      return 'bg-gradient-to-b from-sky-600 via-blue-800 to-indigo-950';
    case 'moneycoming':
      return 'bg-gradient-to-b from-amber-700 via-red-800 to-orange-950';
    case 'minesjili':
      return 'bg-gradient-to-b from-blue-500 via-indigo-700 to-blue-950';
    case 'mines':
      return 'bg-gradient-to-b from-rose-900 via-zinc-900 to-black';
    case 'superace':
      return 'bg-gradient-to-b from-lime-500 via-emerald-700 to-green-950';
    case 'fortunegaruda':
      return 'bg-gradient-to-b from-amber-300 via-yellow-600 to-amber-900';
    case 'cricket':
      return 'bg-gradient-to-b from-sky-900 via-emerald-800 to-green-950';
    case 'crash':
      return 'bg-gradient-to-b from-violet-900 via-indigo-950 to-black';
    case 'sunvsmoon':
      return 'bg-gradient-to-b from-amber-500 via-orange-700 to-slate-950';
    case 'trading':
      return 'bg-gradient-to-b from-emerald-800 via-teal-950 to-slate-950';
    default:
      return 'bg-gradient-to-b from-amber-600 to-stone-900';
  }
}

function renderGameIconSvg(id: string, compact: boolean) {
  const sizeClass = compact ? 'w-12 h-12' : 'w-14 h-14';

  if (id.startsWith('wingo')) {
    const ballFill =
      id === 'wingo30' ? '#ef4444' : id === 'wingo1' ? '#f97316' : id === 'wingo3' ? '#22c55e' : '#3b82f6';
    const timer = id === 'wingo30' ? '30' : id === 'wingo1' ? '1' : id === 'wingo3' ? '3' : '5';
    return (
      <svg viewBox="0 0 80 80" className={sizeClass}>
        {/* Crown */}
        <path d="M27 20 L31 11 L40 16 L49 11 L53 20 Z" fill="#fbbf24" stroke="#f59e0b" strokeWidth="1.5" />
        {/* Main #1 Ball */}
        <circle cx="42" cy="40" r="21" fill={ballFill} stroke="#ffffff55" strokeWidth="2" />
        <ellipse cx="35" cy="30" rx="6" ry="3.5" fill="#ffffff44" transform="rotate(-25 35 30)" />
        <text x="42" y="47" textAnchor="middle" fill="#fff" fontSize="20" fontWeight="900">1</text>
        {/* Small #8 Ball */}
        <circle cx="20" cy="54" r="10" fill="#fb923c" stroke="#ffffff66" strokeWidth="1.5" />
        <text x="20" y="58" textAnchor="middle" fill="#fff" fontSize="11" fontWeight="900">8</text>
        {/* Mini Timer badge */}
        <circle cx="62" cy="57" r="9" fill="#00000088" stroke="#ffffffaa" strokeWidth="1.5" />
        <text x="62" y="60.5" textAnchor="middle" fill="#fff" fontSize="8" fontWeight="800">{timer}</text>
      </svg>
    );
  }

  if (id === 'aviator') {
    return (
      <svg viewBox="0 0 80 80" className={sizeClass}>
        <circle cx="40" cy="40" r="28" fill="none" stroke="#ef444422" strokeWidth="4" strokeDasharray="6 4" />
        <path d="M12 52 Q36 44 66 20" fill="none" stroke="#e11d48" strokeWidth="3" strokeLinecap="round" />
        <path d="M24 44 L62 24 L48 48 L42 42 Z" fill="#f43f5e" stroke="#fda4af" strokeWidth="1.2" />
        <path d="M36 41 L28 53 L40 46 Z" fill="#be123c" />
      </svg>
    );
  }

  if (id === 'vortex') {
    return (
      <svg viewBox="0 0 80 80" className={sizeClass}>
        <circle cx="40" cy="40" r="28" fill="none" stroke="#22c55e" strokeWidth="5" strokeDasharray="36 8" />
        <circle cx="40" cy="40" r="20" fill="none" stroke="#38bdf8" strokeWidth="5" strokeDasharray="28 7" />
        <circle cx="40" cy="40" r="12" fill="none" stroke="#ef4444" strokeWidth="5" strokeDasharray="20 6" />
        <circle cx="40" cy="40" r="6" fill="#fb923c" />
        <path d="M40 31 C44 35 44 41 40 44 C36 41 36 35 40 31 Z" fill="#fef08a" />
      </svg>
    );
  }

  if (id === 'chickenroad2' || id === 'chickenroad') {
    return (
      <svg viewBox="0 0 80 80" className={sizeClass}>
        {/* Chicken body */}
        <circle cx="40" cy="46" r="18" fill="#ffffff" stroke="#e2e8f0" strokeWidth="1.5" />
        {/* Comb */}
        <path d="M33 27 C33 20 39 20 40 25 C42 19 48 21 47 28 Z" fill="#ef4444" />
        {/* Eyes */}
        <circle cx="34" cy="40" r="4.5" fill="#fef08a" stroke="#1e293b" strokeWidth="1.5" />
        <circle cx="46" cy="40" r="4.5" fill="#fef08a" stroke="#1e293b" strokeWidth="1.5" />
        <circle cx="34.5" cy="40" r="1.5" fill="#0f172a" />
        <circle cx="46.5" cy="40" r="1.5" fill="#0f172a" />
        {/* Beak */}
        <polygon points="36,46 44,46 40,54" fill="#f97316" />
        {/* Coins */}
        <circle cx="17" cy="54" r="6" fill="#fbbf24" />
        <circle cx="64" cy="28" r="5" fill="#fbbf24" />
      </svg>
    );
  }

  if (id.startsWith('fortunegems') || id === 'fortunegaruda') {
    const isWheel = id === 'fortunegems2';
    const is500 = id === 'fortunegaruda';
    return (
      <svg viewBox="0 0 80 80" className={sizeClass}>
        {isWheel && (
          <circle cx="40" cy="40" r="29" fill="none" stroke="#fbbf24" strokeWidth="5" strokeDasharray="10 4" />
        )}
        {/* Golden Garuda / Lion crest */}
        <polygon points="40,14 58,28 54,54 40,64 26,54 22,28" fill="#f59e0b" stroke="#fef08a" strokeWidth="2" />
        <polygon points="40,22 50,32 46,50 34,50 30,32" fill="#fbbf24" />
        {/* Gem eyes */}
        <circle cx="34" cy="36" r="3" fill="#ef4444" />
        <circle cx="46" cy="36" r="3" fill="#ef4444" />
        {/* Center Gem */}
        <polygon points="40,42 46,48 40,54 34,48" fill={is500 ? '#38bdf8' : '#22c55e'} stroke="#fff" strokeWidth="1" />
        {is500 && (
          <text x="40" y="72" textAnchor="middle" fill="#fef08a" fontSize="13" fontWeight="900">500X</text>
        )}
      </svg>
    );
  }

  if (id === 'gorush') {
    return (
      <svg viewBox="0 0 80 80" className={sizeClass}>
        <ellipse cx="40" cy="42" rx="18" ry="26" fill="none" stroke="#38bdf844" strokeWidth="2" />
        <path d="M40 14 C50 25 52 44 46 58 L34 58 C28 44 30 25 40 14 Z" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.5" />
        <path d="M40 14 C44 19 46 25 47 28 L33 28 C34 25 36 19 40 14 Z" fill="#ef4444" />
        <circle cx="40" cy="38" r="5" fill="#38bdf8" stroke="#0284c7" strokeWidth="2" />
        <path d="M35 58 L40 70 L45 58 Z" fill="#f97316" />
      </svg>
    );
  }

  if (id === 'moneycoming') {
    return (
      <svg viewBox="0 0 80 80" className={sizeClass}>
        <rect x="16" y="24" width="46" height="30" rx="4" fill="#16a34a" stroke="#86efac" strokeWidth="1.5" transform="rotate(-8 40 40)" />
        <rect x="20" y="26" width="46" height="30" rx="4" fill="#22c55e" stroke="#bbf7d0" strokeWidth="1.5" transform="rotate(6 40 40)" />
        <text x="43" y="47" textAnchor="middle" fill="#fef08a" fontSize="22" fontWeight="900">$</text>
        <circle cx="20" cy="24" r="7" fill="#fbbf24" />
        <text x="20" y="27" textAnchor="middle" fill="#78350f" fontSize="8" fontWeight="900">100</text>
      </svg>
    );
  }

  if (id === 'minesjili' || id === 'mines') {
    if (id === 'minesjili') {
      return (
        <svg viewBox="0 0 80 80" className={sizeClass}>
          <circle cx="33" cy="40" r="19" fill="#fbbf24" stroke="#fef08a" strokeWidth="2.5" />
          <polygon points="33,27 37,35 46,36 39,42 41,51 33,47 25,51 27,42 20,36 29,35" fill="#b45309" />
          <circle cx="55" cy="47" r="13" fill="#1e293b" stroke="#64748b" strokeWidth="1.5" />
          <path d="M62 36 L67 28" stroke="#f97316" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="67" cy="27" r="3" fill="#fef08a" />
        </svg>
      );
    }
    return (
      <svg viewBox="0 0 80 80" className={sizeClass}>
        <circle cx="40" cy="46" r="20" fill="#18181b" stroke="#ef4444aa" strokeWidth="2" />
        <ellipse cx="33" cy="38" rx="5" ry="3" fill="#ffffff33" transform="rotate(-30 33 38)" />
        <path d="M48 28 Q56 18 62 20" fill="none" stroke="#f59e0b" strokeWidth="3" strokeLinecap="round" />
        <circle cx="63" cy="20" r="4" fill="#fef08a" />
      </svg>
    );
  }

  if (id === 'superace') {
    return (
      <svg viewBox="0 0 80 80" className={sizeClass}>
        <rect x="22" y="20" width="36" height="46" rx="5" fill="#ffffff" stroke="#fbbf24" strokeWidth="2.5" />
        <path d="M26 20 L31 10 L40 16 L49 10 L54 20 Z" fill="#ef4444" stroke="#fbbf24" strokeWidth="2" />
        <text x="40" y="45" textAnchor="middle" fill="#b45309" fontSize="20" fontWeight="900">A</text>
        <text x="40" y="59" textAnchor="middle" fill="#0f172a" fontSize="14">♠</text>
      </svg>
    );
  }

  if (id === 'cricket') {
    return (
      <svg viewBox="0 0 80 80" className={sizeClass}>
        <line x1="28" y1="22" x2="28" y2="62" stroke="#f8fafc" strokeWidth="3" strokeLinecap="round" />
        <line x1="36" y1="22" x2="36" y2="62" stroke="#f8fafc" strokeWidth="3" strokeLinecap="round" />
        <line x1="44" y1="22" x2="44" y2="62" stroke="#f8fafc" strokeWidth="3" strokeLinecap="round" />
        <rect x="46" y="22" width="10" height="36" rx="2" fill="#d97706" stroke="#fef3c7" strokeWidth="1" transform="rotate(20 51 40)" />
        <circle cx="24" cy="54" r="9" fill="#dc2626" stroke="#fca5a5" strokeWidth="1.5" />
      </svg>
    );
  }

  if (id === 'motoracing') {
    return (
      <svg viewBox="0 0 80 80" className={sizeClass}>
        <circle cx="23" cy="54" r="10" fill="#18181b" stroke="#f8fafc" strokeWidth="2.5" />
        <circle cx="55" cy="52" r="10" fill="#18181b" stroke="#f8fafc" strokeWidth="2.5" />
        <path d="M23 54 L36 38 L52 40 L55 52" fill="none" stroke="#f97316" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="38" cy="27" r="7" fill="#fbbf24" stroke="#fff" strokeWidth="1.5" />
        <circle cx="62" cy="58" r="9" fill="#22c55e" stroke="#fff" strokeWidth="1.5" />
        <text x="62" y="61" textAnchor="middle" fill="#fff" fontSize="10" fontWeight="900">7</text>
      </svg>
    );
  }

  if (id === 'k3') {
    return (
      <svg viewBox="0 0 80 80" className={sizeClass}>
        <rect x="18" y="18" width="32" height="32" rx="7" fill="#fb923c" stroke="#fed7aa" strokeWidth="2" transform="rotate(-10 34 34)" />
        <circle cx="27" cy="27" r="2.5" fill="#fff" />
        <circle cx="34" cy="34" r="2.5" fill="#fff" />
        <circle cx="41" cy="41" r="2.5" fill="#fff" />
        <rect x="38" y="38" width="24" height="24" rx="5" fill="#ef4444" stroke="#fecaca" strokeWidth="1.5" transform="rotate(12 50 50)" />
        <circle cx="46" cy="46" r="2" fill="#fff" />
        <circle cx="54" cy="54" r="2" fill="#fff" />
      </svg>
    );
  }

  if (id === 'fived') {
    return (
      <svg viewBox="0 0 80 80" className={sizeClass}>
        <rect x="12" y="24" width="56" height="32" rx="8" fill="#1e1b4b" stroke="#a78bfa" strokeWidth="2" />
        <text x="40" y="47" textAnchor="middle" fill="#fde047" fontSize="18" fontWeight="900">5D</text>
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 80 80" className={sizeClass}>
      <circle cx="40" cy="40" r="22" fill="#ffffff22" stroke="#ffffff66" strokeWidth="2" />
      <text x="40" y="45" textAnchor="middle" fill="#fff" fontSize="16" fontWeight="900">
        {game.shortTitle.slice(0, 3)}
      </text>
    </svg>
  );
}
