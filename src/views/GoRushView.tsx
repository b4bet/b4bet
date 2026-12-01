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
import { Rocket, HandCoins } from 'lucide-react';

interface Props {
  onBack: () => void;
}

interface GoRushHistory {
  id: string;
  stake: number;
  cashoutAt: number | null;
  bustPoint: number;
  win: number;
}

function sampleBustPoint(): number {
  const r = Math.random();
  if (r < 0.04) return 1.0;
  const val = Math.max(1.01, Math.min(80, (0.96 / (1 - r))));
  return Math.round(val * 100) / 100;
}

export default function GoRushView({ onBack }: Props) {
  const [stake, setStake] = useState(50);
  const [autoCashout, setAutoCashout] = useState<string>('2.00');
  const [phase, setPhase] = useState<'idle' | 'flying' | 'crashed'>('idle');
  const [mult, setMult] = useState(1.0);
  const [bustPills, setBustPills] = useState<number[]>([2.41, 1.38, 6.12, 1.92, 3.85, 12.4]);
  const [history, setHistory] = useState<GoRushHistory[]>(() =>
    getLocalGameHistory<GoRushHistory>('gorush'),
  );

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animRef = useRef<number | null>(null);
  const targetBustRef = useRef<number>(2.0);
  const startTimeRef = useRef<number>(0);
  const cashedRef = useRef<boolean>(false);
  const stakeRef = useRef<number>(stake);
  const autoRef = useRef<number>(0);

  useEffect(() => {
    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
  }, []);

  // Draw starry rocket flight canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Gradient sky
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#071330');
    bg.addColorStop(1, '#0f275c');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Stars
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    for (let i = 0; i < 24; i++) {
      const sx = ((i * 73) % w);
      const sy = ((i * 41) % h);
      ctx.fillRect(sx, sy, 2, 2);
    }

    // Flight curve
    const progress = phase === 'idle' ? 0 : Math.min(1, Math.log(Math.max(1, mult)) / 2.2);
    const rx = 28 + progress * (w - 80);
    const ry = h - 28 - Math.pow(progress, 0.85) * (h - 68);

    ctx.beginPath();
    ctx.moveTo(24, h - 24);
    ctx.quadraticCurveTo(rx * 0.55, h - 24, rx, ry);
    ctx.strokeStyle = phase === 'crashed' ? '#fb7185' : '#38bdf8';
    ctx.lineWidth = 4;
    ctx.stroke();

    // Rocket exhaust & fuselage sprite
    ctx.save();
    ctx.translate(rx, ry);
    ctx.rotate(-Math.PI / 5);
    if (phase !== 'crashed') {
      ctx.beginPath();
      ctx.moveTo(-14, 0);
      ctx.lineTo(-28, -5);
      ctx.lineTo(-28, 5);
      ctx.closePath();
      ctx.fillStyle = '#fb923c';
      ctx.fill();
    }
    ctx.beginPath();
    ctx.ellipse(0, 0, 14, 6.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = phase === 'crashed' ? '#f43f5e' : '#f8fafc';
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(8, -5.5);
    ctx.lineTo(18, 0);
    ctx.lineTo(8, 5.5);
    ctx.closePath();
    ctx.fillStyle = '#e11d48';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(2, 0, 2.5, 0, Math.PI * 2);
    ctx.fillStyle = '#38bdf8';
    ctx.fill();
    ctx.restore();
  }, [mult, phase]);

  const finishRound = (cashAt: number | null, bustAt: number) => {
    if (animRef.current) cancelAnimationFrame(animRef.current);
    const betStake = stakeRef.current;
    const payout = cashAt ? Math.round(betStake * cashAt * 100) / 100 : 0;
    creditAndRecordGameBet({
      game: 'go_rush',
      stake: betStake,
      payout,
      multiplier: cashAt ?? 0,
      details: { bustAt, cashAt },
    });
    setBustPills((prev) => [bustAt, ...prev].slice(0, 10));
    setHistory(
      pushLocalGameHistory('gorush', {
        id: Math.random().toString(36).slice(2),
        stake: betStake,
        cashoutAt: cashAt,
        bustPoint: bustAt,
        win: payout,
      }),
    );
  };

  const launch = () => {
    if (phase === 'flying') return;
    if (!validateAndDebitStake('gorush', stake)) return;

    playGameTone('spin');
    stakeRef.current = stake;
    autoRef.current = parseFloat(autoCashout) || 0;
    cashedRef.current = false;
    targetBustRef.current = sampleBustPoint();
    startTimeRef.current = performance.now();
    setPhase('flying');
    setMult(1.0);

    const stepFrame = (now: number) => {
      const elapsedSec = (now - startTimeRef.current) / 1000;
      const cur = Math.floor(Math.exp(0.16 * elapsedSec) * 100) / 100;

      if (autoRef.current >= 1.05 && !cashedRef.current && cur >= autoRef.current) {
        cashedRef.current = true;
        const winAmt = Math.round(stakeRef.current * autoRef.current * 100) / 100;
        playGameTone('bigwin');
        cms.toast({
          title: 'Auto Cashed Out!',
          body: `${autoRef.current.toFixed(2)}x · +${store.currency}${winAmt}`,
          kind: 'success',
        });
        setPhase('crashed');
        setMult(autoRef.current);
        finishRound(autoRef.current, targetBustRef.current);
        return;
      }

      if (cur >= targetBustRef.current) {
        setMult(targetBustRef.current);
        setPhase('crashed');
        if (!cashedRef.current) {
          playGameTone('bust');
          finishRound(null, targetBustRef.current);
        }
        return;
      }

      setMult(cur);
      animRef.current = requestAnimationFrame(stepFrame);
    };

    animRef.current = requestAnimationFrame(stepFrame);
  };

  const cashOut = () => {
    if (phase !== 'flying' || cashedRef.current) return;
    cashedRef.current = true;
    const cashAt = mult;
    const payout = Math.round(stakeRef.current * cashAt * 100) / 100;
    playGameTone('bigwin');
    cms.toast({
      title: 'Go Rush Cashed Out!',
      body: `${cashAt.toFixed(2)}x · +${store.currency}${payout.toLocaleString('en-IN')}`,
      kind: 'success',
    });
    setPhase('idle');
    finishRound(cashAt, targetBustRef.current);
  };

  return (
    <div className="min-h-screen pb-24 bg-[#070f24]">
      <GameTopBar
        title="Go Rush"
        subtitle="Space Rocket Crash"
        onBack={onBack}
        accentColor="from-sky-400 to-blue-600"
        rulesText={
          '1. Set your stake (and optional Auto Cashout multiplier).\n' +
          '2. Launch the rocket and tap Cash Out before it explodes!'
        }
      />

      <div className="max-w-xl mx-auto px-3 pt-3 space-y-3">
        {/* Recent Bust Pills */}
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {bustPills.map((b, i) => (
            <span
              key={i}
              className={`px-2.5 py-1 rounded-lg text-xs font-black tabular-nums shrink-0 ${
                b >= 2 ? 'bg-sky-500/20 text-sky-300 border border-sky-400/30' : 'bg-rose-500/20 text-rose-300 border border-rose-400/30'
              }`}
            >
              {b.toFixed(2)}x
            </span>
          ))}
        </div>

        {/* Rocket Stage */}
        <div className="relative rounded-3xl overflow-hidden border border-sky-500/30 shadow-xl">
          <canvas ref={canvasRef} width={520} height={240} className="w-full h-52 block" />
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <span className={`font-display font-black text-5xl tabular-nums drop-shadow-lg ${
              phase === 'crashed' ? 'text-rose-400' : 'text-white'
            }`}>
              {mult.toFixed(2)}x
            </span>
            <span className="text-xs font-bold uppercase tracking-widest text-sky-200/80 mt-1">
              {phase === 'idle' ? 'Ready for Liftoff' : phase === 'flying' ? 'Rocket Climbing' : 'Flew Away!'}
            </span>
          </div>
        </div>

        {/* Controls */}
        <div className="rounded-2xl bg-[#0e1b3d] border border-sky-500/25 p-3 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-sky-200/70">Stake</span>
            <div className="flex gap-1.5">
              {[10, 50, 100, 500, 1000].map((v) => (
                <button
                  key={v}
                  type="button"
                  disabled={phase === 'flying'}
                  onClick={() => setStake(v)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-extrabold border ${
                    stake === v ? 'bg-sky-400 text-zinc-950 border-sky-200' : 'bg-[#071029] text-sky-100 border-sky-500/20'
                  }`}
                >
                  {v >= 1000 ? '1K' : v}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-sky-200/70">Auto Cashout (x)</span>
            <input
              type="number"
              step="0.1"
              min="1.1"
              value={autoCashout}
              disabled={phase === 'flying'}
              onChange={(e) => setAutoCashout(e.target.value)}
              className="w-24 px-2.5 py-1.5 rounded-lg bg-[#071029] border border-sky-500/30 text-right font-mono font-bold text-white text-xs outline-none"
            />
          </div>

          {phase === 'flying' ? (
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
              onClick={launch}
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-sky-400 to-blue-600 text-white font-black text-base uppercase tracking-wider flex items-center justify-center gap-2 active:scale-95 transition-transform"
            >
              <Rocket className="w-5 h-5" />
              <span>Launch Rocket · {store.currency}{stake}</span>
            </button>
          )}
        </div>

        {/* History */}
        <div className="rounded-2xl bg-[#0e1b3d] border border-sky-500/20 divide-y divide-sky-500/10">
          {history.slice(0, 6).map((h) => (
            <div key={h.id} className="flex items-center justify-between px-3 py-2 text-xs">
              <span className="text-sky-100/80 font-bold">Stake {store.currency}{h.stake}</span>
              <span className="font-mono text-sky-300">Bust {h.bustPoint.toFixed(2)}x</span>
              <span className={h.win > 0 ? 'text-emerald-400 font-extrabold' : 'text-rose-400 font-bold'}>
                {h.win > 0 ? `+${store.currency}${h.win.toFixed(0)}` : 'Crashed'}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
