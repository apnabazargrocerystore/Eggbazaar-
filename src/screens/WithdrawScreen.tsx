import { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowUpFromLine,
  Building2,
  CheckCircle2,
  Clock,
  CreditCard,
  PauseCircle,
  ShieldCheck,
  Smartphone,
  Wallet,
  XCircle,
} from 'lucide-react';
import { useFarm } from '../context/FarmContext';
import { PAYOUT_PROVIDERS, formatRupees } from '../data/assets';
import type { PayoutAccount, PayoutProvider, ScreenId } from '../types/farm';

interface WithdrawScreenProps {
  onNavigate: (screen: ScreenId) => void;
}

const WITHDRAW_PRESETS = [250, 500, 1000];

export function WithdrawScreen({ onNavigate }: WithdrawScreenProps) {
  const {
    state,
    submitWithdrawalRequest,
    approveWithdrawalRequest,
    rejectWithdrawalRequest,
  } = useFarm();

  const initialAcct = state.payoutAccounts[0];
  const [provider, setProvider] = useState<PayoutProvider>(initialAcct?.provider ?? 'easypaisa');
  const [accountTitle, setAccountTitle] = useState<string>(initialAcct?.accountTitle ?? '');
  const [accountNumber, setAccountNumber] = useState<string>(initialAcct?.accountNumber ?? '');
  const [bankName, setBankName] = useState<string>(initialAcct?.bankName ?? '');
  const [selectedSavedId, setSelectedSavedId] = useState<string | null>(initialAcct?.id ?? null);
  const [saveAccount, setSaveAccount] = useState<boolean>(true);
  const [amountInput, setAmountInput] = useState<string>('500');
  const [formError, setFormError] = useState<string | null>(null);

  const activeProviderMeta =
    PAYOUT_PROVIDERS.find((p) => p.id === provider) ?? PAYOUT_PROVIDERS[0];
  const withdrawalsPaused = state.adminSettings.withdrawalsEnabled === false;
  const minWithdraw = state.adminSettings.minWithdraw ?? 100;
  const maxWithdraw = state.adminSettings.maxWithdraw ?? 500000;
  const feePct = state.adminSettings.withdrawFeePercent ?? 0;
  const parsedAmount = Math.max(0, Math.floor(Number(amountInput) || 0));
  const calculatedFee = Math.round((parsedAmount * feePct) / 100);
  const netYouReceive = Math.max(0, parsedAmount - calculatedFee);
  const pendingCount = state.withdrawalRequests.filter((r) => r.status === 'Pending').length;

  const applySavedAccount = (acct: PayoutAccount) => {
    setSelectedSavedId(acct.id);
    setProvider(acct.provider);
    setAccountTitle(acct.accountTitle);
    setAccountNumber(acct.accountNumber);
    setBankName(acct.bankName ?? '');
    setFormError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const result = submitWithdrawalRequest({
      amount: parsedAmount,
      provider,
      accountTitle,
      accountNumber,
      bankName: provider === 'bank' ? bankName : undefined,
      saveAccount,
    });
    if (!result.ok) {
      setFormError(result.message);
      return;
    }
    setAmountInput('0');
  };

  const getProviderIcon = (id: PayoutProvider) => {
    if (id === 'bank') return Building2;
    if (id === 'sadapay') return CreditCard;
    return Smartphone;
  };

  const displayDestination =
    provider === 'bank' && bankName.trim() ? bankName.trim() : activeProviderMeta.label;

  return (
    <div className="px-4 lg:px-0 flex flex-col gap-4 lg:gap-5 animate-fade-up">
      {/* Header Row */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            aria-label="Back to Home"
            className="w-10 h-10 rounded-2xl pinkcoop-card-soft flex items-center justify-center text-primary hover:bg-surface-container-high active:translate-y-0.5 transition shrink-0"
          >
            <ArrowLeft className="w-5 h-5" aria-hidden="true" />
          </button>
          <div className="min-w-0">
            <h1 className="font-display text-2xl lg:hidden text-on-surface leading-tight truncate">
              Withdraw Earnings
            </h1>
            <p className="text-xs font-bold text-on-surface-variant">
              Request a payout to EasyPaisa, JazzCash, SadaPay, or your bank
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('deposit')}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full pinkcoop-btn-lime text-xs font-extrabold whitespace-nowrap shrink-0 shadow-sm"
        >
          <span>Add Funds</span>
        </button>
      </div>

      {/* Wallet Hero Summary */}
      <section aria-label="Available Balance and Payout Totals">
        <div className="rounded-[28px] pinkcoop-card p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-14 h-14 rounded-2xl bg-primary border-2 border-white ring-1 ring-outline shadow-md flex items-center justify-center text-on-primary shrink-0">
              <Wallet className="w-7 h-7" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-on-surface-variant uppercase tracking-wide">
                Available Balance
              </p>
              <p className="font-display text-3xl text-on-surface tabular-nums leading-tight">
                {formatRupees(state.walletBalance)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="px-3.5 py-2.5 rounded-2xl bg-surface-container-lowest border border-outline">
              <p className="text-[11px] font-bold text-on-surface-variant">Total Withdrawn</p>
              <p className="font-headline text-lg text-on-surface tabular-nums leading-tight">
                {formatRupees(state.totalWithdrawn)}
              </p>
            </div>
            <div className="px-3.5 py-2.5 rounded-2xl bg-surface-container-lowest border border-outline">
              <p className="text-[11px] font-bold text-on-surface-variant">Pending</p>
              <p className="font-headline text-lg text-primary tabular-nums leading-tight">
                {pendingCount}
              </p>
            </div>
          </div>
        </div>
      </section>

      {withdrawalsPaused && (
        <div
          role="alert"
          className="rounded-2xl bg-amber-100 border-2 border-amber-300 text-amber-900 p-4 flex items-center gap-3 text-sm font-bold"
        >
          <PauseCircle className="w-5 h-5 shrink-0 text-amber-700" aria-hidden="true" />
          <span>Withdrawals are temporarily paused by admin. Please check back soon.</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5 items-start">
        {/* LEFT COLUMN: 2-Step Withdrawal Form */}
        <form onSubmit={handleSubmit} className="lg:col-span-7 flex flex-col gap-4" noValidate>
          {/* STEP 1: Select Payout Account */}
          <section className="rounded-[28px] pinkcoop-card p-4 sm:p-5 flex flex-col gap-4">
            <div className="flex items-center gap-2.5">
              <span className="w-7 h-7 rounded-full bg-primary text-on-primary text-xs font-extrabold flex items-center justify-center border-2 border-white shadow-sm shrink-0">
                1
              </span>
              <h2 className="font-title text-lg font-bold text-on-surface">
                Choose Payout Account
              </h2>
            </div>

            {/* Saved Accounts Quick Select */}
            {state.payoutAccounts.length > 0 && (
              <div className="flex flex-col gap-2">
                <span className="text-xs font-bold text-on-surface-variant">
                  Saved Accounts (tap to autofill)
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {state.payoutAccounts.map((acct) => {
                    const active = selectedSavedId === acct.id;
                    const Icon = getProviderIcon(acct.provider);
                    return (
                      <button
                        key={acct.id}
                        type="button"
                        onClick={() => applySavedAccount(acct)}
                        className={`p-3 rounded-2xl flex items-center gap-2.5 text-left transition ${
                          active
                            ? 'pinkcoop-btn-lime'
                            : 'bg-surface-container-lowest border border-outline text-on-surface hover:bg-surface-container-high'
                        }`}
                      >
                        <span
                          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                            active
                              ? 'bg-white text-on-secondary shadow-sm'
                              : 'bg-surface-container-low text-primary border border-outline'
                          }`}
                        >
                          <Icon className="w-4 h-4" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-extrabold truncate">{acct.providerLabel}</p>
                          <p
                            className={`text-[11px] font-bold truncate ${
                              active ? 'text-on-secondary/80' : 'text-on-surface-variant'
                            }`}
                          >
                            {acct.accountTitle} · {acct.accountNumber}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Provider Grid */}
            <div className="flex flex-col gap-2">
              <span className="text-xs font-bold text-on-surface-variant">Payment Method</span>
              <div className="grid grid-cols-2 gap-2">
                {PAYOUT_PROVIDERS.map((p) => {
                  const active = provider === p.id;
                  const Icon = getProviderIcon(p.id);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setProvider(p.id);
                        setSelectedSavedId(null);
                        setFormError(null);
                      }}
                      className={`p-3 rounded-2xl flex items-center gap-2.5 text-left transition active:scale-[0.98] ${
                        active
                          ? 'pinkcoop-btn-berry'
                          : 'bg-surface-container-lowest border-2 border-outline text-on-surface hover:bg-surface-container-high'
                      }`}
                    >
                      <span
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                          active
                            ? 'bg-white text-primary shadow-sm'
                            : 'bg-surface-container-low text-primary border border-outline'
                        }`}
                      >
                        <Icon className="w-4 h-4" aria-hidden="true" />
                      </span>
                      <span className="text-xs font-extrabold leading-tight truncate">
                        {p.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Account Form Inputs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {provider === 'bank' && (
                <div className="sm:col-span-2 flex flex-col gap-1.5">
                  <label htmlFor="wd-bank" className="text-xs font-bold text-on-surface-variant">
                    Bank Name *
                  </label>
                  <input
                    id="wd-bank"
                    type="text"
                    value={bankName}
                    onChange={(e) => {
                      setBankName(e.target.value);
                      setSelectedSavedId(null);
                      setFormError(null);
                    }}
                    placeholder="e.g. Meezan Bank, HBL, UBL"
                    className="w-full px-3.5 py-2.5 rounded-2xl bg-surface-container-lowest border-2 border-outline text-sm font-bold text-on-surface focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition"
                  />
                </div>
              )}

              <div className="flex flex-col gap-1.5">
                <label htmlFor="wd-title" className="text-xs font-bold text-on-surface-variant">
                  Account Holder Name *
                </label>
                <input
                  id="wd-title"
                  type="text"
                  value={accountTitle}
                  onChange={(e) => {
                    setAccountTitle(e.target.value);
                    setSelectedSavedId(null);
                    setFormError(null);
                  }}
                  placeholder="Full name on account"
                  className="w-full px-3.5 py-2.5 rounded-2xl bg-surface-container-lowest border-2 border-outline text-sm font-bold text-on-surface focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="wd-number" className="text-xs font-bold text-on-surface-variant">
                  {activeProviderMeta.hint} *
                </label>
                <input
                  id="wd-number"
                  type="text"
                  value={accountNumber}
                  onChange={(e) => {
                    setAccountNumber(e.target.value);
                    setSelectedSavedId(null);
                    setFormError(null);
                  }}
                  placeholder={activeProviderMeta.placeholder}
                  className="w-full px-3.5 py-2.5 rounded-2xl bg-surface-container-lowest border-2 border-outline font-mono text-sm font-bold text-on-surface focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition"
                />
              </div>
            </div>

            <label className="inline-flex items-center gap-2.5 text-xs font-bold text-on-surface cursor-pointer select-none">
              <input
                type="checkbox"
                checked={saveAccount}
                onChange={(e) => setSaveAccount(e.target.checked)}
                className="w-4 h-4 rounded accent-primary"
              />
              <span>Save account for future withdrawals &amp; egg sales</span>
            </label>
          </section>

          {/* STEP 2: Amount & Confirm */}
          <section className="rounded-[28px] pinkcoop-card p-4 sm:p-5 flex flex-col gap-4">
            <div className="flex items-center gap-2.5">
              <span className="w-7 h-7 rounded-full bg-primary text-on-primary text-xs font-extrabold flex items-center justify-center border-2 border-white shadow-sm shrink-0">
                2
              </span>
              <h2 className="font-title text-lg font-bold text-on-surface">
                Enter Withdrawal Amount
              </h2>
            </div>

            <div className="flex flex-col gap-2">
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-headline text-base text-primary">
                  Rs.
                </span>
                <input
                  id="wd-amount"
                  type="number"
                  min={100}
                  max={state.walletBalance}
                  step={50}
                  value={amountInput}
                  onChange={(e) => {
                    setAmountInput(e.target.value);
                    setFormError(null);
                  }}
                  placeholder="500"
                  className="w-full pl-12 pr-4 py-3 rounded-2xl bg-surface-container-lowest border-2 border-outline font-headline text-xl text-on-surface tabular-nums focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition"
                />
              </div>

              <div className="flex flex-wrap gap-2">
                {WITHDRAW_PRESETS.map((preset) => {
                  const isActive = parsedAmount === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => {
                        setAmountInput(String(preset));
                        setFormError(null);
                      }}
                      className={`px-3 py-1.5 rounded-xl text-xs font-extrabold tabular-nums transition ${
                        isActive
                          ? 'pinkcoop-btn-lime'
                          : 'bg-surface-container-lowest text-on-surface border border-outline hover:bg-surface-container-high'
                      }`}
                    >
                      Rs. {preset.toLocaleString('en-IN')}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => {
                    setAmountInput(String(state.walletBalance));
                    setFormError(null);
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-extrabold tabular-nums transition ${
                    parsedAmount === state.walletBalance && state.walletBalance > 0
                      ? 'pinkcoop-btn-berry'
                      : 'bg-surface-container-lowest text-primary border border-outline hover:bg-surface-container-high'
                  }`}
                >
                  Max ({formatRupees(state.walletBalance)})
                </button>
              </div>
            </div>

            {/* Payout Summary */}
            <div className="rounded-2xl bg-surface-container-lowest border border-outline p-3.5 flex flex-col gap-2 text-xs font-bold">
              <div className="flex items-center justify-between">
                <span className="text-on-surface-variant">Withdrawal Amount</span>
                <span className="text-on-surface tabular-nums">{formatRupees(parsedAmount)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-on-surface-variant">
                  Transfer Fee {feePct > 0 ? `(${feePct}%)` : ''}
                </span>
                <span className={calculatedFee > 0 ? 'text-amber-700 tabular-nums' : 'text-on-secondary-container'}>
                  {calculatedFee > 0 ? `-${formatRupees(calculatedFee)}` : 'Rs. 0 (Free)'}
                </span>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-outline/70">
                <span className="text-on-surface">Net You Receive</span>
                <span className="font-headline text-base text-primary tabular-nums">
                  {formatRupees(netYouReceive)}
                </span>
              </div>
              <div className="flex items-center justify-between text-[11px] text-on-surface-variant">
                <span>Limits</span>
                <span className="tabular-nums">
                  Min {formatRupees(minWithdraw)} · Max {formatRupees(maxWithdraw)}
                </span>
              </div>
              {state.adminSettings.withdrawTimings && (
                <div className="flex items-center justify-between text-[11px] text-on-surface-variant">
                  <span>Payout Timings</span>
                  <span className="text-right">{state.adminSettings.withdrawTimings}</span>
                </div>
              )}
              <div className="flex items-center justify-between">
                <span className="text-on-surface-variant">To Account</span>
                <span className="text-on-surface truncate max-w-[60%] text-right">
                  {displayDestination}
                  {accountNumber.trim() ? ` · ${accountNumber.trim()}` : ''}
                </span>
              </div>
            </div>

            {formError && (
              <div
                role="alert"
                className="flex items-center gap-2 p-3 rounded-2xl bg-error/10 border border-error/30 text-error text-xs font-bold"
              >
                <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{formError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={withdrawalsPaused}
              className={`w-full inline-flex items-center justify-center gap-2.5 py-3.5 px-5 rounded-full font-title text-base font-bold transition ${
                withdrawalsPaused
                  ? 'bg-surface-container-high text-on-surface-variant border-2 border-outline cursor-not-allowed'
                  : 'pinkcoop-btn-berry active:scale-[0.98]'
              }`}
            >
              <span className="w-8 h-8 rounded-full bg-white text-primary flex items-center justify-center shadow-sm">
                <ArrowUpFromLine className="w-4 h-4" aria-hidden="true" />
              </span>
              <span>{withdrawalsPaused ? 'Withdrawals Paused' : 'Submit Withdrawal Request'}</span>
            </button>
          </section>
        </form>

        {/* RIGHT COLUMN: Withdrawal Requests & Admin Approval Preview */}
        <section
          aria-label="Withdrawal Requests"
          className="lg:col-span-5 rounded-[28px] pinkcoop-card p-4 sm:p-5 flex flex-col gap-3.5"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-title text-lg font-bold text-on-surface">
                Withdrawal Requests
              </h2>
              <p className="text-xs font-bold text-on-surface-variant">
                Pending amounts are held until admin sends payout
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-surface-container-lowest border border-outline text-xs font-extrabold text-primary tabular-nums">
              {state.withdrawalRequests.length}
            </span>
          </div>

          {state.withdrawalRequests.length === 0 ? (
            <div className="rounded-2xl bg-surface-container-lowest border border-outline p-6 text-center">
              <p className="text-sm font-bold text-on-surface-variant">
                No withdrawal requests yet.
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {state.withdrawalRequests.map((req) => {
                const isPending = req.status === 'Pending';
                const isApproved = req.status === 'Approved';
                return (
                  <article
                    key={req.id}
                    className="rounded-2xl bg-surface-container-lowest border-2 border-outline p-3.5 flex flex-col gap-2.5 shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-headline text-lg text-on-surface tabular-nums leading-tight">
                          {formatRupees(req.amount)}
                        </p>
                        <p className="text-xs font-bold text-primary truncate">
                          {req.providerLabel}
                        </p>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-extrabold border shrink-0 ${
                          isApproved
                            ? 'bg-secondary/35 text-on-secondary border-secondary'
                            : isPending
                              ? 'bg-amber-100 text-amber-800 border-amber-300'
                              : 'bg-error/15 text-error border-error/30'
                        }`}
                      >
                        {isApproved ? (
                          <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                        ) : isPending ? (
                          <Clock className="w-3 h-3" aria-hidden="true" />
                        ) : (
                          <XCircle className="w-3 h-3" aria-hidden="true" />
                        )}
                        <span>{isPending ? 'Pending Approval' : req.status}</span>
                      </span>
                    </div>

                    <div className="flex flex-col gap-0.5 text-[11px] font-bold text-on-surface-variant">
                      <p className="text-on-surface">{req.accountTitle}</p>
                      <p className="font-mono text-on-surface">{req.accountNumber}</p>
                      <p>{req.createdAt}</p>
                      {req.payoutRef && isApproved && (
                        <p className="mt-1 px-2.5 py-1.5 rounded-xl bg-secondary/25 border border-secondary text-on-secondary font-mono font-bold">
                          Paid Ref: {req.payoutRef}
                        </p>
                      )}
                      {req.reviewedAt && isApproved && (
                        <p className="text-emerald-700">Paid on: {req.reviewedAt}</p>
                      )}
                      {req.rejectReason && (
                        <p className="mt-1 px-2.5 py-1.5 rounded-xl bg-error/10 border border-error/25 text-error font-bold">
                          Rejected &amp; Refunded: {req.rejectReason}
                        </p>
                      )}
                    </div>

                    {isPending && (
                      <div className="pt-2.5 border-t border-outline/70 flex flex-col gap-2">
                        <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-primary">
                          <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>Admin Approval Preview</span>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => approveWithdrawalRequest(req.id)}
                            className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl pinkcoop-btn-lime text-xs font-extrabold transition active:scale-[0.98]"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Approve Paid</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => rejectWithdrawalRequest(req.id)}
                            className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-surface-container-low border border-error/40 text-error text-xs font-extrabold hover:bg-error/10 transition active:scale-[0.98]"
                          >
                            <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Reject &amp; Refund</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
