import { useEffect, useState } from 'react';
import SliderBanner from '../components/SliderBanner';
import type { Route } from '../components/BottomNav';
import {
  ShieldCheck,
  ChevronRight,
  Flame,
  Trophy,
  Gift,
  Sparkles,
  Megaphone,
  Crown,
  BookOpen,
  Users,
  Calendar,
  HelpCircle,
  X,
  Send,
  MessageCircle,
  Share2,
  Camera,
} from 'lucide-react';
import { useGameLogos } from '../lib/hooks';
import { useSocialLinks } from '../lib/cmsHooks';
import { store } from '../lib/store';
import { LOTTERY_HOME_GAMES, POPULAR_GAMES } from '../lib/gameCatalog';
import GameCardArt from '../components/GameCardArt';
import { startAviatorBackgroundMusic } from '../components/aviator/game/useGameAudio';

interface Props {
  onNavigate: (r: Route) => void;
}

interface LiveWinItem {
  user: string;
  game: string;
  amount: number;
  tag: string;
}

const LIVE_WIN_FEED: LiveWinItem[] = [
  { user: 'Memb**HY', game: 'Fortune Gems 2', amount: 1420, tag: 'FG2' },
  { user: 'Memb**9K', game: 'Wingo 30S', amount: 890, tag: 'WG' },
  { user: 'Memb**A7', game: 'Aviator', amount: 2450, tag: 'AV' },
  { user: 'Memb**R3', game: 'Chicken Road 2', amount: 1680, tag: 'CR2' },
  { user: 'Memb**P4', game: 'Super Ace', amount: 3120, tag: 'SA' },
  { user: 'Memb**M8', game: 'Money Coming', amount: 960, tag: 'MC' },
];

const CLUB_RANKINGS = [
  { rank: 1, name: 'Aarav**89', prize: 314768 },
  { rank: 2, name: 'Memb**GQ', prize: 154120 },
  { rank: 3, name: 'Memb**LE', prize: 137520 },
  { rank: 4, name: 'Memb**WL', prize: 83882 },
  { rank: 5, name: 'Memb**FB', prize: 69469 },
  { rank: 6, name: 'Memb**B5', prize: 51200 },
];

type GuideKey = 'security' | 'newplayer' | 'agent' | 'events' | 'mystery' | 'rankings';

const GUIDE_CONTENT: Record<Exclude<GuideKey, 'rankings'>, { title: string; points: string[] }> = {
  security: {
    title: 'Security & Official Domain Center',
    points: [
      'Always verify you are playing on the official B4Club verified link before entering credentials.',
      'Never share your login password, OTP, or UPI payment receipts with unknown third parties.',
      'All game results, wallet deposits, and withdrawals are verified via encrypted Supabase ledger records.',
    ],
  },
  newplayer: {
    title: 'New Player Quick Guide',
    points: [
      '1. Register or Log in to activate your wallet and unlock all 20+ instant games.',
      '2. Visit Deposit to top up securely via UPI, QR, Bank, or Crypto.',
      '3. Start with Wingo 30S, Aviator, Chicken Road 2, or Fortune Gems and withdraw winnings anytime.',
    ],
  },
  agent: {
    title: 'Partner & Agent Program',
    points: [
      'Share your unique referral link from the Earn tab to invite active players.',
      'Earn instant referral rewards and ongoing tier bonuses when your team deposits and plays.',
      'Apply for higher affiliate revenue-share tiers directly from your Profile.',
    ],
  },
  events: {
    title: 'Daily Events & Tournaments',
    points: [
      'Daily Fortune Wheel: Claim a free spin every 24 hours or spin with bonus multipliers.',
      'Streak Bonuses: Top multipliers on Aviator, Go Rush, and Chicken Road climb the weekly Rankings.',
      'Redeem Promo Codes inside Profile -> Gift Code for instant wallet drops.',
    ],
  },
  mystery: {
    title: 'Mystery Chests & Bonus Rules',
    points: [
      'Treasure Chests unlock automatically as your invite count and wager milestones grow.',
      'Extra Piggy Bonus applies automatically on qualifying welcome deposits.',
      'Contact 24/7 Live Support anytime from the side menu if you need reward assistance.',
    ],
  },
};

export default function HomeView({ onNavigate }: Props) {
  const logos = useGameLogos();
  const socialLinks = useSocialLinks();
  const [winOffset, setWinOffset] = useState(0);
  const [modalKey, setModalKey] = useState<GuideKey | null>(null);

  useEffect(() => {
    const t = setInterval(() => {
      setWinOffset((prev) => (prev + 1) % LIVE_WIN_FEED.length);
    }, 3200);
    return () => clearInterval(t);
  }, []);

  const orderedWins = [
    ...LIVE_WIN_FEED.slice(winOffset),
    ...LIVE_WIN_FEED.slice(0, winOffset),
  ];

  const openGame = (r: Route) => {
    if (r === 'aviator') startAviatorBackgroundMusic();
    onNavigate(r);
  };

  const openSocial = (key: string) => {
    const entry = socialLinks[key];
    if (entry?.url) {
      window.location.href = entry.url;
    } else {
      setModalKey('security');
    }
  };

  return (
    <div className="min-h-[calc(100dvh-118px)] pb-24 bg-gradient-to-b from-[#1d1007] via-[#120b06] to-[#0b0705]">
      <div className="max-w-5xl mx-auto px-3 pt-3 space-y-4">
        {/* 1. Welcome Carousel Banner */}
        <SliderBanner
          onCta={(i) => {
            if (i === 1) openGame('aviator');
            else if (i === 2) onNavigate('wheel');
            else onNavigate('deposit');
          }}
        />

        {/* 2. Security Alert Ticker Strip */}
        <div className="rounded-xl bg-[#20140d] border border-amber-500/25 px-3 py-2 flex items-center gap-2.5 shadow-sm">
          <div className="w-7 h-7 rounded-lg bg-amber-500/15 text-amber-400 grid place-items-center shrink-0">
            <Megaphone className="w-4 h-4" />
          </div>
          <div className="flex-1 min-w-0 overflow-hidden">
            <p className="text-xs font-bold text-amber-100 truncate">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 inline mr-1 -mt-0.5" />
              SECURITY ALERT · Verify official B4Club links & keep 2FA active
            </p>
          </div>
          <button
            type="button"
            onClick={() => setModalKey('security')}
            className="px-3 py-1 rounded-full bg-gradient-to-r from-amber-500 to-orange-600 text-zinc-950 font-extrabold text-[11px] shrink-0 active:scale-95 transition-transform"
          >
            Details
          </button>
        </div>

        {/* 3. Popular Games Ranked Shelf */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <Flame className="w-4 h-4 text-orange-400" />
              <h2 className="font-display font-extrabold text-base text-white">Popular Games</h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('games')}
              className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-400/30 text-amber-300 text-xs font-bold hover:bg-amber-500/25"
            >
              <span>All Games</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex gap-2.5 overflow-x-auto no-scrollbar pb-1">
            {POPULAR_GAMES.map((game) => (
              <div
                key={game.id}
                onClick={() => openGame(game.route)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => { if (e.key === 'Enter') openGame(game.route); }}
                className="relative flex-shrink-0 w-[164px] sm:w-[184px] h-[108px] rounded-2xl bg-[#1d130d] border border-amber-500/25 p-2.5 flex items-center justify-between gap-2 cursor-pointer hover:border-amber-400/60 active:scale-[0.98] transition-all shadow-md"
              >
                <div className="flex flex-col justify-between h-full py-0.5">
                  <span className="font-display font-black text-3xl leading-none text-amber-400 tabular-nums">
                    0{game.popularRank}
                  </span>
                  <div>
                    <p className="text-[10px] text-amber-200/55 font-semibold uppercase">RTP</p>
                    <p className="text-xs font-extrabold text-emerald-400 tabular-nums">{game.rtp}%</p>
                  </div>
                </div>
                <div className="w-[78px] h-[90px] rounded-xl overflow-hidden border border-white/10 shrink-0">
                  <GameCardArt game={game} customLogoUrl={logos[game.gameKey]} compact />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 4. WINNING NOW Live Strip */}
        <section className="rounded-2xl bg-[#1b110b] border border-amber-500/20 p-3 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span className="font-display font-black text-xs tracking-wider text-amber-300 uppercase">
                WINNING NOW
              </span>
            </div>
            <span className="text-[10px] font-semibold text-emerald-400">Live Payouts</span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {orderedWins.slice(0, 3).map((w, i) => (
              <div
                key={`${w.user}-${i}`}
                className="rounded-xl bg-[#271810] border border-amber-500/15 px-2 py-2 flex items-center gap-2 min-w-0"
              >
                <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-amber-400 to-orange-600 text-zinc-950 font-black text-[10px] grid place-items-center shrink-0">
                  {w.tag}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-amber-300 tabular-nums truncate">
                    {store.currency}{w.amount.toLocaleString('en-IN')}
                  </p>
                  <p className="text-[10px] text-amber-100/60 truncate">{w.user}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 5. Lottery 3-Column Grid */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <Crown className="w-4 h-4 text-amber-400" />
              <h2 className="font-display font-extrabold text-base text-white">Lottery</h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('games')}
              className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-400/30 text-amber-300 text-xs font-bold hover:bg-amber-500/25"
            >
              <span>All Games</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
            {LOTTERY_HOME_GAMES.map((game) => (
              <button
                key={game.id}
                type="button"
                onClick={() => openGame(game.route)}
                className="group flex flex-col rounded-2xl overflow-hidden bg-[#1a110b] border border-amber-500/25 hover:border-amber-400/70 active:scale-[0.97] transition-all shadow-md"
              >
                <div className="w-full aspect-[4/4.4] overflow-hidden">
                  <GameCardArt game={game} customLogoUrl={logos[game.gameKey]} />
                </div>
                <div className="py-1.5 px-1 bg-[#24160e] border-t border-amber-500/15">
                  <p className="text-[10px] font-extrabold text-amber-100 uppercase tracking-wide truncate text-center">
                    {game.title}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* 6. Dual Action Promo Cards (Invite & Earn + Deposit Spin Wheel) */}
        <section className="grid grid-cols-2 gap-2.5">
          <div className="relative rounded-2xl bg-gradient-to-br from-[#2a180d] to-[#190f09] border border-amber-500/30 p-3.5 flex flex-col justify-between overflow-hidden shadow-md">
            <div className="flex items-center justify-between gap-2">
              <span className="px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-300 text-[9px] font-black uppercase tracking-wider">
                Invite &amp; Earn
              </span>
              <Gift className="w-7 h-7 text-amber-400 shrink-0" />
            </div>
            <p className="mt-2 font-display font-extrabold text-sm text-white leading-snug">
              Your Treasure Chests Await
            </p>
            <button
              type="button"
              onClick={() => onNavigate('referral')}
              className="mt-3 w-full py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 text-zinc-950 font-extrabold text-xs active:scale-95 transition-transform"
            >
              Claim Now
            </button>
          </div>

          <div className="relative rounded-2xl bg-gradient-to-br from-[#2a180d] to-[#190f09] border border-amber-500/30 p-3.5 flex flex-col justify-between overflow-hidden shadow-md">
            <div className="flex items-center justify-between gap-2">
              <span className="px-2 py-0.5 rounded-md bg-orange-500/20 text-orange-300 text-[9px] font-black uppercase tracking-wider">
                Fortune Wheel
              </span>
              <Sparkles className="w-7 h-7 text-orange-400 shrink-0" />
            </div>
            <p className="mt-2 font-display font-extrabold text-sm text-white leading-snug">
              Try Your Fortune Spin
            </p>
            <button
              type="button"
              onClick={() => onNavigate('wheel')}
              className="mt-3 w-full py-2 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 text-zinc-950 font-extrabold text-xs active:scale-95 transition-transform"
            >
              Spin Now
            </button>
          </div>
        </section>

        {/* 7. Rankings Leaderboard Card */}
        <section className="rounded-2xl bg-[#1b110b] border border-amber-500/25 p-3.5 space-y-3 shadow-md">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Trophy className="w-4 h-4 text-amber-400" />
              <h2 className="font-display font-extrabold text-base text-white">Rankings</h2>
            </div>
            <button
              type="button"
              onClick={() => setModalKey('rankings')}
              className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-400/30 text-amber-300 text-xs font-bold"
            >
              <span>View All</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Top 3 Podium */}
          <div className="grid grid-cols-3 gap-2 pt-1">
            {[CLUB_RANKINGS[1], CLUB_RANKINGS[0], CLUB_RANKINGS[2]].map((r) => (
              <div
                key={r.rank}
                className={`rounded-xl p-2.5 text-center border ${
                  r.rank === 1
                    ? 'bg-gradient-to-b from-amber-500/25 to-orange-600/10 border-amber-400/50 -translate-y-1'
                    : 'bg-[#24170f] border-amber-500/20'
                }`}
              >
                <div className={`mx-auto w-7 h-7 rounded-full grid place-items-center text-xs font-black mb-1 ${
                  r.rank === 1 ? 'bg-amber-400 text-zinc-950' : r.rank === 2 ? 'bg-slate-300 text-zinc-950' : 'bg-orange-400 text-zinc-950'
                }`}>
                  {r.rank}
                </div>
                <p className="text-[11px] font-bold text-white truncate">{r.name}</p>
                <p className="text-xs font-extrabold text-amber-300 tabular-nums mt-0.5">
                  {store.currency}{r.prize.toLocaleString('en-IN')}
                </p>
              </div>
            ))}
          </div>

          {/* Ranks 4 - 6 */}
          <div className="space-y-1.5">
            {CLUB_RANKINGS.slice(3).map((r) => (
              <div
                key={r.rank}
                className="flex items-center justify-between px-3 py-2 rounded-xl bg-gradient-to-r from-amber-500/15 to-orange-500/10 border border-amber-500/20"
              >
                <div className="flex items-center gap-2.5">
                  <span className="w-5 text-xs font-black text-amber-300">{r.rank}</span>
                  <span className="text-xs font-bold text-white">{r.name}</span>
                </div>
                <span className="text-xs font-extrabold text-amber-300 tabular-nums">
                  {store.currency}{r.prize.toLocaleString('en-IN')}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* 8. Verification & Player Guides Banner */}
        <section className="rounded-2xl bg-gradient-to-br from-[#2a170b] via-[#1c1008] to-[#261409] border border-amber-400/30 p-4 space-y-3 shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-amber-400">B4CLUB VERIFIED</p>
              <h3 className="font-display font-extrabold text-base text-white">Help &amp; Guides Center</h3>
            </div>
            <ShieldCheck className="w-6 h-6 text-emerald-400" />
          </div>
          <div className="grid grid-cols-4 gap-2">
            {[
              { key: 'newplayer' as const, label: 'New Player', icon: BookOpen },
              { key: 'agent' as const, label: 'Agent Guide', icon: Users },
              { key: 'events' as const, label: 'Events', icon: Calendar },
              { key: 'mystery' as const, label: 'Bonus', icon: HelpCircle },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setModalKey(item.key)}
                  className="flex flex-col items-center justify-center gap-1.5 p-2.5 rounded-xl bg-[#140c07]/90 border border-amber-500/25 hover:border-amber-400/60 active:scale-95 transition-all"
                >
                  <div className="w-8 h-8 rounded-full bg-amber-500/20 text-amber-300 grid place-items-center">
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className="text-[10px] font-bold text-amber-100 text-center leading-tight">
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* 9. Subscribe & Official Channels */}
        <section className="rounded-2xl bg-[#1b110b] border border-amber-500/25 p-3.5 space-y-2.5 shadow-md">
          <div className="flex items-center gap-2">
            <Share2 className="w-4 h-4 text-amber-400" />
            <h3 className="font-display font-extrabold text-sm text-white">Join B4Club Community</h3>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {[
              { key: 'telegram', label: 'Telegram', icon: Send },
              { key: 'whatsapp', label: 'WhatsApp', icon: MessageCircle },
              { key: 'facebook', label: 'Facebook', icon: Share2 },
              { key: 'instagram', label: 'Instagram', icon: Camera },
            ].map((soc) => {
              const Icon = soc.icon;
              return (
                <button
                  key={soc.key}
                  type="button"
                  onClick={() => openSocial(soc.key)}
                  className="flex flex-col items-center justify-center gap-1.5 py-2.5 px-1 rounded-xl bg-[#251810] border border-amber-500/20 hover:border-amber-400/50 active:scale-95 transition-all"
                >
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-amber-400 to-orange-600 text-zinc-950 grid place-items-center">
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className="text-[10px] font-bold text-amber-100">{soc.label}</span>
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* Info / Rankings Modal */}
      {modalKey && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setModalKey(null)}>
          <div className="w-full max-w-sm rounded-2xl bg-[#1c120b] border border-amber-500/35 p-4 space-y-3 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="font-display font-extrabold text-base text-white">
                {modalKey === 'rankings' ? 'Top Club Rankings' : GUIDE_CONTENT[modalKey].title}
              </h3>
              <button type="button" onClick={() => setModalKey(null)} className="w-8 h-8 rounded-lg bg-white/5 grid place-items-center text-amber-200">
                <X className="w-4 h-4" />
              </button>
            </div>

            {modalKey === 'rankings' ? (
              <div className="space-y-1.5">
                {CLUB_RANKINGS.map((r) => (
                  <div key={r.rank} className="flex items-center justify-between px-3 py-2 rounded-xl bg-white/5 border border-amber-500/15">
                    <div className="flex items-center gap-2">
                      <span className="w-5 text-xs font-black text-amber-400">#{r.rank}</span>
                      <span className="text-xs font-bold text-white">{r.name}</span>
                    </div>
                    <span className="text-xs font-extrabold text-emerald-400 tabular-nums">
                      {store.currency}{r.prize.toLocaleString('en-IN')}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <ul className="space-y-2">
                {GUIDE_CONTENT[modalKey].points.map((pt, i) => (
                  <li key={i} className="text-xs text-amber-100/85 leading-relaxed bg-white/5 rounded-xl px-3 py-2 border border-amber-500/15">
                    {pt}
                  </li>
                ))}
              </ul>
            )}

            <button
              type="button"
              onClick={() => setModalKey(null)}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 text-zinc-950 font-extrabold text-xs uppercase tracking-wider"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
