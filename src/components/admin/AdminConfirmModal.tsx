import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, CheckCircle2, ShieldAlert, X } from 'lucide-react';

export interface AdminConfirmSummaryRow {
  label: string;
  value: string;
  highlight?: boolean;
  mono?: boolean;
}

export interface AdminConfirmConfig {
  title: string;
  description: string;
  confirmLabel: string;
  tone?: 'danger' | 'warning' | 'success';
  summaryRows?: AdminConfirmSummaryRow[];
  requireReason?: boolean;
  showReasonField?: boolean;
  defaultReason?: string;
  reasonLabel?: string;
  reasonPlaceholder?: string;
  reasonPresets?: string[];
  requireInstructions?: boolean;
  instructionsLabel?: string;
  instructionsPlaceholder?: string;
  requireRef?: boolean;
  showRefField?: boolean;
  defaultRef?: string;
  refLabel?: string;
  refPlaceholder?: string;
  requireAmount?: boolean;
  amountLabel?: string;
  defaultAmount?: string;
  onConfirm: (payload: {
    reason: string;
    instructions: string;
    ref: string;
    amount: number;
  }) => void;
}

interface Props {
  config: AdminConfirmConfig | null;
  darkMode?: boolean;
  onClose: () => void;
}

export function AdminConfirmModal({ config, darkMode = false, onClose }: Props) {
  const [reason, setReason] = useState('');
  const [instructions, setInstructions] = useState('');
  const [ref, setRef] = useState('');
  const [amount, setAmount] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!config) return;
    setReason(config.defaultReason ?? '');
    setInstructions('');
    setRef(config.defaultRef ?? '');
    setAmount(config.defaultAmount ?? '');
    setError('');

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [config, onClose]);

  if (!config || typeof document === 'undefined') return null;

  const tone = config.tone ?? 'warning';
  const Icon =
    tone === 'danger' ? ShieldAlert : tone === 'success' ? CheckCircle2 : AlertTriangle;

  const showReason = Boolean(config.requireReason || config.showReasonField || config.defaultReason);
  const showRef = Boolean(config.requireRef || config.showRefField || config.defaultRef);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const numAmt = Number(amount);
    if (config.requireAmount && (!Number.isFinite(numAmt) || numAmt === 0)) {
      setError('Please enter a valid non-zero amount.');
      return;
    }

    const cleanReason = reason.trim();
    if (config.requireReason && cleanReason.length < 3) {
      setError('Please enter a clear reason (at least 3 characters) or tap a quick reason below.');
      return;
    }

    const cleanRef = ref.trim();
    if (config.requireRef && cleanRef.length < 3) {
      setError('Please enter the payment reference / TID.');
      return;
    }

    try {
      config.onConfirm({
        reason: cleanReason || (config.defaultReason ?? ''),
        instructions: instructions.trim(),
        ref: cleanRef || (config.defaultRef ?? ''),
        amount: numAmt,
      });
      onClose();
    } catch {
      setError('Could not complete this action. Please try again.');
    }
  };

  return createPortal(
    <div className={darkMode ? 'dark' : ''}>
      <div
        className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/65 backdrop-blur-sm animate-backdrop-in"
        role="dialog"
        aria-modal="true"
        onClick={onClose}
      >
        <form
          onSubmit={handleSubmit}
          onClick={(e) => e.stopPropagation()}
          noValidate
          className="w-full max-w-md max-h-[92dvh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden animate-modal-pop"
        >
          {/* Header */}
          <div className="flex items-start justify-between gap-3 p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  tone === 'danger'
                    ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                    : tone === 'success'
                      ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                      : 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                }`}
              >
                <Icon className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white leading-tight">
                  {config.title}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                  {config.description}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close confirmation dialog"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition shrink-0"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          {/* Body */}
          <div className="p-4 sm:p-5 overflow-y-auto flex flex-col gap-3.5">
            {config.summaryRows && config.summaryRows.length > 0 && (
              <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-3 flex flex-col gap-2 text-xs">
                {config.summaryRows.map((row) => (
                  <div key={row.label} className="flex items-start justify-between gap-3">
                    <span className="text-slate-500 dark:text-slate-400 shrink-0">
                      {row.label}
                    </span>
                    <span
                      className={`text-right break-all ${
                        row.highlight
                          ? 'font-extrabold text-sm text-emerald-600 dark:text-emerald-400 tabular-nums'
                          : 'font-bold text-slate-900 dark:text-white'
                      } ${row.mono ? 'font-mono' : ''}`}
                    >
                      {row.value}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {config.requireAmount && (
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {config.amountLabel ?? 'Amount (PKR)'}
                </label>
                <input
                  type="number"
                  value={amount}
                  onChange={(e) => {
                    setAmount(e.target.value);
                    setError('');
                  }}
                  placeholder="e.g. 500"
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white text-sm font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-pink-500"
                  autoFocus
                />
              </div>
            )}

            {showRef && (
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {config.refLabel ?? 'Payment Reference / TID'}
                </label>
                <input
                  type="text"
                  value={ref}
                  onChange={(e) => {
                    setRef(e.target.value);
                    setError('');
                  }}
                  placeholder={config.refPlaceholder ?? 'e.g. EP-88291044'}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white text-sm font-mono font-bold focus:outline-none focus:ring-2 focus:ring-pink-500"
                />
              </div>
            )}

            {showReason && (
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {config.reasonLabel ?? (config.requireReason ? 'Reason (Required) *' : 'Verification Note (Optional)')}
                </label>
                {config.reasonPresets && config.reasonPresets.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {config.reasonPresets.map((preset) => {
                      const active = reason.trim() === preset;
                      return (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => {
                            setReason(preset);
                            setError('');
                          }}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition ${
                            active
                              ? 'bg-pink-600 text-white border-pink-600'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-pink-400'
                          }`}
                        >
                          {preset}
                        </button>
                      );
                    })}
                  </div>
                )}
                <textarea
                  rows={2}
                  value={reason}
                  onChange={(e) => {
                    setReason(e.target.value);
                    setError('');
                  }}
                  placeholder={config.reasonPlaceholder ?? 'Explain clearly why this action is taken...'}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-pink-500 resize-none"
                />
              </div>
            )}

            {config.requireInstructions && (
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {config.instructionsLabel ?? 'How to Get Unbanned (Shown to User)'}
                </label>
                <textarea
                  rows={2}
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  placeholder={
                    config.instructionsPlaceholder ??
                    'Submit a ban appeal ticket or send proof of payment to EggBazaar support.'
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-pink-500 resize-none"
                />
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="flex items-center gap-2 text-xs font-bold text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 rounded-xl px-3 py-2.5"
              >
                <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-2.5 px-4 sm:px-5 py-3.5 bg-slate-50 dark:bg-slate-800/60 border-t border-slate-200 dark:border-slate-800 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition min-h-[42px]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className={`inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-extrabold text-white shadow-sm transition active:scale-95 min-h-[42px] ${
                tone === 'danger'
                  ? 'bg-rose-600 hover:bg-rose-700'
                  : tone === 'success'
                    ? 'bg-emerald-600 hover:bg-emerald-700'
                    : 'bg-pink-600 hover:bg-pink-700'
              }`}
            >
              {config.confirmLabel}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
