import { Home, Gamepad2, Gift, User } from 'lucide-react';
import { useBus } from '../lib/hooks';
import { Topics } from '../lib/bus';
import type { MinesState } from '../lib/minesEngine';
import { minesEngine } from '../lib/minesEngine';

export type Route =
  | 'home'
  | 'crash'
  | 'mines'
  | 'minesjili'
  | 'aviator'
  | 'games'
  | 'deposit'
  | 'wallet'
  | 'profile'
  | 'referral'
  | 'admin'
  | 'sunvsmoon'
  | 'trading'
  | 'history'
  | 'withdraw'
  | 'affiliate'
  | 'landing'
  | 'ludo'
  | 'wingo'
  | 'wingo30'
  | 'wingo1'
  | 'wingo3'
  | 'wingo5'
  | 'k3'
  | 'fived'
  | 'vortex'
  | 'chickenroad'
  | 'chickenroad2'
  | 'gorush'
  | 'moneycoming'
  | 'fortunegems'
  | 'fortunegems2'
  | 'fortunegems3'
  | 'superace'
  | 'fortunegaruda'
  | 'cricket'
  | 'motoracing'
  | 'wheel';

interface Props {
  current: Route;
  onNavigate: (r: Route) => void;
}

const GAME_ROUTES: Route[] = [
  'crash',
  'mines',
  'minesjili',
  'aviator',
  'sunvsmoon',
  'trading',
  'ludo',
  'wingo',
  'wingo30',
  'wingo1',
  'wingo3',
  'wingo5',
  'k3',
  'fived',
  'vortex',
  'chickenroad',
  'chickenroad2',
  'gorush',
  'moneycoming',
  'fortunegems',
  'fortunegems2',
  'fortunegems3',
  'superace',
  'fortunegaruda',
  'cricket',
  'motoracing',
];

export default function BottomNav({ current, onNavigate }: Props) {
  const minesState = useBus<MinesState>(Topics.MinesState, minesEngine.getState());
  const minesActive = minesState.active;

  const activeTab = GAME_ROUTES.includes(current) ? 'games' : current;

  const leftItems = [
    { id: 'home' as Route, icon: Home, label: 'Home' },
    { id: 'games' as Route, icon: Gamepad2, label: 'Games' },
  ];

  const rightItems = [
    { id: 'referral' as Route, icon: Gift, label: 'Earn' },
    { id: 'profile' as Route, icon: User, label: 'Profile' },
  ];

  const renderBtn = (id: Route, Icon: typeof Home, label: string) => {
    const active = activeTab === id;
    return (
      <button
        key={id}
        type="button"
        onClick={() => onNavigate(id)}
        aria-label={label}
        aria-current={active ? 'page' : undefined}
        className="relative flex flex-col items-center justify-center gap-0.5 flex-1 h-full min-w-[44px] px-1 transition-colors active:scale-95"
      >
        {active && (
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-[2.5px] bg-gradient-to-r from-amber-400 to-orange-500 rounded-full" />
        )}
        <div className={`p-1 rounded-lg transition-colors ${active ? 'bg-amber-500/15 text-amber-400' : 'text-amber-100/50 hover:text-amber-100/80'}`}>
          <Icon className="w-[18px] h-[18px]" />
        </div>
        <span className={`text-[10px] font-bold leading-none whitespace-nowrap ${active ? 'text-amber-400' : 'text-amber-100/55'}`}>
          {label}
        </span>
        {id === 'games' && minesActive && (
          <div className="absolute top-1.5 right-4 w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
        )}
      </button>
    );
  };

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 h-[56px] bg-[#160e09]/95 backdrop-blur-md border-t border-amber-500/20 shadow-[0_-8px_24px_rgba(0,0,0,0.45)]">
      <div className="max-w-3xl mx-auto flex items-center h-full px-1">
        {leftItems.map((it) => renderBtn(it.id, it.icon, it.label))}

        {/* Center raised Fortune Spin Wheel button */}
        <div className="relative flex items-center justify-center flex-1 h-full">
          <button
            type="button"
            onClick={() => onNavigate('wheel')}
            aria-label="Fortune Spin Wheel"
            aria-current={current === 'wheel' ? 'page' : undefined}
            className="relative -top-3 w-12 h-12 rounded-full p-[2.5px] bg-gradient-to-b from-amber-300 via-orange-500 to-amber-700 shadow-[0_6px_18px_rgba(245,158,11,0.45)] active:scale-95 transition-transform"
          >
            <div className="w-full h-full rounded-full overflow-hidden bg-[#1a1008] flex items-center justify-center">
              <svg viewBox="0 0 48 48" className="w-10 h-10 animate-[spin_14s_linear_infinite]">
                <path d="M24,24 L24,2 A22,22 0 0,1 43,13 Z" fill="#f59e0b" />
                <path d="M24,24 L43,13 A22,22 0 0,1 43,35 Z" fill="#ef4444" />
                <path d="M24,24 L43,35 A22,22 0 0,1 24,46 Z" fill="#22c55e" />
                <path d="M24,24 L24,46 A22,22 0 0,1 5,35 Z" fill="#3b82f6" />
                <path d="M24,24 L5,35 A22,22 0 0,1 5,13 Z" fill="#a855f7" />
                <path d="M24,24 L5,13 A22,22 0 0,1 24,2 Z" fill="#ec4899" />
                <circle cx="24" cy="24" r="7" fill="#1a1008" stroke="#fbbf24" strokeWidth="2" />
                <circle cx="24" cy="24" r="2.5" fill="#fde047" />
              </svg>
            </div>
          </button>
        </div>

        {rightItems.map((it) => renderBtn(it.id, it.icon, it.label))}
      </div>
    </nav>
  );
}
