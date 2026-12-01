import { useState, useMemo } from 'react';
import { ArrowLeft, Search, Flame, Ticket, Rocket, Sparkles, Coins, Trophy, X } from 'lucide-react';
import type { Route } from '../components/BottomNav';
import { useGameLogos } from '../lib/hooks';
import { CATEGORY_TABS, GAME_CATALOG, HOT_GAMES, type GameCategory } from '../lib/gameCatalog';
import GameCardArt from '../components/GameCardArt';
import { startAviatorBackgroundMusic } from '../components/aviator/game/useGameAudio';

interface Props {
  onNavigate: (r: Route) => void;
}

const CATEGORY_ICONS: Record<GameCategory, typeof Flame> = {
  hot: Flame,
  lottery: Ticket,
  crash: Rocket,
  mines: Sparkles,
  slots: Coins,
  sports: Trophy,
};

export default function GamesView({ onNavigate }: Props) {
  const logos = useGameLogos();
  const [category, setCategory] = useState<GameCategory>('hot');
  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);

  const visibleGames = useMemo(() => {
    const base =
      category === 'hot'
        ? HOT_GAMES
        : GAME_CATALOG.filter((g) => g.category === category);

    const q = query.trim().toLowerCase();
    if (!q) return base;
    return GAME_CATALOG.filter(
      (g) =>
        g.title.toLowerCase().includes(q) ||
        g.provider.toLowerCase().includes(q) ||
        g.description.toLowerCase().includes(q),
    );
  }, [category, query]);

  return (
    <div className="min-h-[calc(100dvh-118px)] pb-24 bg-[#100a06]">
      {/* Sticky Games Sub-Header */}
      <div className="sticky top-[62px] z-20 bg-gradient-to-r from-[#241309] via-[#1c0f08] to-[#241309] border-b border-amber-500/20 px-3 py-2.5">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            aria-label="Back to Home"
            className="w-9 h-9 rounded-full border border-amber-400/30 bg-white/5 hover:bg-white/10 grid place-items-center text-amber-100 active:scale-95 transition-transform"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>

          <h1 className="font-display font-extrabold text-base text-white tracking-tight">
            Games
          </h1>

          <button
            type="button"
            onClick={() => {
              setSearchOpen((v) => !v);
              if (searchOpen) setQuery('');
            }}
            aria-label="Search games"
            className="w-9 h-9 rounded-full border border-amber-400/30 bg-white/5 hover:bg-white/10 grid place-items-center text-amber-100"
          >
            {searchOpen ? <X className="w-4 h-4" /> : <Search className="w-4 h-4" />}
          </button>
        </div>

        {searchOpen && (
          <div className="max-w-5xl mx-auto mt-2">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search Wingo, Aviator, Chicken Road, Fortune Gems..."
              className="w-full h-10 px-3.5 rounded-xl bg-[#120b07] border border-amber-500/30 text-sm text-white placeholder:text-amber-200/40 outline-none focus:border-amber-400"
              autoFocus
            />
          </div>
        )}
      </div>

      {/* Sidebar + 3-column Game Grid matching screenshots */}
      <div className="max-w-5xl mx-auto px-2.5 pt-3 flex items-start gap-2.5">
        {/* Left Category Rail */}
        <aside className="w-[68px] sm:w-[88px] shrink-0 sticky top-[122px] space-y-2">
          {CATEGORY_TABS.map((tab) => {
            const Icon = CATEGORY_ICONS[tab.id];
            const active = category === tab.id && !query.trim();
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setQuery('');
                  setCategory(tab.id);
                }}
                className={`w-full min-h-[56px] rounded-2xl flex flex-col items-center justify-center gap-1 px-1 py-2 transition-all active:scale-95 ${
                  active
                    ? 'bg-gradient-to-b from-amber-400 to-orange-500 text-zinc-950 shadow-[0_6px_16px_rgba(245,158,11,0.35)] border border-amber-200/60'
                    : 'bg-[#1b110b] text-amber-100/70 border border-amber-500/15 hover:border-amber-500/40'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="text-[11px] font-extrabold leading-none">{tab.label}</span>
              </button>
            );
          })}
        </aside>

        {/* Right 3-col Grid (expands cleanly on desktop) */}
        <div className="flex-1 min-w-0">
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2">
            {visibleGames.map((game) => (
              <button
                key={game.id}
                type="button"
                onClick={() => {
                  if (game.route === 'aviator') startAviatorBackgroundMusic();
                  onNavigate(game.route);
                }}
                className="group relative aspect-[3/4] rounded-xl overflow-hidden border border-amber-500/20 bg-[#1a110b] shadow-md hover:border-amber-400/70 hover:-translate-y-0.5 active:scale-[0.97] transition-all"
              >
                <GameCardArt game={game} customLogoUrl={logos[game.gameKey]} />
              </button>
            ))}
          </div>

          {visibleGames.length === 0 && (
            <div className="rounded-2xl border border-amber-500/20 bg-[#1a110b] p-8 text-center">
              <p className="text-sm font-bold text-amber-100">No games found</p>
              <button
                type="button"
                onClick={() => { setQuery(''); setCategory('hot'); }}
                className="mt-3 px-4 py-2 rounded-xl bg-amber-500 text-zinc-950 font-bold text-xs"
              >
                Reset Filter
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
