import { useState } from 'react';
import GameTopBar from '../components/GameTopBar';
import vortexBg from '../assets/images/art_vortex_spiral_1796157649778.jpg';
import { store } from '../lib/store';
import {
  creditAndRecordGameBet,
  getLocalGameHistory,
  playGameTone,
  pushLocalGameHistory,
  validateAndDebitStake,
} from '../lib/gameLedger';
import { cms } from '../lib/cms';
import { Flame, Droplets, Leaf, Skull, Sparkles, HandCoins } from 'lucide-react';

interface Props {
  onBack: () => void;
}

type ElementOutcome = 'fire' | 'water' | 'earth' | 'neutral' | 'vortex';

interface VortexHistoryRow {
  id: string;
  stake: number;
  multiplier: number;
  win: number;
  ts: number;
}

const FIRE_MULTS = [0, 1.4, 2.2, 3.8, 7.0, 14.0, 28.0];
const WATER_MULTS = [0, 1.25, 1.8, 2.8, 5.2, 9.5];
const EARTH_MULTS = [0, 1.15, 1.5, 2.2, 3.6];

function rollOutcome(): ElementOutcome {
  const r = Math.random();
  if (r < 0.22) return 'earth';
  if (r < 0.42) return 'water';
  if (r < 0.59) return 'fire';
  if (r < 0.75) return 'neutral';
  return 'vortex';
}

export default function VortexView({ onBack }: Props) {
  const [stake, setStake] = useState(50);
  const [active, setActive] = useState(false);
  const [spinning, setSpinning] = useState(false);
  const [fireStep, setFireStep] = useState(0);
  const [waterStep, setWaterStep] = useState(0);
  const [earthStep, setEarthStep] = useState(0);
  const [lastOutcome, setLastOutcome] = useState<ElementOutcome | null>(null);
  const [history, setHistory] = useState<VortexHistoryRow[]>(() =>
    getLocalGameHistory<VortexHistoryRow>('vortex'),
  );

  const currentMult =
    Math.round(
      (FIRE_MULTS[fireStep] + WATER_MULTS[waterStep] + EARTH_MULTS[earthStep]) * 100,
    ) / 100;

  const spin = () => {
    if (spinning) return;

    if (!active) {
      if (!validateAndDebitStake('vortex', stake)) return;
      setActive(true);
      setFireStep(0);
      setWaterStep(0);
      setEarthStep(0);
    }

    setSpinning(true);
    playGameTone('spin');

    setTimeout(() => {
      const outcome = rollOutcome();
      setLastOutcome(outcome);

      let nextF = active ? fireStep : 0;
      let nextW = active ? waterStep : 0;
      let nextE = active ? earthStep : 0;

      if (outcome === 'fire') {
        nextF = Math.min(6, nextF + 1);
        playGameTone('win');
      } else if (outcome === 'water') {
        nextW = Math.min(5, nextW + 1);
        playGameTone('win');
      } else if (outcome === 'earth') {
        nextE = Math.min(4, nextE + 1);
        playGameTone('win');
      } else if (outcome === 'vortex') {
        if (nextF === 0 && nextW === 0 && nextE === 0) {
          playGameTone('bust');
          setActive(false);
          setSpinning(false);
          creditAndRecordGameBet({
            game: 'vortex',
            stake,
            payout: 0,
            multiplier: 0,
            details: { outcome: 'vortex_bust' },
          });
          setHistory(
            pushLocalGameHistory('vortex', {
              id: Math.random().toString(36).slice(2),
              stake,
              multiplier: 0,
              win: 0,
              ts: Date.now(),
            }),
          );
          return;
        }
        if (nextF > 0) nextF -= 1;
        else if (nextW > 0) nextW -= 1;
        else if (nextE > 0) nextE -= 1;
        playGameTone('bust');
      } else {
        playGameTone('tap');
      }

      setFireStep(nextF);
      setWaterStep(nextW);
      setEarthStep(nextE);
      setSpinning(false);

      if (nextF === 6 && nextW === 5 && nextE === 4) {
        const jackpotMult = FIRE_MULTS[6] + WATER_MULTS[5] + EARTH_MULTS[4];
        const payout = Math.round(stake * jackpotMult * 100) / 100;
        creditAndRecordGameBet({
          game: 'vortex',
          stake,
          payout,
          multiplier: jackpotMult,
          details: { jackpot: true },
        });
        playGameTone('bigwin');
        cms.toast({ title: 'VORTEX JACKPOT!', body: `Won ${store.currency}${payout.toLocaleString('en-IN')}`, kind: 'success' });
        setActive(false);
        setHistory(
          pushLocalGameHistory('vortex', {
            id: Math.random().toString(36).slice(2),
            stake,
            multiplier: jackpotMult,
            win: payout,
            ts: Date.now(),
          }),
        );
      }
    }, 520);
  };

  const cashOut = () => {
    if (!active || spinning || currentMult <= 0) return;
    const payout = Math.round(stake * currentMult * 100) / 100;
    creditAndRecordGameBet({
      game: 'vortex',
      stake,
      payout,
      multiplier: currentMult,
      details: { fireStep, waterStep, earthStep },
    });
    playGameTone('bigwin');
    cms.toast({
      title: 'Vortex Cashed Out!',
      body: `${currentMult.toFixed(2)}x · +${store.currency}${payout.toLocaleString('en-IN')}`,
      kind: 'success',
    });
    setHistory(
      pushLocalGameHistory('vortex', {
        id: Math.random().toString(36).slice(2),
        stake,
        multiplier: currentMult,
        win: payout,
        ts: Date.now(),
      }),
    );
    setActive(false);
    setFireStep(0);
    setWaterStep(0);
    setEarthStep(0);
    setLastOutcome(null);
  };

  const renderRingArc = (radius: number, filled: number, total: number, stroke: string) => {
    const circ = 2 * Math.PI * radius;
    const pct = filled / total;
    return (
      <>
        <circle cx="110" cy="110" r={radius} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="14" />
        <circle
          cx="110"
          cy="110"
          r={radius}
          fill="none"
          stroke={stroke}
          strokeWidth="14"
          strokeLinecap="round"
          strokeDasharray={`${circ * pct} ${circ}`}
          transform="rotate(-90 110 110)"
          className="transition-all duration-300"
        />
      </>
    );
  };

  return (
    <div className="min-h-screen pb-24 bg-[#0b0714]">
      <GameTopBar
        title="Vortex"
        subtitle="Elemental Rings Multiplier"
        onBack={onBack}
        accentColor="from-fuchsia-500 to-indigo-500"
        rulesText={
          '1. Tap Spin to enter the Vortex with your chosen stake.\n' +
          '2. Landing on Earth (Green), Water (Blue), or Fire (Red) fills elemental rings and increases your cashout multiplier.\n' +
          '3. Landing on Skull drains 1 ring step (or ends the round if all rings are empty). Cash out anytime!'
        }
      />

      <div className="max-w-xl mx-auto px-3 pt-3 space-y-3">
        {/* Concentric Elemental Vortex Stage */}
        <div className="relative rounded-3xl bg-gradient-to-b from-[#1a1033] via-[#120b24] to-[#0a0714] border border-purple-500/35 p-4 flex flex-col items-center space-y-3 shadow-xl overflow-hidden">
          <img
            src={vortexBg}
            alt=""
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover opacity-25 pointer-events-none"
          />
          <div className="relative z-10 w-[220px] h-[220px] flex items-center justify-center">
            <svg viewBox="0 0 220 220" className={`w-full h-full ${spinning ? 'animate-spin' : ''}`}>
              {renderRingArc(92, earthStep, 4, '#22c55e')}
              {renderRingArc(68, waterStep, 5, '#38bdf8')}
              {renderRingArc(44, fireStep, 6, '#f43f5e')}
            </svg>

            <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
              {lastOutcome === 'vortex' ? (
                <Skull className="w-7 h-7 text-rose-400 animate-bounce" />
              ) : lastOutcome === 'fire' ? (
                <Flame className="w-7 h-7 text-rose-400" />
              ) : lastOutcome === 'water' ? (
                <Droplets className="w-7 h-7 text-sky-400" />
              ) : lastOutcome === 'earth' ? (
                <Leaf className="w-7 h-7 text-emerald-400" />
              ) : (
                <Sparkles className="w-6 h-6 text-purple-300" />
              )}
              <span className="font-display font-black text-xl text-white tabular-nums mt-0.5">
                {currentMult.toFixed(2)}x
              </span>
              <span className="text-[10px] text-purple-200/70 font-bold">
                {active ? `${store.currency}${(stake * currentMult).toFixed(0)}` : 'READY'}
              </span>
            </div>
          </div>

          {/* Ring progress readout */}
          <div className="grid grid-cols-3 gap-2 w-full">
            <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/25 px-2 py-1.5 text-center">
              <p className="text-[10px] font-bold text-emerald-300">Earth {earthStep}/4</p>
              <p className="text-xs font-black text-white tabular-nums">{EARTH_MULTS[earthStep].toFixed(2)}x</p>
            </div>
            <div className="rounded-xl bg-sky-500/10 border border-sky-500/25 px-2 py-1.5 text-center">
              <p className="text-[10px] font-bold text-sky-300">Water {waterStep}/5</p>
              <p className="text-xs font-black text-white tabular-nums">{WATER_MULTS[waterStep].toFixed(2)}x</p>
            </div>
            <div className="rounded-xl bg-rose-500/10 border border-rose-500/25 px-2 py-1.5 text-center">
              <p className="text-[10px] font-bold text-rose-300">Fire {fireStep}/6</p>
              <p className="text-xs font-black text-white tabular-nums">{FIRE_MULTS[fireStep].toFixed(2)}x</p>
            </div>
          </div>
        </div>

        {/* Controls */}
        <div className="rounded-2xl bg-[#160f28] border border-purple-500/25 p-3 space-y-3">
          {!active && (
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-purple-200/70">Stake</span>
              <div className="flex gap-1.5">
                {[10, 50, 100, 500, 1000].map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setStake(v)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-extrabold border ${
                      stake === v ? 'bg-purple-500 text-white border-purple-300' : 'bg-[#0e091b] text-purple-100 border-purple-500/20'
                    }`}
                  >
                    {v >= 1000 ? '1K' : v}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="flex gap-2">
            <button
              type="button"
              disabled={spinning}
              onClick={spin}
              className="flex-1 py-3.5 rounded-xl bg-gradient-to-r from-fuchsia-500 via-purple-600 to-indigo-600 text-white font-black text-sm uppercase tracking-wider active:scale-95 transition-transform disabled:opacity-50"
            >
              {spinning ? 'Spinning...' : active ? 'Spin Vortex' : `Start · ${store.currency}${stake}`}
            </button>

            {active && currentMult > 0 && (
              <button
                type="button"
                disabled={spinning}
                onClick={cashOut}
                className="px-4 py-3.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-zinc-950 font-black text-sm flex items-center gap-1.5 active:scale-95 transition-transform"
              >
                <HandCoins className="w-4 h-4" />
                <span>{store.currency}{(stake * currentMult).toFixed(0)}</span>
              </button>
            )}
          </div>
        </div>

        {/* Recent Vortex Runs */}
        <div className="rounded-2xl bg-[#160f28] border border-purple-500/20 divide-y divide-purple-500/10">
          {history.length === 0 ? (
            <p className="py-4 text-center text-xs text-purple-200/50">Spin to fill elemental rings!</p>
          ) : (
            history.slice(0, 6).map((h) => (
              <div key={h.id} className="flex items-center justify-between px-3 py-2 text-xs">
                <span className="text-purple-100/80 font-bold">Stake {store.currency}{h.stake}</span>
                <span className="font-mono font-bold text-purple-300">{h.multiplier.toFixed(2)}x</span>
                <span className={h.win > 0 ? 'text-emerald-400 font-extrabold' : 'text-rose-400 font-bold'}>
                  {h.win > 0 ? `+${store.currency}${h.win.toFixed(0)}` : 'Drained'}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
