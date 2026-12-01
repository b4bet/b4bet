import { ArrowRight } from 'lucide-react';
import type { Route } from './BottomNav';
import { useGameLogos } from '../lib/hooks';
import { HOT_GAMES } from '../lib/gameCatalog';
import GameCardArt from './GameCardArt';
import { startAviatorBackgroundMusic } from './aviator/game/useGameAudio';

export default function GameGrid({ onPlay }: { onPlay: (r: Route) => void }) {
  const logos = useGameLogos();
  const featured = HOT_GAMES.slice(0, 8);

  return (
    <div className="px-1 pb-2">
      <div className="flex items-center justify-between mb-2.5">
        <span className="text-sm font-bold text-amber-100">Hot Games</span>
        <button
          type="button"
          onClick={() => onPlay('games')}
          className="text-xs font-bold text-amber-400 hover:text-amber-300 flex items-center gap-1"
        >
          All Games <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
      <div className="grid grid-cols-4 gap-2">
        {featured.map((g) => (
          <button
            key={g.id}
            type="button"
            onClick={() => {
              if (g.route === 'aviator') startAviatorBackgroundMusic();
              onPlay(g.route);
            }}
            aria-label={g.title}
            className="group relative aspect-[4/5] rounded-xl border border-amber-500/20 bg-[#1a110b] overflow-hidden transition-transform active:scale-[0.96] hover:border-amber-400/60"
          >
            <GameCardArt game={g} customLogoUrl={logos[g.gameKey]} compact />
          </button>
        ))}
      </div>
    </div>
  );
}
