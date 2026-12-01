import { useEffect, useRef, useState } from 'react';
import { bus, Topics } from '../lib/bus';
import { store } from '../lib/store';
import { useBalance, useNotifications } from '../lib/hooks';
import { useLogo, useTextLogo, useHasUnreadAgentMessage, useFavicon } from '../lib/cmsHooks';
import { Bell, ChevronLeft, AlertCircle, X, LogIn, UserPlus, ArrowDownCircle, Menu } from 'lucide-react';
import { auth } from '../lib/auth';
import type { AuthSession } from '../lib/auth';
import type { AuthModalMode } from './AuthModal';
import type { Route } from './BottomNav';

function formatMoney(n: number) {
  const dec = n % 1 === 0 ? 0 : 2;
  return store.currency + n.toLocaleString('en-IN', { minimumFractionDigits: dec, maximumFractionDigits: 2 });
}

function BalancePill({ balance, pulse, onClick }: { balance: number; pulse: boolean; onClick: () => void }) {
  const textRef = useRef<HTMLSpanElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  const isLoading = balance < 0;
  const formatted = isLoading ? '…' : formatMoney(balance);

  useEffect(() => {
    const measure = () => {
      const wrap = wrapRef.current;
      const text = textRef.current;
      if (!wrap || !text) return;
      text.style.transform = 'scale(1)';
      const avail = wrap.clientWidth;
      const needed = text.scrollWidth;
      const next = needed > avail && needed > 0 ? Math.max(0.55, avail / needed) : 1;
      setScale(next);
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (wrapRef.current) ro.observe(wrapRef.current);
    return () => ro.disconnect();
  }, [formatted]);

  return (
    <button
      type="button"
      onClick={onClick}
      className={`relative flex items-center gap-1.5 h-8 px-3 rounded-lg bg-[#24170f] border ${
        pulse ? 'border-emerald-400/70' : 'border-amber-500/30'
      } cursor-pointer overflow-hidden min-w-[72px] max-w-[120px] transition-all`}
    >
      <div ref={wrapRef} className="w-full overflow-hidden flex items-center">
        <span
          ref={textRef}
          className={`text-xs font-extrabold tabular-nums whitespace-nowrap ${isLoading ? 'text-amber-200/40' : 'text-amber-300'}`}
          style={{ transform: `scale(${scale})`, transformOrigin: 'left center' }}
        >
          {formatted}
        </span>
      </div>
    </button>
  );
}

function InsufficientBalancePopup({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  useEffect(() => {
    if (!visible) return;
    const t = setTimeout(onClose, 3500);
    return () => clearTimeout(t);
  }, [visible, onClose]);
  if (!visible) return null;
  return (
    <div className="absolute top-full left-0 right-0 z-40 px-3 pt-1.5 max-w-5xl mx-auto">
      <div className="flex items-center gap-2 bg-rose-500/20 border border-rose-500/40 rounded-xl px-3 py-2 text-xs text-rose-200 shadow-lg animate-fade-in">
        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
        <span>Insufficient balance, please deposit</span>
        <button type="button" onClick={onClose} className="ml-auto text-rose-300 hover:text-white"><X className="w-3 h-3" /></button>
      </div>
    </div>
  );
}

function useDynamicFavicon(faviconUrl: string | null) {
  useEffect(() => {
    if (!faviconUrl) return;
    let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }
    link.href = faviconUrl;
  }, [faviconUrl]);
}

export default function Header({
  onOpenNotifications,
  onOpenWallet,
  onBack,
  onOpenAuthModal,
  onNavigate,
}: {
  onOpenNotifications: () => void;
  onOpenWallet: () => void;
  onBack?: () => void;
  onOpenAuthModal?: (mode: AuthModalMode) => void;
  onNavigate?: (r: Route) => void;
}) {
  const balance = useBalance();
  const notifications = useNotifications();
  const logo = useLogo();
  const textLogo = useTextLogo();
  const favicon = useFavicon();
  const unread = notifications.filter((n) => !n.read).length;
  const hasUnreadChat = useHasUnreadAgentMessage();
  const [pulse, setPulse] = useState(false);
  const [showInsufficientBal, setShowInsufficientBal] = useState(false);
  const [session, setSession] = useState<AuthSession | null>(auth.getSession());

  useDynamicFavicon(favicon ?? null);

  useEffect(() => {
    const off = bus.on(Topics.Balance, () => { setPulse(true); setTimeout(() => setPulse(false), 400); });
    return off;
  }, []);

  useEffect(() => {
    const off = bus.on(Topics.InsufficientBalance, () => setShowInsufficientBal(true));
    return off;
  }, []);

  useEffect(() => {
    const off = bus.on(Topics.AuthState, (s) => setSession(s as AuthSession | null));
    return off;
  }, []);

  const isLoggedIn = session !== null;

  return (
    <header
      className="fixed top-0 left-0 right-0 z-30 bg-gradient-to-r from-[#211209]/95 via-[#180e08]/95 to-[#211209]/95 backdrop-blur-md border-b border-amber-500/25 shadow-md"
      style={{ height: '62px' }}
    >
      <div className="max-w-5xl mx-auto flex items-center gap-2.5 h-full px-3">
        {/* LEFT: Menu + Brand Logo */}
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onOpenWallet}
            aria-label="Open menu"
            className="relative w-9 h-9 rounded-xl grid place-items-center bg-white/5 hover:bg-white/10 border border-white/10 transition-colors shrink-0"
          >
            <Menu className="w-4 h-4 text-amber-200" />
            {hasUnreadChat && isLoggedIn && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-rose-500 rounded-full" />
            )}
          </button>

          <button
            type="button"
            onClick={() => onNavigate?.('home')}
            className="flex items-center gap-2 shrink-0"
          >
            {logo ? (
              <img src={logo} alt="B4BeT" style={{ height: '42px', width: 'auto', maxWidth: '52px', objectFit: 'contain' }} />
            ) : (
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 via-orange-500 to-amber-600 grid place-items-center shadow-[0_0_16px_rgba(245,158,11,0.4)]">
                <span className="text-zinc-950 font-black text-sm tracking-tight">B4</span>
              </div>
            )}

            {textLogo ? (
              <img src={textLogo} alt="" className="h-6 w-auto max-w-[100px] object-contain" />
            ) : (
              <div className="flex flex-col text-left leading-none">
                <span className="font-display font-black text-base tracking-tight text-white">
                  B4<span className="text-amber-400">CLUB</span>
                </span>
                <span className="text-[9px] font-semibold text-amber-200/60 tracking-widest uppercase">Arena</span>
              </div>
            )}
          </button>

          {onBack && (
            <button type="button" onClick={onBack} className="flex items-center gap-1 text-amber-200/70 hover:text-white text-xs ml-1">
              <ChevronLeft className="w-4 h-4" /> Back
            </button>
          )}
        </div>

        <div className="flex-1" />

        {/* RIGHT cluster */}
        <div className="flex items-center gap-1.5 shrink-0">
          {isLoggedIn ? (
            <>
              <button
                type="button"
                onClick={() => onNavigate?.('deposit')}
                className="flex items-center gap-1 h-8 px-2.5 rounded-lg bg-gradient-to-r from-emerald-500 to-emerald-600 text-white text-xs font-bold hover:opacity-95 transition-opacity active:scale-95 shadow-sm"
              >
                <ArrowDownCircle className="w-3.5 h-3.5" />
                <span>Deposit</span>
              </button>
              <BalancePill balance={balance} pulse={pulse} onClick={onOpenWallet} />
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => onOpenAuthModal?.('signup')}
                className="flex items-center gap-1 h-8 px-2.5 rounded-lg bg-gradient-to-r from-amber-400 to-orange-500 text-zinc-950 text-xs font-extrabold hover:opacity-95 transition-opacity active:scale-95 shadow-[0_0_14px_rgba(245,158,11,0.35)]"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Register</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenAuthModal?.('login')}
                className="flex items-center gap-1 h-8 px-2.5 rounded-lg bg-white/10 border border-amber-400/30 hover:border-amber-400/60 transition-colors text-amber-100 text-xs font-bold active:scale-95"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Login</span>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={onOpenNotifications}
            aria-label="Notifications"
            className="relative w-8 h-8 rounded-lg bg-white/5 border border-amber-500/20 grid place-items-center hover:border-amber-400/50 transition-colors"
          >
            <Bell className="w-4 h-4 text-amber-200" />
            {unread > 0 && (
              <span className="absolute -top-1.5 -right-1.5 min-w-[16px] h-[16px] px-1 rounded-full bg-rose-500 text-white text-[9px] font-bold grid place-items-center border border-[#180e08]">
                {unread > 99 ? '99+' : unread}
              </span>
            )}
          </button>
        </div>
      </div>

      <InsufficientBalancePopup visible={showInsufficientBal} onClose={() => setShowInsufficientBal(false)} />
    </header>
  );
}
