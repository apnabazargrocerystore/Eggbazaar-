import { Plus, Wallet } from 'lucide-react';
import { useFarm } from '../context/FarmContext';
import { ASSETS, formatRupees } from '../data/assets';
import type { HenBreed, ScreenId } from '../types/farm';
import { AssetImg } from '../components/AssetImg';
import { EggBadgeIcon } from '../components/FarmIcons';

interface MyFarmScreenProps {
  onNavigate: (screen: ScreenId) => void;
  onSelectBreedToBuy?: (breed: HenBreed) => void;
}

function formatTimer(totalSeconds: number): string {
  const h = String(Math.floor(totalSeconds / 3600)).padStart(2, '0');
  const m = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, '0');
  const s = String(totalSeconds % 60).padStart(2, '0');
  return `${h}:${m}:${s}`;
}

export function MyFarmScreen({ onNavigate, onSelectBreedToBuy }: MyFarmScreenProps) {
  const {
    state,
    totalActiveHens,
    farmiHensCount,
    desiHensCount,
    farmiDailyEggs,
    desiDailyEggs,
    farmiDailyEggValue,
    desiDailyEggValue,
    dailyEggsTotal,
    dailyEggValueTotal,
    farmiEggsBalance,
    desiEggsBalance,
    totalEggsCollected,
    totalHenInvestment,
    totalProfitEggs,
    coopCyclePercent,
    isAuthenticated,
    hasApprovedDeposit,
  } = useFarm();
  const isFarmRunning = isAuthenticated && totalActiveHens > 0;

  const farmiPlans = state.plans.filter((p) => (p.breed ?? 'farmi') === 'farmi');
  const desiPlans = state.plans.filter((p) => p.breed === 'desi');

  const farmiCollected = farmiPlans.reduce((sum, p) => sum + p.collectedEggs, 0);
  const desiCollected = desiPlans.reduce((sum, p) => sum + p.collectedEggs, 0);

  const breedSections = [
    {
      breed: 'farmi' as HenBreed,
      title: 'FARMI FARM',
      rateLabel: `${formatRupees(state.eggRate)} / Egg · +${formatRupees(farmiDailyEggValue)}/day`,
      isDesi: false,
      tiles: [
        { label: 'Farmi Hens', value: String(farmiHensCount) },
        { label: 'Farmi Eggs', value: String(farmiEggsBalance) },
        { label: 'Auto Daily', value: `+${farmiDailyEggs}/d` },
        { label: 'Collected', value: String(farmiCollected) },
      ],
    },
    {
      breed: 'desi' as HenBreed,
      title: 'DESI FARM',
      rateLabel: `${formatRupees(state.desiEggRate)} / Egg · +${formatRupees(desiDailyEggValue)}/day`,
      isDesi: true,
      tiles: [
        { label: 'Desi Hens', value: String(desiHensCount) },
        { label: 'Desi Eggs', value: String(desiEggsBalance) },
        { label: 'Auto Daily', value: `+${desiDailyEggs}/d` },
        { label: 'Collected', value: String(desiCollected) },
      ],
    },
  ];

  const stats: {
    label: string;
    value: string;
    highlight?: boolean;
    img?: string;
    zoom?: boolean;
    isWallet?: boolean;
  }[] = [
    { label: 'Total Hens', value: String(totalActiveHens), img: ASSETS.hen, zoom: true },
    {
      label: 'Total Hen Investment',
      value: formatRupees(totalHenInvestment),
      highlight: true,
      isWallet: true,
    },
    {
      label: 'Withdraw',
      value: formatRupees(state.totalWithdrawn),
      img: ASSETS.coinsEggs,
      zoom: true,
    },
    {
      label: 'Refer Eggs',
      value: String(state.referrals.referralRewardsEggs),
      highlight: true,
      img: ASSETS.giftBox,
    },
    {
      label: 'Total Profit Eggs',
      value: String(totalProfitEggs),
      highlight: true,
      img: ASSETS.eggBasket,
    },
    { label: 'Eggs Sold', value: String(state.eggsSold), img: ASSETS.coinsEggs, zoom: true },
  ];

  return (
    <div className="px-4 lg:px-0 flex flex-col gap-5 animate-fade-up">
      {/* Top Heading (mobile) */}
      <div className="flex items-center justify-between lg:hidden">
        <h1 className="font-display text-3xl font-bold text-on-surface">My Farm</h1>
        <span className="text-xs font-bold text-primary tabular-nums">
          {totalActiveHens} {totalActiveHens === 1 ? 'Active Hen' : 'Active Hens'}
        </span>
      </div>

      {/* Overview Card (Simple Layout + Real-Time Daily Auto Egg Strip) */}
      <section aria-label="My Farm Overview">
        <article className="rounded-[28px] pinkcoop-card p-4 sm:p-5 flex flex-col gap-3.5">
          <div className="flex items-center gap-4">
            <div className="w-20 h-20 rounded-2xl overflow-hidden pinkcoop-icon-ring bg-surface-container-lowest shrink-0">
              <AssetImg
                src={ASSETS.farmHouse}
                alt="3D Wooden Farm House with Pink Roof"
                className="w-full h-full"
              />
            </div>
            <div className="flex-1 grid grid-cols-2 gap-2 divide-x divide-outline">
              <div className="flex flex-col gap-0.5 pr-2">
                <span className="text-xs font-bold text-on-surface-variant">Active Hens</span>
                <span className="font-headline text-3xl font-bold text-on-surface tabular-nums">
                  {totalActiveHens}
                </span>
              </div>
              <div className="flex flex-col gap-0.5 pl-4">
                <span className="text-xs font-bold text-on-surface-variant">Eggs Collected</span>
                <span className="font-headline text-3xl font-bold text-primary tabular-nums">
                  {totalEggsCollected}
                </span>
              </div>
            </div>
          </div>

          {/* Slim Real-Time Daily Auto Eggs Line (only active after account + deposit + buying hens) */}
          {isFarmRunning ? (
            <div className="rounded-2xl bg-surface-container-lowest border border-outline/80 px-3.5 py-2.5 flex flex-col gap-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
                <span className="text-on-surface">
                  Daily (6:00 AM PKT): <strong className="text-primary">+{dailyEggsTotal} {dailyEggsTotal === 1 ? 'Egg' : 'Eggs'}</strong>{' '}
                  <span className="text-on-surface-variant">({formatRupees(dailyEggValueTotal)}/day)</span>
                </span>
                <span className="font-mono text-primary tabular-nums">
                  Next: {formatTimer(state.coopSecondsRemaining)}
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-surface-container-low overflow-hidden">
                <div
                  className="h-full rounded-full bg-secondary transition-all duration-300"
                  style={{ width: `${coopCyclePercent}%` }}
                />
              </div>
            </div>
          ) : (
            <div className="rounded-2xl bg-surface-container-lowest border border-outline/80 px-3.5 py-2.5 text-xs font-bold text-on-surface-variant">
              {!isAuthenticated
                ? 'Log in or sign up, deposit funds, and buy hens to start daily auto egg credits.'
                : !hasApprovedDeposit
                  ? 'Deposit funds first, then buy Farmi or Desi hens to start auto daily eggs.'
                  : 'Buy your first Farmi or Desi hen to start live daily auto eggs.'}
            </div>
          )}
        </article>
      </section>

      {/* Simple Farmi & Desi Sections (Buy Hen Card Style) */}
      <section aria-label="Farmi and Desi Farms" className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {breedSections.map((section) => (
          <article
            key={section.breed}
            onClick={() =>
              onSelectBreedToBuy ? onSelectBreedToBuy(section.breed) : onNavigate('buy-hen')
            }
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                if (onSelectBreedToBuy) onSelectBreedToBuy(section.breed);
                else onNavigate('buy-hen');
              }
            }}
            className={`rounded-[30px] border-4 border-white shadow-[0_12px_28px_-12px_rgba(121,0,51,0.24)] p-4 sm:p-5 flex flex-col gap-3.5 cursor-pointer transition hover:brightness-[1.02] active:scale-[0.99] ${
              section.isDesi
                ? 'bg-gradient-to-b from-white via-[#fff8ec] to-[#ffebc7] ring-1 ring-[#eab308]/60'
                : 'bg-gradient-to-b from-white via-[#fff3f8] to-[#ffdde9] ring-1 ring-outline'
            }`}
          >
            {/* Header */}
            <div className="flex items-center gap-3.5">
              <div
                className={`w-16 h-16 rounded-2xl overflow-hidden border-[3px] border-white shadow-md bg-white shrink-0 ${
                  section.isDesi ? 'ring-1 ring-[#d97706]/50' : 'ring-1 ring-outline/80'
                }`}
              >
                <AssetImg
                  src={ASSETS.hen}
                  alt={section.title}
                  zoom
                  className={`w-full h-full ${section.isDesi ? 'sepia-[0.28] saturate-125' : ''}`}
                />
              </div>
              <div className="min-w-0 flex-1">
                <h2
                  className={`font-display text-2xl sm:text-3xl font-extrabold uppercase leading-none ${
                    section.isDesi ? 'text-[#7c2d12]' : 'text-[#8a003a]'
                  }`}
                >
                  {section.title}
                </h2>
                <p
                  className={`text-xs font-extrabold mt-1 ${
                    section.isDesi ? 'text-[#b45309]' : 'text-[#c21869]'
                  }`}
                >
                  {section.rateLabel}
                </p>
              </div>
            </div>

            {/* 2x2 Glossy Tiles */}
            <div className="grid grid-cols-2 gap-2.5">
              {section.tiles.map((tile) => (
                <div
                  key={tile.label}
                  className={`rounded-2xl border-2 border-white px-3 py-2.5 flex flex-col ${
                    section.isDesi
                      ? 'bg-gradient-to-b from-white to-[#fff1d6] ring-1 ring-[#f59e0b]/40'
                      : 'bg-gradient-to-b from-white to-[#ffeaf2] ring-1 ring-outline/70'
                  }`}
                >
                  <span
                    className={`text-[11px] font-bold leading-tight ${
                      section.isDesi ? 'text-[#92400e]/90' : 'text-[#8a003a]/90'
                    }`}
                  >
                    {tile.label}
                  </span>
                  <span
                    className={`font-display text-xl sm:text-2xl font-extrabold tabular-nums leading-tight mt-0.5 ${
                      section.isDesi ? 'text-[#7c2d12]' : 'text-[#790033]'
                    }`}
                  >
                    {tile.value}
                  </span>
                </div>
              ))}
            </div>
          </article>
        ))}
      </section>

      {/* Farm Statistics Grid (Without Pending Hens / Pending Eggs) */}
      <section aria-label="Farm Statistics" className="flex flex-col gap-3.5">
        <div className="flex items-center justify-between">
          <h2 className="font-headline text-[22px] font-bold text-on-surface">Farm Statistics</h2>
          <span className="text-xs font-bold text-primary">Live Overview</span>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          {stats.map((stat) => (
            <article
              key={stat.label}
              className="rounded-[24px] pinkcoop-card-soft p-3.5 sm:p-4 flex flex-col gap-1.5"
            >
              {stat.isWallet ? (
                <div className="w-10 h-10 rounded-xl bg-secondary-container text-on-secondary-container border border-secondary flex items-center justify-center shadow-sm">
                  <Wallet className="w-5 h-5" aria-hidden="true" />
                </div>
              ) : (
                <div className="w-10 h-10 rounded-xl overflow-hidden border border-white shadow-sm bg-surface-container-lowest">
                  <AssetImg
                    src={stat.img!}
                    alt=""
                    zoom={stat.zoom}
                    className="w-full h-full"
                  />
                </div>
              )}
              <span className="text-xs font-bold text-on-surface-variant leading-tight">
                {stat.label}
              </span>
              <span
                className={`font-headline text-xl sm:text-[22px] font-bold tabular-nums leading-tight ${
                  stat.highlight ? 'text-primary' : 'text-on-surface'
                }`}
              >
                {stat.value}
              </span>
            </article>
          ))}
        </div>
      </section>

      {/* Quick Action Buttons */}
      <div className="grid grid-cols-2 gap-3 pt-1">
        <button
          type="button"
          onClick={() => onNavigate('buy-hen')}
          className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-4 rounded-full pinkcoop-btn-lime font-title text-[15px] font-extrabold transition active:scale-[0.98]"
        >
          <Plus className="w-5 h-5" aria-hidden="true" />
          <span>Buy More Hens</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('sell-eggs')}
          className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-4 rounded-full pinkcoop-btn-berry font-title text-[15px] font-extrabold transition active:scale-[0.98]"
        >
          <EggBadgeIcon className="w-6 h-6 shrink-0" />
          <span>Sell Eggs</span>
        </button>
      </div>
    </div>
  );
}
