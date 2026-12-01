import { useState, useMemo } from 'react';
import GameTopBar from '../components/GameTopBar';
import { ChickenMascotSvg } from '../components/GameThemeVisuals';
import chickenBg from '../assets/images/art_chicken_road_1796157648858.jpg';
import { store } from '../lib/store';
import {
  creditAndRecordGameBet,
  getLocalGameHistory,
  playGameTone,
  pushLocalGameHistory,
  validateAndDebitStake,
} from '../lib/gameLedger';
import { cms } from '../lib/cms';
import { Flame, Footprints, HandCoins, Play, CheckCircle2 } from 'lucide-react';

interface Props {
  variant?: 1 | 2;
  onBack: () => void;
}

type Difficulty = 'easy' | 'medium' | 'hard' | 'hardcore';

interface ChickenHistory {
  id: string;
  stake: number;
  steps: number;
  mult: number;
  win: number;
  busted: boolean;
}

const DIFF_CONFIG: Record<Difficulty, { label: string; trapChance: number; mults: number[] }> = {
  easy: {
    label: 'Easy',
    trapChance: 0.14,
    mults: [1.14, 1.32, 1.54, 1.80, 2.12, 2.50, 2.98, 3.60, 4.40, 5.50],
  },
  medium: {
    label: 'Medium',
    trapChance: 0.24,
    mults: [1.28, 1.66, 2.18, 2.88, 3.85, 5.20, 7.10, 9.80, 13.60, 19.50],
  },
  hard: {
    label: 'Hard',
    trapChance: 0.35,
    mults: [1.48, 2.25, 3.45, 5.40, 8.60, 13.80, 22.50, 36.00, 60.00, 100.00],
  },
  hardcore: {
    label: 'Hardcore',
    trapChance: 0.48,
    mults: [1.85, 3.55, 6.90, 13.50, 26.50, 52.00, 105.00, 210.00, 420.00, 850.00],
  },
};

export default function ChickenRoadView({ variant = 2, onBack }: Props) {
  const [stake, setStake] = useState(50);
  const [diff, setDiff] = useState<Difficulty>('easy');
  const [active, setActive] = useState(false);
  const [step, setStep] = useState(0);
  const [bustedAt, setBustedAt] = useState<number | null>(null);
  const [history, setHistory] = useState<ChickenHistory[]>(() =>
    getLocalGameHistory<ChickenHistory>(`chicken_${variant}`),
  );

  const cfg = DIFF_CONFIG[diff];
  const currentMult = step > 0 ? cfg.mults[step - 1] : 1.0;
  const lanes = useMemo(() => cfg.mults, [cfg.mults]);

  const startRun = () => {
    if (!validateAndDebitStake(`chickenroad${variant === 2 ? '2' : ''}`, stake)) return;
    playGameTone('tap');
    setActive(true);
    setStep(0);
    setBustedAt(null);
  };

  const settleWin = (finalStep: number) => {
    const mult = cfg.mults[finalStep - 1];
    const payout = Math.round(stake * mult * 100) / 100;
    creditAndRecordGameBet({
      game: variant === 2 ? 'chicken_road_2' : 'chicken_road',
      stake,
      payout,
      multiplier: mult,
      details: { difficulty: diff, steps: finalStep },
    });
    playGameTone('bigwin');
    cms.toast({
      title: 'Chicken Escaped!',
      body: `${mult.toFixed(2)}x · +${store.currency}${payout.toLocaleString('en-IN')}`,
      kind: 'success',
    });
    setHistory(
      pushLocalGameHistory(`chicken_${variant}`, {
        id: Math.random().toString(36).slice(2),
        stake,
        steps: finalStep,
        mult,
        win: payout,
        busted: false,
      }),
    );
    setActive(false);
  };

  const hopNext = () => {
    if (!active) return;
    const nextStep = step + 1;
    const hitTrap = Math.random() < cfg.trapChance;

    if (hitTrap) {
      setBustedAt(nextStep);
      setStep(nextStep);
      setActive(false);
      playGameTone('bust');
      creditAndRecordGameBet({
        game: variant === 2 ? 'chicken_road_2' : 'chicken_road',
        stake,
        payout: 0,
        multiplier: 0,
        details: { difficulty: diff, bustedAt: nextStep },
      });
      setHistory(
        pushLocalGameHistory(`chicken_${variant}`, {
          id: Math.random().toString(36).slice(2),
          stake,
          steps: nextStep - 1,
          mult: 0,
          win: 0,
          busted: true,
        }),
      );
      return;
    }

    setStep(nextStep);
    playGameTone('win');
    if (nextStep >= lanes.length) {
      settleWin(nextStep);
    }
  };

  const cashOut = () => {
    if (!active || step === 0) return;
    settleWin(step);
  };

  const isRoad2 = variant === 2;

  return (
    <div className={`min-h-screen pb-24 ${isRoad2 ? 'bg-[#09150d]' : 'bg-[#1a0814]'}`}>
      <GameTopBar
        title={isRoad2 ? 'Chicken Road 2' : 'Chicken Road'}
        subtitle={isRoad2 ? 'Highway Dash Multiplier' : 'Trap Crossing Multiplier'}
        onBack={onBack}
        accentColor={isRoad2 ? 'from-lime-400 to-emerald-600' : 'from-pink-500 to-rose-600'}
        rulesText={
          '1. Choose difficulty (Easy, Medium, Hard, Hardcore) and your stake.\n' +
          '2. Tap Hop Forward to cross each lane safely and boost your multiplier.\n' +
          '3. Cash Out anytime after Step 1 before hitting a hazard!'
        }
      />

      <div className="max-w-xl mx-auto px-3 pt-3 space-y-3">
        {/* Track Lanes Arena with real backdrop */}
        <div className={`relative rounded-3xl border p-3.5 space-y-3 shadow-xl overflow-hidden ${
          isRoad2 ? 'bg-emerald-950 border-lime-500/35' : 'bg-fuchsia-950 border-pink-500/35'
        }`}>
          <img
            src={chickenBg}
            alt=""
            referrerPolicy="no-referrer"
            className={`absolute inset-0 w-full h-full object-cover opacity-20 pointer-events-none ${
              isRoad2 ? '' : 'hue-rotate-[215deg]'
            }`}
          />

          <div className="relative z-10 flex items-center justify-between text-xs bg-black/45 px-3 py-2 rounded-xl border border-white/10">
            <span className="font-bold text-white/90">Lane {step}/{lanes.length}</span>
            <span className={`font-display font-black text-lg tabular-nums ${
              bustedAt ? 'text-rose-400' : 'text-amber-300'
            }`}>
              {bustedAt ? 'BUSTED!' : `${currentMult.toFixed(2)}x`}
            </span>
          </div>

          <div className="relative z-10 grid grid-cols-5 gap-1.5">
            {lanes.map((m, idx) => {
              const laneNum = idx + 1;
              const passed = step >= laneNum && bustedAt !== laneNum;
              const isChickenHere = step === laneNum && bustedAt === null;
              const isBustHere = bustedAt === laneNum;
              return (
                <div
                  key={laneNum}
                  className={`relative rounded-xl border py-2.5 px-1 flex flex-col items-center justify-center gap-1 transition-all ${
                    isBustHere
                      ? 'bg-rose-600/40 border-rose-400'
                      : isChickenHere
                      ? 'bg-amber-400/25 border-amber-300 scale-105 shadow-md'
                      : passed
                      ? 'bg-emerald-500/25 border-emerald-400/60'
                      : 'bg-zinc-900/80 border-dashed border-white/20'
                  }`}
                >
                  <div className="h-10 flex items-center justify-center">
                    {isBustHere ? (
                      <Flame className="w-7 h-7 text-rose-400 animate-bounce" />
                    ) : isChickenHere ? (
                      <ChickenMascotSvg />
                    ) : passed ? (
                      <CheckCircle2 className="w-6 h-6 text-emerald-400" />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-gradient-to-b from-amber-300 to-orange-500 border border-amber-100 grid place-items-center shadow">
                        <span className="text-[9px] font-black text-zinc-950">L{laneNum}</span>
                      </div>
                    )}
                  </div>
                  <span className={`text-[10px] font-black tabular-nums ${
                    isBustHere ? 'text-rose-300' : passed ? 'text-amber-300' : 'text-white/80'
                  }`}>
                    {m.toFixed(2)}x
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Action & Stake Controls */}
        <div className="rounded-2xl bg-black/45 border border-white/10 p-3 space-y-3">
          {!active && (
            <>
              <div className="grid grid-cols-4 gap-1.5">
                {(['easy', 'medium', 'hard', 'hardcore'] as Difficulty[]).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDiff(d)}
                    className={`py-2 rounded-xl text-xs font-extrabold capitalize border ${
                      diff === d
                        ? 'bg-amber-400 text-zinc-950 border-amber-300'
                        : 'bg-white/5 text-white/70 border-white/10'
                    }`}
                  >
                    {DIFF_CONFIG[d].label}
                  </button>
                ))}
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-white/70">Stake</span>
                <div className="flex gap-1.5">
                  {[10, 50, 100, 500, 1000].map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setStake(v)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-extrabold border ${
                        stake === v ? 'bg-lime-400 text-zinc-950 border-lime-200' : 'bg-white/5 text-white border-white/10'
                      }`}
                    >
                      {v >= 1000 ? '1K' : v}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {!active ? (
            <button
              type="button"
              onClick={startRun}
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-lime-400 to-emerald-500 text-zinc-950 font-black text-sm uppercase tracking-wider flex items-center justify-center gap-2 active:scale-95 transition-transform"
            >
              <Play className="w-4 h-4" />
              <span>Start Run · {store.currency}{stake}</span>
            </button>
          ) : (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={hopNext}
                className="flex-1 py-3.5 rounded-xl bg-gradient-to-r from-lime-400 to-emerald-500 text-zinc-950 font-black text-sm uppercase tracking-wider flex items-center justify-center gap-2 active:scale-95 transition-transform"
              >
                <Footprints className="w-4 h-4" />
                <span>Hop ({cfg.mults[step].toFixed(2)}x)</span>
              </button>
              {step > 0 && (
                <button
                  type="button"
                  onClick={cashOut}
                  className="px-4 py-3.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-zinc-950 font-black text-sm flex items-center gap-1.5 active:scale-95 transition-transform"
                >
                  <HandCoins className="w-4 h-4" />
                  <span>{store.currency}{(stake * currentMult).toFixed(0)}</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* History */}
        <div className="rounded-2xl bg-black/35 border border-white/10 divide-y divide-white/10">
          {history.slice(0, 6).map((h) => (
            <div key={h.id} className="flex items-center justify-between px-3 py-2 text-xs">
              <span className="text-white/80 font-bold">{h.steps} lanes · {store.currency}{h.stake}</span>
              <span className={h.busted ? 'text-rose-400 font-bold' : 'text-emerald-400 font-extrabold'}>
                {h.busted ? 'Busted' : `+${store.currency}${h.win.toFixed(0)} (${h.mult.toFixed(2)}x)`}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
