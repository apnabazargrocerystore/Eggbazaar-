import { useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useFarm } from '../context/FarmContext';
import { ASSETS } from '../data/assets';
import { AssetImg } from '../components/AssetImg';

interface Slide {
  title: string;
  kicker: string;
  description: string;
  image: string;
  zoom?: boolean;
  highlights: { label: string; value: string }[];
}

const SLIDES: Slide[] = [
  {
    kicker: 'Step 1 of 3',
    title: 'Build Your EggBazaar Business',
    description:
      'Pick certified FARMI HEN (Rs. 700) or DESI HEN (Rs. 1,000) plans and grow your daily egg business.',
    image: ASSETS.heroBanner,
    highlights: [
      { label: 'Farmi / Desi', value: 'Rs. 700 / 1,000' },
      { label: 'Active Cycle', value: '300 Days' },
    ],
  },
  {
    kicker: 'Step 2 of 3',
    title: 'Collect Fresh Eggs Every Day',
    description:
      'Every active hen lays 1 egg daily. Track your live coop harvest countdown and collect eggs straight into your balance.',
    image: ASSETS.eggBasket,
    highlights: [
      { label: 'Farmi Egg', value: 'Rs. 30 / Egg' },
      { label: 'Desi Egg', value: 'Rs. 50 / Egg' },
    ],
  },
  {
    kicker: 'Step 3 of 3',
    title: 'Sell Eggs & Earn Team Rewards',
    description:
      'Sell eggs anytime in the Egg Sell Market for instant wallet credit and earn 2 bonus eggs for every friend who buys a hen.',
    image: ASSETS.giftBox,
    highlights: [
      { label: 'Referral Bonus', value: '+2 Eggs' },
      { label: 'Payouts', value: 'EasyPaisa / Bank' },
    ],
  },
];

export function OnboardingScreen() {
  const { completeOnboarding, setAuthStage } = useFarm();
  const [step, setStep] = useState(0);

  const slide = SLIDES[step];
  const isFirst = step === 0;
  const isLast = step === SLIDES.length - 1;

  return (
    <div className="min-h-screen w-full pinkcoop-shell-bg flex flex-col justify-between p-4 sm:p-6 lg:p-10">
      {/* Top Bar */}
      <header className="w-full max-w-md lg:max-w-5xl mx-auto flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-full overflow-hidden pinkcoop-icon-ring bg-surface-container-lowest shrink-0">
            <AssetImg src={ASSETS.hen} alt="EggBazaar logo" zoom className="w-full h-full" />
          </div>
          <span className="w-0.5 h-6 bg-primary/45 rounded-full" aria-hidden="true" />
          <span className="font-headline text-xl font-bold tracking-wide text-on-surface uppercase">
            EggBazaar
          </span>
        </div>

        <button
          type="button"
          onClick={() => setAuthStage('app')}
          className="px-4 py-2 rounded-xl bg-surface-container-lowest text-primary border border-outline shadow-sm text-xs font-bold hover:bg-surface-container-high transition whitespace-nowrap"
        >
          Browse App
        </button>
      </header>

      {/* Main Slide Card */}
      <main className="flex-1 w-full max-w-md lg:max-w-5xl mx-auto flex items-center py-6">
        <article
          key={step}
          className="w-full pinkcoop-card rounded-[32px] p-5 sm:p-7 lg:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center animate-fade-up"
        >
          {/* Visual Showcase */}
          <div className="lg:col-span-6">
            <div className="w-full aspect-[4/3] sm:aspect-[16/10] lg:aspect-[4/3] rounded-[24px] overflow-hidden bg-surface-container-lowest border-4 border-white ring-1 ring-outline shadow-lg">
              <AssetImg
                src={slide.image}
                alt={slide.title}
                zoom={slide.zoom}
                className="w-full h-full"
              />
            </div>
          </div>

          {/* Copy & Controls */}
          <div className="lg:col-span-6 flex flex-col gap-5 text-center lg:text-left">
            <div className="flex flex-col gap-2">
              <span className="text-xs font-bold text-primary">{slide.kicker}</span>
              <h1 className="font-display text-3xl sm:text-4xl font-bold text-on-surface leading-tight text-balance">
                {slide.title}
              </h1>
              <p className="text-sm sm:text-base font-semibold text-on-surface-variant leading-relaxed">
                {slide.description}
              </p>
            </div>

            {/* Key Facts Row */}
            <div className="grid grid-cols-2 gap-3">
              {slide.highlights.map((item) => (
                <div
                  key={item.label}
                  className="rounded-2xl bg-surface-container-lowest p-3.5 border border-outline shadow-sm"
                >
                  <span className="block text-xs font-bold text-on-surface-variant">
                    {item.label}
                  </span>
                  <span className="block font-headline text-lg sm:text-xl font-bold text-on-surface tabular-nums mt-0.5">
                    {item.value}
                  </span>
                </div>
              ))}
            </div>

            {/* Slide Stepper Indicators */}
            <div
              className="flex items-center justify-center lg:justify-start gap-2"
              role="tablist"
              aria-label="Onboarding steps"
            >
              {SLIDES.map((s, idx) => {
                const active = idx === step;
                return (
                  <button
                    key={s.title}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    aria-label={`Slide ${idx + 1}: ${s.title}`}
                    onClick={() => setStep(idx)}
                    className={`h-3 rounded-full transition-all duration-200 ${
                      active
                        ? 'w-9 bg-primary border border-white shadow-sm'
                        : 'w-3 bg-surface-container-lowest border border-outline hover:bg-outline'
                    }`}
                  />
                );
              })}
            </div>

            {/* Navigation Buttons */}
            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              {!isFirst && (
                <button
                  type="button"
                  onClick={() => setStep((s) => Math.max(0, s - 1))}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl bg-surface-container-lowest text-primary border-2 border-outline shadow-sm font-title text-base font-bold hover:bg-surface-container-high transition"
                >
                  <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                  Back
                </button>
              )}

              {isLast ? (
                <>
                  <button
                    type="button"
                    onClick={() => completeOnboarding('signup')}
                    className="flex-1 inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl pinkcoop-btn-lime font-title text-base font-bold transition"
                  >
                    Get Started
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => completeOnboarding('login')}
                    className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl pinkcoop-btn-berry font-title text-base font-bold transition"
                  >
                    Log In
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setStep((s) => Math.min(SLIDES.length - 1, s + 1))}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl pinkcoop-btn-lime font-title text-base font-bold transition"
                >
                  Next
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        </article>
      </main>

      {/* Bottom Sign-In Hint */}
      <footer className="w-full max-w-md lg:max-w-5xl mx-auto text-center">
        <p className="text-xs font-bold text-on-surface-variant">
          Already have an EggBazaar account?{' '}
          <button
            type="button"
            onClick={() => completeOnboarding('login')}
            className="text-primary underline underline-offset-2 hover:text-on-surface"
          >
            Log In
          </button>
        </p>
        <p className="text-[11px] font-bold text-on-surface-variant/80 mt-1">
          EggBazaar · Buy Hens. Sell Eggs. Grow Your Business.
        </p>
      </footer>
    </div>
  );
}
