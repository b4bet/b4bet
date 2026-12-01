import { useState, useEffect, useRef } from 'react';
import GameTopBar from '../components/GameTopBar';
import { store } from '../lib/store';
import {
  creditAndRecordGameBet,
  getLocalGameHistory,
  playGameTone,
  pushLocalGameHistory,
  validateAndDebitStake,
} from '../lib/gameLedger';
import { cms } from '../lib/cms';
import { HandCoins, Play } from 'lucide-react';

interface Props {
  onBack: () => void;
}

interface CricketHistory {
  id: string;
  stake: number;
  mult: number;
  win: number;
  outAt: number;
}

function sampleWicketAt(): number {
  const r = Math.random();
  if (r < 0.05) return 1.0;
  return Math.round(Math.max(1.05, Math.min(50, 0.96 / (1 - r))) * 100) / 100;
}

export default function CricketView({ onBack }: Props) {
  const [stake, setStake] = useState(50);
  const [phase, setPhase] = useState<'idle' | 'live' | 'out'>('idle');
  const [mult, setMult] = useState(1.0);
  const [recentOuts, setRecentOuts] = useState<number[]>([4.2, 1.85, 6.4, 2.1, 1.15]);
  const [history, setHistory] = useState<CricketHistory[]>(() =>
    getLocalGameHistory<CricketHistory>('cricket'),
  );

  const timerRef = useRef<number | null>(null);
  const wicketAtRef = useRef(2.0);
  const startMsRef = useRef(0);
  const cashedRef = useRef(false);

  useEffect(() => {
    return () => {
      if (timerRef.current) cancelAnimationFrame(timerRef.current);
    };
  }, []);

  const recordEnd = (cashAt: number | null, outAt: number) => {
    const payout = cashAt ? Math.round(stake * cashAt * 100) / 100 : 0;
    creditAndRecordGameBet({
      game: 'cricket_crash',
      stake,
      payout,
      multiplier: cashAt ?? 0,
      details: { cashAt, outAt },
    });
    setRecentOuts((p) => [outAt, ...p].slice(0, 8));
    setHistory(
      pushLocalGameHistory('cricket', {
        id: Math.random().toString(36).slice(2),
        stake,
        mult: cashAt ?? 0,
        win: payout,
        outAt,
      }),
    );
  };

  const playBall = () => {
    if (phase === 'live') return;
    if (!validateAndDebitStake('cricket', stake)) return;
    playGameTone('spin');
    cashedRef.current = false;
    wicketAtRef.current = sampleWicketAt();
    startMsRef.current = performance.now();
    setPhase('live');
    setMult(1.0);

    const tick = (now: number) => {
      const sec = (now - startMsRef.current) / 1000;
      const cur = Math.floor(Math.exp(0.15 * sec) * 100) / 100;
      if (cur >= wicketAtRef.current) {
        setMult(wicketAtRef.current);
        setPhase('out');
        if (!cashedRef.current) {
          playGameTone('bust');
          recordEnd(null, wicketAtRef.current);
        }
        return;
      }
      setMult(cur);
      timerRef.current = requestAnimationFrame(tick);
    };
    timerRef.current = requestAnimationFrame(tick);
  };

  const cashOut = () => {
    if (phase !== 'live' || cashedRef.current) return;
    cashedRef.current = true;
    if (timerRef.current) cancelAnimationFrame(timerRef.current);
    const cashAt = mult;
    const payout = Math.round(stake * cashAt * 100) / 100;
    playGameTone('bigwin');
    cms.toast({
      title: 'SIXER CASHOUT!',
      body: `${cashAt.toFixed(2)}x · +${store.currency}${payout.toLocaleString('en-IN')}`,
      kind: 'success',
    });
    setPhase('idle');
    recordEnd(cashAt, wicketAtRef.current);
  };

  const zoneLabel =
    phase === 'out'
      ? 'BOWLED OUT!'
      : mult >= 6
      ? 'SUPER SIXER!'
      : mult >= 4
      ? 'BOUNDARY FOUR!'
      : phase === 'live'
      ? 'BALL IN FLIGHT'
      : 'READY AT CREASE';

  return (
    <div className="min-h-screen pb-24 bg-[#07170d]">
      <GameTopBar
        title="Cricket Super Over"
        subtitle="Hit Big Runs & Cash Out Before Wicket"
        onBack={onBack}
        accentColor="from-emerald-400 to-green-600"
        rulesText={
          '1. Select your stake and tap Play Ball to smash the delivery.\n' +
          '2. Multiplier climbs as the ball clears boundaries (4x, 6x, 20x+).\n' +
          '3. Cash Out before the umpire signals OUT!'
        }
      />

      <div className="max-w-xl mx-auto px-3 pt-3 space-y-3">
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
          {recentOuts.map((v, i) => (
            <span
              key={i}
              className={`px-2.5 py-1 rounded-lg text-xs font-black tabular-nums ${
                v >= 2 ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30' : 'bg-rose-500/20 text-rose-300 border border-rose-400/30'
              }`}
            >
              {v.toFixed(2)}x
            </span>
          ))}
        </div>

        {/* Stadium Pitch Stage */}
        <div className="relative rounded-3xl bg-gradient-to-b from-sky-950 via-emerald-900 to-green-950 border border-emerald-500/30 p-5 text-center space-y-3 overflow-hidden shadow-xl">
          <div className="mx-auto w-24 h-24 rounded-full bg-black/30 border border-emerald-400/30 flex items-center justify-center">
            <span className="text-4xl">{phase === 'out' ? '💥' : '🏏'}</span>
          </div>
          <div>
            <p className={`font-display font-black text-5xl tabular-nums ${
              phase === 'out' ? 'text-rose-400' : 'text-amber-300'
            }`}>
              {mult.toFixed(2)}x
            </p>
            <p className="text-xs font-extrabold uppercase tracking-widest text-emerald-200/80 mt-1">
              {zoneLabel}
            </p>
          </div>
        </div>

        {/* Controls */}
        <div className="rounded-2xl bg-[#0b2113] border border-emerald-500/25 p-3 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-emerald-200/70">Stake</span>
            <div className="flex gap-1.5">
              {[10, 50, 100, 500, 1000].map((v) => (
                <button
                  key={v}
                  type="button"
                  disabled={phase === 'live'}
                  onClick={() => setStake(v)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-extrabold border ${
                    stake === v ? 'bg-amber-400 text-zinc-950 border-amber-200' : 'bg-[#06140b] text-emerald-100 border-emerald-500/20'
                  }`}
                >
                  {v >= 1000 ? '1K' : v}
                </button>
              ))}
            </div>
          </div>

          {phase === 'live' ? (
            <button
              type="button"
              onClick={cashOut}
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-zinc-950 font-black text-base uppercase tracking-wider flex items-center justify-center gap-2 active:scale-95 transition-transform"
            >
              <HandCoins className="w-5 h-5" />
              <span>Cash Out · {store.currency}{(stake * mult).toFixed(0)}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={playBall}
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-emerald-400 to-green-600 text-zinc-950 font-black text-base uppercase tracking-wider flex items-center justify-center gap-2 active:scale-95 transition-transform"
            >
              <Play className="w-5 h-5" />
              <span>Play Ball · {store.currency}{stake}</span>
            </button>
          )}
        </div>

        <div className="rounded-2xl bg-[#0b2113] border border-emerald-500/20 divide-y divide-emerald-500/10">
          {history.slice(0, 6).map((h) => (
            <div key={h.id} className="flex items-center justify-between px-3 py-2 text-xs">
              <span className="text-emerald-100/80 font-bold">Stake {store.currency}{h.stake}</span>
              <span className="font-mono text-emerald-300/70">Wicket {h.outAt.toFixed(2)}x</span>
              <span className={h.win > 0 ? 'text-emerald-400 font-extrabold' : 'text-rose-400 font-bold'}>
                {h.win > 0 ? `+${store.currency}${h.win.toFixed(0)}` : 'Bowled'}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
