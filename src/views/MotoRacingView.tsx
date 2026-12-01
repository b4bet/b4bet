import { useState, useEffect, useMemo, useRef } from 'react';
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
import { Flag } from 'lucide-react';

interface Props {
  onBack: () => void;
}

interface MotoBetRecord {
  id: string;
  period: string;
  pick: string;
  stake: number;
  winner?: number;
  win: number;
  status: 'pending' | 'won' | 'lost';
}

const BIKE_COLORS: Record<number, string> = {
  1: 'bg-yellow-400 text-zinc-950',
  2: 'bg-sky-500 text-white',
  3: 'bg-zinc-600 text-white',
  4: 'bg-orange-500 text-zinc-950',
  5: 'bg-cyan-400 text-zinc-950',
  6: 'bg-indigo-600 text-white',
  7: 'bg-emerald-500 text-white',
  8: 'bg-rose-500 text-white',
  9: 'bg-red-700 text-white',
  10: 'bg-lime-500 text-zinc-950',
};

function deterministicOrder(periodIdx: number): number[] {
  const arr = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  let s = (periodIdx * 2654435761 + 1013904223) >>> 0;
  for (let i = arr.length - 1; i > 0; i--) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    const j = s % (i + 1);
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

function buildMotoPeriod(idx: number): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}${m}${d}MR${String(idx % 10000).padStart(4, '0')}`;
}

export default function MotoRacingView({ onBack }: Props) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [stake, setStake] = useState(50);
  const [selectedPick, setSelectedPick] = useState<string | null>(null);
  const [myBets, setMyBets] = useState<MotoBetRecord[]>(() =>
    getLocalGameHistory<MotoBetRecord>('motoracing'),
  );

  useEffect(() => {
    const t = setInterval(() => setNowMs(Date.now()), 120);
    return () => clearInterval(t);
  }, []);

  const cycleMs = 45_000;
  const elapsed = nowMs % cycleMs;
  const periodIdx = Math.floor(nowMs / cycleMs);
  const remainSec = Math.max(0, Math.ceil((cycleMs - elapsed) / 1000));
  const currentPeriod = buildMotoPeriod(periodIdx);
  const racingPhase = remainSec <= 6;

  const currentOrder = useMemo(() => deterministicOrder(periodIdx), [periodIdx]);
  const lastOrder = useMemo(() => deterministicOrder(periodIdx - 1), [periodIdx]);

  const history = useMemo(() => {
    return Array.from({ length: 10 }, (_, i) => {
      const idx = periodIdx - 1 - i;
      const ord = deterministicOrder(idx);
      return { period: buildMotoPeriod(idx), top3: ord.slice(0, 3), winner: ord[0] };
    });
  }, [periodIdx]);

  const settlingRef = useRef(false);
  useEffect(() => {
    if (settlingRef.current) return;
    const pending = myBets.filter((b) => b.status === 'pending' && b.period !== currentPeriod);
    if (pending.length === 0) return;

    settlingRef.current = true;
    const updated = myBets.map((b) => {
      if (b.status !== 'pending' || b.period === currentPeriod) return b;
      const betNum = Number(b.period.slice(-4));
      const baseThousands = Math.floor(periodIdx / 10000) * 10000;
      const actualIdx = baseThousands + betNum <= periodIdx ? baseThousands + betNum : baseThousands - 10000 + betNum;
      const ord = deterministicOrder(actualIdx);
      const winner = ord[0];

      let mult = 0;
      if (b.pick === 'Big') mult = winner >= 6 ? 1.96 : 0;
      else if (b.pick === 'Small') mult = winner <= 5 ? 1.96 : 0;
      else if (b.pick === 'Odd') mult = winner % 2 === 1 ? 1.96 : 0;
      else if (b.pick === 'Even') mult = winner % 2 === 0 ? 1.96 : 0;
      else if (b.pick.startsWith('Racer #')) {
        const num = Number(b.pick.replace('Racer #', ''));
        mult = winner === num ? 9.5 : 0;
      } else if (b.pick.startsWith('Top2 #')) {
        const num = Number(b.pick.replace('Top2 #', ''));
        mult = ord[0] === num || ord[1] === num ? 4.5 : 0;
      }

      const win = Math.round(b.stake * mult * 100) / 100;
      creditAndRecordGameBet({
        game: 'moto_racing',
        stake: b.stake,
        payout: win,
        multiplier: mult,
        details: { period: b.period, pick: b.pick, winner, top3: ord.slice(0, 3) },
      });
      playGameTone(win > 0 ? 'win' : 'bust');
      return { ...b, winner, win, status: (win > 0 ? 'won' : 'lost') as 'won' | 'lost' };
    });

    setMyBets(updated);
    try {
      localStorage.setItem('b4bet:hist:motoracing', JSON.stringify(updated.slice(0, 30)));
    } catch { /* ignore */ }
    settlingRef.current = false;
  }, [currentPeriod, periodIdx, myBets]);

  const placeBet = () => {
    if (!selectedPick || racingPhase) return;
    if (!validateAndDebitStake('motoracing', stake)) return;
    playGameTone('tap');
    const rec: MotoBetRecord = {
      id: Math.random().toString(36).slice(2),
      period: currentPeriod,
      pick: selectedPick,
      stake,
      win: 0,
      status: 'pending',
    };
    setMyBets(pushLocalGameHistory('motoracing', rec));
    setSelectedPick(null);
    cms.toast({ title: 'Race Bet Locked', body: `${selectedPick} · ${store.currency}${stake}`, kind: 'success' });
  };

  // Race progress percentage during final 6s
  const raceProgress = racingPhase ? Math.min(1, (6 - remainSec + (elapsed % 1000) / 1000) / 5.2) : 0;

  return (
    <div className="min-h-screen pb-24 bg-[#100a06]">
      <GameTopBar
        title="Moto Racing"
        subtitle="10-Bike Turbo Track Predictor"
        onBack={onBack}
        rulesText={
          '1. Ten racers (#1 to #10) sprint every 45 seconds.\n' +
          '2. Bet on the 1st-place Winner (9.5x), Top-2 Podium finish (4.5x), or Big/Small/Odd/Even (1.96x).'
        }
      />

      <div className="max-w-xl mx-auto px-3 pt-3 space-y-3">
        {/* Track Stage */}
        <div className="rounded-2xl bg-[#1a110b] border border-amber-500/25 p-3 space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <div>
              <p className="text-[10px] font-bold uppercase text-amber-200/60">Race #{currentPeriod.slice(-6)}</p>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="text-[10px] text-amber-200/70">Last Podium:</span>
                {lastOrder.slice(0, 3).map((num, idx) => (
                  <span key={idx} className={`w-5 h-5 rounded-md grid place-items-center text-[10px] font-black ${BIKE_COLORS[num]}`}>
                    {num}
                  </span>
                ))}
              </div>
            </div>
            <div className="text-right">
              <p className="text-[10px] font-bold uppercase text-amber-200/60">{racingPhase ? 'RACING!' : 'Next Race'}</p>
              <p className={`font-mono font-black text-xl tabular-nums ${racingPhase ? 'text-emerald-400 animate-pulse' : 'text-amber-400'}`}>
                00:{String(remainSec).padStart(2, '0')}
              </p>
            </div>
          </div>

          {/* 5-lane visual highlight */}
          <div className="rounded-xl bg-[#0c0a09] border border-amber-500/20 p-2.5 space-y-1.5 relative overflow-hidden">
            <div className="absolute right-2 top-0 bottom-0 w-1 bg-repeating-linear border-r-2 border-dashed border-amber-400/50" />
            {(racingPhase ? currentOrder.slice(0, 5) : lastOrder.slice(0, 5)).map((num, rankIdx) => {
              const pct = racingPhase ? Math.min(90, Math.round(raceProgress * (90 - rankIdx * 9))) : 88 - rankIdx * 11;
              return (
                <div key={num} className="relative h-5 rounded bg-white/5 flex items-center px-1.5">
                  <span className="text-[9px] font-mono text-amber-200/50 w-4">P{rankIdx + 1}</span>
                  <div
                    className={`absolute h-4 px-1.5 rounded-full flex items-center gap-1 text-[10px] font-black transition-all duration-150 ${BIKE_COLORS[num]}`}
                    style={{ left: `calc(24px + ${pct * 0.72}%)` }}
                  >
                    <span>#{num}</span>
                    <Flag className="w-2.5 h-2.5" />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Stake & Picks */}
        <div className="rounded-2xl bg-[#1a110b] border border-amber-500/20 p-3 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-amber-200/70">Stake:</span>
            <div className="flex gap-1.5">
              {[10, 50, 100, 500].map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setStake(v)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-extrabold border ${
                    stake === v ? 'bg-amber-400 text-zinc-950 border-amber-300' : 'bg-[#120b07] text-amber-100 border-amber-500/20'
                  }`}
                >
                  {store.currency}{v}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-4 gap-2">
            {['Big', 'Small', 'Odd', 'Even'].map((c) => (
              <button
                key={c}
                type="button"
                disabled={racingPhase}
                onClick={() => setSelectedPick(c)}
                className={`py-2 rounded-xl text-xs font-extrabold border ${
                  selectedPick === c ? 'bg-amber-400 text-zinc-950 border-amber-200' : 'bg-[#26170e] text-white border-amber-500/25'
                }`}
              >
                {c} · 1.96x
              </button>
            ))}
          </div>

          <div>
            <p className="text-[10px] font-bold text-amber-200/60 uppercase mb-1.5">Pick Winner #1–#10 (9.5x)</p>
            <div className="grid grid-cols-5 gap-1.5">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => {
                const pick = `Racer #${n}`;
                return (
                  <button
                    key={n}
                    type="button"
                    disabled={racingPhase}
                    onClick={() => setSelectedPick(pick)}
                    className={`py-2 rounded-xl font-black text-xs border transition-transform active:scale-95 ${
                      selectedPick === pick ? 'ring-2 ring-white scale-105' : 'border-white/15'
                    } ${BIKE_COLORS[n]}`}
                  >
                    #{n}
                  </button>
                );
              })}
            </div>
          </div>

          {selectedPick && (
            <button
              type="button"
              disabled={racingPhase}
              onClick={placeBet}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-400 to-orange-600 text-zinc-950 font-black text-sm uppercase tracking-wider"
            >
              Place Bet · {selectedPick} ({store.currency}{stake})
            </button>
          )}
        </div>

        {/* History */}
        <div className="rounded-2xl bg-[#1a110b] border border-amber-500/20 divide-y divide-amber-500/10">
          {myBets.slice(0, 4).map((b) => (
            <div key={b.id} className="flex items-center justify-between px-3 py-2 text-xs bg-amber-500/5">
              <span className="font-bold text-white">{b.pick} ({store.currency}{b.stake})</span>
              <span className={b.status === 'pending' ? 'text-amber-300 font-bold' : b.status === 'won' ? 'text-emerald-400 font-extrabold' : 'text-rose-400 font-bold'}>
                {b.status === 'pending' ? 'Racing soon...' : b.status === 'won' ? `+${store.currency}${b.win}` : `Winner #${b.winner}`}
              </span>
            </div>
          ))}
          {history.slice(0, 6).map((h) => (
            <div key={h.period} className="flex items-center justify-between px-3 py-2 text-xs">
              <span className="font-mono text-amber-200/70">{h.period.slice(-6)}</span>
              <div className="flex items-center gap-1.5">
                {h.top3.map((n, idx) => (
                  <span key={idx} className={`w-5 h-5 rounded-md grid place-items-center text-[10px] font-black ${BIKE_COLORS[n]}`}>
                    {n}
                  </span>
                ))}
              </div>
              <span className="font-bold text-amber-300">{h.winner >= 6 ? 'Big' : 'Small'}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
