import { useEffect, useState, useCallback, useRef } from 'react';
import { ArrowRight, Sparkles, Trophy, Gift } from 'lucide-react';
import { useBanners } from '../lib/cmsHooks';

const promoSlides = [
  {
    tag: 'WELCOME REWARD',
    title: 'UP TO ₹15,000',
    subtitle: '+ Extra First Deposit & Piggy Bonus',
    cta: 'Claim Bonus',
    icon: Gift,
    bg: 'from-amber-500 via-orange-600 to-rose-700',
    badgeBg: 'bg-zinc-950/35 text-amber-200',
  },
  {
    tag: 'HOT MULTIPLIERS',
    title: 'AVIATOR & GO RUSH',
    subtitle: 'Ride the sky curve up to 200x live payouts',
    cta: 'Play Aviator',
    icon: Trophy,
    bg: 'from-rose-600 via-orange-600 to-amber-600',
    badgeBg: 'bg-zinc-950/35 text-white',
  },
  {
    tag: 'DAILY SPIN & TREASURE',
    title: 'CHICKEN ROAD & VORTEX',
    subtitle: 'Spin the Fortune Wheel & unlock instant prizes',
    cta: 'Spin Now',
    icon: Sparkles,
    bg: 'from-orange-500 via-amber-600 to-yellow-600',
    badgeBg: 'bg-zinc-950/35 text-amber-100',
  },
];

export default function SliderBanner({ onCta }: { onCta: (i: number) => void }) {
  const banners = useBanners();
  const useAdmin = banners.length > 0;
  const count = useAdmin ? banners.length : promoSlides.length;
  const [idx, setIdx] = useState(0);

  const next = useCallback(() => setIdx((i) => (i + 1) % count), [count]);

  useEffect(() => {
    setIdx((i) => (i >= count ? 0 : i));
  }, [count]);

  useEffect(() => {
    const t = setInterval(next, 5000);
    return () => clearInterval(t);
  }, [next]);

  const touchStartX = useRef<number | null>(null);
  const touchDeltaX = useRef(0);
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
    touchDeltaX.current = 0;
  };
  const handleTouchMove = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    touchDeltaX.current = e.touches[0].clientX - touchStartX.current;
  };
  const handleTouchEnd = () => {
    if (touchStartX.current === null) return;
    const dx = touchDeltaX.current;
    if (Math.abs(dx) > 40) {
      setIdx((i) => (dx < 0 ? (i + 1) % count : (i - 1 + count) % count));
    }
    touchStartX.current = null;
    touchDeltaX.current = 0;
  };

  return (
    <div className="space-y-2">
      <div
        className="relative w-full overflow-hidden rounded-2xl border border-amber-400/25 select-none bg-[#18100a] shadow-lg"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <div
          className="flex transition-transform duration-500 ease-in-out"
          style={{ transform: `translateX(-${idx * 100}%)` }}
        >
          {useAdmin
            ? banners.map((b) => (
                <a
                  key={b.id}
                  href={b.linkUrl || '#'}
                  onClick={(e) => { if (!b.linkUrl) e.preventDefault(); }}
                  style={{ minWidth: '100%', maxWidth: '100%' }}
                  className="flex-shrink-0 block bg-black"
                >
                  <img
                    src={b.imageUrl || b.imageDataUrl}
                    alt="Promo Banner"
                    style={{ display: 'block', width: '100%', height: 'auto' }}
                  />
                </a>
              ))
            : promoSlides.map((s, i) => {
                const Icon = s.icon;
                return (
                  <div
                    key={i}
                    style={{ minWidth: '100%', maxWidth: '100%' }}
                    className={`relative flex-shrink-0 aspect-[2.15/1] sm:aspect-[3/1] bg-gradient-to-br ${s.bg} overflow-hidden`}
                  >
                    {/* Subtle decorative coin rings */}
                    <div className="absolute -right-8 -top-8 w-40 h-40 rounded-full bg-white/15 blur-xl" />
                    <div className="absolute right-4 bottom-2 w-24 h-24 rounded-full border-4 border-amber-200/25 flex items-center justify-center opacity-80">
                      <Icon className="w-10 h-10 text-amber-100/90" />
                    </div>

                    <div className="relative z-10 flex flex-col justify-center h-full px-5 py-3 max-w-[78%]">
                      <div className={`inline-flex items-center gap-1.5 self-start px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wider mb-1 ${s.badgeBg}`}>
                        <Icon className="w-3 h-3" />
                        <span>{s.tag}</span>
                      </div>
                      <h3 className="font-display text-white font-black text-xl sm:text-2xl leading-tight drop-shadow">
                        {s.title}
                      </h3>
                      <p className="text-amber-50/90 text-xs sm:text-sm font-medium mt-0.5 line-clamp-2">
                        {s.subtitle}
                      </p>
                      <button
                        type="button"
                        onClick={() => onCta(i)}
                        className="mt-2.5 self-start inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-zinc-950 text-amber-300 font-extrabold text-xs hover:bg-zinc-900 active:scale-95 transition-all shadow-md"
                      >
                        <span>{s.cta}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
        </div>
      </div>

      {/* Pagination dots */}
      {count > 1 && (
        <div className="flex items-center justify-center gap-1.5">
          {Array.from({ length: count }, (_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setIdx(i)}
              aria-label={`Slide ${i + 1}`}
              className={`h-1.5 rounded-full transition-all ${
                i === idx ? 'w-5 bg-amber-400' : 'w-1.5 bg-amber-200/25'
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
