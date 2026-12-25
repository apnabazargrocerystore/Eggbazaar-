import { useState } from 'react';
import {
  ArrowLeft,
  Bird,
  Check,
  CheckCircle2,
  Copy,
  Egg,
  Gift,
  Lock,
  RefreshCw,
  Share2,
  Sparkles,
  Users,
} from 'lucide-react';
import { useFarm } from '../context/FarmContext';
import { ASSETS, buildReferralInviteUrl } from '../data/assets';
import type { ScreenId } from '../types/farm';
import { AssetImg } from '../components/AssetImg';

interface TeamRewardsScreenProps {
  onNavigate: (screen: ScreenId) => void;
}

export function TeamRewardsScreen({ onNavigate }: TeamRewardsScreenProps) {
  const { state, isAuthenticated, showToast, claimReferralRewards, refreshCloudData } = useFarm();
  const [copied, setCopied] = useState(false);
  const [syncingRefs, setSyncingRefs] = useState(false);

  const handleRefreshReferrals = async () => {
    setSyncingRefs(true);
    const res = await refreshCloudData();
    setSyncingRefs(false);
    if (res.error) {
      showToast('Could not sync referrals right now. Please check your internet.', 'error');
    } else {
      showToast('Referrals synced with live database!', 'success');
    }
  };

  const eggsPerReferral = state.adminSettings.eggsPerReferral ?? 1;
  const refsForFarmiHen = state.adminSettings.refsForFarmiHen ?? 30;
  const refsForDesiHen = state.adminSettings.refsForDesiHen ?? 50;

  const myUsername = isAuthenticated ? state.profile.username.trim().toLowerCase() : '';
  const realTeamMembers = myUsername
    ? state.adminUsers
        .filter((u) => (u.referredBy ?? '').replace(/^@/, '').trim().toLowerCase() === myUsername)
        .map((u) => ({
          username: u.username,
          hens: u.hens,
          joined: u.joinedDate,
          active: (u.totalDeposits ?? 0) > 0 || u.hens > 0,
          rewarded: Boolean(u.referralBonusAwardedToReferrer),
        }))
    : [];

  const totalRefs = isAuthenticated
    ? Math.max(state.referrals.totalReferrals, realTeamMembers.length)
    : 0;
  const activeRefsCount = isAuthenticated
    ? Math.max(state.referrals.activeReferrals, realTeamMembers.filter((m) => m.active).length)
    : 0;
  const rewardedDepositedRefs = isAuthenticated
    ? realTeamMembers.filter((m) => m.rewarded).length
    : 0;
  const unrewardedDepositedRefs = isAuthenticated
    ? realTeamMembers.filter((m) => m.active && !m.rewarded).length
    : 0;
  const alreadyClaimedEggs = rewardedDepositedRefs * eggsPerReferral;
  const claimableEggs = unrewardedDepositedRefs * eggsPerReferral;
  const eligibleEggs = alreadyClaimedEggs + claimableEggs;

  const farmiUnlocked = totalRefs >= refsForFarmiHen;
  const farmiClaimed = Boolean(state.referrals.farmiHenClaimed);
  const canClaimFarmi = farmiUnlocked && !farmiClaimed;
  const farmiProgress = Math.min(100, Math.round((totalRefs / Math.max(1, refsForFarmiHen)) * 100));

  const desiUnlocked = totalRefs >= refsForDesiHen;
  const desiClaimed = Boolean(state.referrals.desiHenClaimed);
  const canClaimDesi = desiUnlocked && !desiClaimed;
  const desiProgress = Math.min(100, Math.round((totalRefs / Math.max(1, refsForDesiHen)) * 100));

  const readyParts: string[] = [];
  if (claimableEggs > 0) readyParts.push(`${claimableEggs} Free ${claimableEggs === 1 ? 'Egg' : 'Eggs'}`);
  if (canClaimFarmi) readyParts.push('1 Free Farmi Hen');
  if (canClaimDesi) readyParts.push('1 Free Desi Hen');
  const hasAnyReady = readyParts.length > 0;

  const liveInviteUrl = buildReferralInviteUrl(isAuthenticated ? state.profile.username : '');
  const shareMessage = isAuthenticated
    ? `Join EggBazaar and start your virtual hen farm! Buy hens, collect daily eggs, and earn rewards.\n${liveInviteUrl}`
    : `Join EggBazaar!\n${liveInviteUrl}`;
  const whatsappShareUrl = `https://wa.me/?text=${encodeURIComponent(shareMessage)}`;

  const handleCopy = () => {
    const url = liveInviteUrl;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(url).catch(() => {
        const input = document.getElementById('referral-url-input') as HTMLInputElement | null;
        if (input) {
          input.select();
          document.execCommand('copy');
        }
      });
    } else {
      const input = document.getElementById('referral-url-input') as HTMLInputElement | null;
      if (input) {
        input.select();
        document.execCommand('copy');
      }
    }
    setCopied(true);
    showToast('Referral link copied!', 'success');
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="px-4 lg:px-0 flex flex-col gap-5 animate-fade-up">
      {/* Page Heading */}
      <div className="flex items-center gap-2.5 lg:hidden">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          aria-label="Back to Home Dashboard"
          className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-surface-container-low text-primary border-2 border-white ring-1 ring-outline shadow-sm hover:bg-surface-container-high transition"
        >
          <ArrowLeft className="w-5 h-5" aria-hidden="true" />
        </button>
        <h1 className="font-display text-3xl font-bold text-on-surface">Team Rewards</h1>
      </div>

      {/* CLAIM ALL READY REWARDS BANNER */}
      <section aria-label="Claim Referral Rewards">
        <article className="rounded-[28px] pinkcoop-card p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 min-w-0">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="w-14 h-14 rounded-2xl overflow-hidden pinkcoop-icon-ring bg-surface-container-lowest shrink-0 flex items-center justify-center">
              {hasAnyReady ? (
                <Gift className="w-7 h-7 text-primary" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="w-7 h-7 text-emerald-600" aria-hidden="true" />
              )}
            </div>
            <div className="min-w-0 flex flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-headline text-xl sm:text-2xl font-bold text-on-surface">
                  {hasAnyReady ? 'Rewards Ready to Claim!' : 'Claim Rewards Center'}
                </h2>
                {hasAnyReady && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold">
                    <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                    Auto-Unlocked
                  </span>
                )}
              </div>
              <p className="text-sm font-semibold text-on-surface-variant">
                {hasAnyReady
                  ? `Tap Claim Rewards to activate ${readyParts.join(' + ')} directly in your account.`
                  : 'Complete referrals to unlock Free Eggs, a Free Farmi Hen, and a Free Desi Hen automatically.'}
              </p>
              {state.referrals.lastClaimAt && (
                <p className="text-xs font-bold text-on-surface-variant/80">
                  Last claimed: {state.referrals.lastClaimAt}
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            disabled={!hasAnyReady}
            onClick={() => claimReferralRewards('all')}
            className={`w-full lg:w-auto shrink-0 inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl font-title text-[15px] font-bold transition whitespace-nowrap ${
              hasAnyReady
                ? 'pinkcoop-btn-lime cursor-pointer'
                : 'bg-surface-container-high text-on-surface-variant/70 border-2 border-outline cursor-not-allowed'
            }`}
          >
            <Gift className="w-5 h-5" aria-hidden="true" />
            {hasAnyReady ? 'Claim All Rewards' : 'No Rewards Ready'}
          </button>
        </article>
      </section>

      {/* 3 REFERRAL MILESTONE REWARD CARDS */}
      <section aria-label="Referral Milestone Rewards" className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* 1. Free Eggs Milestone */}
        <article className="rounded-[24px] pinkcoop-card-soft p-4 sm:p-5 flex flex-col justify-between gap-4 border-2 border-white min-w-0 overflow-hidden">
          <div className="flex flex-col gap-3 min-w-0">
            <div className="flex items-start justify-between gap-2 flex-wrap">
              <div className="w-12 h-12 rounded-2xl bg-surface-container-lowest border border-outline flex items-center justify-center text-primary shadow-sm shrink-0">
                <Egg className="w-6 h-6" aria-hidden="true" />
              </div>
              <span
                className={`text-[11px] font-bold px-2.5 py-1 rounded-full whitespace-nowrap ${
                  claimableEggs > 0
                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                    : 'bg-surface-container-lowest text-on-surface-variant border border-outline'
                }`}
              >
                {claimableEggs > 0 ? `${claimableEggs} Ready` : 'All Claimed'}
              </span>
            </div>

            <div>
              <h3 className="font-headline text-lg font-bold text-on-surface">
                Free Eggs Reward
              </h3>
              <p className="text-xs font-bold text-on-surface-variant">
                1 New Deposited User = {eggsPerReferral} Free {eggsPerReferral === 1 ? 'Egg' : 'Eggs'} (One-time)
              </p>
            </div>

            <div className="grid grid-cols-3 gap-1.5 text-center rounded-2xl bg-surface-container-lowest border border-outline p-2.5 min-w-0">
              <div className="min-w-0">
                <p className="text-[10px] font-bold text-on-surface-variant uppercase truncate">Earned</p>
                <p className="font-headline text-base font-bold text-on-surface tabular-nums">
                  {eligibleEggs}
                </p>
              </div>
              <div className="min-w-0 border-x border-outline-variant px-1">
                <p className="text-[10px] font-bold text-on-surface-variant uppercase truncate">Claimed</p>
                <p className="font-headline text-base font-bold text-on-surface-variant tabular-nums">
                  {alreadyClaimedEggs}
                </p>
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-bold text-emerald-700 uppercase truncate">Ready</p>
                <p className="font-headline text-base font-bold text-emerald-700 tabular-nums">
                  {claimableEggs}
                </p>
              </div>
            </div>
          </div>

          <button
            type="button"
            disabled={claimableEggs <= 0}
            onClick={() => claimReferralRewards('eggs')}
            className={`w-full inline-flex items-center justify-center gap-2 py-3 rounded-2xl font-title text-sm font-bold transition ${
              claimableEggs > 0
                ? 'pinkcoop-btn-lime cursor-pointer'
                : 'bg-surface-container-high text-on-surface-variant border border-outline cursor-not-allowed'
            }`}
          >
            {claimableEggs > 0 ? (
              <>
                <Gift className="w-4 h-4" aria-hidden="true" />
                Claim {claimableEggs} Free {claimableEggs === 1 ? 'Egg' : 'Eggs'}
              </>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                Claimed
              </>
            )}
          </button>
        </article>

        {/* 2. Free Farmi Hen Milestone */}
        <article className="rounded-[24px] pinkcoop-card-soft p-4 sm:p-5 flex flex-col justify-between gap-4 border-2 border-white min-w-0 overflow-hidden">
          <div className="flex flex-col gap-3 min-w-0">
            <div className="flex items-start justify-between gap-2 flex-wrap">
              <div className="w-12 h-12 rounded-2xl overflow-hidden border border-white shadow-sm bg-surface-container-lowest shrink-0">
                <AssetImg src={ASSETS.hen} alt="Free Farmi Hen" zoom className="w-full h-full" />
              </div>
              <span
                className={`text-[11px] font-bold px-2.5 py-1 rounded-full whitespace-nowrap ${
                  farmiClaimed
                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                    : canClaimFarmi
                      ? 'bg-amber-100 text-amber-800 border border-amber-200'
                      : 'bg-surface-container-lowest text-on-surface-variant border border-outline'
                }`}
              >
                {farmiClaimed ? 'Active' : canClaimFarmi ? 'Unlocked!' : `${farmiProgress}%`}
              </span>
            </div>

            <div>
              <h3 className="font-headline text-lg font-bold text-on-surface">
                1 Free Farmi Hen
              </h3>
              <p className="text-xs font-bold text-on-surface-variant">
                Complete {refsForFarmiHen} Referrals · 300-day active plan
              </p>
            </div>

            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2 flex-wrap text-xs font-bold tabular-nums">
                <span className="text-on-surface-variant">Progress</span>
                <span className="text-on-surface whitespace-nowrap">
                  {Math.min(totalRefs, refsForFarmiHen)} / {refsForFarmiHen} Refs
                </span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-surface-container-lowest border border-outline overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    farmiUnlocked ? 'bg-emerald-500' : 'bg-primary'
                  }`}
                  style={{ width: `${farmiProgress}%` }}
                />
              </div>
              <p className="text-[11px] font-bold text-on-surface-variant">
                {farmiClaimed
                  ? 'Active in My Farm & laying eggs daily!'
                  : canClaimFarmi
                    ? 'Target reached! Claim now to activate.'
                    : `${Math.max(0, refsForFarmiHen - totalRefs)} more referrals needed`}
              </p>
            </div>
          </div>

          {farmiClaimed ? (
            <button
              type="button"
              onClick={() => onNavigate('my-farm')}
              className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-2xl bg-emerald-50 text-emerald-800 border-2 border-emerald-200 font-title text-sm font-bold hover:bg-emerald-100 transition"
            >
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              Active in My Farm
            </button>
          ) : (
            <button
              type="button"
              disabled={!canClaimFarmi}
              onClick={() => claimReferralRewards('farmi')}
              className={`w-full inline-flex items-center justify-center gap-2 py-3 rounded-2xl font-title text-sm font-bold transition ${
                canClaimFarmi
                  ? 'pinkcoop-btn-lime cursor-pointer'
                  : 'bg-surface-container-high text-on-surface-variant border border-outline cursor-not-allowed'
              }`}
            >
              {canClaimFarmi ? (
                <>
                  <Bird className="w-4 h-4" aria-hidden="true" />
                  Claim Farmi Hen
                </>
              ) : (
                <>
                  <Lock className="w-4 h-4" aria-hidden="true" />
                  {refsForFarmiHen - totalRefs} Refs Left
                </>
              )}
            </button>
          )}
        </article>

        {/* 3. Free Desi Hen Milestone */}
        <article className="rounded-[24px] pinkcoop-card-soft p-4 sm:p-5 flex flex-col justify-between gap-4 border-2 border-white min-w-0 overflow-hidden">
          <div className="flex flex-col gap-3 min-w-0">
            <div className="flex items-start justify-between gap-2 flex-wrap">
              <div className="w-12 h-12 rounded-2xl overflow-hidden border-2 border-amber-200 shadow-sm bg-amber-50 shrink-0">
                <AssetImg src={ASSETS.hen} alt="Free Desi Hen" zoom className="w-full h-full" />
              </div>
              <span
                className={`text-[11px] font-bold px-2.5 py-1 rounded-full whitespace-nowrap ${
                  desiClaimed
                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                    : canClaimDesi
                      ? 'bg-amber-100 text-amber-800 border border-amber-200'
                      : 'bg-surface-container-lowest text-on-surface-variant border border-outline'
                }`}
              >
                {desiClaimed ? 'Active' : canClaimDesi ? 'Unlocked!' : `${desiProgress}%`}
              </span>
            </div>

            <div>
              <h3 className="font-headline text-lg font-bold text-on-surface">
                1 Free Desi Hen
              </h3>
              <p className="text-xs font-bold text-on-surface-variant">
                Complete {refsForDesiHen} Referrals · 300-day active plan
              </p>
            </div>

            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2 flex-wrap text-xs font-bold tabular-nums">
                <span className="text-on-surface-variant">Progress</span>
                <span className="text-on-surface whitespace-nowrap">
                  {Math.min(totalRefs, refsForDesiHen)} / {refsForDesiHen} Refs
                </span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-surface-container-lowest border border-outline overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    desiUnlocked ? 'bg-amber-500' : 'bg-primary'
                  }`}
                  style={{ width: `${desiProgress}%` }}
                />
              </div>
              <p className="text-[11px] font-bold text-on-surface-variant">
                {desiClaimed
                  ? 'Active in My Farm & laying Desi eggs daily!'
                  : canClaimDesi
                    ? 'Target reached! Claim now to activate.'
                    : `${Math.max(0, refsForDesiHen - totalRefs)} more referrals needed`}
              </p>
            </div>
          </div>

          {desiClaimed ? (
            <button
              type="button"
              onClick={() => onNavigate('my-farm')}
              className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-2xl bg-emerald-50 text-emerald-800 border-2 border-emerald-200 font-title text-sm font-bold hover:bg-emerald-100 transition"
            >
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              Active in My Farm
            </button>
          ) : (
            <button
              type="button"
              disabled={!canClaimDesi}
              onClick={() => claimReferralRewards('desi')}
              className={`w-full inline-flex items-center justify-center gap-2 py-3 rounded-2xl font-title text-sm font-bold transition ${
                canClaimDesi
                  ? 'pinkcoop-btn-lime cursor-pointer'
                  : 'bg-surface-container-high text-on-surface-variant border border-outline cursor-not-allowed'
              }`}
            >
              {canClaimDesi ? (
                <>
                  <Bird className="w-4 h-4" aria-hidden="true" />
                  Claim Desi Hen
                </>
              ) : (
                <>
                  <Lock className="w-4 h-4" aria-hidden="true" />
                  {refsForDesiHen - totalRefs} Refs Left
                </>
              )}
            </button>
          )}
        </article>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN: Refer a Friend + Stats */}
        <div className="lg:col-span-7 flex flex-col gap-5">
          {/* Refer a Friend Card */}
          <section aria-label="Refer a Friend">
            <article className="rounded-[28px] pinkcoop-card p-5 sm:p-6 flex flex-col items-center text-center gap-4">
              <div className="w-28 h-28 rounded-2xl overflow-hidden pinkcoop-icon-ring bg-surface-container-lowest">
                <AssetImg src={ASSETS.giftBox} alt="3D Pink Gift Box" className="w-full h-full" />
              </div>

              <div className="flex flex-col gap-1 max-w-md">
                <h2 className="font-headline text-3xl font-bold text-on-surface">Refer a Friend</h2>
                <p className="text-sm font-semibold text-on-surface-variant">
                  Share your EggBazaar invite link — get{' '}
                  <span className="font-extrabold text-primary">
                    {eggsPerReferral} Free {eggsPerReferral === 1 ? 'Egg' : 'Eggs'}
                  </span>{' '}
                  per referral,{' '}
                  <span className="font-extrabold text-primary">1 Free Farmi Hen</span> at{' '}
                  {refsForFarmiHen} referrals, and{' '}
                  <span className="font-extrabold text-primary">1 Free Desi Hen</span> at{' '}
                  {refsForDesiHen} referrals.
                </p>
              </div>

              <div className="w-full flex flex-col gap-2.5 max-w-md">
                <label htmlFor="referral-url-input" className="sr-only">
                  Your unique referral link
                </label>
                <input
                  id="referral-url-input"
                  type="text"
                  readOnly
                  value={liveInviteUrl}
                  onFocus={(e) => e.currentTarget.select()}
                  className="w-full px-4 py-3 rounded-2xl bg-surface-container-lowest text-on-surface border-2 border-outline font-mono text-xs sm:text-sm font-bold text-center focus:outline-none focus:ring-2 focus:ring-primary"
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-2xl pinkcoop-btn-lime font-title text-[15px] font-bold transition"
                  >
                    {copied ? (
                      <>
                        <Check className="w-5 h-5" aria-hidden="true" />
                        Copied!
                      </>
                    ) : (
                      <>
                        <Copy className="w-5 h-5" aria-hidden="true" />
                        Copy Link
                      </>
                    )}
                  </button>
                  <a
                    href={whatsappShareUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-2xl pinkcoop-btn-berry font-title text-[15px] font-bold transition"
                  >
                    <Share2 className="w-5 h-5" aria-hidden="true" />
                    Share on WhatsApp
                  </a>
                </div>
                {!isAuthenticated && (
                  <p className="text-[11px] font-bold text-on-surface-variant">
                    Log in or create an account to get your personal referral link with your username.
                  </p>
                )}
              </div>
            </article>
          </section>

          {/* Referral Statistics */}
          <section aria-label="Referral Statistics" className="flex flex-col gap-3">
            <h2 className="font-headline text-[22px] font-bold text-on-surface">
              Referral Statistics
            </h2>

            <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
              <article className="rounded-[24px] pinkcoop-card-soft p-3.5 flex flex-col items-center text-center gap-1.5">
                <div className="w-10 h-10 rounded-xl bg-surface-container-lowest border border-outline flex items-center justify-center text-primary shadow-sm">
                  <Users className="w-5 h-5" aria-hidden="true" />
                </div>
                <span className="text-[11px] sm:text-xs font-bold text-on-surface-variant leading-tight">
                  Total Referrals
                </span>
                <span className="font-headline text-xl sm:text-2xl font-bold text-on-surface tabular-nums">
                  {totalRefs}
                </span>
              </article>

              <article className="rounded-[24px] pinkcoop-card-soft p-3.5 flex flex-col items-center text-center gap-1.5">
                <div className="w-10 h-10 rounded-xl overflow-hidden border border-white shadow-sm">
                  <AssetImg src={ASSETS.hen} alt="" zoom className="w-full h-full" />
                </div>
                <span className="text-[11px] sm:text-xs font-bold text-on-surface-variant leading-tight">
                  Active Referrals
                </span>
                <span className="font-headline text-xl sm:text-2xl font-bold text-primary tabular-nums">
                  {activeRefsCount}
                </span>
              </article>

              <article className="rounded-[24px] pinkcoop-card-soft p-3.5 flex flex-col items-center text-center gap-1.5">
                <div className="w-10 h-10 rounded-xl overflow-hidden border border-white shadow-sm">
                  <AssetImg src={ASSETS.eggBasket} alt="" className="w-full h-full" />
                </div>
                <span className="text-[11px] sm:text-xs font-bold text-on-surface-variant leading-tight">
                  Claimed Eggs
                </span>
                <span className="font-headline text-xl sm:text-2xl font-bold text-on-surface tabular-nums">
                  {isAuthenticated ? state.referrals.referralRewardsEggs : 0} Eggs
                </span>
              </article>
            </div>
          </section>
        </div>

        {/* RIGHT COLUMN: Invited Team Members */}
        <section aria-label="Invited Team Members" className="lg:col-span-5">
          <article className="rounded-[28px] pinkcoop-card p-4 sm:p-5 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-outline">
              <h2 className="font-headline text-xl font-bold text-on-surface">Recent Team</h2>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-on-surface-variant tabular-nums">
                  {realTeamMembers.length} joined
                </span>
                <button
                  type="button"
                  onClick={handleRefreshReferrals}
                  disabled={syncingRefs}
                  aria-label="Refresh referrals"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-surface-container-low border border-outline text-[11px] font-bold text-primary hover:bg-surface-container-high transition disabled:opacity-60"
                >
                  <RefreshCw className={`w-3 h-3 ${syncingRefs ? 'animate-spin' : ''}`} aria-hidden="true" />
                  Refresh
                </button>
              </div>
            </div>

            {realTeamMembers.length === 0 ? (
              <div className="py-8 text-center flex flex-col items-center gap-2">
                <div className="w-12 h-12 rounded-2xl bg-surface-container-lowest border border-outline flex items-center justify-center text-primary">
                  <Users className="w-6 h-6" aria-hidden="true" />
                </div>
                <p className="font-title text-sm font-bold text-on-surface">
                  No referred friends yet
                </p>
                <p className="text-xs font-semibold text-on-surface-variant max-w-xs">
                  Share your invite link with friends to unlock free eggs, a free Farmi Hen, and a free Desi Hen.
                </p>
              </div>
            ) : (
              <div className="flex flex-col divide-y divide-outline-variant">
                {realTeamMembers.map((member) => (
                  <div
                    key={member.username}
                    className="py-3 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl overflow-hidden border border-white shadow-sm bg-surface-container-lowest shrink-0">
                        <AssetImg src={ASSETS.hen} alt="" zoom className="w-full h-full" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-title text-sm font-bold text-on-surface truncate">
                          @{member.username}
                        </p>
                        <p className="text-xs font-bold text-on-surface-variant tabular-nums">
                          Joined {member.joined} · {member.active ? `${member.hens} hens` : 'No hens yet'}
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-bold tabular-nums whitespace-nowrap shrink-0 text-primary">
                      +{eggsPerReferral} {eggsPerReferral === 1 ? 'Egg' : 'Eggs'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </article>
        </section>
      </div>
    </div>
  );
}
