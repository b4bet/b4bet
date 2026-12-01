import { useState } from 'react';
import { ArrowLeft, Volume2, VolumeX, HelpCircle, X } from 'lucide-react';
import { useBalance } from '../lib/hooks';
import { store } from '../lib/store';
import { isGameSoundMuted, setGameSoundMuted } from '../lib/gameLedger';

interface Props {
  title: string;
  subtitle?: string;
  onBack: () => void;
  rulesText?: string;
  accentColor?: string;
}

export default function GameTopBar({ title, subtitle, onBack, rulesText, accentColor = 'from-amber-500 to-orange-600' }: Props) {
  const balance = useBalance();
  const [muted, setMuted] = useState(() => isGameSoundMuted());
  const [showRules, setShowRules] = useState(false);

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    setGameSoundMuted(next);
  };

  return (
    <>
      <header className="sticky top-0 z-30 flex items-center justify-between gap-2 px-3 py-2 bg-[#130e0b]/95 backdrop-blur-md border-b border-amber-500/20">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to Games"
            className="min-w-[40px] min-h-[40px] rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-center text-amber-100 active:scale-95 transition-transform shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className={`inline-block w-2 h-2 rounded-full bg-gradient-to-r ${accentColor}`} />
              <h1 className="font-display font-extrabold text-sm text-white truncate">{title}</h1>
            </div>
            {subtitle && <p className="text-[10px] text-amber-200/60 truncate">{subtitle}</p>}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={toggleMute}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            className="w-9 h-9 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 grid place-items-center text-amber-100/80"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          {rulesText && (
            <button
              type="button"
              onClick={() => setShowRules(true)}
              aria-label="Game Rules"
              className="w-9 h-9 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 grid place-items-center text-amber-100/80"
            >
              <HelpCircle className="w-4 h-4" />
            </button>
          )}

          <div className="px-2.5 py-1.5 rounded-xl bg-amber-500/15 border border-amber-400/30">
            <span className="tabular-nums font-extrabold text-xs text-amber-300">
              {balance < 0
                ? '...'
                : `${store.currency}${balance.toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`}
            </span>
          </div>
        </div>
      </header>

      {showRules && rulesText && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setShowRules(false)}>
          <div className="w-full max-w-sm rounded-2xl bg-[#18120e] border border-amber-500/30 p-4 space-y-3 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-white text-base">{title} · How to Play</h3>
              <button type="button" onClick={() => setShowRules(false)} className="w-8 h-8 rounded-lg bg-white/5 grid place-items-center text-slate-300">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-amber-100/80 leading-relaxed whitespace-pre-line">{rulesText}</p>
            <button
              type="button"
              onClick={() => setShowRules(false)}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 text-white font-bold text-xs uppercase tracking-wider"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}
