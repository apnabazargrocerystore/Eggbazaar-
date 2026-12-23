import { useEffect, useState } from 'react';
import { Egg, Leaf, Sprout, TrendingUp } from 'lucide-react';
import { useFarm } from '../context/FarmContext';
import { ASSETS } from '../data/assets';
import { AssetImg } from '../components/AssetImg';

export function SplashScreen() {
  const { finishSplash } = useFarm();
  const [progress, setProgress] = useState(6);

  useEffect(() => {
    const start = performance.now();
    const duration = 2500;
    let frameId = 0;
    let doneTimer = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const eased = 1 - Math.pow(1 - Math.min(1, elapsed / duration), 2.1);
      const pct = Math.min(100, Math.round(6 + eased * 94));
      setProgress(pct);
      if (elapsed < duration) {
        frameId = window.requestAnimationFrame(tick);
      } else {
        doneTimer = window.setTimeout(() => {
          finishSplash();
        }, 220);
      }
    };

    frameId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(doneTimer);
    };
  }, [finishSplash]);

  return (
    <div
      onClick={finishSplash}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          finishSplash();
        }
      }}
      aria-label="EggBazaar Splash Screen — tap to continue"
      className="fixed inset-0 z-50 overflow-hidden bg-gradient-to-b from-[#fde3ec] via-[#ffedf3] to-[#ffffff] flex flex-col items-center justify-between px-6 py-7 sm:py-10 cursor-pointer select-none"
    >
      {/* Subtle studio light gradients — clean, serene, modern */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-[-12%] left-1/2 -translate-x-1/2 w-[540px] h-[540px] rounded-full bg-white/70 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-[-16%] left-[-12%] w-[400px] h-[400px] rounded-full bg-[#dff7b0]/40 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-[-10%] right-[-10%] w-[360px] h-[360px] rounded-full bg-[#ffc9dc]/45 blur-3xl"
      />

      {/* Minimal Top Bar */}
      <header className="relative z-10 w-full max-w-md flex items-center justify-between">
        <div className="inline-flex items-center gap-2 text-[11px] font-brand font-bold tracking-[0.14em] uppercase text-[#790033]/65">
          <span
            aria-hidden="true"
            className="w-2 h-2 rounded-full bg-[#5ec419] ring-2 ring-[#daf7a8]"
          />
          <span>Official App</span>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            finishSplash();
          }}
          className="px-4 py-1.5 rounded-full bg-white/90 hover:bg-white border border-outline/75 text-[#790033] font-brand text-xs font-bold shadow-xs transition active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          Skip
        </button>
      </header>

      {/* Center Brand Stage (inspired by reference layout, executed with clean studio polish) */}
      <main className="relative z-10 w-full max-w-md flex flex-col items-center text-center my-auto py-4 animate-fade-up">
        {/* Clean Circular Hero Emblem with Subtle Green Accent Arc */}
        <div className="relative w-48 h-48 sm:w-56 sm:h-56 flex items-center justify-center mb-5 sm:mb-6">
          {/* Outer soft halo */}
          <div
            aria-hidden="true"
            className="absolute inset-2 rounded-full bg-gradient-to-tr from-[#c7f278]/40 via-white to-[#ffb8d2]/45 blur-xl"
          />

          {/* Minimal green accent curve on left edge (subtle nod to reference leaf arc) */}
          <svg
            viewBox="0 0 220 220"
            className="pointer-events-none absolute inset-0 w-full h-full"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="eb-clean-arc" x1="20" y1="40" x2="110" y2="200" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#8be000" />
                <stop offset="100%" stopColor="#2ca822" />
              </linearGradient>
            </defs>
            <path
              d="M110 12 A98 98 0 0 0 42 182"
              fill="none"
              stroke="url(#eb-clean-arc)"
              strokeWidth="4.5"
              strokeLinecap="round"
              opacity="0.88"
            />
          </svg>

          {/* Subtle Leaf Badge on bottom-left arc */}
          <span
            aria-hidden="true"
            className="absolute bottom-6 left-2 w-10 h-10 rounded-full bg-gradient-to-br from-[#96ea00] to-[#34ad1e] border-[3px] border-white shadow-md flex items-center justify-center text-white"
          >
            <Leaf className="w-5 h-5" />
          </span>

          {/* Crisp Framed 3D Hen Portrait */}
          <div className="relative w-[156px] h-[156px] sm:w-[180px] sm:h-[180px] rounded-full p-2 bg-white/95 ring-1 ring-outline/80 shadow-[0_22px_48px_-16px_rgba(121,0,51,0.34)]">
            <div className="w-full h-full rounded-full overflow-hidden bg-[#fff8fb] border-2 border-[#ffe4ee]">
              <AssetImg
                src={ASSETS.hen}
                alt="EggBazaar"
                zoom
                className="w-full h-full rounded-full"
              />
            </div>
          </div>

          {/* Minimal Egg Basket accent badge on bottom-right */}
          <div
            aria-hidden="true"
            className="absolute bottom-3 right-3 w-12 h-12 sm:w-14 sm:h-14 rounded-2xl overflow-hidden bg-white p-1 border-2 border-white ring-1 ring-outline/75 shadow-lg"
          >
            <AssetImg
              src={ASSETS.eggBasket}
              alt=""
              className="w-full h-full rounded-xl"
            />
          </div>
        </div>

        {/* Crisp Stacked Brand Wordmark (Plus Jakarta Sans — sharp, modern, zero clipping) */}
        <h1 className="font-brand flex flex-col items-center leading-[0.94] select-none">
          <span className="text-[44px] sm:text-[54px] font-extrabold tracking-[0.06em] uppercase text-[#6a002d]">
            EGG
          </span>
          <span className="text-[40px] sm:text-[50px] font-extrabold tracking-[0.01em] uppercase bg-gradient-to-r from-[#b8125b] via-[#dc1e6f] to-[#b8125b] bg-clip-text text-transparent mt-0.5">
            BAZAAR
          </span>
        </h1>

        {/* Clean Accent Rule */}
        <div
          aria-hidden="true"
          className="mt-3 w-28 h-[3px] rounded-full bg-gradient-to-r from-[#c21869] via-[#e24586] to-[#5ec419]"
        />

        {/* Crisp Business Tagline Row */}
        <div className="mt-4 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1.5 font-brand text-[12px] sm:text-[13px] font-bold text-[#6e0030]">
          <span className="inline-flex items-center gap-1 whitespace-nowrap">
            <Sprout className="w-3.5 h-3.5 text-[#4cb11a]" aria-hidden="true" />
            Buy Hens
          </span>
          <span className="text-[#c21869]/35" aria-hidden="true">•</span>
          <span className="inline-flex items-center gap-1 whitespace-nowrap">
            <Egg className="w-3.5 h-3.5 text-[#4cb11a]" aria-hidden="true" />
            Sell Eggs
          </span>
          <span className="text-[#c21869]/35" aria-hidden="true">•</span>
          <span className="inline-flex items-center gap-1 whitespace-nowrap">
            <TrendingUp className="w-3.5 h-3.5 text-[#4cb11a]" aria-hidden="true" />
            Grow Your Business
          </span>
        </div>
      </main>

      {/* Bottom Clean Loading Module */}
      <footer className="relative z-10 w-full max-w-[300px] sm:max-w-[330px] flex flex-col items-center gap-2.5 pb-1">
        <div
          className="w-full h-3 sm:h-3.5 rounded-full bg-white p-[2.5px] ring-1 ring-outline/65 shadow-[0_8px_20px_-8px_rgba(121,0,51,0.22)]"
          role="progressbar"
          aria-valuenow={progress}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Loading EggBazaar"
        >
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#93ea00] via-[#45c91e] to-[#12ae4f] transition-all duration-150 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>

        <div className="flex items-center justify-center gap-2 font-brand text-[11px] font-bold tracking-[0.22em] uppercase text-[#790033]/80">
          <span>Loading</span>
          <span className="font-mono text-[#45a817] tracking-normal tabular-nums">
            {progress}%
          </span>
        </div>

        <p className="font-brand text-[11px] font-semibold text-[#790033]/65 tracking-wide pt-0.5">
          Fresh Eggs <span className="text-[#5ec419] mx-0.5">•</span> Healthy Hens{' '}
          <span className="text-[#5ec419] mx-0.5">•</span> Happy Farmers
        </p>
      </footer>
    </div>
  );
}
