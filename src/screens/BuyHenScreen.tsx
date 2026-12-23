import { useState } from 'react';
import { ArrowDownToLine, Lock, LogIn, Minus, Plus, ShoppingBag, UserPlus, Wallet } from 'lucide-react';
import { useFarm } from '../context/FarmContext';
import { ASSETS, HEN_PLAN_DURATION_DAYS, formatRupees } from '../data/assets';
import type { HenBreed, ScreenId } from '../types/farm';
import { AssetImg } from '../components/AssetImg';
import {
  EggBadgeIcon,
  GiftBoxIcon,
  GreenBasketIcon,
  NestEggIcon,
  PinkCalendarIcon,
  RsCoinsIcon,
} from '../components/FarmIcons';

interface BuyHenScreenProps {
  onNavigate: (screen: ScreenId) => void;
  onSelectBreed: (breed: HenBreed) => void;
}

export function BuyHenScreen({ onNavigate, onSelectBreed }: BuyHenScreenProps) {
  const {
    state,
    buyBothHens,
    isAuthenticated,
    hasApprovedDeposit,
    pendingDepositAmount,
    openAuthPrompt,
    setAuthStage,
  } = useFarm();
  const bonusEggs = state.adminSettings.referralBonusEggs;
  const [comboFarmiQty, setComboFarmiQty] = useState(1);
  const [comboDesiQty, setComboDesiQty] = useState(1);
  const [comboError, setComboError] = useState<string | null>(null);

  const comboCost =
    comboFarmiQty * state.henUnitPrice + comboDesiQty * state.desiHenUnitPrice;
  const comboAffordable =
    isAuthenticated && hasApprovedDeposit && comboCost > 0 && comboCost <= state.walletBalance;

  const farmiTotal300DayValue = HEN_PLAN_DURATION_DAYS * state.eggRate;
  const desiTotal300DayValue = HEN_PLAN_DURATION_DAYS * state.desiEggRate;

  const breedCards: {
    breed: HenBreed;
    title: string;
    badge: string;
    henPrice: number;
    eggPrice: number;
    total300Value: number;
    ctaLabel: string;
    altText: string;
    isDesi: boolean;
  }[] = [
    {
      breed: 'farmi',
      title: 'FARMI HEN',
      badge: 'EGGBAZAAR',
      henPrice: state.henUnitPrice,
      eggPrice: state.eggRate,
      total300Value: farmiTotal300DayValue,
      ctaLabel: 'Buy Farmi Hen',
      altText: 'Cute 3D White Farmi Hen',
      isDesi: false,
    },
    {
      breed: 'desi',
      title: 'DESI HEN',
      badge: 'ORGANIC · EGGBAZAAR',
      henPrice: state.desiHenUnitPrice,
      eggPrice: state.desiEggRate,
      total300Value: desiTotal300DayValue,
      ctaLabel: 'Buy Desi Hen',
      altText: 'Cute 3D Desi Murgi Hen',
      isDesi: true,
    },
  ];

  return (
    <div className="px-4 lg:px-0 flex flex-col gap-5 animate-fade-up">
      {/* Page Heading (mobile) */}
      <div className="flex items-center justify-between lg:hidden">
        <h1 className="font-display text-3xl font-bold text-on-surface">Buy Hen</h1>
        <span className="text-xs font-bold text-primary">2 Breeds Available</span>
      </div>

      {/* Requirement Banner: Guest Mode OR Deposit Required */}
      {!isAuthenticated ? (
        <div className="rounded-[24px] bg-white border-2 border-primary/30 shadow-sm p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary text-white flex items-center justify-center shrink-0">
              <Lock className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <p className="font-title text-sm font-extrabold text-on-surface">
                Log In or Sign Up to Buy Hens
              </p>
              <p className="text-xs font-semibold text-on-surface-variant">
                You can browse prices freely. Create your account first, then deposit to activate hens.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setAuthStage('login')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full pinkcoop-btn-berry text-xs font-extrabold"
            >
              <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
              Log In
            </button>
            <button
              type="button"
              onClick={() => setAuthStage('signup')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full pinkcoop-btn-lime text-xs font-extrabold"
            >
              <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
              Sign Up
            </button>
          </div>
        </div>
      ) : !hasApprovedDeposit ? (
        <div className="rounded-[24px] bg-amber-50 border-2 border-amber-300 shadow-sm p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
              <ArrowDownToLine className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <p className="font-title text-sm font-extrabold text-amber-950">
                Deposit Required Before Buying Hens
              </p>
              <p className="text-xs font-semibold text-amber-900">
                {pendingDepositAmount > 0
                  ? `You have a pending deposit of ${formatRupees(pendingDepositAmount)} awaiting approval.`
                  : 'Please deposit funds into your wallet and wait for approval to unlock hen purchases.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('deposit')}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full pinkcoop-btn-lime text-xs font-extrabold whitespace-nowrap shrink-0"
          >
            <ArrowDownToLine className="w-4 h-4" aria-hidden="true" />
            Deposit Funds
          </button>
        </div>
      ) : null}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Two Clear Glossy Hen Breed Cards */}
        <div className="lg:col-span-8 flex flex-col gap-5">
          {breedCards.map((card) => {
            const featureTiles = [
              {
                label: 'Hen Price',
                value: formatRupees(card.henPrice),
                icon: <RsCoinsIcon className="w-10 h-10 sm:w-11 sm:h-11" />,
              },
              {
                label: 'Egg Price',
                value: `${formatRupees(card.eggPrice)}`,
                icon: <EggBadgeIcon className="w-10 h-10 sm:w-11 sm:h-11" />,
              },
              {
                label: 'Daily Egg',
                value: '1 Egg',
                icon: <NestEggIcon className="w-10 h-10 sm:w-11 sm:h-11" />,
              },
              {
                label: 'Duration',
                value: `${HEN_PLAN_DURATION_DAYS} Days`,
                icon: <PinkCalendarIcon className="w-10 h-10 sm:w-11 sm:h-11" />,
              },
            ];

            return (
              <article
                key={card.breed}
                className={`rounded-[34px] border-4 border-white shadow-[0_14px_32px_-12px_rgba(121,0,51,0.28)] p-4 sm:p-6 flex flex-col gap-4 sm:gap-5 ${
                  card.isDesi
                    ? 'bg-gradient-to-b from-white via-[#fff8ec] to-[#ffebc7] ring-1 ring-[#eab308]/60'
                    : 'bg-gradient-to-b from-white via-[#fff3f8] to-[#ffdde9] ring-1 ring-outline'
                }`}
              >
                {/* Top Horizontal Hero Lockup */}
                <div className="flex items-center gap-3.5 sm:gap-5 px-1 pt-1">
                  <div className="relative w-24 h-24 sm:w-28 sm:h-28 shrink-0 flex items-center justify-center">
                    <div
                      aria-hidden="true"
                      className={`absolute inset-1 rounded-full blur-md ${
                        card.isDesi
                          ? 'bg-gradient-to-tr from-[#fcd34d]/65 via-white to-[#fde68a]/65'
                          : 'bg-gradient-to-tr from-[#ffb8d2]/55 via-white to-[#ffe0f0]/60'
                      }`}
                    />
                    <div
                      className={`relative w-full h-full rounded-[26px] overflow-hidden border-[3px] border-white shadow-lg bg-surface-container-lowest ${
                        card.isDesi ? 'ring-1 ring-[#d97706]/50' : 'ring-1 ring-outline/80'
                      }`}
                    >
                      <AssetImg
                        src={ASSETS.hen}
                        alt={card.altText}
                        zoom
                        className={`w-full h-full ${card.isDesi ? 'sepia-[0.28] saturate-125' : ''}`}
                      />
                    </div>
                  </div>

                  <span
                    aria-hidden="true"
                    className={`w-1 h-16 sm:h-20 rounded-full shrink-0 ${
                      card.isDesi
                        ? 'bg-gradient-to-b from-[#fbbf24] via-[#d97706] to-[#fbbf24]'
                        : 'bg-gradient-to-b from-[#ff7ab2] via-[#fc4c95] to-[#ff7ab2]'
                    }`}
                  />

                  <div className="flex flex-col justify-center min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2
                        className={`font-display text-3xl sm:text-5xl font-extrabold tracking-wide leading-none uppercase ${
                          card.isDesi ? 'text-[#7c2d12]' : 'text-[#8a003a]'
                        }`}
                      >
                        {card.title}
                      </h2>
                    </div>
                    <p
                      className={`font-title text-xs sm:text-base font-extrabold tracking-[0.06em] uppercase mt-1.5 ${
                        card.isDesi ? 'text-[#b45309]' : 'text-[#8a003a]'
                      }`}
                    >
                      {card.badge}
                    </p>
                    <p
                      className={`text-[11px] sm:text-xs font-bold mt-1 flex items-center gap-1.5 ${
                        card.isDesi ? 'text-[#92400e]' : 'text-[#c21869]'
                      }`}
                    >
                      <GiftBoxIcon className="w-4 h-4 shrink-0" />
                      <span>
                        +{bonusEggs} Referral {bonusEggs === 1 ? 'Egg' : 'Eggs'} ·{' '}
                        {formatRupees(card.eggPrice)} / Egg
                      </span>
                    </p>
                  </div>
                </div>

                {/* 2x2 Glossy White Feature Tiles */}
                <div className="grid grid-cols-2 gap-3 sm:gap-4">
                  {featureTiles.map((tile) => (
                    <div
                      key={tile.label}
                      className={`rounded-[22px] sm:rounded-[26px] border-[3px] border-white px-2.5 sm:px-4 py-3 flex items-center gap-2 sm:gap-3 ${
                        card.isDesi
                          ? 'bg-gradient-to-b from-white via-[#fffbf2] to-[#fff1d6] ring-1 ring-[#f59e0b]/45 shadow-[0_8px_18px_-8px_rgba(146,64,14,0.18),inset_0_2px_0_rgba(255,255,255,0.95)]'
                          : 'bg-gradient-to-b from-white via-[#fff8fb] to-[#ffeaf2] ring-1 ring-outline/75 shadow-[0_8px_18px_-8px_rgba(121,0,51,0.2),inset_0_2px_0_rgba(255,255,255,0.95)]'
                      }`}
                    >
                      <div className="shrink-0 flex items-center justify-center">{tile.icon}</div>

                      <span
                        aria-hidden="true"
                        className={`w-[3px] h-10 sm:h-11 rounded-full shrink-0 ${
                          card.isDesi ? 'bg-[#f59e0b]/65' : 'bg-[#ff79b0]/70'
                        }`}
                      />

                      <div className="min-w-0 flex flex-col">
                        <span
                          className={`text-[11px] sm:text-xs font-bold leading-tight truncate ${
                            card.isDesi ? 'text-[#92400e]/90' : 'text-[#8a003a]/90'
                          }`}
                        >
                          {tile.label}
                        </span>
                        <span
                          className={`font-display text-lg sm:text-2xl font-extrabold tabular-nums leading-tight mt-0.5 truncate ${
                            card.isDesi ? 'text-[#7c2d12]' : 'text-[#790033]'
                          }`}
                        >
                          {tile.value}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Full-Width Glossy Lime Buy Hen Capsule Button */}
                <button
                  type="button"
                  onClick={() => {
                    if (!isAuthenticated) {
                      openAuthPrompt('buy hens');
                      return;
                    }
                    onSelectBreed(card.breed);
                  }}
                  className="w-full py-3 sm:py-3.5 px-6 rounded-full bg-gradient-to-b from-[#d8ff4f] via-[#a8f000] to-[#7dd100] border-[3px] border-white ring-1 ring-[#64a600] shadow-[0_10px_22px_-8px_rgba(35,54,0,0.45),inset_0_3px_0_rgba(255,255,255,0.72),inset_0_-3px_0_rgba(68,117,0,0.3)] flex items-center justify-center gap-3.5 sm:gap-4 transition hover:brightness-[1.03] active:translate-y-0.5 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <GreenBasketIcon className="w-8 h-8 sm:w-9 sm:h-9 shrink-0" />
                  <span
                    aria-hidden="true"
                    className="w-[3px] h-8 rounded-full bg-white/65 shrink-0"
                  />
                  <span className="font-display text-2xl sm:text-3xl font-extrabold text-[#163600] tracking-wide">
                    {!isAuthenticated
                      ? `Log In to ${card.ctaLabel}`
                      : !hasApprovedDeposit
                        ? `Deposit to ${card.ctaLabel}`
                        : card.ctaLabel}
                  </span>
                </button>
              </article>
            );
          })}

          {/* Buy BOTH Farmi + Desi Together Card */}
          <article className="rounded-[34px] border-4 border-white bg-gradient-to-br from-white via-[#fff8fb] to-[#fff4db] ring-1 ring-primary/30 shadow-[0_14px_32px_-12px_rgba(121,0,51,0.22)] p-4 sm:p-6 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-primary text-white flex items-center justify-center shadow-md shrink-0">
                  <ShoppingBag className="w-6 h-6" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-on-surface leading-tight">
                    Buy Both Together
                  </h2>
                  <p className="text-xs font-bold text-on-surface-variant">
                    Add Farmi &amp; Desi hens in one click — both activate instantly in My Farm!
                  </p>
                </div>
              </div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-outline text-xs font-extrabold text-on-surface tabular-nums">
                <Wallet className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
                <span>{isAuthenticated ? formatRupees(state.walletBalance) : 'Rs. 0'}</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Farmi Qty */}
              <div className="rounded-2xl bg-white border-2 border-outline/80 p-3.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-display text-base font-extrabold text-[#8a003a]">FARMI HEN</p>
                  <p className="text-[11px] font-bold text-on-surface-variant tabular-nums">
                    {formatRupees(state.henUnitPrice)} / hen
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label="Decrease Farmi quantity"
                    onClick={() => { setComboFarmiQty((q) => Math.max(0, q - 1)); setComboError(null); }}
                    className="w-8 h-8 rounded-xl bg-surface-container-low border border-outline flex items-center justify-center text-primary hover:bg-surface-container-high"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-7 text-center font-headline text-lg font-bold tabular-nums text-[#790033]">
                    {comboFarmiQty}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase Farmi quantity"
                    onClick={() => { setComboFarmiQty((q) => Math.min(99, q + 1)); setComboError(null); }}
                    className="w-8 h-8 rounded-xl pinkcoop-btn-lime flex items-center justify-center"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Desi Qty */}
              <div className="rounded-2xl bg-white border-2 border-[#f59e0b]/45 p-3.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-display text-base font-extrabold text-[#7c2d12]">DESI HEN</p>
                  <p className="text-[11px] font-bold text-[#92400e]/80 tabular-nums">
                    {formatRupees(state.desiHenUnitPrice)} / hen
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label="Decrease Desi quantity"
                    onClick={() => { setComboDesiQty((q) => Math.max(0, q - 1)); setComboError(null); }}
                    className="w-8 h-8 rounded-xl bg-amber-50 border border-[#f59e0b]/45 flex items-center justify-center text-[#b45309] hover:bg-amber-100"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-7 text-center font-headline text-lg font-bold tabular-nums text-[#7c2d12]">
                    {comboDesiQty}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase Desi quantity"
                    onClick={() => { setComboDesiQty((q) => Math.min(99, q + 1)); setComboError(null); }}
                    className="w-8 h-8 rounded-xl bg-amber-400 text-[#451a03] flex items-center justify-center hover:bg-amber-500"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {comboError && (
              <p role="alert" className="text-xs font-bold text-error px-1">
                {comboError}
              </p>
            )}

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
              <div>
                <p className="text-[11px] font-bold text-on-surface-variant uppercase">Total Order</p>
                <p className="font-display text-2xl font-extrabold text-on-surface tabular-nums">
                  {formatRupees(comboCost)}
                </p>
              </div>
              <button
                type="button"
                disabled={comboCost <= 0}
                onClick={() => {
                  setComboError(null);
                  if (!isAuthenticated) {
                    openAuthPrompt('buy hens');
                    return;
                  }
                  if (!hasApprovedDeposit) {
                    onNavigate('deposit');
                    return;
                  }
                  const res = buyBothHens(comboFarmiQty, comboDesiQty);
                  if (!res.ok) {
                    setComboError(res.message);
                    return;
                  }
                  onNavigate('my-farm');
                }}
                className={`px-6 py-3.5 rounded-full font-title text-sm sm:text-base font-extrabold transition ${
                  comboCost > 0
                    ? comboAffordable
                      ? 'pinkcoop-btn-lime active:scale-[0.98]'
                      : 'pinkcoop-btn-berry active:scale-[0.98]'
                    : 'bg-surface-container-high text-on-surface-variant border-2 border-outline cursor-not-allowed'
                }`}
              >
                {comboCost <= 0
                  ? 'Select Hens'
                  : !isAuthenticated
                    ? 'Log In / Sign Up to Buy'
                    : !hasApprovedDeposit
                      ? 'Deposit First to Unlock'
                      : comboAffordable
                        ? 'Buy Both Now (Instant)'
                        : 'Insufficient Balance — Deposit'}
              </button>
            </div>
          </article>
        </div>

        {/* Desktop Breed Comparison Sidebar */}
        <aside className="hidden lg:flex lg:col-span-4 flex-col gap-4 sticky top-24">
          <div className="rounded-[28px] pinkcoop-card p-5 flex flex-col gap-4">
            <h3 className="font-headline text-xl text-on-surface">Compare Breeds</h3>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-2xl bg-[#fff4f9] border border-outline p-3 flex flex-col gap-1.5">
                <span className="font-display text-sm font-extrabold text-[#8a003a]">
                  FARMI HEN
                </span>
                <span className="font-bold text-on-surface-variant">
                  Hen: <strong className="text-[#790033]">{formatRupees(state.henUnitPrice)}</strong>
                </span>
                <span className="font-bold text-on-surface-variant">
                  Egg: <strong className="text-[#c21869]">{formatRupees(state.eggRate)}</strong>
                </span>
                <span className="font-bold text-on-surface-variant">
                  300d: <strong className="text-[#163600]">{formatRupees(farmiTotal300DayValue)}</strong>
                </span>
              </div>

              <div className="rounded-2xl bg-[#fff9ec] border border-[#f59e0b]/45 p-3 flex flex-col gap-1.5">
                <span className="font-display text-sm font-extrabold text-[#7c2d12]">
                  DESI HEN
                </span>
                <span className="font-bold text-[#92400e]/85">
                  Hen: <strong className="text-[#7c2d12]">{formatRupees(state.desiHenUnitPrice)}</strong>
                </span>
                <span className="font-bold text-[#92400e]/85">
                  Egg: <strong className="text-[#b45309]">{formatRupees(state.desiEggRate)}</strong>
                </span>
                <span className="font-bold text-[#92400e]/85">
                  300d: <strong className="text-[#163600]">{formatRupees(desiTotal300DayValue)}</strong>
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-2 text-sm border-t border-outline-variant pt-3">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-on-surface-variant">Daily Eggs / Hen</span>
                <span className="font-bold text-on-surface">1 Egg</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-semibold text-on-surface-variant">Plan Duration</span>
                <span className="font-bold text-on-surface">{HEN_PLAN_DURATION_DAYS} Days</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-semibold text-on-surface-variant">Referral Bonus</span>
                <span className="font-bold text-primary">
                  +{bonusEggs} {bonusEggs === 1 ? 'Egg' : 'Eggs'}
                </span>
              </div>
            </div>

            <p className="text-xs font-semibold text-on-surface-variant leading-relaxed">
              Choose Farmi or Desi hens anytime. Both enter your My Farm dashboard immediately and
              start laying daily eggs at their official market rates.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
