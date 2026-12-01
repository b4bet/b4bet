import { useState } from 'react';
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
import { Sparkles, RotateCw, Zap } from 'lucide-react';

export type SlotGameId =
  | 'fortunegems'
  | 'fortunegems2'
  | 'fortunegems3'
  | 'moneycoming'
  | 'superace'
  | 'fortunegaruda';

interface Props {
  gameId: SlotGameId;
  onBack: () => void;
}

interface SlotSpinHistory {
  id: string;
  stake: number;
  mult: number;
  win: number;
  note: string;
}

const SLOT_META: Record<
  SlotGameId,
  { title: string; subtitle: string; bg: string; accent: string; rules: string }
> = {
  fortunegems: {
    title: 'Fortune Gems',
    subtitle: '3x3 Gems + 4th Multiplier Reel',
    bg: 'bg-[#170926]',
    accent: 'from-fuchsia-400 to-amber-400',
    rules: 'Match 3 symbols across rows/diagonals on the 3x3 grid. The 4th reel multiplies every win by up to 15x!',
  },
  fortunegems2: {
    title: 'Fortune Gems 2',
    subtitle: '3x3 Gems + Bonus Lucky Wheel Reel',
    bg: 'bg-[#100a29]',
    accent: 'from-amber-400 to-violet-500',
    rules: 'Match 3 symbols across paylines. Landing the Bonus Wheel on the 4th reel triggers a super multiplier up to 50x!',
  },
  fortunegems3: {
    title: 'Fortune Gems 3',
    subtitle: 'Temple Split Symbols + Multiplier Reel',
    bg: 'bg-[#071c1b]',
    accent: 'from-emerald-400 to-amber-400',
    rules: 'Temple Split symbols count double/triple on paylines and combine with the 4th multiplier reel!',
  },
  moneycoming: {
    title: 'Money Coming',
    subtitle: 'Banknote Digits + 4th Bonus Wheel',
    bg: 'bg-[#210b08]',
    accent: 'from-emerald-400 to-yellow-400',
    rules: 'Center-line digits combine into instant cash multipliers multiplied by the 4th special reel (up to 10x or Wheel)!',
  },
  superace: {
    title: 'Super Ace',
    subtitle: '5x4 Golden Card Cascade (1x–5x)',
    bg: 'bg-[#081c0d]',
    accent: 'from-lime-400 to-amber-400',
    rules: 'Match 3+ card ranks from left to right. Golden Ace & Joker cascades step up the combo multiplier up to 5x!',
  },
  fortunegaruda: {
    title: 'Fortune Garuda 500',
    subtitle: '5x3 Mythic Garuda + 500x Nudge',
    bg: 'bg-[#1e1206]',
    accent: 'from-amber-300 to-orange-500',
    rules: 'Align Golden Garuda emblems & Wilds across 5 reels. Garuda Nudge can boost wins up to 500x!',
  },
};

const GEM_SYMBOLS = [
  { id: 'WILD', label: '👑', name: 'Garuda Wild', pay: 5 },
  { id: 'RUBY', label: '♦️', name: 'Ruby', pay: 3 },
  { id: 'SAPP', label: '🔷', name: 'Sapphire', pay: 2.2 },
  { id: 'EMER', label: '💚', name: 'Emerald', pay: 1.8 },
  { id: 'A', label: '🅰️', name: 'Ace', pay: 1.2 },
  { id: 'K', label: '🅺', name: 'King', pay: 0.9 },
];

const CARD_SYMBOLS = ['♠️', '♥️', '♦️', '♣️', 'J', 'Q', 'K', 'A', '🃏'];
const MONEY_DIGITS = ['-', '-', '0', '1', '5', '10', '00'];
const GARUDA_SYMBOLS = ['🦅', '👑', '🪙', '💎', '🏺', 'A', 'K'];

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export default function SlotGamesView({ gameId, onBack }: Props) {
  const meta = SLOT_META[gameId];
  const [stake, setStake] = useState(20);
  const [extraBet, setExtraBet] = useState(false);
  const [spinning, setSpinning] = useState(false);
  const [lastWin, setLastWin] = useState<number | null>(null);
  const [comboNote, setComboNote] = useState<string>('Ready to spin');
  const [history, setHistory] = useState<SlotSpinHistory[]>(() =>
    getLocalGameHistory<SlotSpinHistory>(`slot_${gameId}`),
  );

  // Grid state depending on game mode
  const [gemGrid, setGemGrid] = useState<string[]>(() => Array.from({ length: 9 }, () => pickRandom(GEM_SYMBOLS).label));
  const [fourthReel, setFourthReel] = useState<string>('2x');
  const [moneyReels, setMoneyReels] = useState<string[]>(['1', '0', '5']);
  const [cardGrid, setCardGrid] = useState<string[]>(() => Array.from({ length: 20 }, () => pickRandom(CARD_SYMBOLS)));
  const [garudaGrid, setGarudaGrid] = useState<string[]>(() => Array.from({ length: 15 }, () => pickRandom(GARUDA_SYMBOLS)));

  const effectiveStake = extraBet && gameId.startsWith('fortunegems') ? Math.round(stake * 1.5) : stake;

  const spin = () => {
    if (spinning) return;
    if (!validateAndDebitStake(gameId, effectiveStake)) return;

    setSpinning(true);
    setLastWin(null);
    setComboNote('Spinning reels...');
    playGameTone('spin');

    setTimeout(() => {
      let winMult = 0;
      let note = 'No payline match';

      if (gameId === 'fortunegems' || gameId === 'fortunegems2' || gameId === 'fortunegems3') {
        const nextGrid = Array.from({ length: 9 }, () => pickRandom(GEM_SYMBOLS).label);
        const multPool = extraBet
          ? ['2x', '3x', '5x', '10x', gameId === 'fortunegems2' ? 'WHEEL' : '15x']
          : ['1x', '1x', '2x', '3x', '5x', gameId === 'fortunegems3' ? 'SPLIT' : '10x'];
        const fourth = pickRandom(multPool);
        setGemGrid(nextGrid);
        setFourthReel(fourth);

        const lines = [
          [0, 1, 2], [3, 4, 5], [6, 7, 8], // rows
          [0, 4, 8], [2, 4, 6], // diagonals
        ];
        let baseSum = 0;
        for (const [a, b, c] of lines) {
          const sA = nextGrid[a];
          const sB = nextGrid[b];
          const sC = nextGrid[c];
          const nonWild = [sA, sB, sC].filter((s) => s !== '👑');
          if (nonWild.length === 0 || nonWild.every((s) => s === nonWild[0])) {
            const sym = GEM_SYMBOLS.find((g) => g.label === (nonWild[0] ?? '👑'));
            baseSum += sym?.pay ?? 1.5;
          }
        }

        const fourthVal =
          fourth === 'WHEEL'
            ? pickRandom([5, 8, 12, 20])
            : fourth === 'SPLIT'
            ? pickRandom([2, 3, 5])
            : parseInt(fourth, 10) || 1;

        winMult = Math.round(baseSum * fourthVal * 100) / 100;
        if (winMult > 0) note = `Line Win x ${fourth} (${winMult.toFixed(1)}x)`;
      } else if (gameId === 'moneycoming') {
        const d1 = pickRandom(MONEY_DIGITS);
        const d2 = pickRandom(MONEY_DIGITS);
        const d3 = pickRandom(['0', '1', '5', '10', '-']);
        const fourth = pickRandom(['1x', '1x', '2x', '5x', 'WHEEL']);
        setMoneyReels([d1, d2, d3]);
        setFourthReel(fourth);

        const digitsStr = [d1, d2, d3].filter((x) => x !== '-').join('');
        const rawNum = digitsStr ? parseInt(digitsStr, 10) : 0;
        const fourthVal = fourth === 'WHEEL' ? pickRandom([3, 5, 10]) : parseInt(fourth, 10) || 1;

        if (rawNum > 0 && Math.random() < 0.42) {
          winMult = Math.round(Math.min(45, (rawNum / 15) * fourthVal) * 100) / 100;
          winMult = Math.max(0.5, winMult);
          note = `Cash ${digitsStr} x ${fourth}`;
        } else {
          setMoneyReels(['-', pickRandom(['-', '0']), '-']);
          winMult = 0;
        }
      } else if (gameId === 'superace') {
        const nextCards = Array.from({ length: 20 }, () => pickRandom(CARD_SYMBOLS));
        setCardGrid(nextCards);

        // Count consecutive column matches from col 0
        let matches = 0;
        for (let r = 0; r < 4; r++) {
          const sym = nextCards[r * 5];
          const c1 = nextCards[r * 5 + 1];
          const c2 = nextCards[r * 5 + 2];
          if ((sym === c1 || c1 === '🃏') && (sym === c2 || c2 === '🃏')) {
            matches += 1;
          }
        }
        const combo = matches > 0 ? pickRandom([1, 2, 3, 5]) : 0;
        setFourthReel(`${Math.max(1, combo)}x`);
        if (matches > 0) {
          winMult = Math.round(matches * combo * 1.15 * 100) / 100;
          note = `${matches} Cascade(s) · ${combo}x Combo`;
        }
      } else {
        // Fortune Garuda 500
        const nextGaruda = Array.from({ length: 15 }, () => pickRandom(GARUDA_SYMBOLS));
        const nudgePool = ['1x', '2x', '5x', '10x', '50x', '500x'];
        const boost = Math.random() < 0.04 ? '500x' : pickRandom(nudgePool.slice(0, 4));
        setGarudaGrid(nextGaruda);
        setFourthReel(boost);

        let lines = 0;
        for (let r = 0; r < 3; r++) {
          const a = nextGaruda[r * 5];
          const b = nextGaruda[r * 5 + 1];
          const c = nextGaruda[r * 5 + 2];
          if ((a === b || b === '👑') && (a === c || c === '👑')) {
            lines += a === '🦅' ? 4 : 1.5;
          }
        }
        if (lines > 0) {
          const multNum = parseInt(boost, 10) || 1;
          winMult = Math.round(lines * Math.min(multNum, 50) * 100) / 100;
          note = `Garuda Match · ${boost}`;
        }
      }

      const payout = Math.round(effectiveStake * winMult * 100) / 100;
      creditAndRecordGameBet({
        game: gameId,
        stake: effectiveStake,
        payout,
        multiplier: winMult,
        details: { note },
      });

      if (payout > 0) {
        playGameTone(payout >= effectiveStake * 3 ? 'bigwin' : 'win');
        setLastWin(payout);
        setComboNote(`${note} · Won ${store.currency}${payout.toLocaleString('en-IN')}`);
        if (payout >= effectiveStake * 3) {
          cms.toast({
            title: `${meta.title} BIG WIN!`,
            body: `+${store.currency}${payout.toLocaleString('en-IN')}`,
            kind: 'success',
          });
        }
      } else {
        playGameTone('tap');
        setLastWin(0);
        setComboNote('Spin again for Bonus Multiplier!');
      }

      setHistory(
        pushLocalGameHistory(`slot_${gameId}`, {
          id: Math.random().toString(36).slice(2),
          stake: effectiveStake,
          mult: winMult,
          win: payout,
          note,
        }),
      );
      setSpinning(false);
    }, 520);
  };

  return (
    <div className={`min-h-screen pb-24 ${meta.bg}`}>
      <GameTopBar
        title={meta.title}
        subtitle={meta.subtitle}
        onBack={onBack}
        accentColor={meta.accent}
        rulesText={meta.rules}
      />

      <div className="max-w-xl mx-auto px-3 pt-3 space-y-3">
        {/* Slot Machine Cabinet */}
        <div className="rounded-3xl bg-black/45 border border-amber-400/35 p-3.5 space-y-3 shadow-2xl">
          {/* Status Banner */}
          <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-amber-500/10 border border-amber-400/25">
            <span className="text-xs font-extrabold text-amber-200 truncate">{comboNote}</span>
            <span className={`font-display font-black text-sm tabular-nums ${
              lastWin && lastWin > 0 ? 'text-emerald-400' : 'text-amber-400'
            }`}>
              {lastWin && lastWin > 0 ? `+${store.currency}${lastWin.toLocaleString('en-IN')}` : `4th: ${fourthReel}`}
            </span>
          </div>

          {/* Reels Display */}
          {(gameId === 'fortunegems' || gameId === 'fortunegems2' || gameId === 'fortunegems3') && (
            <div className="grid grid-cols-4 gap-2">
              <div className="col-span-3 grid grid-cols-3 gap-1.5 bg-black/50 p-2 rounded-2xl border border-amber-500/20">
                {gemGrid.map((sym, i) => (
                  <div
                    key={i}
                    className={`h-14 rounded-xl bg-white/5 border border-white/10 grid place-items-center text-2xl ${
                      spinning ? 'animate-pulse scale-95' : ''
                    }`}
                  >
                    {sym}
                  </div>
                ))}
              </div>
              <div className="rounded-2xl bg-gradient-to-b from-amber-500/25 to-orange-700/20 border border-amber-400/50 flex flex-col items-center justify-center p-2">
                <span className="text-[9px] font-black text-amber-300 uppercase">Mult</span>
                <span className={`font-display font-black text-xl text-amber-300 mt-1 ${spinning ? 'animate-bounce' : ''}`}>
                  {fourthReel}
                </span>
              </div>
            </div>
          )}

          {gameId === 'moneycoming' && (
            <div className="grid grid-cols-4 gap-2">
              <div className="col-span-3 grid grid-cols-3 gap-2 bg-gradient-to-b from-emerald-950 to-black p-3 rounded-2xl border border-emerald-500/35">
                {moneyReels.map((d, i) => (
                  <div
                    key={i}
                    className={`h-24 rounded-xl bg-emerald-500/15 border border-emerald-400/40 grid place-items-center font-display font-black text-3xl text-emerald-300 ${
                      spinning ? 'animate-pulse' : ''
                    }`}
                  >
                    {d}
                  </div>
                ))}
              </div>
              <div className="rounded-2xl bg-gradient-to-b from-rose-600/30 to-amber-600/20 border border-amber-400/50 flex flex-col items-center justify-center p-2">
                <span className="text-[9px] font-black text-amber-200 uppercase">Special</span>
                <span className="font-display font-black text-lg text-amber-300 mt-1">{fourthReel}</span>
              </div>
            </div>
          )}

          {gameId === 'superace' && (
            <div className="space-y-2">
              <div className="flex items-center justify-center gap-2">
                {['1x', '2x', '3x', '5x'].map((c) => (
                  <span
                    key={c}
                    className={`px-3 py-0.5 rounded-full text-[11px] font-black border ${
                      fourthReel === c
                        ? 'bg-amber-400 text-zinc-950 border-amber-200'
                        : 'bg-white/5 text-white/50 border-white/10'
                    }`}
                  >
                    {c}
                  </span>
                ))}
              </div>
              <div className="grid grid-cols-5 gap-1.5 bg-black/50 p-2 rounded-2xl border border-lime-500/25">
                {cardGrid.map((c, i) => (
                  <div
                    key={i}
                    className={`h-11 rounded-lg bg-white/95 text-zinc-950 font-black text-base grid place-items-center shadow ${
                      spinning ? 'opacity-60' : ''
                    }`}
                  >
                    {c}
                  </div>
                ))}
              </div>
            </div>
          )}

          {gameId === 'fortunegaruda' && (
            <div className="grid grid-cols-5 gap-1.5 bg-black/50 p-2 rounded-2xl border border-amber-400/35">
              {garudaGrid.map((s, i) => (
                <div
                  key={i}
                  className={`h-14 rounded-xl bg-amber-500/10 border border-amber-400/25 grid place-items-center text-2xl ${
                    spinning ? 'animate-pulse' : ''
                  }`}
                >
                  {s}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Bet & Spin Controls */}
        <div className="rounded-2xl bg-black/45 border border-amber-400/20 p-3 space-y-3">
          {gameId.startsWith('fortunegems') && (
            <button
              type="button"
              onClick={() => setExtraBet((v) => !v)}
              className={`w-full py-2 rounded-xl border text-xs font-extrabold flex items-center justify-center gap-1.5 ${
                extraBet
                  ? 'bg-amber-400/20 border-amber-400 text-amber-300'
                  : 'bg-white/5 border-white/10 text-white/70'
              }`}
            >
              <Zap className="w-3.5 h-3.5" />
              <span>Extra Bet (1.5x Stake for Higher Multipliers) · {extraBet ? 'ON' : 'OFF'}</span>
            </button>
          )}

          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-amber-100/70">Bet</span>
            <div className="flex gap-1.5">
              {[10, 20, 50, 100, 500].map((v) => (
                <button
                  key={v}
                  type="button"
                  disabled={spinning}
                  onClick={() => setStake(v)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-extrabold border ${
                    stake === v ? 'bg-amber-400 text-zinc-950 border-amber-200' : 'bg-white/5 text-white border-white/10'
                  }`}
                >
                  {store.currency}{v}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            disabled={spinning}
            onClick={spin}
            className="w-full py-3.5 rounded-xl bg-gradient-to-r from-amber-400 via-orange-500 to-amber-500 text-zinc-950 font-black text-base uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg active:scale-95 transition-transform disabled:opacity-50"
          >
            {spinning ? <Sparkles className="w-5 h-5 animate-spin" /> : <RotateCw className="w-5 h-5" />}
            <span>{spinning ? 'Spinning...' : `Spin · ${store.currency}${effectiveStake}`}</span>
          </button>
        </div>

        {/* History */}
        <div className="rounded-2xl bg-black/40 border border-white/10 divide-y divide-white/10">
          {history.slice(0, 5).map((h) => (
            <div key={h.id} className="flex items-center justify-between px-3 py-2 text-xs">
              <span className="text-white/80 font-bold">{h.note}</span>
              <span className={h.win > 0 ? 'text-emerald-400 font-extrabold' : 'text-white/40'}>
                {h.win > 0 ? `+${store.currency}${h.win.toFixed(0)}` : `-${store.currency}${h.stake}`}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
