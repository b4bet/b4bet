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

interface Props {
  onBack: () => void;
}

type PosKey = 'A' | 'B' | 'C' | 'D' | 'E' | 'SUM';

interface FiveDBetRecord {
  id: string;
  period: string;
  pos: PosKey;
  pick: string;
  stake: number;
  digits?: number[];
  win: number;
  status: 'pending' | 'won' | 'lost';
}

function deterministicFive(idx: number): number[] {
  return [0, 1, 2, 3, 4].map((slot) => {
    let x = (idx * 2654435761 + (slot + 7) * 1597334677) >>> 0;
    x ^= x >>> 16;
    x = Math.imul(x, 0x7feb352d) >>> 0;
    return x % 10;
  });
}

function build5DPeriod(idx: number): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}${m}${d}5D${String(idx % 10000).padStart(4, '0')}`;
}

export default function FiveDView({ onBack }: Props) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [pos, setPos] = useState<PosKey>('A');
  const [stake, setStake] = useState(50);
  const [selectedPick, setSelectedPick] = useState<string | null>(null);
  const [myBets, setMyBets] = useState<FiveDBetRecord[]>(() =>
    getLocalGameHistory<FiveDBetRecord>('fived'),
  );

  useEffect(() => {
    const t = setInterval(() => setNowMs(Date.now()), 250);
    return () => clearInterval(t);
  }, []);

  const cycleMs = 60_000;
  const periodIdx = Math.floor(nowMs / cycleMs);
  const remainSec = Math.max(0, Math.ceil((cycleMs - (nowMs % cycleMs)) / 1000));
  const currentPeriod = build5DPeriod(periodIdx);
  const locked = remainSec <= 5;
  const latest = deterministicFive(periodIdx - 1);

  const history = useMemo(() => {
    return Array.from({ length: 8 }, (_, i) => {
      const idx = periodIdx - 1 - i;
      const digits = deterministicFive(idx);
      const sum = digits.reduce((a, b) => a + b, 0);
      return { period: build5DPeriod(idx), digits, sum };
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
      const digits = deterministicFive(actualIdx);
      const sum = digits.reduce((a, c) => a + c, 0);
      const val =
        b.pos === 'SUM' ? sum : digits[['A', 'B', 'C', 'D', 'E'].indexOf(b.pos)];

      let mult = 0;
      if (b.pos === 'SUM') {
        if (b.pick === 'High') mult = sum >= 23 ? 1.96 : 0;
        else if (b.pick === 'Low') mult = sum <= 22 ? 1.96 : 0;
        else if (b.pick === 'Odd') mult = sum % 2 === 1 ? 1.96 : 0;
        else if (b.pick === 'Even') mult = sum % 2 === 0 ? 1.96 : 0;
      } else {
        if (b.pick === 'High') mult = val >= 5 ? 1.96 : 0;
        else if (b.pick === 'Low') mult = val <= 4 ? 1.96 : 0;
        else if (b.pick === 'Odd') mult = val % 2 === 1 ? 1.96 : 0;
        else if (b.pick === 'Even') mult = val % 2 === 0 ? 1.96 : 0;
        else if (/^\d$/.test(b.pick)) mult = Number(b.pick) === val ? 9 : 0;
      }

      const win = Math.round(b.stake * mult * 100) / 100;
      creditAndRecordGameBet({
        game: 'fived_1min',
        stake: b.stake,
        payout: win,
        multiplier: mult,
        details: { period: b.period, pos: b.pos, pick: b.pick, digits },
      });
      playGameTone(win > 0 ? 'win' : 'bust');
      return { ...b, digits, win, status: (win > 0 ? 'won' : 'lost') as 'won' | 'lost' };
    });

    setMyBets(updated);
    try {
      localStorage.setItem('b4bet:hist:fived', JSON.stringify(updated.slice(0, 30)));
    } catch { /* ignore */ }
    settlingRef.current = false;
  }, [currentPeriod, periodIdx, myBets]);

  const placeBet = () => {
    if (!selectedPick || locked) return;
    if (!validateAndDebitStake('fived', stake)) return;
    playGameTone('tap');
    const rec: FiveDBetRecord = {
      id: Math.random().toString(36).slice(2),
      period: currentPeriod,
      pos,
      pick: selectedPick,
      stake,
      win: 0,
      status: 'pending',
    };
    setMyBets(pushLocalGameHistory('fived', rec));
    setSelectedPick(null);
    cms.toast({ title: '5D Bet Placed', body: `${pos}: ${selectedPick} · ${store.currency}${stake}`, kind: 'success' });
  };

  return (
    <div className="min-h-screen pb-24 bg-[#100a06]">
      <GameTopBar
        title="5D 1Min"
        subtitle="5-Reel Digit & Sum Prediction"
        onBack={onBack}
        rulesText={
          '1. Pick a reel position (A–E) or Total Sum.\n' +
          '2. Bet High/Low/Odd/Even (1.96x) or an exact digit 0–9 (9x).'
        }
      />

      <div className="max-w-xl mx-auto px-3 pt-3 space-y-3">
        {/* 5D Reel Header */}
        <div className="rounded-2xl bg-[#1b110b] border border-amber-500/25 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[10px] font-bold uppercase text-amber-200/60">Period</p>
              <p className="font-mono font-black text-white">{currentPeriod}</p>
            </div>
            <p className={`font-mono font-black text-xl tabular-nums ${locked ? 'text-rose-400 animate-pulse' : 'text-amber-400'}`}>
              00:{String(remainSec).padStart(2, '0')}
            </p>
          </div>

          <div className="grid grid-cols-5 gap-2">
            {['A', 'B', 'C', 'D', 'E'].map((letter, idx) => (
              <div key={letter} className="rounded-xl bg-[#100a06] border border-amber-500/20 py-2.5 text-center">
                <p className="text-[10px] font-bold text-amber-300/60">{letter}</p>
                <p className="font-display font-black text-2xl text-amber-300 tabular-nums mt-0.5">
                  {locked ? (remainSec + idx) % 10 : latest[idx]}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Position selector */}
        <div className="rounded-2xl bg-[#1a110b] border border-amber-500/20 p-3 space-y-3">
          <div className="grid grid-cols-6 gap-1.5">
            {(['A', 'B', 'C', 'D', 'E', 'SUM'] as PosKey[]).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => { setPos(k); setSelectedPick(null); }}
                className={`py-2 rounded-xl text-xs font-extrabold ${
                  pos === k ? 'bg-amber-400 text-zinc-950' : 'bg-[#120b07] text-amber-100/70'
                }`}
              >
                {k}
              </button>
            ))}
          </div>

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
            {['High', 'Low', 'Odd', 'Even'].map((choice) => (
              <button
                key={choice}
                type="button"
                disabled={locked}
                onClick={() => setSelectedPick(choice)}
                className={`py-2.5 rounded-xl font-extrabold text-xs border ${
                  selectedPick === choice ? 'bg-amber-400 text-zinc-950 border-amber-200' : 'bg-[#26170e] text-white border-amber-500/25'
                }`}
              >
                {choice} · 1.96x
              </button>
            ))}
          </div>

          {pos !== 'SUM' && (
            <div className="grid grid-cols-5 gap-2">
              {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
                <button
                  key={n}
                  type="button"
                  disabled={locked}
                  onClick={() => setSelectedPick(String(n))}
                  className={`py-2.5 rounded-xl font-black text-sm border ${
                    selectedPick === String(n)
                      ? 'bg-amber-400 text-zinc-950 border-amber-200'
                      : 'bg-[#120b07] text-amber-100 border-amber-500/20'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          )}

          {selectedPick && (
            <button
              type="button"
              disabled={locked}
              onClick={placeBet}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-400 to-orange-600 text-zinc-950 font-black text-sm uppercase tracking-wider"
            >
              Bet {pos} · {selectedPick} ({store.currency}{stake})
            </button>
          )}
        </div>

        {/* History */}
        <div className="rounded-2xl bg-[#1a110b] border border-amber-500/20 divide-y divide-amber-500/10">
          {myBets.slice(0, 4).map((b) => (
            <div key={b.id} className="flex items-center justify-between px-3 py-2 text-xs bg-amber-500/5">
              <span className="font-bold text-white">{b.pos}: {b.pick} ({store.currency}{b.stake})</span>
              <span className={b.status === 'pending' ? 'text-amber-300 font-bold' : b.status === 'won' ? 'text-emerald-400 font-extrabold' : 'text-rose-400 font-bold'}>
                {b.status === 'pending' ? 'Pending' : b.status === 'won' ? `+${store.currency}${b.win}` : `Lost (${b.digits?.join('')})`}
              </span>
            </div>
          ))}
          {history.map((h) => (
            <div key={h.period} className="flex items-center justify-between px-3 py-2 text-xs">
              <span className="font-mono text-amber-200/70">{h.period.slice(-6)}</span>
              <span className="font-mono font-black text-white tracking-widest">{h.digits.join(' ')}</span>
              <span className="font-bold text-amber-300">Sum {h.sum}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
