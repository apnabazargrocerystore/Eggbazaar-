import { useState } from 'react';
import {
  AlertCircle,
  ArrowDownToLine,
  ArrowLeft,
  CheckCircle2,
  Lock,
  Minus,
  Plus,
  Wallet,
} from 'lucide-react';
import { useFarm, type BuyHenReceipt } from '../context/FarmContext';
import { ASSETS, HEN_PLAN_DURATION_DAYS, formatRupees } from '../data/assets';
import type { HenBreed, ScreenId } from '../types/farm';
import { AssetImg } from '../components/AssetImg';
import { BuyHenReceiptModal } from '../components/ReceiptModal';

interface BuyHensQuantityScreenProps {
  onNavigate: (screen: ScreenId) => void;
  breed: HenBreed;
  onSelectBreed: (breed: HenBreed) => void;
}

const QUICK_QUANTITIES = [1, 2, 5, 10];

export function BuyHensQuantityScreen({
  onNavigate,
  breed,
  onSelectBreed,
}: BuyHensQuantityScreenProps) {
  const {
    state,
    buyHens,
    isAuthenticated,
    hasApprovedDeposit,
    pendingDepositAmount,
    openAuthPrompt,
    setAuthStage,
  } = useFarm();
  const [quantity, setQuantity] = useState(1);
  const [purchaseReceipt, setPurchaseReceipt] = useState<BuyHenReceipt | null>(null);

  const isDesi = breed === 'desi';
  const breedLabel = isDesi ? 'DESI HEN' : 'FARMI HEN';
  const unitPrice = isDesi ? state.desiHenUnitPrice : state.henUnitPrice;
  const activeEggRate = isDesi ? state.desiEggRate : state.eggRate;

  const totalCost = quantity * unitPrice;
  const walletInsufficient = totalCost > state.walletBalance;
  const shortfall = Math.max(0, totalCost - state.walletBalance);
  const balanceAfter = Math.max(0, state.walletBalance - totalCost);
  const estimated300dValue = quantity * HEN_PLAN_DURATION_DAYS * activeEggRate;

  const setCleanQty = (val: number) => {
    const next = Math.max(1, Math.min(999, Math.floor(val) || 1));
    setQuantity(next);
  };

  const handleConfirm = () => {
    if (!isAuthenticated) {
      openAuthPrompt('buy hens');
      return;
    }
    if (!hasApprovedDeposit) {
      onNavigate('deposit');
      return;
    }
    if (walletInsufficient) {
      return;
    }
    const res = buyHens(quantity, 'wallet', breed);
    if (res.ok && res.receipt) {
      setPurchaseReceipt(res.receipt);
    }
  };

  return (
    <div className="px-4 lg:px-0 flex flex-col gap-5 animate-fade-up">
      {/* Page Heading */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('buy-hen')}
            aria-label="Back to Select Hens"
            className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-surface-container-low text-primary border-2 border-white ring-1 ring-outline shadow-sm hover:bg-surface-container-high transition"
          >
            <ArrowLeft className="w-5 h-5" aria-hidden="true" />
          </button>
          <h1 className="font-display text-3xl font-bold text-on-surface lg:hidden">Buy Hens</h1>
          <span className="hidden lg:inline font-title text-base font-semibold text-on-surface-variant">
            Back to Plan Details
          </span>
        </div>
        <span className="text-xs font-bold text-primary">Step 2 of 2</span>
      </div>

      {/* Breed Switcher */}
      <div
        className="grid grid-cols-2 gap-2.5 p-1.5 rounded-2xl bg-white/85 border-2 border-white ring-1 ring-outline/80 shadow-sm max-w-md"
        role="tablist"
        aria-label="Select hen breed"
      >
        <button
          type="button"
          role="tab"
          aria-selected={!isDesi}
          onClick={() => onSelectBreed('farmi')}
          className={`py-2.5 px-3 rounded-xl font-title text-xs sm:text-sm font-extrabold transition ${
            !isDesi
              ? 'bg-gradient-to-b from-[#ff7ab2] to-[#c21869] text-white shadow-sm'
              : 'text-[#8a003a] hover:bg-[#fff3f8]'
          }`}
        >
          Farmi · {formatRupees(state.henUnitPrice)}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={isDesi}
          onClick={() => onSelectBreed('desi')}
          className={`py-2.5 px-3 rounded-xl font-title text-xs sm:text-sm font-extrabold transition ${
            isDesi
              ? 'bg-gradient-to-b from-[#fbbf24] to-[#d97706] text-white shadow-sm'
              : 'text-[#92400e] hover:bg-[#fff8ec]'
          }`}
        >
          Desi · {formatRupees(state.desiHenUnitPrice)}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* HEN QUANTITY CARD */}
        <section aria-label="Hen Quantity Selection" className="lg:col-span-6">
          <article
            className={`rounded-[28px] pinkcoop-card p-4 sm:p-5 flex flex-col gap-5 ${
              isDesi ? 'ring-1 ring-[#f59e0b]/50' : ''
            }`}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-title text-lg font-semibold text-on-surface">Hen Quantity</h2>
              <span
                className={`text-xs font-extrabold ${
                  isDesi ? 'text-[#b45309]' : 'text-primary'
                }`}
              >
                {breedLabel}
              </span>
            </div>

            <div className="flex items-center gap-3.5">
              <div
                className={`w-24 h-24 sm:w-28 sm:h-28 rounded-2xl bg-surface-container-lowest p-1.5 border-2 border-white shadow-md overflow-hidden shrink-0 ${
                  isDesi ? 'ring-1 ring-[#d97706]/50' : 'ring-1 ring-outline'
                }`}
              >
                <AssetImg
                  src={ASSETS.hen}
                  alt={`3D ${breedLabel}`}
                  zoom
                  className={`w-full h-full rounded-xl ${isDesi ? 'sepia-[0.28] saturate-125' : ''}`}
                />
              </div>

              <div
                className={`w-0.5 self-stretch rounded-full shrink-0 ${
                  isDesi ? 'bg-[#f59e0b]/60' : 'bg-outline'
                }`}
                aria-hidden="true"
              />

              <div className="flex-1 min-w-0 flex flex-col gap-2.5">
                <div>
                  <p
                    className={`font-title text-[15px] font-bold ${
                      isDesi ? 'text-[#7c2d12]' : 'text-on-surface'
                    }`}
                  >
                    {breedLabel}
                  </p>
                  <p className="text-xs font-bold text-on-surface-variant tabular-nums">
                    Price per hen: {formatRupees(unitPrice)}
                  </p>
                  <p
                    className={`text-[11px] font-bold tabular-nums ${
                      isDesi ? 'text-[#b45309]' : 'text-[#c21869]'
                    }`}
                  >
                    Egg price: {formatRupees(activeEggRate)} / Egg
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setCleanQty(quantity - 1)}
                    aria-label="Decrease hen quantity"
                    className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-surface-container-lowest text-primary border-2 border-outline shadow-sm hover:bg-surface-container-high active:translate-y-0.5 transition shrink-0"
                  >
                    <Minus className="w-4 h-4" aria-hidden="true" />
                  </button>

                  <label htmlFor="qty-input" className="sr-only">
                    Hen quantity
                  </label>
                  <input
                    id="qty-input"
                    type="number"
                    min={1}
                    max={999}
                    value={quantity}
                    onChange={(e) => setCleanQty(parseInt(e.target.value, 10))}
                    className="w-16 h-10 text-center rounded-xl bg-surface-container-lowest text-on-surface border-2 border-outline font-mono text-sm font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-primary"
                  />

                  <button
                    type="button"
                    onClick={() => setCleanQty(quantity + 1)}
                    aria-label="Increase hen quantity"
                    className="inline-flex items-center justify-center w-10 h-10 rounded-xl pinkcoop-btn-lime active:translate-y-0.5 transition shrink-0"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>

            {/* Quick Quantity Presets */}
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-bold text-on-surface-variant">Quick Select</span>
              <div className="grid grid-cols-4 gap-2" role="group" aria-label="Quick quantity presets">
                {QUICK_QUANTITIES.map((preset) => {
                  const active = quantity === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setCleanQty(preset)}
                      className={`py-2.5 rounded-xl font-title text-[15px] font-bold tabular-nums transition ${
                        active
                          ? 'pinkcoop-btn-lime'
                          : 'bg-surface-container-lowest text-on-surface border border-outline shadow-sm hover:bg-surface-container-high'
                      }`}
                    >
                      {preset}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Total to Pay */}
            <div className="rounded-2xl bg-surface-container-lowest p-3.5 border border-outline shadow-inner flex items-center justify-between gap-3">
              <div className="flex flex-col min-w-0">
                <span className="font-title text-[15px] font-semibold text-on-surface">
                  Total to Pay
                </span>
                <span className="text-xs font-bold text-on-surface-variant tabular-nums">
                  {quantity} × {breedLabel} · +{quantity} egg/day
                </span>
                <span className="text-[11px] font-bold text-[#163600] tabular-nums">
                  Est. 300d Value: {formatRupees(estimated300dValue)}
                </span>
              </div>
              <div
                className={`px-3.5 sm:px-4 py-2 rounded-xl text-white border-2 border-white shadow-md shrink-0 ${
                  isDesi ? 'bg-[#d97706]' : 'bg-primary'
                }`}
              >
                <span className="font-headline text-lg sm:text-xl font-bold tabular-nums">
                  {formatRupees(totalCost)}
                </span>
              </div>
            </div>
          </article>
        </section>

        {/* WALLET PAYMENT SECTION */}
        <section aria-label="Wallet Payment" className="lg:col-span-6">
          <article className="rounded-[28px] pinkcoop-card p-4 sm:p-5 flex flex-col gap-4">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-secondary-container text-on-secondary-container border border-secondary flex items-center justify-center shrink-0">
                <Wallet className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="font-title text-lg font-semibold text-on-surface">
                  Pay With EggBazaar Wallet
                </h2>
                <p className="text-[11px] font-bold text-on-surface-variant">
                  Hens are purchased directly from your wallet balance
                </p>
              </div>
            </div>

            {/* Wallet Summary Box */}
            <div
              className={`rounded-2xl p-4 border-2 flex flex-col gap-2.5 ${
                walletInsufficient
                  ? 'bg-[#fff2f2] border-error/45'
                  : 'bg-surface-container-lowest border-secondary shadow-sm'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-white border border-outline flex items-center justify-center text-primary shrink-0">
                    <Wallet className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <span className="block font-title text-sm font-bold text-on-surface">
                      EggBazaar Wallet
                    </span>
                    <span className="block text-xs font-bold text-on-surface-variant tabular-nums">
                      Available: {formatRupees(state.walletBalance)}
                    </span>
                  </div>
                </div>
                {walletInsufficient ? (
                  <AlertCircle className="w-5 h-5 text-error shrink-0" aria-hidden="true" />
                ) : (
                  <CheckCircle2
                    className="w-5 h-5 text-on-secondary-container shrink-0"
                    aria-hidden="true"
                  />
                )}
              </div>

              <div className="h-px bg-outline/50" aria-hidden="true" />

              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-on-surface-variant">Order Total ({breedLabel})</span>
                <span className="text-on-surface tabular-nums">{formatRupees(totalCost)}</span>
              </div>
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-on-surface-variant">
                  {walletInsufficient ? 'Amount Needed' : 'Remaining Balance'}
                </span>
                <span
                  className={`font-extrabold tabular-nums ${
                    walletInsufficient ? 'text-error' : 'text-[#163600]'
                  }`}
                >
                  {walletInsufficient
                    ? `Short by ${formatRupees(shortfall)}`
                    : formatRupees(balanceAfter)}
                </span>
              </div>
            </div>

            {!isAuthenticated ? (
              <div className="flex flex-col gap-2.5">
                <div className="rounded-2xl bg-primary/8 border border-primary/25 p-3 flex items-start gap-2.5">
                  <Lock className="w-4 h-4 text-primary shrink-0 mt-0.5" aria-hidden="true" />
                  <p className="text-xs font-bold text-on-surface leading-relaxed">
                    Please log in or sign up first to buy hens. After registering, deposit funds to
                    activate your {breedLabel.toLowerCase()}s.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setAuthStage('signup')}
                  className="w-full py-3.5 rounded-full pinkcoop-btn-lime font-title text-base font-extrabold"
                >
                  Sign Up to Buy
                </button>
                <button
                  type="button"
                  onClick={() => setAuthStage('login')}
                  className="w-full py-3 rounded-full pinkcoop-btn-berry font-title text-sm font-extrabold"
                >
                  Already Have an Account? Log In
                </button>
              </div>
            ) : !hasApprovedDeposit ? (
              <div className="flex flex-col gap-2.5">
                <div className="rounded-2xl bg-amber-50 border border-amber-300 p-3 flex items-start gap-2.5">
                  <ArrowDownToLine className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
                  <p className="text-xs font-bold text-amber-900 leading-relaxed">
                    {pendingDepositAmount > 0
                      ? `Deposit required first! Your pending deposit of ${formatRupees(pendingDepositAmount)} is waiting for admin approval.`
                      : 'Deposit required first! You must make at least one approved deposit before buying hens.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('deposit')}
                  className="w-full py-3.5 rounded-full bg-gradient-to-b from-[#e0207b] via-[#c21869] to-[#790033] border-[3px] border-white ring-1 ring-[#790033] shadow-md text-white font-title text-base font-extrabold flex items-center justify-center gap-2 hover:brightness-[1.04] active:translate-y-0.5 transition"
                >
                  <ArrowDownToLine className="w-5 h-5" aria-hidden="true" />
                  <span>Deposit Funds First</span>
                </button>
              </div>
            ) : walletInsufficient ? (
              <div className="flex flex-col gap-2.5">
                <div className="rounded-2xl bg-error/10 border border-error/25 p-3 flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 text-error shrink-0 mt-0.5" aria-hidden="true" />
                  <p className="text-xs font-bold text-error leading-relaxed">
                    Your wallet balance is not enough to buy {quantity}{' '}
                    {breedLabel.toLowerCase()}
                    {quantity === 1 ? '' : 's'}. Please deposit at least{' '}
                    {formatRupees(shortfall)} into your EggBazaar Wallet first.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onNavigate('deposit')}
                  className="w-full py-3.5 rounded-full bg-gradient-to-b from-[#e0207b] via-[#c21869] to-[#790033] border-[3px] border-white ring-1 ring-[#790033] shadow-md text-white font-title text-base font-extrabold flex items-center justify-center gap-2 hover:brightness-[1.04] active:translate-y-0.5 transition"
                >
                  <ArrowDownToLine className="w-5 h-5" aria-hidden="true" />
                  <span>Deposit Funds First</span>
                </button>

                <button
                  type="button"
                  disabled
                  className="w-full py-3 rounded-full bg-surface-container-high text-on-surface-variant opacity-60 cursor-not-allowed font-title text-sm font-bold"
                >
                  Confirm &amp; Pay {formatRupees(totalCost)}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleConfirm}
                className="w-full py-3.5 rounded-full bg-gradient-to-b from-[#d8ff4f] via-[#a8f000] to-[#7dd100] border-[3px] border-white ring-1 ring-[#64a600] shadow-md text-[#163600] font-display text-xl font-extrabold hover:brightness-[1.03] active:translate-y-0.5 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                Confirm &amp; Pay {formatRupees(totalCost)}
              </button>
            )}
          </article>
        </section>
      </div>

      {/* Purchase Confirmation Receipt Popup */}
      <BuyHenReceiptModal
        receipt={purchaseReceipt}
        onClose={() => setPurchaseReceipt(null)}
        onGoToFarm={() => {
          setPurchaseReceipt(null);
          onNavigate('my-farm');
        }}
      />
    </div>
  );
}
