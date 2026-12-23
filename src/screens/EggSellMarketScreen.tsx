import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Circle,
  Clock,
  Minus,
  Plus,
  Smartphone,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import { useFarm, type SellEggsReceipt } from '../context/FarmContext';
import { ASSETS, PAYOUT_PROVIDERS, formatRupees } from '../data/assets';
import type { HenBreed, PayoutProvider, ScreenId } from '../types/farm';
import { AssetImg } from '../components/AssetImg';
import {
  EggBadgeIcon,
  GreenBasketIcon,
  NestEggIcon,
  RsCoinsIcon,
} from '../components/FarmIcons';
import { SellEggsReceiptModal } from '../components/ReceiptModal';

interface EggSellMarketScreenProps {
  onNavigate: (screen: ScreenId) => void;
}

export function EggSellMarketScreen({ onNavigate }: EggSellMarketScreenProps) {
  const {
    state,
    totalEggsBalance,
    farmiEggsBalance,
    desiEggsBalance,
    sellEggs,
    addPayoutAccount,
    deletePayoutAccount,
  } = useFarm();
  const [eggBreed, setEggBreed] = useState<HenBreed>(() =>
    farmiEggsBalance > 0 ? 'farmi' : desiEggsBalance > 0 ? 'desi' : 'farmi'
  );
  const isDesi = eggBreed === 'desi';
  const activeEggBalance = isDesi ? desiEggsBalance : farmiEggsBalance;
  const activeEggRate = isDesi ? state.desiEggRate : state.eggRate;
  const activeBreedLabel = isDesi ? 'Desi Eggs' : 'Farmi Eggs';

  const [eggQty, setEggQty] = useState(() =>
    activeEggBalance > 0 ? Math.min(25, activeEggBalance) : 0
  );

  // Default to the user's saved withdraw/payout account if one exists, otherwise EggBazaar Wallet
  const [selectedPayoutId, setSelectedPayoutId] = useState<string>(
    () => state.payoutAccounts[0]?.id ?? 'wallet'
  );
  const [showAddForm, setShowAddForm] = useState(false);
  const [newProvider, setNewProvider] = useState<PayoutProvider>('easypaisa');
  const [newBankName, setNewBankName] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newNumber, setNewNumber] = useState('');
  const [formError, setFormError] = useState('');

  // Receipt popup state shown after selling eggs
  const [saleReceipt, setSaleReceipt] = useState<SellEggsReceipt | null>(null);

  useEffect(() => {
    if (
      selectedPayoutId !== 'wallet' &&
      !state.payoutAccounts.some((a) => a.id === selectedPayoutId)
    ) {
      setSelectedPayoutId(state.payoutAccounts[0]?.id ?? 'wallet');
    }
  }, [selectedPayoutId, state.payoutAccounts]);

  useEffect(() => {
    if (activeEggBalance > 0 && eggQty > activeEggBalance) {
      setEggQty(activeEggBalance);
    } else if (activeEggBalance > 0 && eggQty < 1) {
      setEggQty(Math.min(25, activeEggBalance));
    } else if (activeEggBalance <= 0 && eggQty !== 0) {
      setEggQty(0);
    }
  }, [activeEggBalance, eggQty]);

  const selectedAccount =
    selectedPayoutId !== 'wallet'
      ? state.payoutAccounts.find((a) => a.id === selectedPayoutId)
      : undefined;

  const destinationSummary = selectedAccount
    ? `${selectedAccount.providerLabel} · ${selectedAccount.accountNumber}`
    : 'EggBazaar Wallet';

  const providerMeta = PAYOUT_PROVIDERS.find((p) => p.id === newProvider) ?? PAYOUT_PROVIDERS[0];

  const effectiveQty =
    activeEggBalance > 0 ? Math.min(Math.max(1, eggQty), activeEggBalance) : 0;
  const payout = effectiveQty * activeEggRate;

  const setCleanEggs = (val: number) => {
    if (activeEggBalance <= 0) return;
    setEggQty(Math.max(1, Math.min(activeEggBalance, Math.floor(val) || 1)));
  };

  const handleSell = () => {
    if (effectiveQty <= 0) return;
    const res = sellEggs(effectiveQty, selectedPayoutId, eggBreed);
    if (res.ok) {
      if (res.receipt) {
        setSaleReceipt(res.receipt);
      }
      const remaining = activeEggBalance - effectiveQty;
      setEggQty(remaining > 0 ? Math.min(25, remaining) : 0);
    }
  };

  const handleAddAccount = (e: FormEvent) => {
    e.preventDefault();
    setFormError('');
    const res = addPayoutAccount({
      provider: newProvider,
      accountTitle: newTitle,
      accountNumber: newNumber,
      bankName: newProvider === 'bank' ? newBankName : undefined,
    });
    if (!res.ok) {
      setFormError(res.message);
      return;
    }
    if (res.account) {
      setSelectedPayoutId(res.account.id);
    }
    setNewTitle('');
    setNewNumber('');
    setNewBankName('');
    setShowAddForm(false);
  };

  const featureTiles = [
    {
      label: isDesi ? 'Desi Egg Bal.' : 'Farmi Egg Bal.',
      value: `${activeEggBalance} ${activeEggBalance === 1 ? 'Egg' : 'Eggs'}`,
      icon: <NestEggIcon className="w-10 h-10 sm:w-11 sm:h-11" />,
    },
    {
      label: isDesi ? 'Desi Rate' : 'Farmi Rate',
      value: formatRupees(activeEggRate),
      icon: <RsCoinsIcon className="w-10 h-10 sm:w-11 sm:h-11" />,
    },
    {
      label: 'Total Eggs Sold',
      value: `${state.eggsSold} Sold`,
      icon: <EggBadgeIcon className="w-10 h-10 sm:w-11 sm:h-11" />,
    },
    {
      label: 'Wallet Balance',
      value: formatRupees(state.walletBalance),
      icon: (
        <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-gradient-to-b from-[#e0207b] to-[#8a003a] border-2 border-white shadow-sm flex items-center justify-center text-white">
          <Wallet className="w-5 h-5 sm:w-6 sm:h-6" aria-hidden="true" />
        </div>
      ),
    },
  ];

  return (
    <div className="px-4 lg:px-0 flex flex-col gap-5 animate-fade-up">
      {/* Page Heading (mobile) */}
      <div className="flex items-center justify-between lg:hidden">
        <h1 className="font-display text-3xl font-bold text-on-surface">Sell Eggs</h1>
        <span className="text-xs font-bold text-primary">
          {formatRupees(activeEggRate)} / Egg
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* MAIN SIMPLE SELL EGGS CARD (mirrors BuyHenScreen — no plan section) */}
        <article className="lg:col-span-8 rounded-[34px] bg-gradient-to-b from-white via-[#fff3f8] to-[#ffdde9] border-4 border-white ring-1 ring-outline shadow-[0_14px_32px_-12px_rgba(121,0,51,0.28)] p-4 sm:p-6 flex flex-col gap-4 sm:gap-5">
          {/* Top Horizontal Hero Lockup */}
          <div className="flex items-center gap-3.5 sm:gap-5 px-1 pt-1">
            <div className="relative w-24 h-24 sm:w-28 sm:h-28 shrink-0 flex items-center justify-center">
              <div
                aria-hidden="true"
                className="absolute inset-1 rounded-full bg-gradient-to-tr from-[#ffb8d2]/55 via-white to-[#ffe0f0]/60 blur-md"
              />
              <div className="relative w-full h-full rounded-[26px] overflow-hidden border-[3px] border-white ring-1 ring-outline/80 shadow-lg bg-surface-container-lowest">
                <AssetImg
                  src={ASSETS.eggBasket}
                  alt="3D Fresh Egg Basket"
                  className="w-full h-full"
                />
              </div>
            </div>

            <span
              aria-hidden="true"
              className="w-1 h-16 sm:h-20 rounded-full bg-gradient-to-b from-[#ff7ab2] via-[#fc4c95] to-[#ff7ab2] shrink-0"
            />

            <div className="flex flex-col justify-center min-w-0">
              <h2 className="font-display text-3xl sm:text-5xl font-extrabold text-[#8a003a] tracking-wide leading-none uppercase">
                SELL EGGS
              </h2>
              <p className="font-title text-sm sm:text-lg font-extrabold text-[#8a003a] tracking-[0.06em] uppercase mt-1.5">
                EGGBAZAAR
              </p>
            </div>
          </div>

          {/* Simple Breed Toggle: Farmi vs Desi Eggs */}
          <div
            className="grid grid-cols-2 gap-2.5 p-1.5 rounded-2xl bg-white/90 border-2 border-white ring-1 ring-outline/75 shadow-sm"
            role="tablist"
            aria-label="Choose egg type to sell"
          >
            <button
              type="button"
              role="tab"
              aria-selected={!isDesi}
              onClick={() => setEggBreed('farmi')}
              className={`py-2.5 px-3 rounded-xl flex flex-col items-center justify-center transition ${
                !isDesi
                  ? 'bg-gradient-to-b from-[#ff7ab2] to-[#c21869] text-white shadow-sm'
                  : 'text-[#8a003a] hover:bg-[#fff3f8]'
              }`}
            >
              <span className="font-title text-xs sm:text-sm font-extrabold leading-tight">
                Farmi Eggs ({farmiEggsBalance})
              </span>
              <span
                className={`text-[10px] sm:text-[11px] font-bold tabular-nums mt-0.5 ${
                  !isDesi ? 'text-white/90' : 'text-[#c21869]'
                }`}
              >
                {formatRupees(state.eggRate)} / Egg
              </span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={isDesi}
              onClick={() => setEggBreed('desi')}
              className={`py-2.5 px-3 rounded-xl flex flex-col items-center justify-center transition ${
                isDesi
                  ? 'bg-gradient-to-b from-[#fbbf24] to-[#d97706] text-white shadow-sm'
                  : 'text-[#7c2d12] hover:bg-[#fff8ec]'
              }`}
            >
              <span className="font-title text-xs sm:text-sm font-extrabold leading-tight">
                Desi Eggs ({desiEggsBalance})
              </span>
              <span
                className={`text-[10px] sm:text-[11px] font-bold tabular-nums mt-0.5 ${
                  isDesi ? 'text-white/95' : 'text-[#b45309]'
                }`}
              >
                {formatRupees(state.desiEggRate)} / Egg
              </span>
            </button>
          </div>

          {/* 2x2 Glossy White Feature Tiles */}
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            {featureTiles.map((tile) => (
              <div
                key={tile.label}
                className="rounded-[22px] sm:rounded-[26px] bg-gradient-to-b from-white via-[#fff8fb] to-[#ffeaf2] border-[3px] border-white ring-1 ring-outline/75 shadow-[0_8px_18px_-8px_rgba(121,0,51,0.2),inset_0_2px_0_rgba(255,255,255,0.95)] px-2.5 sm:px-4 py-3 flex items-center gap-2 sm:gap-3"
              >
                <div className="shrink-0 flex items-center justify-center">{tile.icon}</div>

                <span
                  aria-hidden="true"
                  className="w-[3px] h-10 sm:h-11 rounded-full bg-[#ff79b0]/70 shrink-0"
                />

                <div className="min-w-0 flex flex-col">
                  <span className="text-[11px] sm:text-xs font-bold text-[#8a003a]/90 leading-tight truncate">
                    {tile.label}
                  </span>
                  <span className="font-display text-base sm:text-2xl font-extrabold text-[#790033] tabular-nums leading-tight mt-0.5 truncate">
                    {tile.value}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Simple Egg Quantity Control */}
          <div className="rounded-[24px] bg-white/95 border-[3px] border-white ring-1 ring-outline/75 shadow-sm p-3.5 sm:p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-title text-base font-bold text-[#790033]">
                How many {activeBreedLabel.toLowerCase()} to sell?
              </span>
              <span className="text-xs font-extrabold text-[#c21869] tabular-nums">
                {formatRupees(payout)}
              </span>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setCleanEggs(effectiveQty - 1)}
                aria-label="Decrease egg quantity"
                disabled={activeEggBalance <= 0}
                className="inline-flex items-center justify-center w-11 h-11 rounded-2xl bg-[#fff3f8] text-[#790033] border-2 border-outline shadow-sm hover:bg-surface-container-high active:translate-y-0.5 transition disabled:opacity-45 shrink-0"
              >
                <Minus className="w-4 h-4" aria-hidden="true" />
              </button>
              <label htmlFor="egg-qty-input" className="sr-only">
                Eggs to sell
              </label>
              <input
                id="egg-qty-input"
                type="number"
                min={activeEggBalance > 0 ? 1 : 0}
                max={activeEggBalance}
                value={effectiveQty}
                disabled={activeEggBalance <= 0}
                onChange={(e) => setCleanEggs(parseInt(e.target.value, 10))}
                className="flex-1 h-11 text-center rounded-2xl bg-white text-[#790033] border-2 border-outline font-display text-xl font-extrabold tabular-nums focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-55"
              />
              <button
                type="button"
                onClick={() => setCleanEggs(effectiveQty + 1)}
                aria-label="Increase egg quantity"
                disabled={activeEggBalance <= 0}
                className="inline-flex items-center justify-center w-11 h-11 rounded-2xl pinkcoop-btn-lime active:translate-y-0.5 transition disabled:opacity-45 shrink-0"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="grid grid-cols-4 gap-2">
              {[10, 25, 50].map((preset) => {
                const active = effectiveQty === preset && activeEggBalance >= preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    disabled={activeEggBalance < preset}
                    onClick={() => setCleanEggs(preset)}
                    className={`py-2 rounded-xl font-title text-sm font-bold tabular-nums transition disabled:opacity-40 ${
                      active
                        ? 'pinkcoop-btn-lime'
                        : 'bg-[#fff5f9] text-[#790033] border border-outline hover:bg-surface-container-high'
                    }`}
                  >
                    {preset}
                  </button>
                );
              })}
              <button
                type="button"
                disabled={activeEggBalance <= 0}
                onClick={() => setCleanEggs(activeEggBalance)}
                className={`py-2 rounded-xl font-title text-sm font-bold transition disabled:opacity-40 ${
                  activeEggBalance > 0 && effectiveQty === activeEggBalance
                    ? 'pinkcoop-btn-lime'
                    : 'bg-[#fff5f9] text-[#790033] border border-outline hover:bg-surface-container-high'
                }`}
              >
                Max
              </button>
            </div>
          </div>

          {/* Receive Money In (Saved Withdraw / Payout Accounts + Add Account) */}
          <div className="rounded-[24px] bg-white/95 border-[3px] border-white ring-1 ring-outline/75 shadow-sm p-3.5 sm:p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <span className="block font-title text-base font-bold text-[#790033]">
                  Receive Money In
                </span>
                <span className="block text-[11px] font-bold text-on-surface-variant truncate">
                  {selectedAccount
                    ? `Admin approval · Sent to ${destinationSummary}`
                    : 'Instant credit to EggBazaar Wallet'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setFormError('');
                  setShowAddForm((open) => !open);
                }}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-full pinkcoop-btn-lime text-xs font-extrabold whitespace-nowrap shrink-0"
              >
                {showAddForm ? (
                  <>
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                    Close
                  </>
                ) : (
                  <>
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    Add Account
                  </>
                )}
              </button>
            </div>

            {showAddForm && (
              <form
                onSubmit={handleAddAccount}
                className="rounded-2xl bg-[#fff5f9] p-3.5 border-2 border-primary/30 flex flex-col gap-2.5 animate-fade-up"
                noValidate
              >
                <p className="font-title text-sm font-bold text-[#790033]">
                  Add Payout Account
                </p>

                {formError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 p-2.5 rounded-xl bg-error/10 text-error text-xs font-bold"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{formError}</span>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2">
                  {PAYOUT_PROVIDERS.map((provider) => {
                    const active = newProvider === provider.id;
                    return (
                      <button
                        key={provider.id}
                        type="button"
                        onClick={() => setNewProvider(provider.id)}
                        className={`py-2 px-2.5 rounded-xl text-xs font-bold border transition whitespace-nowrap ${
                          active
                            ? 'bg-secondary text-on-secondary border-2 border-white shadow-sm ring-1 ring-[#7ab800]'
                            : 'bg-white text-on-surface border-outline hover:bg-surface-container-high'
                        }`}
                      >
                        {provider.label}
                      </button>
                    );
                  })}
                </div>

                {newProvider === 'bank' && (
                  <input
                    id="payout-bank-name"
                    type="text"
                    placeholder="Bank Name (e.g. Meezan Bank, HBL)"
                    value={newBankName}
                    onChange={(e) => setNewBankName(e.target.value)}
                    className="w-full h-10 px-3.5 rounded-xl bg-white text-on-surface placeholder:text-on-surface-variant/45 border-2 border-outline text-xs font-bold focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                )}

                <input
                  id="payout-title"
                  type="text"
                  placeholder="Account Holder Name"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full h-10 px-3.5 rounded-xl bg-white text-on-surface placeholder:text-on-surface-variant/45 border-2 border-outline text-xs font-bold focus:outline-none focus:ring-2 focus:ring-primary"
                />

                <input
                  id="payout-number"
                  type="text"
                  placeholder={`${providerMeta.placeholder} (${providerMeta.hint})`}
                  value={newNumber}
                  onChange={(e) => setNewNumber(e.target.value)}
                  className="w-full h-10 px-3.5 rounded-xl bg-white text-on-surface placeholder:text-on-surface-variant/45 border-2 border-outline font-mono text-xs font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-primary"
                />

                <button
                  type="submit"
                  className="w-full py-2.5 rounded-full pinkcoop-btn-berry font-title text-sm font-bold"
                >
                  Save &amp; Select Account
                </button>
              </form>
            )}

            <div
              className="flex flex-col gap-2"
              role="radiogroup"
              aria-label="Choose payout account for egg sale"
            >
              {/* Saved Withdraw / External Accounts FIRST for quick selection */}
              {state.payoutAccounts.map((acct) => {
                const active = selectedPayoutId === acct.id;
                const isBank = acct.provider === 'bank';
                return (
                  <div
                    key={acct.id}
                    className={`w-full p-3 rounded-2xl flex items-center justify-between gap-2 transition ${
                      active
                        ? 'bg-secondary-container text-on-secondary-container border-2 border-secondary shadow-sm'
                        : 'bg-[#fff8fb] text-on-surface border border-outline/75 hover:bg-surface-container-high'
                    }`}
                  >
                    <button
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setSelectedPayoutId(acct.id)}
                      className="flex-1 min-w-0 flex items-center gap-2.5 text-left"
                    >
                      <div className="w-9 h-9 rounded-xl bg-white border border-outline/70 flex items-center justify-center text-primary shrink-0">
                        {isBank ? (
                          <Building2 className="w-4 h-4" aria-hidden="true" />
                        ) : (
                          <Smartphone className="w-4 h-4" aria-hidden="true" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <span className="block font-title text-sm font-bold truncate">
                          {acct.providerLabel} · {acct.accountTitle}
                        </span>
                        <span className="block font-mono text-[11px] font-bold opacity-80 tabular-nums truncate">
                          {acct.accountNumber}
                        </span>
                      </div>
                    </button>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => deletePayoutAccount(acct.id)}
                        aria-label={`Remove ${acct.providerLabel} account`}
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-error/80 hover:bg-error/10 transition"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                      {active ? (
                        <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
                      ) : (
                        <Circle className="w-5 h-5 text-outline" aria-hidden="true" />
                      )}
                    </div>
                  </div>
                );
              })}

              {/* EggBazaar Wallet Option */}
              <button
                type="button"
                role="radio"
                aria-checked={selectedPayoutId === 'wallet'}
                onClick={() => setSelectedPayoutId('wallet')}
                className={`w-full p-3 rounded-2xl flex items-center justify-between gap-2.5 text-left transition ${
                  selectedPayoutId === 'wallet'
                    ? 'bg-secondary-container text-on-secondary-container border-2 border-secondary shadow-sm'
                    : 'bg-[#fff8fb] text-on-surface border border-outline/75 hover:bg-surface-container-high'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-white border border-outline/70 flex items-center justify-center text-primary shrink-0">
                    <Wallet className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <span className="block font-title text-sm font-bold truncate">
                      EggBazaar Wallet
                    </span>
                    <span className="block text-[11px] font-bold opacity-80 tabular-nums truncate">
                      Instant credit · Balance: {formatRupees(state.walletBalance)}
                    </span>
                  </div>
                </div>
                {selectedPayoutId === 'wallet' ? (
                  <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                ) : (
                  <Circle className="w-5 h-5 text-outline shrink-0" aria-hidden="true" />
                )}
              </button>
            </div>

            {selectedAccount && (
              <div className="flex items-start gap-2 rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-[11px] font-bold text-amber-900">
                <Clock className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-700" aria-hidden="true" />
                <span>
                  Your payout will be sent to {selectedAccount.providerLabel} (
                  {selectedAccount.accountNumber}) within a few minutes after admin approval.
                </span>
              </div>
            )}
          </div>

          {/* Full-Width Glossy Lime Sell Eggs Capsule Button */}
          <button
            type="button"
            disabled={effectiveQty <= 0}
            onClick={handleSell}
            className="w-full py-3 sm:py-3.5 px-6 rounded-full bg-gradient-to-b from-[#d8ff4f] via-[#a8f000] to-[#7dd100] border-[3px] border-white ring-1 ring-[#64a600] shadow-[0_10px_22px_-8px_rgba(35,54,0,0.45),inset_0_3px_0_rgba(255,255,255,0.72),inset_0_-3px_0_rgba(68,117,0,0.3)] flex items-center justify-center gap-3.5 sm:gap-4 transition hover:brightness-[1.03] active:translate-y-0.5 active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <GreenBasketIcon className="w-8 h-8 sm:w-9 sm:h-9 shrink-0" />
            <span aria-hidden="true" className="w-[3px] h-8 rounded-full bg-white/65 shrink-0" />
            <span className="font-display text-xl sm:text-3xl font-extrabold text-[#163600] tracking-wide tabular-nums">
              {effectiveQty > 0 ? `Sell Eggs · ${formatRupees(payout)}` : 'No Eggs Ready'}
            </span>
          </button>

          {activeEggBalance <= 0 && (
            <button
              type="button"
              onClick={() => onNavigate('buy-hen')}
              className="w-full py-2.5 rounded-full bg-white text-primary border border-outline shadow-sm font-title text-sm font-bold hover:bg-surface-container-low transition"
            >
              Need More {activeBreedLabel}? Buy a {isDesi ? 'Desi' : 'Farmi'} Hen
            </button>
          )}
        </article>

        {/* Desktop Quick Summary Sidebar */}
        <aside className="hidden lg:flex lg:col-span-4 flex-col gap-4">
          <div className="rounded-[28px] pinkcoop-card p-5 flex flex-col gap-3">
            <h3 className="font-headline text-xl text-on-surface">Sale Summary</h3>
            <div className="flex flex-col gap-2.5 text-sm">
              <div className="flex items-center justify-between py-2 border-b border-outline-variant">
                <span className="font-semibold text-on-surface-variant">Egg Type</span>
                <span
                  className={`font-extrabold ${isDesi ? 'text-[#b45309]' : 'text-[#c21869]'}`}
                >
                  {activeBreedLabel}
                </span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-outline-variant">
                <span className="font-semibold text-on-surface-variant">Eggs to Sell</span>
                <span className="font-bold text-on-surface tabular-nums">
                  {effectiveQty} {effectiveQty === 1 ? 'Egg' : 'Eggs'}
                </span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-outline-variant">
                <span className="font-semibold text-on-surface-variant">Market Rate</span>
                <span className="font-bold text-on-surface tabular-nums">
                  {formatRupees(activeEggRate)} / Egg
                </span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-outline-variant gap-2">
                <span className="font-semibold text-on-surface-variant shrink-0">Payout To</span>
                <span className="font-bold text-primary truncate text-right">
                  {destinationSummary}
                </span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-outline-variant">
                <span className="font-semibold text-on-surface-variant">Remaining Eggs</span>
                <span className="font-bold text-on-surface tabular-nums">
                  {Math.max(0, totalEggsBalance - effectiveQty)} Eggs
                </span>
              </div>
              <div className="flex items-center justify-between pt-1">
                <span className="font-semibold text-on-surface-variant">You Will Receive</span>
                <span className="font-display text-xl font-extrabold text-[#790033] tabular-nums">
                  {formatRupees(payout)}
                </span>
              </div>
            </div>
            <p className="text-xs font-semibold text-on-surface-variant leading-relaxed">
              {selectedAccount
                ? `Queued straight to Admin Withdrawals. Paid to ${selectedAccount.accountTitle} (${selectedAccount.providerLabel}) within a few minutes of approval.`
                : 'Wallet sales credit instantly so you can withdraw or buy more hens anytime.'}
            </p>
          </div>
        </aside>
      </div>

      {/* Sale Confirmation Receipt Popup */}
      <SellEggsReceiptModal
        receipt={saleReceipt}
        onClose={() => setSaleReceipt(null)}
        onViewTransactions={() => {
          setSaleReceipt(null);
          onNavigate('transactions');
        }}
      />
    </div>
  );
}
