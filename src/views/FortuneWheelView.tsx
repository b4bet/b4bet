import { useState } from 'react';
import GameTopBar from '../components/GameTopBar';
import { store } from '../lib/store';
import {
  creditAndRecordGameBet,
  playGameTone,
  validateAndDebitStake,
} from '../lib/gameLedger';
import { cms } from '../lib/cms';
import { auth } from '../lib/auth';
import { bus } from '../lib/bus';
import { Sparkles, Gift } from 'lucide-react';

interface Props {
  onBack: () => void;
}

const SEGMENTS = [
  { label: '0x', mult: 0, color: '#3f3f46' },
  { label: '1.5x', mult: 1.5, color: '#f59e0b' },
  { label: '0.5x', mult: 0.5, color: '#ef4444' },
  { label: '3x', mult: 3, color: '#10b981' },
  { label: '2x', mult: 2, color: '#3b82f6' },
  { label: '10x', mult: 10, color: '#a855f7' },
  { label: '1.2x', mult: 1.2, color: '#ec4899' },
  { label: '5x', mult: 5, color: '#ea580c' },
];

const DAILY_SPIN_KEY = 'b4bet:daily_wheel_ts';

export default function FortuneWheelView({ onBack }: Props) {
  const [stake, setStake] = useState(50);
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [lastResult, setLastResult] = useState<string | null>(null);
  const [lastClaimTs, setLastClaimTs] = useState<number>(() => {
    try {
      return Number(localStorage.getItem(DAILY_SPIN_KEY) ?? '0');
    } catch {
      return 0;
    }
  });

  const dailyReady = Date.now() - lastClaimTs >= 24 * 60 * 60 * 1000;

  const spinWheel = (isFreeDaily: boolean) => {
    if (spinning) return;

    if (isFreeDaily) {
      if (!auth.getSession()) {
        bus.emit('auth:open_modal' as Parameters<typeof bus.emit>[0], 'login');
        return;
      }
      if (!dailyReady) return;
    } else {
      if (!validateAndDebitStake('wheel', stake)) return;
    }

    setSpinning(true);
    setLastResult(null);
    playGameTone('spin');

    // Weighted pick
    const weights = [0.22, 0.22, 0.18, 0.11, 0.14, 0.02, 0.08, 0.03];
    let r = Math.random();
    let idx = 0;
    for (let i = 0; i < weights.length; i++) {
      r -= weights[i];
      if (r <= 0) {
        idx = i;
        break;
      }
    }

    const segAngle = 360 / SEGMENTS.length;
    const targetStop = 360 - (idx * segAngle + segAngle / 2);
    const nextRot = rotation + 1440 + ((targetStop - (rotation % 360) + 360) % 360);
    setRotation(nextRot);

    setTimeout(() => {
      const seg = SEGMENTS[idx];
      setSpinning(false);

      if (isFreeDaily) {
        const bonus = Math.max(10, Math.round((seg.mult || 0.5) * 20));
        store.credit(bonus);
        const now = Date.now();
        setLastClaimTs(now);
        try { localStorage.setItem(DAILY_SPIN_KEY, String(now)); } catch { /* ignore */ }
        playGameTone('bigwin');
        setLastResult(`Daily Reward: +${store.currency}${bonus}`);
        cms.toast({ title: 'Daily Wheel Reward!', body: `Credited ${store.currency}${bonus}`, kind: 'success' });
        return;
      }

      const payout = Math.round(stake * seg.mult * 100) / 100;
      creditAndRecordGameBet({
        game: 'fortune_wheel',
        stake,
        payout,
        multiplier: seg.mult,
        details: { segment: seg.label },
      });

      if (payout > 0) {
        playGameTone(seg.mult >= 3 ? 'bigwin' : 'win');
        setLastResult(`Landed ${seg.label} · Won ${store.currency}${payout}`);
      } else {
        playGameTone('bust');
        setLastResult(`Landed ${seg.label} · Try again!`);
      }
    }, 3200);
  };

  return (
    <div className="min-h-screen pb-24 bg-gradient-to-b from-[#231208] via-[#130b06] to-[#0a0604]">
      <GameTopBar
        title="Fortune Spin Wheel"
        subtitle="Daily Free Bonus & Instant Multiplier Spin"
        onBack={onBack}
        rulesText={
          '1. Claim your Free Daily Bonus Spin once every 24 hours.\n' +
          '2. Or place a stake to spin the wheel for instant up to 10x multipliers!'
        }
      />

      <div className="max-w-xl mx-auto px-3 pt-4 space-y-4">
        {/* Wheel Stage */}
        <div className="relative rounded-3xl bg-[#1a1009] border border-amber-500/30 p-5 flex flex-col items-center space-y-4 shadow-2xl">
          {/* Pointer Triangle */}
          <div className="w-0 h-0 border-l-[12px] border-r-[12px] border-t-[20px] border-l-transparent border-r-transparent border-t-amber-400 drop-shadow -mb-2 z-10" />

          {/* Spinning SVG Wheel */}
          <div
            className="w-64 h-64 rounded-full p-2 bg-gradient-to-b from-amber-300 via-orange-500 to-amber-700 shadow-[0_0_32px_rgba(245,158,11,0.4)]"
          >
            <svg
              viewBox="0 0 200 200"
              className="w-full h-full rounded-full transition-transform duration-[3200ms] ease-[cubic-bezier(0.15,0.85,0.2,1)]"
              style={{ transform: `rotate(${rotation}deg)` }}
            >
              {SEGMENTS.map((seg, i) => {
                const start = (i * 360) / SEGMENTS.length - 90;
                const end = ((i + 1) * 360) / SEGMENTS.length - 90;
                const rad1 = (start * Math.PI) / 180;
                const rad2 = (end * Math.PI) / 180;
                const x1 = 100 + 98 * Math.cos(rad1);
                const y1 = 100 + 98 * Math.sin(rad1);
                const x2 = 100 + 98 * Math.cos(rad2);
                const y2 = 100 + 98 * Math.sin(rad2);
                const midRad = (((start + end) / 2) * Math.PI) / 180;
                const tx = 100 + 62 * Math.cos(midRad);
                const ty = 100 + 62 * Math.sin(midRad);
                return (
                  <g key={seg.label}>
                    <path
                      d={`M100,100 L${x1},${y1} A98,98 0 0,1 ${x2},${y2} Z`}
                      fill={seg.color}
                      stroke="#18100a"
                      strokeWidth="2"
                    />
                    <text
                      x={tx}
                      y={ty}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fill="#ffffff"
                      fontSize="13"
                      fontWeight="900"
                    >
                      {seg.label}
                    </text>
                  </g>
                );
              })}
              <circle cx="100" cy="100" r="22" fill="#18100a" stroke="#fbbf24" strokeWidth="4" />
              <text x="100" y="105" textAnchor="middle" fill="#fbbf24" fontSize="13" fontWeight="900">B4</text>
            </svg>
          </div>

          {lastResult && (
            <div className="px-4 py-2 rounded-xl bg-amber-400/15 border border-amber-400/40 text-amber-300 text-sm font-extrabold text-center">
              {lastResult}
            </div>
          )}
        </div>

        {/* Daily Free Spin Banner */}
        <button
          type="button"
          disabled={!dailyReady || spinning}
          onClick={() => spinWheel(true)}
          className={`w-full py-3 rounded-2xl border font-extrabold text-sm flex items-center justify-center gap-2 transition-all ${
            dailyReady
              ? 'bg-gradient-to-r from-emerald-500 to-green-600 text-white border-emerald-300 active:scale-95'
              : 'bg-[#1a110b] text-amber-200/50 border-amber-500/20 cursor-not-allowed'
          }`}
        >
          <Gift className="w-4 h-4" />
          <span>{dailyReady ? 'Claim Free Daily Bonus Spin' : 'Daily Bonus Claimed (Come back in 24h)'}</span>
        </button>

        {/* Cash Wheel Controls */}
        <div className="rounded-2xl bg-[#1a110b] border border-amber-500/25 p-3 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-amber-200/70">Wheel Stake</span>
            <div className="flex gap-1.5">
              {[20, 50, 100, 500, 1000].map((v) => (
                <button
                  key={v}
                  type="button"
                  disabled={spinning}
                  onClick={() => setStake(v)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-extrabold border ${
                    stake === v ? 'bg-amber-400 text-zinc-950 border-amber-200' : 'bg-[#120b07] text-amber-100 border-amber-500/20'
                  }`}
                >
                  {v >= 1000 ? '1K' : v}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            disabled={spinning}
            onClick={() => spinWheel(false)}
            className="w-full py-3.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-600 text-zinc-950 font-black text-base uppercase tracking-wider flex items-center justify-center gap-2 active:scale-95 transition-transform disabled:opacity-50"
          >
            <Sparkles className="w-5 h-5" />
            <span>{spinning ? 'Spinning Wheel...' : `Spin · ${store.currency}${stake}`}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
