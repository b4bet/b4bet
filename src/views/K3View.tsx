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

interface K3BetRecord {
  id: string;
  period: string;
  pick: string;
  stake: number;
  dice?: [number, number, number];
  win: number;
  status: 'pending' | 'won' | 'lost';
}

const SUM_PAYOUTS: Record<number, number> = {
  3: 100, 18: 100,
  4: 50, 17: 50,
  5: 25, 16: 25,
  6: 18, 15: 18,
  7: 12, 14: 12,
  8: 9, 13: 9,
  9: 7, 12: 7,
  10: 6.5, 11: 6.5,
};

function deterministicDice(periodIdx: number): [number, number, number] {
  const gen = (salt: number) => {
    let x = (periodIdx * 2654435761 + salt * 1597334677) >>> 0;
    x ^= x >>> 16;
    x = Math.imul(x, 0x85ebca6b) >>> 0;
    return (x % 6) + 1;
  };
  return [gen(1), gen(2), gen(3)];
}

function buildK3Period(idx: number): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}${m}${d}K3${String(idx % 10000).padStart(4, '0')}`;
}

function DiceFace({ value, rolling }: { value: number; rolling?: boolean }) {
  const pips: Record<number, number[]> = {
    1: [4],
    2: [0, 8],
    3: [0, 4, 8],
    4: [0, 2, 6, 8],
    5: [0, 2, 4, 6, 8],
    6: [0, 2, 3, 5, 6, 8],
  };
  const active = pips[value] ?? [4];
  return (
    <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-50 to-orange-100 border-2 border-amber-400 p-2 grid grid-cols-3 grid-rows-3 gap-0.5 shadow-lg ${
      rolling ? 'animate-bounce' : ''
    }`}>
      {Array.from({ length: 9 }, (_, i) => (
        <div key={i} className="flex items-center justify-center">
          {active.includes(i) && (
            <span className={`w-2.5 h-2.5 rounded-full ${value === 1 || value === 4 ? 'bg-rose-600' : 'bg-zinc-900'}`} />
          )}
        </div>
      ))}
    </div>
  );
}

export default function K3View({ onBack }: Props) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [tab, setTab] = useState<'total' | 'same'>('total');
  const [stake, setStake] = useState(50);
  const [selectedPick, setSelectedPick] = useState<string | null>(null);
  const [myBets, setMyBets] = useState<K3BetRecord[]>(() =>
    getLocalGameHistory<K3BetRecord>('k3'),
  );

  useEffect(() => {
    const t = setInterval(() => setNowMs(Date.now()), 250);
    return () => clearInterval(t);
  }, []);

  const cycleMs = 60_000;
  const periodIdx = Math.floor(nowMs / cycleMs);
  const remainSec = Math.max(0, Math.ceil((cycleMs - (nowMs % cycleMs)) / 1000));
  const currentPeriod = buildK3Period(periodIdx);
  const locked = remainSec <= 5;

  const latestDice = deterministicDice(periodIdx - 1);

  const history = useMemo(() => {
    return Array.from({ length: 12 }, (_, o) => {
      const idx = periodIdx - 1 - o;
      const dice = deterministicDice(idx);
      const sum = dice[0] + dice[1] + dice[2];
      return {
        period: buildK3Period(idx),
        dice,
        sum,
        size: sum >= 11 ? 'Big' : 'Small',
        parity: sum % 2 === 0 ? 'Even' : 'Odd',
      };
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
      const dice = deterministicDice(actualIdx);
      const sum = dice[0] + dice[1] + dice[2];
      const allSame = dice[0] === dice[1] && dice[1] === dice[2];
      const twoSame = dice[0] === dice[1] || dice[1] === dice[2] || dice[0] === dice[2];

      let mult = 0;
      if (b.pick === 'Big') mult = sum >= 11 ? 1.96 : 0;
      else if (b.pick === 'Small') mult = sum <= 10 ? 1.96 : 0;
      else if (b.pick === 'Odd') mult = sum % 2 === 1 ? 1.96 : 0;
      else if (b.pick === 'Even') mult = sum % 2 === 0 ? 1.96 : 0;
      else if (b.pick.startsWith('Sum ')) {
        const target = Number(b.pick.replace('Sum ', ''));
        mult = sum === target ? (SUM_PAYOUTS[target] ?? 6) : 0;
      } else if (b.pick === 'Any Triple') {
        mult = allSame ? 30 : 0;
      } else if (b.pick === '2 Same') {
        mult = twoSame ? 2.1 : 0;
      } else if (b.pick.startsWith('Triple ')) {
        const d = Number(b.pick.replace('Triple ', ''));
        mult = allSame && dice[0] === d ? 150 : 0;
      }

      const win = Math.round(b.stake * mult * 100) / 100;
      creditAndRecordGameBet({
        game: 'k3_1min',
        stake: b.stake,
        payout: win,
        multiplier: mult,
        details: { period: b.period, pick: b.pick, dice, sum },
      });
      playGameTone(win > 0 ? 'win' : 'bust');
      return { ...b, dice, win, status: (win > 0 ? 'won' : 'lost') as 'won' | 'lost' };
    });

    setMyBets(updated);
    try {
      localStorage.setItem('b4bet:hist:k3', JSON.stringify(updated.slice(0, 30)));
    } catch { /* ignore */ }
    settlingRef.current = false;
  }, [currentPeriod, periodIdx, myBets]);

  const placeBet = (pick: string) => {
    if (locked) return;
    if (!validateAndDebitStake('k3', stake)) return;
    playGameTone('tap');
    const rec: K3BetRecord = {
      id: Math.random().toString(36).slice(2),
      period: currentPeriod,
      pick,
      stake,
      win: 0,
      status: 'pending',
    };
    setMyBets(pushLocalGameHistory('k3', rec));
    setSelectedPick(null);
    cms.toast({ title: 'K3 Bet Placed', body: `${pick} · ${store.currency}${stake}`, kind: 'success' });
  };

  return (
    <div className="min-h-screen pb-24 bg-[#100a06]">
      <GameTopBar
        title="K3 1Min"
        subtitle="3-Dice Total & Triple Lottery"
        onBack={onBack}
        rulesText={
          '1. Three dice are rolled every 60 seconds.\n' +
          '2. Bet on Big (11–18), Small (3–10), Odd/Even, Exact Sum (up to 100x), or Triple/2-Same combos.'
        }
      />

      <div className="max-w-xl mx-auto px-3 pt-3 space-y-3">
        {/* Dice Stage */}
        <div className="rounded-2xl bg-gradient-to-br from-[#2b180c] via-[#1c1009] to-[#261409] border border-amber-500/30 p-4 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <div>
              <p className="text-[10px] font-bold uppercase text-amber-200/60">Period</p>
              <p className="font-mono font-black text-white">{currentPeriod}</p>
            </div>
            <div className="text-right">
              <p className="text-[10px] font-bold uppercase text-amber-200/60">Countdown</p>
              <p className={`font-mono font-black text-xl tabular-nums ${locked ? 'text-rose-400 animate-pulse' : 'text-amber-400'}`}>
                00:{String(remainSec).padStart(2, '0')}
              </p>
            </div>
          </div>

          <div className="rounded-2xl bg-[#100a06] border border-amber-500/20 py-4 px-3 flex items-center justify-center gap-4">
            {latestDice.map((d, idx) => (
              <DiceFace key={idx} value={locked ? ((remainSec + idx) % 6) + 1 : d} rolling={locked} />
            ))}
          </div>

          <div className="flex items-center justify-center gap-3 text-xs font-bold text-amber-100">
            <span>Last Sum: <strong className="text-amber-300">{latestDice[0] + latestDice[1] + latestDice[2]}</strong></span>
            <span>·</span>
            <span>{latestDice[0] + latestDice[1] + latestDice[2] >= 11 ? 'Big' : 'Small'}</span>
            <span>·</span>
            <span>{(latestDice[0] + latestDice[1] + latestDice[2]) % 2 === 0 ? 'Even' : 'Odd'}</span>
          </div>
        </div>

        {/* Stake Bar */}
        <div className="rounded-2xl bg-[#1a110b] border border-amber-500/20 p-2.5 flex items-center justify-between gap-2">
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

        {/* Bet Type Tabs */}
        <div className="rounded-2xl bg-[#1a110b] border border-amber-500/20 p-3 space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setTab('total')}
              className={`py-2 rounded-xl text-xs font-extrabold ${
                tab === 'total' ? 'bg-gradient-to-r from-amber-400 to-orange-500 text-zinc-950' : 'bg-[#120b07] text-amber-100/70'
              }`}
            >
              Total Sum &amp; Size
            </button>
            <button
              type="button"
              onClick={() => setTab('same')}
              className={`py-2 rounded-xl text-xs font-extrabold ${
                tab === 'same' ? 'bg-gradient-to-r from-amber-400 to-orange-500 text-zinc-950' : 'bg-[#120b07] text-amber-100/70'
              }`}
            >
              2 Same &amp; Triples
            </button>
          </div>

          {tab === 'total' ? (
            <>
              <div className="grid grid-cols-4 gap-2">
                {['Big', 'Small', 'Odd', 'Even'].map((choice) => (
                  <button
                    key={choice}
                    type="button"
                    disabled={locked}
                    onClick={() => setSelectedPick(choice)}
                    className={`py-2.5 rounded-xl font-extrabold text-xs border active:scale-95 transition-transform ${
                      selectedPick === choice
                        ? 'bg-amber-400 text-zinc-950 border-amber-200'
                        : 'bg-[#26170e] text-white border-amber-500/25'
                    }`}
                  >
                    <div>{choice}</div>
                    <div className="text-[10px] opacity-75">1.96x</div>
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {Object.entries(SUM_PAYOUTS).map(([num, odd]) => {
                  const pick = `Sum ${num}`;
                  return (
                    <button
                      key={num}
                      type="button"
                      disabled={locked}
                      onClick={() => setSelectedPick(pick)}
                      className={`py-2 rounded-xl border text-center active:scale-95 transition-transform ${
                        selectedPick === pick
                          ? 'bg-amber-400 text-zinc-950 border-amber-200'
                          : 'bg-[#140d09] text-amber-100 border-amber-500/20'
                      }`}
                    >
                      <div className="font-black text-sm">{num}</div>
                      <div className="text-[9px] text-amber-300/80 font-bold">{odd}x</div>
                    </button>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={locked}
                  onClick={() => setSelectedPick('2 Same')}
                  className={`py-3 rounded-xl border font-extrabold text-xs ${
                    selectedPick === '2 Same' ? 'bg-amber-400 text-zinc-950 border-amber-200' : 'bg-[#26170e] text-white border-amber-500/25'
                  }`}
                >
                  Any 2 Same · 2.1x
                </button>
                <button
                  type="button"
                  disabled={locked}
                  onClick={() => setSelectedPick('Any Triple')}
                  className={`py-3 rounded-xl border font-extrabold text-xs ${
                    selectedPick === 'Any Triple' ? 'bg-amber-400 text-zinc-950 border-amber-200' : 'bg-[#26170e] text-white border-amber-500/25'
                  }`}
                >
                  Any Triple · 30x
                </button>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {[1, 2, 3, 4, 5, 6].map((d) => {
                  const pick = `Triple ${d}`;
                  return (
                    <button
                      key={d}
                      type="button"
                      disabled={locked}
                      onClick={() => setSelectedPick(pick)}
                      className={`py-2.5 rounded-xl border font-extrabold text-xs ${
                        selectedPick === pick ? 'bg-amber-400 text-zinc-950 border-amber-200' : 'bg-[#140d09] text-amber-100 border-amber-500/20'
                      }`}
                    >
                      {d}{d}{d} · 150x
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {selectedPick && (
            <button
              type="button"
              disabled={locked}
              onClick={() => placeBet(selectedPick)}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-400 to-orange-600 text-zinc-950 font-black text-sm uppercase tracking-wider active:scale-95 transition-transform"
            >
              Confirm {selectedPick} · {store.currency}{stake}
            </button>
          )}
        </div>

        {/* History & My Bets */}
        <div className="rounded-2xl bg-[#1a110b] border border-amber-500/20 overflow-hidden">
          <div className="px-3 py-2 border-b border-amber-500/15 flex items-center justify-between">
            <span className="text-xs font-extrabold text-amber-200 uppercase">Recent Draws &amp; Bets</span>
          </div>
          <div className="divide-y divide-amber-500/10">
            {myBets.slice(0, 4).map((b) => (
              <div key={b.id} className="flex items-center justify-between px-3 py-2 text-xs bg-amber-500/5">
                <span className="font-bold text-white">{b.pick} <span className="text-amber-200/60">({store.currency}{b.stake})</span></span>
                <span className={b.status === 'pending' ? 'text-amber-300 font-bold' : b.status === 'won' ? 'text-emerald-400 font-extrabold' : 'text-rose-400 font-bold'}>
                  {b.status === 'pending' ? 'Pending' : b.status === 'won' ? `+${store.currency}${b.win}` : `Lost (${b.dice?.join('-')})`}
                </span>
              </div>
            ))}
            {history.slice(0, 6).map((h) => (
              <div key={h.period} className="flex items-center justify-between px-3 py-2 text-xs">
                <span className="font-mono text-amber-200/70">{h.period.slice(-6)}</span>
                <span className="font-bold text-white">{h.dice.join(' + ')} = {h.sum}</span>
                <span className="text-amber-300 font-bold">{h.size} · {h.parity}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
