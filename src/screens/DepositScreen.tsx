import { useEffect, useState } from 'react';
import {
  ArrowDownToLine,
  ArrowLeft,
  Building2,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  Download,
  Hash,
  Maximize2,
  ShieldCheck,
  Smartphone,
  User,
  Wallet,
  X,
  XCircle,
  AlertCircle,
  PauseCircle,
} from 'lucide-react';
import { QrCodeCard } from '../components/QrCodeCard';
import { useFarm } from '../context/FarmContext';
import { formatRupees } from '../data/assets';
import type { ScreenId } from '../types/farm';

interface DepositScreenProps {
  onNavigate: (screen: ScreenId) => void;
}

const DEPOSIT_PRESETS = [450, 900, 1500, 2500, 5000];

export function DepositScreen({ onNavigate }: DepositScreenProps) {
  const {
    state,
    submitDepositRequest,
    approveDepositRequest,
    rejectDepositRequest,
    showToast,
  } = useFarm();

  const enabledAccounts = state.depositAccounts.filter((a) => a.enabled !== false);
  const [selectedProvider, setSelectedProvider] = useState<string>(
    enabledAccounts[0]?.id ?? state.depositAccounts[0]?.id ?? ''
  );
  const [amountInput, setAmountInput] = useState<string>('900');
  const [tid, setTid] = useState<string>('');
  const [senderName, setSenderName] = useState<string>('');
  const [senderNumber, setSenderNumber] = useState<string>('');
  const [formError, setFormError] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [zoomedQr, setZoomedQr] = useState<{ src: string; label: string } | null>(null);

  useEffect(() => {
    if (enabledAccounts.length === 0) return;
    if (!enabledAccounts.some((a) => a.id === selectedProvider)) {
      setSelectedProvider(enabledAccounts[0].id);
    }
  }, [enabledAccounts, selectedProvider]);

  const depositsPaused = state.adminSettings.depositsEnabled === false;
  const selectedAccount =
    enabledAccounts.find((a) => a.id === selectedProvider) ?? enabledAccounts[0] ?? null;
  const liveMinDeposit = selectedAccount?.minAmount ?? state.adminSettings.minDeposit ?? 100;
  const liveMaxDeposit = selectedAccount?.maxAmount ?? state.adminSettings.maxDeposit ?? 500000;
  const parsedAmount = Math.max(0, Math.floor(Number(amountInput) || 0));
  const pendingCount = state.depositRequests.filter((r) => r.status === 'Pending').length;

  const handleCopy = async (text: string, key: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand('copy');
      } catch {
        // Ignore
      }
      document.body.removeChild(textarea);
    }
    setCopiedKey(key);
    showToast(`${label} copied!`, 'success');
    window.setTimeout(() => {
      setCopiedKey((prev) => (prev === key ? null : prev));
    }, 1800);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const result = submitDepositRequest({
      amount: parsedAmount,
      provider: selectedProvider,
      tid,
      senderName,
      senderNumber,
      receivingAccount: selectedAccount
        ? [selectedAccount.accountTitle, selectedAccount.accountNumber || selectedAccount.tillValue]
            .filter(Boolean)
            .join(' · ')
        : undefined,
    });
    if (!result.ok) {
      setFormError(result.message);
      return;
    }
    setTid('');
    setSenderName('');
    setSenderNumber('');
  };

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
              Deposit Funds
            </h1>
            <p className="text-xs font-bold text-on-surface-variant">
              Send via QR or account number, then submit your TID for approval
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('withdraw')}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-surface-container-lowest border-2 border-outline text-primary text-xs font-extrabold hover:bg-surface-container-high transition whitespace-nowrap shrink-0 shadow-sm"
        >
          <span>Withdraw</span>
        </button>
      </div>

      {/* Wallet Summary Hero */}
      <section aria-label="Wallet Balance Summary">
        <div className="rounded-[28px] pinkcoop-card p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-14 h-14 rounded-2xl bg-secondary border-2 border-white ring-1 ring-outline shadow-md flex items-center justify-center text-on-secondary shrink-0">
              <Wallet className="w-7 h-7" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-on-surface-variant uppercase tracking-wide">
                EggBazaar Wallet Balance
              </p>
              <p className="font-display text-3xl text-on-surface tabular-nums leading-tight">
                {formatRupees(state.walletBalance)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="px-3.5 py-2 rounded-2xl bg-surface-container-lowest border border-outline text-center">
              <p className="text-[11px] font-bold text-on-surface-variant">Pending</p>
              <p className="font-headline text-lg text-primary tabular-nums leading-tight">
                {pendingCount}
              </p>
            </div>
            <div className="px-3.5 py-2 rounded-2xl bg-surface-container-lowest border border-outline text-center">
              <p className="text-[11px] font-bold text-on-surface-variant">Min Deposit</p>
              <p className="font-headline text-lg text-on-surface tabular-nums leading-tight">
                {formatRupees(liveMinDeposit)}
              </p>
            </div>
            <div className="px-3.5 py-2 rounded-2xl bg-surface-container-lowest border border-outline text-center">
              <p className="text-[11px] font-bold text-on-surface-variant">Max Deposit</p>
              <p className="font-headline text-lg text-on-surface tabular-nums leading-tight">
                {formatRupees(liveMaxDeposit)}
              </p>
            </div>
          </div>
        </div>
      </section>

      {depositsPaused && (
        <div
          role="alert"
          className="rounded-2xl bg-amber-100 border-2 border-amber-300 text-amber-900 p-4 flex items-center gap-3 text-sm font-bold"
        >
          <PauseCircle className="w-5 h-5 shrink-0 text-amber-700" aria-hidden="true" />
          <span>Deposits are temporarily paused by admin. Please try again shortly.</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5 items-start">
        {/* LEFT COLUMN: 3-Step Deposit Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 flex flex-col gap-4"
          noValidate
        >
          {/* STEP 1: Choose Amount & Payment Method */}
          <section className="rounded-[28px] pinkcoop-card p-4 sm:p-5 flex flex-col gap-4">
            <div className="flex items-center gap-2.5">
              <span className="w-7 h-7 rounded-full bg-primary text-on-primary text-xs font-extrabold flex items-center justify-center border-2 border-white shadow-sm shrink-0">
                1
              </span>
              <h2 className="font-title text-lg font-bold text-on-surface">
                Select Amount &amp; Payment Method
              </h2>
            </div>

            {/* Amount Input */}
            <div className="flex flex-col gap-2">
              <label
                htmlFor="deposit-amount"
                className="text-xs font-bold text-on-surface-variant"
              >
                Deposit Amount (PKR)
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-headline text-base text-primary">
                  Rs.
                </span>
                <input
                  id="deposit-amount"
                  type="number"
                  min={100}
                  step={50}
                  value={amountInput}
                  onChange={(e) => {
                    setAmountInput(e.target.value);
                    setFormError(null);
                  }}
                  placeholder="900"
                  className="w-full pl-12 pr-4 py-3 rounded-2xl bg-surface-container-lowest border-2 border-outline font-headline text-xl text-on-surface tabular-nums focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                {DEPOSIT_PRESETS.map((preset) => {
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
                      +{preset.toLocaleString('en-IN')}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Payment Method Cards */}
            <div className="flex flex-col gap-2">
              <span className="text-xs font-bold text-on-surface-variant">
                Choose Payment Method ({enabledAccounts.length} live)
              </span>
              {enabledAccounts.length === 0 ? (
                <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 text-xs font-bold text-amber-900">
                  No payment methods are currently enabled by admin. Please check back soon.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {enabledAccounts.map((acct) => {
                    const active = selectedAccount?.id === acct.id;
                    const lower = acct.label.toLowerCase();
                    const Icon = lower.includes('bank')
                      ? Building2
                      : lower.includes('easy') || lower.includes('jazz') || lower.includes('paisa') || lower.includes('cash')
                        ? Smartphone
                        : CreditCard;
                    return (
                      <button
                        key={acct.id}
                        type="button"
                        onClick={() => {
                          setSelectedProvider(acct.id);
                          setFormError(null);
                        }}
                        className={`p-3 rounded-2xl flex items-center sm:flex-col sm:items-start gap-2.5 text-left transition active:scale-[0.98] ${
                          active
                            ? 'pinkcoop-btn-lime'
                            : 'bg-surface-container-lowest border-2 border-outline text-on-surface hover:bg-surface-container-high'
                        }`}
                      >
                        <span
                          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                            active
                              ? 'bg-white text-on-secondary shadow-sm'
                              : 'bg-surface-container-low text-primary border border-outline'
                          }`}
                        >
                          <Icon className="w-5 h-5" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <p className="font-title text-sm font-bold leading-tight truncate">
                            {acct.label}
                          </p>
                          <p
                            className={`text-[11px] font-bold truncate ${
                              active ? 'text-on-secondary/80' : 'text-on-surface-variant'
                            }`}
                          >
                            {acct.bankName || (lower.includes('bank') ? 'Bank Transfer' : 'Instant Pay')}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </section>

          {/* STEP 2: Receiver Account Details + QR Code */}
          {selectedAccount && (
            <section className="rounded-[28px] pinkcoop-card p-4 sm:p-5 flex flex-col gap-4">
              <div className="flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-full bg-primary text-on-primary text-xs font-extrabold flex items-center justify-center border-2 border-white shadow-sm shrink-0">
                  2
                </span>
                <h2 className="font-title text-lg font-bold text-on-surface">
                  Send {formatRupees(parsedAmount || 0)} to {selectedAccount.label}
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-4 items-center">
                {/* Details List */}
                <div className="flex flex-col gap-2.5 min-w-0">
                  <div className="rounded-2xl bg-surface-container-lowest border border-outline p-3">
                    <p className="text-[11px] font-bold text-on-surface-variant uppercase">
                      Account Holder Name
                    </p>
                    <p className="font-title text-base font-bold text-on-surface mt-0.5">
                      {selectedAccount.accountTitle}
                    </p>
                    {selectedAccount.bankName && (
                      <p className="text-xs font-bold text-primary mt-0.5">
                        {selectedAccount.bankName}
                      </p>
                    )}
                  </div>

                  {selectedAccount.accountNumber.trim().length > 0 && (
                    <div className="rounded-2xl bg-surface-container-lowest border border-outline p-3 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[11px] font-bold text-on-surface-variant uppercase">
                          {selectedAccount.label.toLowerCase().includes('bank') ? 'Account Number' : 'Account / Mobile Number'}
                        </p>
                        <p className="font-mono text-sm sm:text-base font-bold text-on-surface tabular-nums truncate">
                          {selectedAccount.accountNumber}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          handleCopy(
                            selectedAccount.accountNumber,
                            'acct-num',
                            `${selectedAccount.label} number`
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-surface-container-low border border-outline text-primary text-xs font-extrabold hover:bg-surface-container-high transition shrink-0"
                      >
                        {copiedKey === 'acct-num' ? (
                          <>
                            <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    </div>
                  )}

                  {selectedAccount.tillValue && (
                    <div className="rounded-2xl bg-surface-container-lowest border border-outline p-3 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[11px] font-bold text-on-surface-variant uppercase">
                          {selectedAccount.tillLabel || 'Till ID / IBAN'}
                        </p>
                        <p className="font-mono text-xs sm:text-sm font-bold text-primary tabular-nums truncate">
                          {selectedAccount.tillValue}
                        </p>
                      </div>
                      {!selectedAccount.tillValue.includes('*') ? (
                        <button
                          type="button"
                          onClick={() =>
                            handleCopy(
                              selectedAccount.tillValue,
                              'till-val',
                              selectedAccount.tillLabel || 'Till ID'
                            )
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-surface-container-low border border-outline text-primary text-xs font-extrabold hover:bg-surface-container-high transition shrink-0"
                        >
                          {copiedKey === 'till-val' ? (
                            <>
                              <Check className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      ) : (
                        <span className="px-2.5 py-1 rounded-full bg-surface-container-low border border-outline text-[10px] font-extrabold text-primary whitespace-nowrap shrink-0">
                          Scan QR
                        </span>
                      )}
                    </div>
                  )}

                  <p className="text-xs font-bold text-on-surface-variant px-1">
                    {selectedAccount.instructions}
                  </p>
                </div>

                {/* Live Admin QR Code (custom uploaded image takes priority!) */}
                <div className="flex justify-center">
                  {selectedAccount.qrDataUrl ? (
                    <div className="rounded-2xl bg-white border-2 border-outline p-3 flex flex-col items-center gap-2 shadow-sm w-[196px]">
                      <button
                        type="button"
                        onClick={() =>
                          setZoomedQr({
                            src: selectedAccount.qrDataUrl!,
                            label: `${selectedAccount.label} · ${selectedAccount.accountTitle}`,
                          })
                        }
                        className="group relative w-full rounded-xl overflow-hidden bg-white border border-outline-variant focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        aria-label={`View full ${selectedAccount.label} QR code`}
                      >
                        <img
                          src={selectedAccount.qrDataUrl}
                          alt={`${selectedAccount.label} QR Code`}
                          className="w-full h-44 object-contain rounded-xl bg-white"
                        />
                        <span className="absolute bottom-1.5 right-1.5 inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-900/75 text-white text-[10px] font-bold">
                          <Maximize2 className="w-3 h-3" aria-hidden="true" />
                          Zoom
                        </span>
                      </button>
                      <p className="text-[11px] font-extrabold text-on-surface text-center leading-tight">
                        Scan to Pay · {selectedAccount.label}
                      </p>
                      <a
                        href={selectedAccount.qrDataUrl}
                        download={`${selectedAccount.id}-qr.jpg`}
                        className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-xl bg-surface-container-low border border-outline text-primary text-[11px] font-extrabold hover:bg-surface-container-high transition"
                      >
                        <Download className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Save QR</span>
                      </a>
                    </div>
                  ) : (
                    <QrCodeCard
                      value={`EGGBAZAAR|${selectedAccount.id.toUpperCase()}|${selectedAccount.accountNumber}|${selectedAccount.tillValue}|${parsedAmount || 0}`}
                      label={`Scan to Pay · ${selectedAccount.label}`}
                      sublabel={selectedAccount.tillValue}
                    />
                  )}
                </div>
              </div>
            </section>
          )}

          {/* STEP 3: Submit TID */}
          <section className="rounded-[28px] pinkcoop-card p-4 sm:p-5 flex flex-col gap-3.5">
            <div className="flex items-center gap-2.5">
              <span className="w-7 h-7 rounded-full bg-primary text-on-primary text-xs font-extrabold flex items-center justify-center border-2 border-white shadow-sm shrink-0">
                3
              </span>
              <h2 className="font-title text-lg font-bold text-on-surface">
                Enter Transaction ID (TID)
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <label
                  htmlFor="deposit-sender-name"
                  className="text-xs font-bold text-on-surface-variant"
                >
                  Account Holder Name *
                </label>
                <div className="relative">
                  <User
                    className="w-4 h-4 text-primary absolute left-3.5 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                  <input
                    id="deposit-sender-name"
                    type="text"
                    value={senderName}
                    onChange={(e) => {
                      setSenderName(e.target.value);
                      setFormError(null);
                    }}
                    placeholder="e.g. Muhammad Ali (name on your EasyPaisa/Bank account)"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-2xl bg-surface-container-lowest border-2 border-outline text-sm font-bold text-on-surface focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="deposit-tid" className="text-xs font-bold text-on-surface-variant">
                  Transaction / Till ID (TID) *
                </label>
                <div className="relative">
                  <Hash
                    className="w-4 h-4 text-primary absolute left-3.5 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                  <input
                    id="deposit-tid"
                    type="text"
                    value={tid}
                    onChange={(e) => {
                      setTid(e.target.value);
                      setFormError(null);
                    }}
                    placeholder="e.g. TID-98451230"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-2xl bg-surface-container-lowest border-2 border-outline font-mono text-sm font-bold text-on-surface focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="deposit-sender"
                  className="text-xs font-bold text-on-surface-variant"
                >
                  Your Sender Account Number
                </label>
                <div className="relative">
                  <Smartphone
                    className="w-4 h-4 text-primary absolute left-3.5 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                  <input
                    id="deposit-sender"
                    type="text"
                    value={senderNumber}
                    onChange={(e) => setSenderNumber(e.target.value)}
                    placeholder="03XX-XXXXXXX"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-2xl bg-surface-container-lowest border-2 border-outline font-mono text-sm font-bold text-on-surface focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition"
                  />
                </div>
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
              disabled={depositsPaused || !selectedAccount}
              className={`w-full inline-flex items-center justify-center gap-2.5 py-3.5 px-5 rounded-full font-title text-base font-bold transition ${
                depositsPaused || !selectedAccount
                  ? 'bg-surface-container-high text-on-surface-variant border-2 border-outline cursor-not-allowed'
                  : 'pinkcoop-btn-lime active:scale-[0.98]'
              }`}
            >
              <span className="w-8 h-8 rounded-full bg-white text-on-secondary flex items-center justify-center shadow-sm">
                <ArrowDownToLine className="w-4 h-4" aria-hidden="true" />
              </span>
              <span>{depositsPaused ? 'Deposits Paused' : 'Submit Deposit Request'}</span>
            </button>
          </section>
        </form>

        {/* RIGHT COLUMN: Deposit Requests & Admin Approval Preview */}
        <section
          aria-label="Deposit Requests"
          className="lg:col-span-5 rounded-[28px] pinkcoop-card p-4 sm:p-5 flex flex-col gap-3.5"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-title text-lg font-bold text-on-surface">Deposit Requests</h2>
              <p className="text-xs font-bold text-on-surface-variant">
                Funds are added after admin approves your TID
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-surface-container-lowest border border-outline text-xs font-extrabold text-primary tabular-nums">
              {state.depositRequests.length}
            </span>
          </div>

          {state.depositRequests.length === 0 ? (
            <div className="rounded-2xl bg-surface-container-lowest border border-outline p-6 text-center">
              <p className="text-sm font-bold text-on-surface-variant">
                No deposit requests yet.
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {state.depositRequests.map((req) => {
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
                          +{formatRupees(req.amount)}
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
                      {req.senderName && (
                        <p className="text-on-surface">Holder: {req.senderName}</p>
                      )}
                      <p className="font-mono text-on-surface">TID: {req.tid}</p>
                      {req.senderNumber && <p>Sender: {req.senderNumber}</p>}
                      {req.receivingAccount && <p>Sent to: {req.receivingAccount}</p>}
                      <p>{req.createdAt}</p>
                      {req.reviewedAt && isApproved && (
                        <p className="text-emerald-700">Approved &amp; credited: {req.reviewedAt}</p>
                      )}
                      {req.rejectReason && (
                        <p className="mt-1 px-2.5 py-1.5 rounded-xl bg-error/10 border border-error/25 text-error font-bold">
                          Rejected Reason: {req.rejectReason}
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
                            onClick={() => approveDepositRequest(req.id)}
                            className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl pinkcoop-btn-lime text-xs font-extrabold transition active:scale-[0.98]"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Approve</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => rejectDepositRequest(req.id)}
                            className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-surface-container-low border border-error/40 text-error text-xs font-extrabold hover:bg-error/10 transition active:scale-[0.98]"
                          >
                            <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Reject</span>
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

      {zoomedQr && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={zoomedQr.label}
          onClick={() => setZoomedQr(null)}
          className="fixed inset-0 z-[130] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-[28px] bg-white border-4 border-white shadow-2xl p-4 flex flex-col items-center gap-3"
          >
            <div className="w-full flex items-center justify-between gap-2">
              <p className="font-title text-base font-bold text-on-surface truncate">
                {zoomedQr.label}
              </p>
              <button
                type="button"
                onClick={() => setZoomedQr(null)}
                aria-label="Close QR preview"
                className="w-9 h-9 rounded-xl bg-surface-container-low text-primary border border-outline flex items-center justify-center shrink-0"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <img
              src={zoomedQr.src}
              alt={zoomedQr.label}
              className="w-full max-h-[65vh] object-contain rounded-2xl bg-white border border-outline-variant"
            />
            <a
              href={zoomedQr.src}
              download={`${zoomedQr.label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-qr.jpg`}
              className="w-full py-3 rounded-2xl pinkcoop-btn-lime font-title text-sm font-bold flex items-center justify-center gap-2"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>Save QR Image</span>
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
