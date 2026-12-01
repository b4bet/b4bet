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

export type WingoDuration = 30 | 60 | 180 | 300;

interface Props {
  initialDuration?: WingoDuration;
  onBack: () => void;
}

interface WingoDrawRecord {
  period: string;
  digit: number;
  size: 'Big' | 'Small';
  colors: ('green' | 'red' | 'violet')[];
}

interface WingoBetRecord {
  id: string;
  period: string;
  duration: WingoDuration;
  pick: string;
  stake: number;
  resultDigit?: number;
  win: number;
  status: 'pending' | 'won' | 'lost';
}

const DURATIONS: { sec: WingoDuration; label: string; sub: string }[] = [
  { sec: 30, label: 'Win Go 30S', sub: '30 sec' },
  { sec: 60, label: 'Win Go 1Min', sub: '1 min' },
  { sec: 180, label: 'Win Go 3Min', sub: '3 min' },
  { sec: 300, label: 'Win Go 5Min', sub: '5 min' },
];

function deterministicDigit(periodIdx: number, dur: WingoDuration): number {
  let x = (periodIdx * 2654435761 + dur * 1013904223) >>> 0;
  x ^= x >>> 16;
  x = Math.imul(x, 0x7feb352d) >>> 0;
  x ^= x >>> 15;
  return x % 10;
}

function getDigitColors(d: number): ('green' | 'red' | 'violet')[] {
  if (d === 0) return ['red', 'violet'];
  if (d === 5) return ['green', 'violet'];
  return d % 2 === 1 ? ['green'] : ['red'];
}

function buildPeriodCode(dur: WingoDuration, idx: number): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}${m}${d}${dur === 30 ? '01' : dur === 60 ? '02' : dur === 180 ? '03' : '04'}${String(idx % 10000).padStart(4, '0')}`;
}

export default function WingoView({ initialDuration = 30, onBack }: Props) {
  const [duration, setDuration] = useState<WingoDuration>(initialDuration);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [tab, setTab] = useState<'history' | 'mybets'>('history');

  // Pending bet sheet state
  const [selectedPick, setSelectedPick] = useState<string | null>(null);
  const [unitStake, setUnitStake] = useState(10);
  const [multiplierQty, setMultiplierQty] = useState(1);

  const [myBets, setMyBets] = useState<WingoBetRecord[]>(() =>
    getLocalGameHistory<WingoBetRecord>('wingo'),
  );
  const [resultBanner, setResultBanner] = useState<{
    won: boolean;
    digit: number;
    amount: number;
    period: string;
  } | null>(null);

  useEffect(() => {
    setDuration(initialDuration);
  }, [initialDuration]);

  useEffect(() => {
    const t = setInterval(() => setNowMs(Date.now()), 250);
    return () => clearInterval(t);
  }, []);

  const cycleMs = duration * 1000;
  const periodIdx = Math.floor(nowMs / cycleMs);
  const remainSec = Math.max(0, Math.ceil((cycleMs - (nowMs % cycleMs)) / 1000));
  const currentPeriod = buildPeriodCode(duration, periodIdx);
  const locked = remainSec <= 5;

  // Deterministic past 15 draws for current duration
  const drawHistory = useMemo<WingoDrawRecord[]>(() => {
    return Array.from({ length: 15 }, (_, offset) => {
      const idx = periodIdx - 1 - offset;
      const digit = deterministicDigit(idx, duration);
      return {
        period: buildPeriodCode(duration, idx),
        digit,
        size: digit >= 5 ? 'Big' : 'Small',
        colors: getDigitColors(digit),
      };
    });
  }, [periodIdx, duration]);

  // Settle any pending bets whose period finished
  const settlingRef = useRef(false);
  useEffect(() => {
    if (settlingRef.current) return;
    const pending = myBets.filter((b) => b.status === 'pending');
    if (pending.length === 0) return;

    // Check if periodIdx changed beyond bet's period
    const currentByDur: Record<WingoDuration, string> = {
      30: buildPeriodCode(30, Math.floor(nowMs / 30_000)),
      60: buildPeriodCode(60, Math.floor(nowMs / 60_000)),
      180: buildPeriodCode(180, Math.floor(nowMs / 180_000)),
      300: buildPeriodCode(300, Math.floor(nowMs / 300_000)),
    };

    const toSettle = pending.filter((b) => b.period !== currentByDur[b.duration]);
    if (toSettle.length === 0) return;

    settlingRef.current = true;
    const updated = myBets.map((b) => {
      if (b.status !== 'pending' || b.period === currentByDur[b.duration]) return b;
      const betIdxNum = Number(b.period.slice(-4));
      const approxNowIdx = Math.floor(nowMs / (b.duration * 1000));
      const baseThousands = Math.floor(approxNowIdx / 10000) * 10000;
      const actualIdx = baseThousands + betIdxNum <= approxNowIdx ? baseThousands + betIdxNum : baseThousands - 10000 + betIdxNum;
      const digit = deterministicDigit(actualIdx, b.duration);
      const colors = getDigitColors(digit);

      let mult = 0;
      if (b.pick === 'Green') {
        mult = digit === 5 ? 1.5 : colors.includes('green') ? 2 : 0;
      } else if (b.pick === 'Red') {
        mult = digit === 0 ? 1.5 : colors.includes('red') ? 2 : 0;
      } else if (b.pick === 'Violet') {
        mult = colors.includes('violet') ? 4.5 : 0;
      } else if (b.pick === 'Big') {
        mult = digit >= 5 ? 2 : 0;
      } else if (b.pick === 'Small') {
        mult = digit < 5 ? 2 : 0;
      } else if (b.pick.startsWith('Num ')) {
        const target = Number(b.pick.replace('Num ', ''));
        mult = digit === target ? 9 : 0;
      }

      const win = Math.round(b.stake * mult * 100) / 100;
      creditAndRecordGameBet({
        game: `wingo_${b.duration}s`,
        stake: b.stake,
        payout: win,
        multiplier: mult,
        details: { period: b.period, pick: b.pick, resultDigit: digit },
      });

      if (win > 0) {
        playGameTone('win');
        setResultBanner({ won: true, digit, amount: win, period: b.period });
      } else {
        playGameTone('bust');
        setResultBanner({ won: false, digit, amount: b.stake, period: b.period });
      }

      return {
        ...b,
        resultDigit: digit,
        win,
        status: (win > 0 ? 'won' : 'lost') as 'won' | 'lost',
      };
    });

    setMyBets(updated);
    try {
      localStorage.setItem('b4bet:hist:wingo', JSON.stringify(updated.slice(0, 30)));
    } catch { /* ignore */ }
    settlingRef.current = false;
  }, [nowMs, myBets]);

  const placeBet = () => {
    if (!selectedPick || locked) return;
    const totalStake = unitStake * multiplierQty;
    if (!validateAndDebitStake('wingo', totalStake)) return;

    playGameTone('tap');
    const rec: WingoBetRecord = {
      id: Math.random().toString(36).slice(2),
      period: currentPeriod,
      duration,
      pick: selectedPick,
      stake: totalStake,
      win: 0,
      status: 'pending',
    };
    const next = pushLocalGameHistory('wingo', rec);
    setMyBets(next);
    setSelectedPick(null);
    cms.toast({
      title: 'Bet Placed',
      body: `${selectedPick} · ${store.currency}${totalStake} on #${currentPeriod.slice(-4)}`,
      kind: 'success',
    });
  };

  const mins = String(Math.floor(remainSec / 60)).padStart(2, '0');
  const secs = String(remainSec % 60).padStart(2, '0');

  return (
    <div className="min-h-screen pb-24 bg-[#100a06]">
      <GameTopBar
        title={`Win Go ${duration === 30 ? '30S' : duration === 60 ? '1Min' : duration === 180 ? '3Min' : '5Min'}`}
        subtitle="Color, Number & Size Prediction"
        onBack={onBack}
        rulesText={
          '1. Pick Green (2x), Red (2x), Violet (4.5x), Big/Small (2x) or an exact digit 0–9 (9x).\n' +
          '2. Betting locks in the final 5 seconds of every period.\n' +
          '3. Digit 0 splits Red+Violet and 5 splits Green+Violet (1.5x on Red/Green).'
        }
      />

      <div className="max-w-xl mx-auto px-3 pt-3 space-y-3">
        {/* Duration selector tabs */}
        <div className="grid grid-cols-4 gap-1.5 bg-[#1b110b] border border-amber-500/20 rounded-2xl p-1.5">
          {DURATIONS.map((d) => {
            const active = duration === d.sec;
            return (
              <button
                key={d.sec}
                type="button"
                onClick={() => { setDuration(d.sec); setSelectedPick(null); }}
                className={`py-2 px-1 rounded-xl text-center transition-all ${
                  active
                    ? 'bg-gradient-to-b from-amber-400 to-orange-600 text-zinc-950 font-black shadow-md'
                    : 'text-amber-100/70 hover:text-white font-semibold'
                }`}
              >
                <div className="text-[11px] leading-tight">{d.label}</div>
              </button>
            );
          })}
        </div>

        {/* Period & Countdown Card */}
        <div className="relative rounded-2xl bg-gradient-to-r from-orange-600 via-amber-500 to-orange-600 p-3.5 text-zinc-950 shadow-lg flex items-center justify-between">
          <div>
            <p className="text-[10px] font-black uppercase tracking-wider opacity-80">Period</p>
            <p className="font-mono font-black text-base tabular-nums">{currentPeriod}</p>
            <div className="flex items-center gap-1 mt-1.5">
              {drawHistory.slice(0, 5).map((h, i) => (
                <span
                  key={i}
                  className={`w-6 h-6 rounded-full grid place-items-center text-[11px] font-black text-white shadow ${
                    h.colors.includes('violet')
                      ? 'bg-purple-600'
                      : h.colors.includes('green')
                      ? 'bg-emerald-600'
                      : 'bg-rose-600'
                  }`}
                >
                  {h.digit}
                </span>
              ))}
            </div>
          </div>

          <div className="text-right">
            <p className="text-[10px] font-black uppercase tracking-wider opacity-80">Time Remaining</p>
            <div className="flex items-center gap-1 mt-1 justify-end">
              {[mins[0], mins[1], ':', secs[0], secs[1]].map((ch, idx) =>
                ch === ':' ? (
                  <span key={idx} className="font-black text-lg px-0.5">:</span>
                ) : (
                  <span
                    key={idx}
                    className={`w-7 h-9 rounded-lg bg-[#160d07] text-amber-300 font-mono font-black text-lg grid place-items-center tabular-nums shadow-inner ${
                      locked ? 'text-rose-400 animate-pulse' : ''
                    }`}
                  >
                    {ch}
                  </span>
                ),
              )}
            </div>
          </div>
        </div>

        {/* Betting Board */}
        <div className="relative rounded-2xl bg-[#1a110b] border border-amber-500/20 p-3 space-y-3">
          {locked && (
            <div className="absolute inset-0 z-20 rounded-2xl bg-black/75 backdrop-blur-xs flex flex-col items-center justify-center">
              <span className="font-mono font-black text-6xl text-amber-400 tabular-nums animate-pulse">
                0{remainSec}
              </span>
              <span className="text-xs font-bold text-amber-100/80 mt-1 uppercase tracking-widest">
                Drawing Result...
              </span>
            </div>
          )}

          {/* Colors */}
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              disabled={locked}
              onClick={() => setSelectedPick('Green')}
              className="py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-green-600 text-white font-extrabold text-sm shadow active:scale-95 transition-transform"
            >
              Green · 2x
            </button>
            <button
              type="button"
              disabled={locked}
              onClick={() => setSelectedPick('Violet')}
              className="py-2.5 rounded-xl bg-gradient-to-r from-violet-500 to-purple-700 text-white font-extrabold text-sm shadow active:scale-95 transition-transform"
            >
              Violet · 4.5x
            </button>
            <button
              type="button"
              disabled={locked}
              onClick={() => setSelectedPick('Red')}
              className="py-2.5 rounded-xl bg-gradient-to-r from-rose-500 to-red-600 text-white font-extrabold text-sm shadow active:scale-95 transition-transform"
            >
              Red · 2x
            </button>
          </div>

          {/* 0 - 9 Number Balls */}
          <div className="grid grid-cols-5 gap-2 py-1">
            {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
              <button
                key={num}
                type="button"
                disabled={locked}
                onClick={() => setSelectedPick(`Num ${num}`)}
                className={`h-12 rounded-full font-display font-black text-lg text-white shadow-md border-2 border-white/25 active:scale-95 transition-transform lotto-ball-${num}`}
              >
                {num}
              </button>
            ))}
          </div>

          {/* Big / Small */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={locked}
              onClick={() => setSelectedPick('Big')}
              className="py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-zinc-950 font-black text-sm shadow active:scale-95 transition-transform"
            >
              BIG (5–9) · 2x
            </button>
            <button
              type="button"
              disabled={locked}
              onClick={() => setSelectedPick('Small')}
              className="py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 text-white font-black text-sm shadow active:scale-95 transition-transform"
            >
              SMALL (0–4) · 2x
            </button>
          </div>
        </div>

        {/* History & My Bets Tabs */}
        <div className="rounded-2xl bg-[#1a110b] border border-amber-500/20 overflow-hidden">
          <div className="grid grid-cols-2 border-b border-amber-500/15">
            <button
              type="button"
              onClick={() => setTab('history')}
              className={`py-2.5 text-xs font-extrabold uppercase tracking-wider ${
                tab === 'history' ? 'bg-amber-500/15 text-amber-300 border-b-2 border-amber-400' : 'text-amber-100/50'
              }`}
            >
              Game History
            </button>
            <button
              type="button"
              onClick={() => setTab('mybets')}
              className={`py-2.5 text-xs font-extrabold uppercase tracking-wider ${
                tab === 'mybets' ? 'bg-amber-500/15 text-amber-300 border-b-2 border-amber-400' : 'text-amber-100/50'
              }`}
            >
              My Bets ({myBets.length})
            </button>
          </div>

          {tab === 'history' ? (
            <div className="divide-y divide-amber-500/10">
              <div className="grid grid-cols-4 px-3 py-2 text-[10px] font-bold uppercase text-amber-200/50">
                <span>Period</span>
                <span className="text-center">Number</span>
                <span className="text-center">Size</span>
                <span className="text-right">Color</span>
              </div>
              {drawHistory.slice(0, 10).map((row) => (
                <div key={row.period} className="grid grid-cols-4 items-center px-3 py-2 text-xs">
                  <span className="font-mono text-amber-100/80 tabular-nums">{row.period.slice(-6)}</span>
                  <span className={`text-center font-black text-base tabular-nums ${
                    row.colors.includes('green') ? 'text-emerald-400' : 'text-rose-400'
                  }`}>
                    {row.digit}
                  </span>
                  <span className="text-center font-bold text-amber-200/80">{row.size}</span>
                  <div className="flex justify-end gap-1">
                    {row.colors.map((c) => (
                      <span
                        key={c}
                        className={`w-3 h-3 rounded-full ${
                          c === 'green' ? 'bg-emerald-500' : c === 'red' ? 'bg-rose-500' : 'bg-purple-500'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : myBets.length === 0 ? (
            <p className="py-6 text-center text-xs text-amber-200/50">No bets placed yet. Select a color or number above!</p>
          ) : (
            <div className="divide-y divide-amber-500/10 max-h-64 overflow-y-auto">
              {myBets.map((b) => (
                <div key={b.id} className="flex items-center justify-between px-3 py-2.5 text-xs">
                  <div>
                    <p className="font-bold text-white">{b.pick} <span className="text-amber-300/60">({b.duration}s)</span></p>
                    <p className="text-[10px] font-mono text-amber-200/50">#{b.period.slice(-6)} · Stake {store.currency}{b.stake}</p>
                  </div>
                  <div className="text-right">
                    {b.status === 'pending' ? (
                      <span className="text-amber-400 font-bold">Waiting...</span>
                    ) : b.status === 'won' ? (
                      <span className="text-emerald-400 font-extrabold tabular-nums">+{store.currency}{b.win.toFixed(0)}</span>
                    ) : (
                      <span className="text-rose-400 font-bold">Lost (#{b.resultDigit})</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Stake Confirmation Bottom Sheet */}
      {selectedPick && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-end justify-center" onClick={() => setSelectedPick(null)}>
          <div
            className="w-full max-w-xl rounded-t-3xl bg-[#1b110b] border-t border-amber-500/35 p-4 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="text-center">
              <p className="text-xs font-bold uppercase text-amber-300/70">Select Stake</p>
              <h3 className="font-display font-black text-lg text-white mt-0.5">Betting on {selectedPick}</h3>
            </div>

            <div className="space-y-2">
              <p className="text-[11px] font-bold text-amber-200/70">Amount</p>
              <div className="grid grid-cols-4 gap-2">
                {[10, 100, 500, 1000].map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setUnitStake(v)}
                    className={`py-2 rounded-xl font-extrabold text-xs border ${
                      unitStake === v
                        ? 'bg-amber-400 text-zinc-950 border-amber-300'
                        : 'bg-[#120b07] text-amber-100 border-amber-500/20'
                    }`}
                  >
                    {store.currency}{v}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-[11px] font-bold text-amber-200/70">Quantity Multiplier</p>
              <div className="grid grid-cols-4 gap-2">
                {[1, 2, 5, 10].map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => setMultiplierQty(q)}
                    className={`py-2 rounded-xl font-extrabold text-xs border ${
                      multiplierQty === q
                        ? 'bg-orange-500 text-zinc-950 border-orange-300'
                        : 'bg-[#120b07] text-amber-100 border-amber-500/20'
                    }`}
                  >
                    x{q}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => setSelectedPick(null)}
                className="w-1/3 py-3 rounded-xl bg-white/10 text-amber-100 font-bold text-sm"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={placeBet}
                className="flex-1 py-3 rounded-xl bg-gradient-to-r from-amber-400 to-orange-600 text-zinc-950 font-black text-sm active:scale-95 transition-transform"
              >
                Total Bet · {store.currency}{(unitStake * multiplierQty).toLocaleString('en-IN')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Settlement Popup */}
      {resultBanner && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4" onClick={() => setResultBanner(null)}>
          <div className="w-full max-w-xs rounded-3xl bg-[#1b110b] border border-amber-400/50 p-5 text-center space-y-3 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <p className={`font-display font-black text-xl ${resultBanner.won ? 'text-emerald-400' : 'text-rose-400'}`}>
              {resultBanner.won ? 'Congratulations!' : 'Better Luck Next Round'}
            </p>
            <div className="flex items-center justify-center gap-2">
              <span className={`w-12 h-12 rounded-full grid place-items-center text-white font-black text-xl lotto-ball-${resultBanner.digit}`}>
                {resultBanner.digit}
              </span>
            </div>
            <p className="text-sm font-bold text-white">
              {resultBanner.won
                ? `Won ${store.currency}${resultBanner.amount.toLocaleString('en-IN')}`
                : `Period #${resultBanner.period.slice(-6)}`}
            </p>
            <button
              type="button"
              onClick={() => setResultBanner(null)}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-600 text-zinc-950 font-black text-xs uppercase"
            >
              Continue
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
