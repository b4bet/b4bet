import { useEffect, useState, useCallback, useRef } from 'react';
import { ArrowRight, Sparkles, Trophy, Gift } from 'lucide-react';
import { useBanners } from '../lib/cmsHooks';
import welcomeBannerImg from '../assets/images/club_welcome_banner_1796157648594.jpg';
import rocketArtImg from '../assets/images/art_gorush_rocket_1796157651868.jpg';
import vortexArtImg from '../assets/images/art_vortex_spiral_1796157649778.jpg';

const promoSlides = [
  {
    tag: 'WELCOME REWARD',
    title: 'UP TO ₹15,000',
    subtitle: '+ Extra First Deposit & Piggy Bonus',
    cta: 'Claim Bonus',
    icon: Gift,
    image: welcomeBannerImg,
  },
  {
    tag: 'HOT MULTIPLIERS',
    title: 'AVIATOR & GO RUSH',
    subtitle: 'Ride the sky curve up to 200x live payouts',
    cta: 'Play Aviator',
    icon: Trophy,
    image: rocketArtImg,
  },
  {
    tag: 'DAILY SPIN & VORTEX',
    title: 'SPIN & WIN REWARDS',
    subtitle: 'Spin the Fortune Wheel & unlock instant prizes',
    cta: 'Spin Now',
    icon: Sparkles,
    image: vortexArtImg,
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
        className="relative w-full overflow-hidden rounded-2xl border border-amber-400/35 select-none bg-[#18100a] shadow-xl"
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
                    referrerPolicy="no-referrer"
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
                    className="relative flex-shrink-0 aspect-[2.1/1] sm:aspect-[3/1] overflow-hidden bg-[#1b0e06]"
                  >
                    <img
                      src={s.image}
                      alt={s.title}
                      referrerPolicy="no-referrer"
                      className="absolute inset-0 w-full h-full object-cover object-center"
                    />
                    <div className="absolute inset-0 bg-gradient-to-r from-[#160b04]/95 via-[#1c0d05]/70 to-transparent" />

                    <div className="relative z-10 flex flex-col justify-center h-full px-4 sm:px-6 py-3 max-w-[75%]">
                      <div className="inline-flex items-center gap-1.5 self-start px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wider mb-1 bg-amber-500/25 border border-amber-400/35 text-amber-300">
                        <Icon className="w-3 h-3" />
                        <span>{s.tag}</span>
                      </div>
                      <h3 className="font-display text-white font-black text-xl sm:text-2xl leading-tight drop-shadow">
                        {s.title}
                      </h3>
                      <p className="text-amber-100/90 text-xs sm:text-sm font-semibold mt-0.5 line-clamp-2 drop-shadow">
                        {s.subtitle}
                      </p>
                      <button
                        type="button"
                        onClick={() => onCta(i)}
                        className="mt-2.5 self-start inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-zinc-950 font-black text-xs active:scale-95 transition-transform shadow-md"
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
