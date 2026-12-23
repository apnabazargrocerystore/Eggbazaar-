import { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { useFarm } from '../context/FarmContext';
import { ASSETS } from '../data/assets';
import type { ScreenId, TransactionType } from '../types/farm';
import { AssetImg } from '../components/AssetImg';

interface TransactionsScreenProps {
  onNavigate: (screen: ScreenId) => void;
}

const FILTERS: { id: 'all' | TransactionType; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'purchase', label: 'Purchases' },
  { id: 'sale', label: 'Sales' },
  { id: 'harvest', label: 'Harvests' },
  { id: 'referral', label: 'Referrals' },
  { id: 'withdrawal', label: 'Withdrawals' },
];

export function TransactionsScreen({ onNavigate }: TransactionsScreenProps) {
  const { state } = useFarm();
  const [filter, setFilter] = useState<'all' | TransactionType>('all');

  const items =
    filter === 'all'
      ? state.transactions
      : state.transactions.filter((tx) => tx.type === filter);

  const iconForType = (type: TransactionType) => {
    switch (type) {
      case 'purchase':
        return { src: ASSETS.hen, zoom: true };
      case 'sale':
      case 'withdrawal':
      case 'deposit':
        return { src: ASSETS.coinsEggs, zoom: true };
      case 'referral':
        return { src: ASSETS.giftBox, zoom: false };
      default:
        return { src: ASSETS.eggBasket, zoom: false };
    }
  };

  return (
    <div className="px-4 lg:px-0 flex flex-col gap-5 animate-fade-up">
      <div className="flex items-center gap-2.5 lg:hidden">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          aria-label="Back to Home Dashboard"
          className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-surface-container-low text-primary border-2 border-white ring-1 ring-outline shadow-sm hover:bg-surface-container-high transition"
        >
          <ArrowLeft className="w-5 h-5" aria-hidden="true" />
        </button>
        <h1 className="font-display text-3xl font-bold text-on-surface">Transaction History</h1>
      </div>

      {/* Filter Bar */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {FILTERS.map((f) => {
          const active = filter === f.id;
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition ${
                active
                  ? 'pinkcoop-btn-lime'
                  : 'bg-surface-container-lowest text-on-surface border border-outline hover:bg-surface-container-high'
              }`}
            >
              {f.label}
            </button>
          );
        })}
      </div>

      <article className="rounded-[28px] pinkcoop-card p-4 sm:p-5">
        {items.length === 0 ? (
          <div className="py-10 text-center flex flex-col items-center gap-2">
            <div className="w-16 h-16 rounded-2xl overflow-hidden pinkcoop-icon-ring bg-surface-container-lowest">
              <AssetImg src={ASSETS.eggBasket} alt="" className="w-full h-full" />
            </div>
            <p className="font-title text-base font-semibold text-on-surface">
              No transactions in this category yet.
            </p>
          </div>
        ) : (
          <div className="flex flex-col divide-y divide-outline-variant">
            {items.map((tx) => {
              const icon = iconForType(tx.type);
              return (
                <div key={tx.id} className="py-3.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-12 h-12 rounded-2xl overflow-hidden border-2 border-white shadow-sm bg-surface-container-lowest shrink-0">
                      <AssetImg
                        src={icon.src}
                        alt=""
                        zoom={icon.zoom}
                        className="w-full h-full"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="font-title text-[15px] font-bold text-on-surface truncate">
                        {tx.title}
                      </p>
                      <p className="text-xs font-semibold text-on-surface-variant truncate">
                        {tx.detail}
                      </p>
                      <p className="text-[11px] font-bold text-primary/75 mt-0.5">
                        {tx.timestamp}
                        {tx.method ? ` · ${tx.method}` : ''}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`font-headline text-base sm:text-lg font-bold tabular-nums whitespace-nowrap shrink-0 ${
                      tx.positive ? 'text-on-secondary-container' : 'text-primary'
                    }`}
                  >
                    {tx.amountLabel}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </article>
    </div>
  );
}
