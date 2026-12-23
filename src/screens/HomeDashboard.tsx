import {
  ArrowDownToLine,
  ArrowUpFromLine,
  ChevronRight,
  ExternalLink,
  Globe,
  Mail,
  MessageCircle,
  Send,
  UserRound,
  Wallet,
} from 'lucide-react';
import { useFarm } from '../context/FarmContext';
import { ASSETS, OFFICIAL_CONTACT_LINKS, formatRupees } from '../data/assets';
import type { ScreenId } from '../types/farm';
import { AssetImg } from '../components/AssetImg';
import { EggBadgeIcon, HenBadgeIcon } from '../components/FarmIcons';
import type { SupportTab } from '../components/Overlays';

interface HomeDashboardProps {
  onNavigate: (screen: ScreenId) => void;
  onOpenSupport: (tab: Exclude<SupportTab, null>) => void;
}

function formatTimer(totalSeconds: number): string {
  const h = String(Math.floor(totalSeconds / 3600)).padStart(2, '0');
  const m = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, '0');
  const s = String(totalSeconds % 60).padStart(2, '0');
  return `${h}:${m}:${s}`;
}

export function HomeDashboard({ onNavigate, onOpenSupport }: HomeDashboardProps) {
  const {
    state,
    isAuthenticated,
    totalActiveHens,
    farmiDailyEggs,
    desiDailyEggs,
    dailyEggValueTotal,
    dailyEggsTotal,
    totalEggsBalance,
    coopCyclePercent,
    hasApprovedDeposit,
    collectPendingEggs,
    openAuthPrompt,
  } = useFarm();
  const isFarmRunning = isAuthenticated && totalActiveHens > 0;

  return (
    <div className="flex flex-col gap-4 lg:gap-6 animate-fade-up">
      {/* A. HERO BANNER */}
      <section aria-label="EggBazaar Farm Welcome Banner" className="w-full lg:px-0">
        <div className="relative w-full overflow-hidden border-y-2 lg:border-4 border-white lg:rounded-[28px] lg:ring-1 lg:ring-outline shadow-lg bg-surface-container-low">
          <AssetImg
            src={ASSETS.heroBanner}
            alt="EggBazaar — Buy Hens. Sell Eggs. Grow Your Business."
            className="w-full h-44 sm:h-52 lg:h-64"
            fallbackLabel="EggBazaar"
          />
          <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 px-3.5 py-1 rounded-full bg-white/90 backdrop-blur-md border border-white ring-1 ring-outline shadow-md whitespace-nowrap">
            <span className="text-[11px] sm:text-xs font-extrabold text-primary">
              EggBazaar
            </span>
            <span className="text-[11px] sm:text-xs font-bold text-on-surface">
              {' · Buy Hens. Sell Eggs. Grow Your Business.'}
            </span>
          </div>
        </div>
      </section>

      <div className="px-4 lg:px-0 grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5 items-stretch">
        {/* LEFT / PRIMARY COLUMN */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          {/* B. MY HENS & DAILY EGGS CARD */}
          <section aria-label="Hens and Daily Eggs Summary">
            <article className="rounded-[28px] pinkcoop-card p-3.5 sm:p-4">
              <div className="flex items-center justify-between gap-2 sm:gap-4">
                <div className="flex items-center gap-2.5 sm:gap-3 flex-1 min-w-0">
                  <div className="w-16 h-16 rounded-2xl overflow-hidden pinkcoop-icon-ring bg-surface-container-lowest shrink-0">
                    <AssetImg
                      src={ASSETS.hen}
                      alt="3D White Hen"
                      zoom
                      className="w-full h-full"
                    />
                  </div>
                  <div className="flex flex-col items-center text-center flex-1 min-w-0">
                    <span className="font-title text-[15px] font-semibold text-on-surface">
                      My Hens
                    </span>
                    <span className="font-display text-3xl font-bold text-on-surface tabular-nums leading-tight">
                      {totalActiveHens}
                    </span>
                  </div>
                </div>

                <div className="w-0.5 h-14 bg-primary/45 rounded-full shrink-0" aria-hidden="true" />

                <div className="flex items-center gap-2.5 sm:gap-3 flex-1 min-w-0 pl-1">
                  <div className="w-14 h-14 rounded-2xl overflow-hidden pinkcoop-icon-ring bg-surface-container-lowest shrink-0">
                    <AssetImg
                      src={ASSETS.eggBasket}
                      alt="3D Egg Basket"
                      className="w-full h-full"
                    />
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className="font-label text-xs font-bold text-on-surface">Daily Eggs</span>
                    <span className="font-headline text-xl sm:text-[22px] font-bold text-on-surface tabular-nums leading-tight">
                      {dailyEggsTotal} {dailyEggsTotal === 1 ? 'Egg' : 'Eggs'}
                    </span>
                    <span className="text-[10px] font-bold text-primary tabular-nums truncate">
                      {isFarmRunning
                        ? `Auto · ${formatRupees(dailyEggValueTotal)}/day`
                        : 'Buy hens to start'}
                    </span>
                  </div>
                </div>
              </div>
            </article>
          </section>

          {/* D. EGG BALANCE CARD */}
          <section aria-label="Egg Balance">
            <article className="rounded-[28px] pinkcoop-card p-3.5 sm:p-4 flex items-center gap-3.5 sm:gap-4">
              <div className="w-20 h-20 rounded-2xl overflow-hidden pinkcoop-icon-ring bg-surface-container-lowest shrink-0">
                <AssetImg
                  src={ASSETS.eggBasket}
                  alt="3D Golden Egg Basket"
                  className="w-full h-full"
                />
              </div>
              <div className="w-0.5 h-14 bg-primary/45 rounded-full shrink-0" aria-hidden="true" />
              <div className="flex flex-col flex-1 min-w-0">
                <h2 className="font-title text-lg font-semibold text-on-surface">Egg Balance</h2>
                <p className="font-display text-3xl font-bold text-on-surface tabular-nums leading-tight">
                  {totalEggsBalance} {totalEggsBalance === 1 ? 'Egg' : 'Eggs'}
                </p>
                {state.pendingEggs > 0 && (
                  <button
                    type="button"
                    onClick={collectPendingEggs}
                    className="self-start mt-1.5 text-xs font-bold text-primary hover:underline underline-offset-2"
                  >
                    Collect {state.pendingEggs} fresh {state.pendingEggs === 1 ? 'egg' : 'eggs'} ready
                  </button>
                )}
              </div>
            </article>
          </section>

          {/* E. MAIN ACTION BUTTONS (Glossy Capsule Tray matching Stitch) */}
          <section aria-label="Primary Farm Actions">
            <div className="rounded-full bg-surface-container-lowest p-1.5 border-2 border-white ring-1 ring-outline shadow-xl grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onNavigate('buy-hen')}
                className="inline-flex items-center justify-center gap-2.5 px-3 py-2 rounded-full pinkcoop-btn-lime transition active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <span className="w-10 h-10 rounded-full bg-white border-2 border-[#e9ffaa] ring-1 ring-[#69a100]/40 shadow-md flex items-center justify-center p-0.5 shrink-0">
                  <HenBadgeIcon className="w-8 h-8" />
                </span>
                <span className="font-title text-base font-bold whitespace-nowrap">
                  Buy Hen
                </span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('sell-eggs')}
                className="inline-flex items-center justify-center gap-2.5 px-3 py-2 rounded-full pinkcoop-btn-berry transition active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary"
              >
                <span className="w-10 h-10 rounded-full bg-white border-2 border-[#ffd9e2] ring-1 ring-[#790033]/35 shadow-md flex items-center justify-center p-0.5 shrink-0">
                  <EggBadgeIcon className="w-8 h-8" />
                </span>
                <span className="font-title text-base font-bold whitespace-nowrap">
                  Sell Eggs
                </span>
              </button>
            </div>
          </section>

          {/* F. MY FARM PREVIEW CARD */}
          <section aria-label="My Farm Preview">
            <article className="rounded-[28px] pinkcoop-card p-4 flex flex-col gap-3.5">
              <button
                type="button"
                onClick={() => onNavigate('my-farm')}
                className="flex items-center gap-3.5 text-left w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-2xl"
              >
                <div className="w-20 h-20 rounded-2xl overflow-hidden pinkcoop-icon-ring bg-surface-container-lowest shrink-0">
                  <AssetImg
                    src={ASSETS.farmHouse}
                    alt="3D Wooden Farm House with Pink Roof"
                    className="w-full h-full"
                  />
                </div>
                <div className="flex-1 min-w-0 flex flex-col gap-1">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-title text-lg font-semibold text-on-surface">My Farm</h2>
                    <span className="text-xs font-bold text-on-secondary-container tabular-nums">
                      {totalActiveHens} Active {totalActiveHens === 1 ? 'Hen' : 'Hens'}
                    </span>
                  </div>
                  {isFarmRunning ? (
                    <>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-on-surface-variant">Next Auto Credit</span>
                        <span className="font-mono text-sm font-bold text-primary tabular-nums">
                          {formatTimer(state.coopSecondsRemaining)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-on-surface-variant">
                          Daily Production
                        </span>
                        <span className="text-[13px] font-bold text-on-surface tabular-nums">
                          {dailyEggsTotal} / Day ({formatRupees(dailyEggValueTotal)})
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-on-surface-variant tabular-nums">
                        <span>Farmi: +{farmiDailyEggs} · Desi: +{desiDailyEggs}</span>
                        <span className="text-emerald-700">Live Auto</span>
                      </div>
                    </>
                  ) : (
                    <div className="flex flex-col gap-0.5 pt-0.5">
                      <span className="text-xs font-bold text-on-surface-variant">
                        {!isAuthenticated
                          ? 'Create an account, deposit funds & buy hens to start daily eggs.'
                          : !hasApprovedDeposit
                            ? 'Deposit funds first, then buy hens to start auto daily eggs.'
                            : 'Buy your first Farmi or Desi hen to start live daily eggs.'}
                      </span>
                      <span className="text-[11px] font-extrabold text-primary">
                        Not started yet
                      </span>
                    </div>
                  )}
                </div>
              </button>

              {isFarmRunning && (
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-on-surface-variant">Daily Auto Egg Progress</span>
                    <span className="text-on-surface tabular-nums">{coopCyclePercent}%</span>
                  </div>
                  <div className="w-full h-3.5 rounded-full bg-surface-container-lowest border border-outline overflow-hidden">
                    <div
                      className="h-full rounded-full bg-secondary transition-transform duration-300 origin-left"
                      style={{ width: `${coopCyclePercent}%` }}
                    />
                  </div>
                </div>
              )}
            </article>
          </section>
        </div>

        {/* RIGHT / SECONDARY COLUMN */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          {/* C. MY PROFILE CARD */}
          <section aria-label="My Profile">
            <button
              type="button"
              onClick={() =>
                isAuthenticated
                  ? onNavigate('my-account')
                  : openAuthPrompt('access your account')
              }
              className="w-full rounded-[28px] pinkcoop-card p-3.5 sm:p-4 text-left hover:brightness-[1.02] active:translate-y-0.5 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <div className="flex items-center gap-3.5">
                <div className="w-16 h-16 rounded-full bg-secondary p-1 border-2 border-white ring-1 ring-outline shadow-md shrink-0 flex items-center justify-center">
                  <div className="w-full h-full rounded-full bg-gradient-to-br from-surface-container-lowest to-surface-container-high flex items-center justify-center text-primary">
                    <UserRound className="w-8 h-8" aria-hidden="true" />
                  </div>
                </div>
                <div className="w-0.5 h-14 bg-primary/45 rounded-full shrink-0" aria-hidden="true" />
                <div className="flex-1 min-w-0 flex flex-col">
                  <span className="font-title text-[15px] font-semibold text-on-surface">
                    {isAuthenticated ? 'My Account' : 'Guest Mode'}
                  </span>
                  <span className="font-headline text-[22px] font-bold text-on-surface truncate leading-tight">
                    {isAuthenticated ? state.profile.username : 'Log In / Sign Up'}
                  </span>
                  <span className="text-xs font-bold text-on-surface-variant mt-0.5">
                    {isAuthenticated
                      ? `Joined By: ${state.profile.referredBy || 'Direct'}`
                      : 'Create an account to start your farm'}
                  </span>
                </div>
                <ChevronRight className="w-5 h-5 text-primary shrink-0" aria-hidden="true" />
              </div>
            </button>
          </section>

          {/* MY WALLET CARD (Deposit & Withdraw with crisp icons) */}
          <section aria-label="My Wallet">
            <article className="rounded-[28px] pinkcoop-card p-3.5 sm:p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-12 h-12 rounded-2xl bg-secondary border-2 border-white ring-1 ring-outline shadow-sm flex items-center justify-center text-on-secondary shrink-0">
                    <Wallet className="w-6 h-6" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-xs font-bold text-on-surface-variant uppercase tracking-wide">
                      My Wallet
                    </span>
                    <p className="font-headline text-2xl font-bold text-on-surface tabular-nums leading-tight">
                      {isAuthenticated ? formatRupees(state.walletBalance) : 'Rs. 0'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('transactions')}
                  className="text-xs font-extrabold text-primary hover:underline underline-offset-2 whitespace-nowrap shrink-0"
                >
                  History
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => onNavigate('deposit')}
                  className="inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-full pinkcoop-btn-lime font-title text-sm font-bold transition active:scale-[0.98] whitespace-nowrap"
                >
                  <span className="w-7 h-7 rounded-full bg-white text-on-secondary flex items-center justify-center shadow-sm shrink-0">
                    <ArrowDownToLine className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <span>Deposit</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('withdraw')}
                  className="inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-full pinkcoop-btn-berry font-title text-sm font-bold transition active:scale-[0.98] whitespace-nowrap"
                >
                  <span className="w-7 h-7 rounded-full bg-white text-primary flex items-center justify-center shadow-sm shrink-0">
                    <ArrowUpFromLine className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <span>Withdraw</span>
                </button>
              </div>
            </article>
          </section>

          {/* G. TEAM REWARDS */}
          <section aria-label="Team Rewards">
            <button
              type="button"
              onClick={() => onNavigate('team-rewards')}
              className="w-full rounded-[28px] pinkcoop-card p-3.5 sm:p-4 flex items-center justify-between gap-3 text-left hover:brightness-[1.02] active:translate-y-0.5 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-16 h-16 rounded-2xl overflow-hidden pinkcoop-icon-ring bg-surface-container-lowest shrink-0">
                  <AssetImg src={ASSETS.giftBox} alt="3D Pink Gift Box" className="w-full h-full" />
                </div>
                <div className="flex flex-col gap-0.5 min-w-0">
                  <h2 className="font-title text-lg font-semibold text-on-surface">Team Rewards</h2>
                  <p className="text-xs font-bold text-on-surface-variant">
                    1 Ref = {state.adminSettings.eggsPerReferral ?? 1} Free Egg · {state.adminSettings.refsForFarmiHen ?? 30} = Farmi · {state.adminSettings.refsForDesiHen ?? 50} = Desi
                  </p>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-primary shrink-0" aria-hidden="true" />
            </button>
          </section>

          {/* H. SUPPORT & COMMUNITY (Real Official Links) */}
          <section aria-label="Community and Support" className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between px-1">
              <h2 className="font-headline text-[22px] font-bold text-on-surface">
                Support &amp; Community
              </h2>
              <button
                type="button"
                onClick={() => onOpenSupport('admin')}
                className="text-xs font-extrabold text-primary hover:underline"
              >
                All Details
              </button>
            </div>

            <a
              href={OFFICIAL_CONTACT_LINKS.telegram.url}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full rounded-[24px] pinkcoop-card p-3.5 flex items-center justify-between gap-3 text-left hover:brightness-[1.02] active:translate-y-0.5 transition"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-12 h-12 rounded-2xl bg-[#e8f5fe] pinkcoop-icon-ring flex items-center justify-center text-[#0088cc] shrink-0">
                  <Send className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-title text-[15px] font-semibold text-on-surface">
                    Telegram
                  </h3>
                  <p className="text-xs font-bold text-on-surface-variant truncate">
                    {OFFICIAL_CONTACT_LINKS.telegram.display}
                  </p>
                </div>
              </div>
              <ExternalLink className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
            </a>

            <a
              href={OFFICIAL_CONTACT_LINKS.whatsapp.url}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full rounded-[24px] pinkcoop-card p-3.5 flex items-center justify-between gap-3 text-left hover:brightness-[1.02] active:translate-y-0.5 transition"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-12 h-12 rounded-2xl bg-[#e7f9ee] pinkcoop-icon-ring flex items-center justify-center text-[#16a34a] shrink-0">
                  <MessageCircle className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-title text-[15px] font-semibold text-on-surface">
                    WhatsApp Channel
                  </h3>
                  <p className="text-xs font-bold text-on-surface-variant truncate">
                    Official updates &amp; daily rates
                  </p>
                </div>
              </div>
              <ExternalLink className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
            </a>

            <a
              href={OFFICIAL_CONTACT_LINKS.facebook.url}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full rounded-[24px] pinkcoop-card p-3.5 flex items-center justify-between gap-3 text-left hover:brightness-[1.02] active:translate-y-0.5 transition"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-12 h-12 rounded-2xl bg-[#e8f0fe] pinkcoop-icon-ring flex items-center justify-center text-[#1877f2] shrink-0">
                  <Globe className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-title text-[15px] font-semibold text-on-surface">
                    Facebook Page
                  </h3>
                  <p className="text-xs font-bold text-on-surface-variant truncate">
                    Follow EggBazaar community
                  </p>
                </div>
              </div>
              <ExternalLink className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
            </a>

            <a
              href={OFFICIAL_CONTACT_LINKS.email.url}
              className="w-full rounded-[24px] pinkcoop-card p-3.5 flex items-center justify-between gap-3 text-left hover:brightness-[1.02] active:translate-y-0.5 transition"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-12 h-12 rounded-2xl bg-surface-container-lowest pinkcoop-icon-ring flex items-center justify-center text-primary shrink-0">
                  <Mail className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-title text-[15px] font-semibold text-on-surface">
                    Email Support
                  </h3>
                  <p className="text-xs font-bold text-on-surface-variant truncate">
                    {OFFICIAL_CONTACT_LINKS.email.display}
                  </p>
                </div>
              </div>
              <ExternalLink className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
            </a>
          </section>
        </div>
      </div>
    </div>
  );
}
