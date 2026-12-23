import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Check, CheckCircle2, Clock, X } from 'lucide-react';
import type { BuyHenReceipt, SellEggsReceipt } from '../context/FarmContext';
import { ASSETS, formatRupees } from '../data/assets';
import { AssetImg } from './AssetImg';
import {
  EggBadgeIcon,
  HenBadgeIcon,
  NestEggIcon,
  PinkCalendarIcon,
  RsCoinsIcon,
} from './FarmIcons';

function useModalBehavior(isOpen: boolean, onClose: () => void) {
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [isOpen, onClose]);
}

interface BuyHenReceiptModalProps {
  receipt: BuyHenReceipt | null;
  onClose: () => void;
  onGoToFarm: () => void;
}

export function BuyHenReceiptModal({
  receipt,
  onClose,
  onGoToFarm,
}: BuyHenReceiptModalProps) {
  useModalBehavior(Boolean(receipt), onClose);

  if (!receipt || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-5 bg-[#3e001d]/60 backdrop-blur-sm animate-backdrop-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="buy-receipt-title"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[395px] sm:max-w-[430px] max-h-[calc(100dvh-24px)] sm:max-h-[calc(100dvh-40px)] rounded-[28px] sm:rounded-[32px] bg-gradient-to-b from-white via-[#fff3f8] to-[#ffdde9] border-[3px] sm:border-4 border-white ring-1 ring-outline shadow-[0_28px_70px_-12px_rgba(62,0,29,0.62)] flex flex-col overflow-hidden animate-modal-pop relative"
      >
        {/* Close button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close purchase receipt"
          className="absolute top-3 right-3 z-20 w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white text-[#790033] border border-outline shadow-sm flex items-center justify-center hover:bg-surface-container-high active:scale-95 transition"
        >
          <X className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
        </button>

        {/* Pinned Header */}
        <div className="shrink-0 px-4 sm:px-6 pt-4 sm:pt-5 pb-2.5 flex flex-col items-center text-center gap-1.5">
          <div className="relative">
            <div
              aria-hidden="true"
              className="absolute -inset-2 rounded-full bg-gradient-to-tr from-[#a8f000]/50 via-[#fff3f8] to-[#ff7ab2]/40 blur-md"
            />
            <div className="relative w-14 h-14 sm:w-16 sm:h-16 rounded-[18px] sm:rounded-[22px] overflow-hidden border-[3px] border-white ring-1 ring-outline shadow-md bg-white">
              <AssetImg src={ASSETS.hen} alt="Purchased Farmi Hen" zoom className="w-full h-full" />
            </div>
            <span className="absolute -bottom-1 -right-1 w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-gradient-to-b from-[#d8ff4f] to-[#7dd100] border-2 border-white shadow flex items-center justify-center text-[#163600]">
              <Check className="w-3.5 h-3.5 stroke-[3]" aria-hidden="true" />
            </span>
          </div>

          <div className="px-6">
            <p className="text-[10px] font-extrabold tracking-[0.14em] uppercase text-[#c21869]">
              EggBazaar Receipt
            </p>
            <h2
              id="buy-receipt-title"
              className="font-display text-[20px] sm:text-2xl font-extrabold text-[#790033] leading-tight"
            >
              {receipt.breedLabel} Purchased!
            </h2>
            <p className="text-[11px] sm:text-xs font-bold text-on-surface-variant mt-0.5">
              Your new {receipt.quantity === 1 ? 'hen is' : 'hens are'} now laying daily eggs
            </p>
          </div>
        </div>

        {/* Scrollable Middle Details */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-3.5 sm:px-5 pb-3 flex flex-col gap-2.5">
          {/* Highlight Banner */}
          <div className="rounded-[18px] sm:rounded-[20px] bg-gradient-to-r from-[#d8ff4f] via-[#a8f000] to-[#98e400] border-2 border-white ring-1 ring-[#64a600] shadow-sm px-3.5 py-2.5 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <span className="block text-[10px] font-extrabold text-[#233600] uppercase tracking-wide">
                Total Paid ({receipt.quantity} {receipt.quantity === 1 ? 'Hen' : 'Hens'})
              </span>
              <span className="block font-display text-xl sm:text-2xl font-extrabold text-[#132900] tabular-nums leading-tight truncate">
                {formatRupees(receipt.totalCost)}
              </span>
            </div>
            <RsCoinsIcon className="w-9 h-9 sm:w-10 sm:h-10 shrink-0" />
          </div>

          {/* 2x2 Key Highlight Tiles */}
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-[16px] bg-gradient-to-b from-white to-[#ffedf4] border-2 border-white ring-1 ring-outline/80 shadow-sm px-2.5 py-2 flex items-center gap-2 min-w-0">
              <HenBadgeIcon className="w-7 h-7 sm:w-8 sm:h-8 shrink-0" />
              <div className="min-w-0">
                <span className="block text-[9px] sm:text-[10px] font-bold text-[#8a003a]/85 uppercase tracking-wide truncate">
                  Active Flock
                </span>
                <span className="block font-display text-sm sm:text-[15px] font-extrabold text-[#790033] tabular-nums leading-tight truncate">
                  {receipt.newTotalHens} {receipt.newTotalHens === 1 ? 'Hen' : 'Hens'}
                </span>
              </div>
            </div>

            <div className="rounded-[16px] bg-gradient-to-b from-white to-[#ffedf4] border-2 border-white ring-1 ring-outline/80 shadow-sm px-2.5 py-2 flex items-center gap-2 min-w-0">
              <NestEggIcon className="w-7 h-7 sm:w-8 sm:h-8 shrink-0" />
              <div className="min-w-0">
                <span className="block text-[9px] sm:text-[10px] font-bold text-[#8a003a]/85 uppercase tracking-wide truncate">
                  Daily Eggs
                </span>
                <span className="block font-display text-sm sm:text-[15px] font-extrabold text-[#163600] tabular-nums leading-tight truncate">
                  +{receipt.dailyEggs} / Day
                </span>
              </div>
            </div>

            <div className="rounded-[16px] bg-gradient-to-b from-white to-[#ffedf4] border-2 border-white ring-1 ring-outline/80 shadow-sm px-2.5 py-2 flex items-center gap-2 min-w-0">
              <PinkCalendarIcon className="w-7 h-7 sm:w-8 sm:h-8 shrink-0" />
              <div className="min-w-0">
                <span className="block text-[9px] sm:text-[10px] font-bold text-[#8a003a]/85 uppercase tracking-wide truncate">
                  Plan Duration
                </span>
                <span className="block font-display text-sm sm:text-[15px] font-extrabold text-[#790033] tabular-nums leading-tight truncate">
                  {receipt.durationDays} Days
                </span>
              </div>
            </div>

            <div className="rounded-[16px] bg-gradient-to-b from-white to-[#ffedf4] border-2 border-white ring-1 ring-outline/80 shadow-sm px-2.5 py-2 flex items-center gap-2 min-w-0">
              <EggBadgeIcon className="w-7 h-7 sm:w-8 sm:h-8 shrink-0" />
              <div className="min-w-0">
                <span className="block text-[9px] sm:text-[10px] font-bold text-[#8a003a]/85 uppercase tracking-wide truncate">
                  300d Output
                </span>
                <span className="block font-display text-sm sm:text-[15px] font-extrabold text-[#c21869] tabular-nums leading-tight truncate">
                  {receipt.totalExpectedEggs.toLocaleString('en-IN')} Eggs
                </span>
              </div>
            </div>
          </div>

          {/* Detailed Receipt Rows */}
          <div className="rounded-[18px] bg-white/95 border-2 border-white ring-1 ring-outline/75 shadow-inner px-3 sm:px-3.5 py-2.5 flex flex-col gap-1.5 text-[11px] sm:text-xs">
            <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-dashed border-outline">
              <span className="font-bold text-on-surface-variant">Receipt ID</span>
              <span className="font-mono font-bold text-[#790033]">{receipt.refId}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-on-surface-variant">Breed</span>
              <span
                className={`font-extrabold ${
                  receipt.breed === 'desi' ? 'text-[#b45309]' : 'text-[#c21869]'
                }`}
              >
                {receipt.breedLabel}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-on-surface-variant">Price Per Hen</span>
              <span className="font-bold text-[#790033] tabular-nums">
                {formatRupees(receipt.unitPrice)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-on-surface-variant">Egg Rate</span>
              <span className="font-bold text-[#790033] tabular-nums">
                {formatRupees(receipt.eggRate)} / Egg
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-on-surface-variant">Paid From</span>
              <span className="font-bold text-[#790033]">{receipt.methodLabel}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-on-surface-variant">Est. 300-Day Value</span>
              <span className="font-extrabold text-[#c21869] tabular-nums">
                {formatRupees(receipt.estimatedTotalValue)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-on-surface-variant">Remaining Wallet</span>
              <span className="font-extrabold text-[#790033] tabular-nums">
                {formatRupees(receipt.remainingWalletBalance)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-dashed border-outline text-[10px] sm:text-[11px]">
              <span className="font-bold text-on-surface-variant/85">Date &amp; Time</span>
              <span className="font-semibold text-on-surface-variant text-right">
                {receipt.timestamp}
              </span>
            </div>
          </div>
        </div>

        {/* Pinned Action Footer */}
        <div className="shrink-0 px-3.5 sm:px-5 pt-2.5 pb-3.5 sm:pb-4 border-t border-outline/45 bg-gradient-to-b from-[#ffeaf2]/70 to-[#ffdce9] grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="py-2.5 px-3 rounded-full bg-white text-[#790033] border-2 border-white ring-1 ring-outline shadow-sm font-title text-sm font-bold hover:bg-surface-container-low active:scale-[0.98] transition"
          >
            Done
          </button>
          <button
            type="button"
            onClick={onGoToFarm}
            className="py-2.5 px-3 rounded-full bg-gradient-to-b from-[#d8ff4f] via-[#a8f000] to-[#7dd100] border-2 border-white ring-1 ring-[#64a600] shadow-md font-title text-sm font-extrabold text-[#163600] hover:brightness-[1.03] active:scale-[0.98] transition whitespace-nowrap"
          >
            Go to My Farm
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

interface SellEggsReceiptModalProps {
  receipt: SellEggsReceipt | null;
  onClose: () => void;
  onViewTransactions: () => void;
}

export function SellEggsReceiptModal({
  receipt,
  onClose,
  onViewTransactions,
}: SellEggsReceiptModalProps) {
  useModalBehavior(Boolean(receipt), onClose);

  if (!receipt || typeof document === 'undefined') return null;

  const isPending = receipt.payoutStatus === 'Pending Admin Approval';

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-5 bg-[#3e001d]/60 backdrop-blur-sm animate-backdrop-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sell-receipt-title"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[395px] sm:max-w-[430px] max-h-[calc(100dvh-24px)] sm:max-h-[calc(100dvh-40px)] rounded-[28px] sm:rounded-[32px] bg-gradient-to-b from-white via-[#fff3f8] to-[#ffdde9] border-[3px] sm:border-4 border-white ring-1 ring-outline shadow-[0_28px_70px_-12px_rgba(62,0,29,0.62)] flex flex-col overflow-hidden animate-modal-pop relative"
      >
        {/* Close button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close sale receipt"
          className="absolute top-3 right-3 z-20 w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white text-[#790033] border border-outline shadow-sm flex items-center justify-center hover:bg-surface-container-high active:scale-95 transition"
        >
          <X className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
        </button>

        {/* Pinned Header */}
        <div className="shrink-0 px-4 sm:px-6 pt-4 sm:pt-5 pb-2.5 flex flex-col items-center text-center gap-1.5">
          <div className="relative">
            <div
              aria-hidden="true"
              className="absolute -inset-2 rounded-full bg-gradient-to-tr from-[#a8f000]/50 via-[#fff3f8] to-[#ffc700]/45 blur-md"
            />
            <div className="relative w-14 h-14 sm:w-16 sm:h-16 rounded-[18px] sm:rounded-[22px] overflow-hidden border-[3px] border-white ring-1 ring-outline shadow-md bg-white">
              <AssetImg src={ASSETS.eggBasket} alt="Fresh Eggs Sold" className="w-full h-full" />
            </div>
            <span className="absolute -bottom-1 -right-1 w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-gradient-to-b from-[#d8ff4f] to-[#7dd100] border-2 border-white shadow flex items-center justify-center text-[#163600]">
              {isPending ? (
                <Clock className="w-3.5 h-3.5 stroke-[2.6]" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5 stroke-[2.6]" aria-hidden="true" />
              )}
            </span>
          </div>

          <div className="px-6">
            <p className="text-[10px] font-extrabold tracking-[0.14em] uppercase text-[#c21869]">
              EggBazaar Sale Receipt
            </p>
            <h2
              id="sell-receipt-title"
              className="font-display text-[20px] sm:text-2xl font-extrabold text-[#790033] leading-tight"
            >
              Eggs Sold Successfully!
            </h2>
            <p className="text-[11px] sm:text-xs font-bold text-on-surface-variant mt-0.5 leading-snug">
              {isPending
                ? 'Paid to your account within a few minutes after admin approval'
                : 'Amount credited instantly to your EggBazaar Wallet'}
            </p>
          </div>
        </div>

        {/* Scrollable Middle Details */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-3.5 sm:px-5 pb-3 flex flex-col gap-2.5">
          {/* Hero Payout Banner */}
          <div className="rounded-[18px] sm:rounded-[20px] bg-gradient-to-r from-[#d8ff4f] via-[#a8f000] to-[#98e400] border-2 border-white ring-1 ring-[#64a600] shadow-sm px-3.5 py-2.5 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <span className="block text-[10px] font-extrabold text-[#233600] uppercase tracking-wide">
                {isPending ? 'Payout Amount' : 'You Received'}
              </span>
              <span className="block font-display text-xl sm:text-2xl font-extrabold text-[#132900] tabular-nums leading-tight truncate">
                +{formatRupees(receipt.payout)}
              </span>
            </div>
            <RsCoinsIcon className="w-9 h-9 sm:w-10 sm:h-10 shrink-0" />
          </div>

          {/* 2-Card Summary Row */}
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-[16px] bg-gradient-to-b from-white to-[#ffedf4] border-2 border-white ring-1 ring-outline/80 shadow-sm px-2.5 py-2 flex items-center gap-2 min-w-0">
              <EggBadgeIcon className="w-7 h-7 sm:w-8 sm:h-8 shrink-0" />
              <div className="min-w-0">
                <span className="block text-[9px] sm:text-[10px] font-bold text-[#8a003a]/85 uppercase tracking-wide truncate">
                  Eggs Sold
                </span>
                <span className="block font-display text-sm sm:text-[15px] font-extrabold text-[#790033] tabular-nums leading-tight truncate">
                  {receipt.eggsSold} {receipt.eggsSold === 1 ? 'Egg' : 'Eggs'}
                </span>
              </div>
            </div>

            <div className="rounded-[16px] bg-gradient-to-b from-white to-[#ffedf4] border-2 border-white ring-1 ring-outline/80 shadow-sm px-2.5 py-2 flex items-center gap-2 min-w-0">
              <NestEggIcon className="w-7 h-7 sm:w-8 sm:h-8 shrink-0" />
              <div className="min-w-0">
                <span className="block text-[9px] sm:text-[10px] font-bold text-[#8a003a]/85 uppercase tracking-wide truncate">
                  Eggs Left
                </span>
                <span className="block font-display text-sm sm:text-[15px] font-extrabold text-[#c21869] tabular-nums leading-tight truncate">
                  {receipt.remainingTotalEggs} {receipt.remainingTotalEggs === 1 ? 'Egg' : 'Eggs'}
                </span>
              </div>
            </div>
          </div>

          {/* Detailed Breakdown */}
          <div className="rounded-[18px] bg-white/95 border-2 border-white ring-1 ring-outline/75 shadow-inner px-3 sm:px-3.5 py-2.5 flex flex-col gap-1.5 text-[11px] sm:text-xs">
            <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-dashed border-outline">
              <span className="font-bold text-on-surface-variant">Receipt ID</span>
              <span className="font-mono font-bold text-[#790033]">{receipt.refId}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-on-surface-variant">Status</span>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold whitespace-nowrap ${
                  isPending
                    ? 'bg-amber-100 text-amber-800 border border-amber-300'
                    : 'bg-secondary-container text-on-secondary-container border border-secondary'
                }`}
              >
                {receipt.payoutStatus}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-on-surface-variant">Egg Type</span>
              <span
                className={`font-extrabold ${
                  receipt.breed === 'desi' ? 'text-[#b45309]' : 'text-[#c21869]'
                }`}
              >
                {receipt.breedLabel}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-on-surface-variant">Rate Per Egg</span>
              <span className="font-bold text-[#790033] tabular-nums">
                {formatRupees(receipt.eggRate)} / Egg
              </span>
            </div>
            <div className="h-px bg-outline/55 my-0.5" aria-hidden="true" />
            <div className="flex items-start justify-between gap-2.5">
              <span className="font-bold text-on-surface-variant shrink-0">Payout Account</span>
              <div className="text-right min-w-0">
                <span className="block font-extrabold text-[#790033] truncate">
                  {receipt.destinationTitle}
                </span>
                <span className="block text-[10px] sm:text-[11px] font-mono font-bold text-[#c21869] break-all">
                  {receipt.destinationDetail}
                </span>
              </div>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-on-surface-variant">Remaining Eggs</span>
              <span className="font-extrabold text-[#c21869] tabular-nums">
                {receipt.remainingTotalEggs} {receipt.remainingTotalEggs === 1 ? 'Egg' : 'Eggs'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-on-surface-variant">EggBazaar Wallet</span>
              <span className="font-extrabold text-[#790033] tabular-nums">
                {formatRupees(receipt.newWalletBalance)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-dashed border-outline text-[10px] sm:text-[11px]">
              <span className="font-bold text-on-surface-variant/85">Date &amp; Time</span>
              <span className="font-semibold text-on-surface-variant text-right">
                {receipt.timestamp}
              </span>
            </div>
          </div>
        </div>

        {/* Pinned Action Footer */}
        <div className="shrink-0 px-3.5 sm:px-5 pt-2.5 pb-3.5 sm:pb-4 border-t border-outline/45 bg-gradient-to-b from-[#ffeaf2]/70 to-[#ffdce9] grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onViewTransactions}
            className="py-2.5 px-3 rounded-full bg-white text-[#790033] border-2 border-white ring-1 ring-outline shadow-sm font-title text-sm font-bold hover:bg-surface-container-low active:scale-[0.98] transition"
          >
            Transactions
          </button>
          <button
            type="button"
            onClick={onClose}
            className="py-2.5 px-3 rounded-full bg-gradient-to-b from-[#d8ff4f] via-[#a8f000] to-[#7dd100] border-2 border-white ring-1 ring-[#64a600] shadow-md font-title text-sm font-extrabold text-[#163600] hover:brightness-[1.03] active:scale-[0.98] transition"
          >
            Done
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
