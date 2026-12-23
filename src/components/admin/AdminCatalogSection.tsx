import { useState } from 'react';
import {
  ArrowUpFromLine,
  Banknote,
  Bird,
  CalendarDays,
  CheckCircle2,
  Egg,
  Gift,
  Image as ImageIcon,
  Layers,
  Package,
  PackageCheck,
  Pencil,
  Plus,
  Power,
  Save,
  Scale,
  ShoppingBag,
  Sparkles,
  Tag,
  TrendingUp,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { useFarm } from '../../context/FarmContext';
import { ASSETS, formatRupees } from '../../data/assets';
import type { HenBreed, HenCatalogItem } from '../../types/farm';

interface Props {
  mode: 'hens' | 'eggs';
  canEdit: boolean;
}

export function AdminCatalogSection({ mode, canEdit }: Props) {
  const {
    state,
    totalEggsCollected,
    updateMarketPricing,
    updateAdminSettings,
    adminSaveHenCatalogItem,
    adminToggleHenCatalogItem,
  } = useFarm();

  // Hen Catalog Form
  const [editing, setEditing] = useState<HenCatalogItem | null>(null);
  const [showNew, setShowNew] = useState(false);

  // Egg Market Rates
  const [farmiHen, setFarmiHen] = useState(String(state.henUnitPrice));
  const [farmiEgg, setFarmiEgg] = useState(String(state.eggRate));
  const [desiHen, setDesiHen] = useState(String(state.desiHenUnitPrice));
  const [desiEgg, setDesiEgg] = useState(String(state.desiEggRate));
  const [minSell, setMinSell] = useState(String(state.adminSettings.minEggSellQty ?? 1));
  const [bonusEggs, setBonusEggs] = useState(String(state.adminSettings.referralBonusEggs));

  if (mode === 'hens') {
    const totalSold = state.henCatalog.reduce((s, c) => s + c.soldCount, 0);
    const totalRev = state.henCatalog.reduce((s, c) => s + c.revenue, 0);
    const activeCount = state.henCatalog.filter((c) => c.enabled).length;

    const startNew = () => {
      setEditing({
        id: `cat-${Date.now()}`,
        name: '',
        breed: 'farmi',
        imageUrl: ASSETS.hen,
        price: 700,
        dailyEggRate: 1,
        durationDays: 300,
        purchaseLimit: 50,
        soldCount: 0,
        revenue: 0,
        enabled: true,
      });
      setShowNew(true);
    };

    return (
      <div className="flex flex-col gap-4">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-fuchsia-600 text-white flex items-center justify-center shadow-sm shrink-0">
              <Bird className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white leading-tight">
                Hens Plans Catalog
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Add, edit, disable plans &amp; track live buyers
              </p>
            </div>
          </div>
          {canEdit && (
            <button
              type="button"
              onClick={startNew}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-pink-600 hover:bg-pink-700 text-white text-xs font-bold shadow-sm transition min-h-[42px]"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              Add Hen Plan
            </button>
          )}
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3 flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-fuchsia-50 dark:bg-fuchsia-950/60 text-fuchsia-600 flex items-center justify-center shrink-0">
              <Layers className="w-4 h-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <span className="text-[10px] font-bold uppercase text-slate-400 block truncate">Active</span>
              <strong className="text-sm sm:text-lg font-extrabold text-slate-900 dark:text-white tabular-nums">
                {activeCount}/{state.henCatalog.length}
              </strong>
            </div>
          </div>
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3 flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-pink-50 dark:bg-pink-950/60 text-pink-600 flex items-center justify-center shrink-0">
              <PackageCheck className="w-4 h-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <span className="text-[10px] font-bold uppercase text-slate-400 block truncate">Total Sold</span>
              <strong className="text-sm sm:text-lg font-extrabold text-slate-900 dark:text-white tabular-nums">
                {totalSold}
              </strong>
            </div>
          </div>
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3 flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 flex items-center justify-center shrink-0">
              <Banknote className="w-4 h-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <span className="text-[10px] font-bold uppercase text-slate-400 block truncate">Revenue</span>
              <strong className="text-sm sm:text-lg font-extrabold text-emerald-600 tabular-nums truncate block">
                {formatRupees(totalRev)}
              </strong>
            </div>
          </div>
        </div>

        {/* Plan Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4">
          {state.henCatalog.map((item) => (
            <article
              key={item.id}
              className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-sm flex flex-col gap-3"
            >
              <div className="flex items-center gap-3">
                <img
                  src={item.imageUrl || ASSETS.hen}
                  alt={item.name}
                  className="w-14 h-14 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <h3 className="font-bold text-sm text-slate-900 dark:text-white truncate">
                      {item.name}
                    </h3>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        item.enabled
                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                          : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                      }`}
                    >
                      <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                      {item.enabled ? 'Active' : 'Disabled'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 capitalize flex items-center gap-1.5 mt-0.5">
                    {item.breed === 'desi' ? (
                      <Sparkles className="w-3 h-3 text-amber-500" aria-hidden="true" />
                    ) : (
                      <Egg className="w-3 h-3 text-pink-500" aria-hidden="true" />
                    )}
                    <span>{item.breed} breed · Limit {item.purchaseLimit}/user</span>
                  </p>
                </div>
                <span className="text-base sm:text-lg font-extrabold text-pink-600 tabular-nums shrink-0">
                  {formatRupees(item.price)}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-[11px] bg-slate-50 dark:bg-slate-800/60 rounded-xl p-2.5">
                <div className="flex flex-col items-center">
                  <span className="text-slate-400 inline-flex items-center gap-1 text-[10px]">
                    <Egg className="w-3 h-3 text-pink-500" aria-hidden="true" />
                    Daily
                  </span>
                  <strong>{item.dailyEggRate} egg</strong>
                </div>
                <div className="flex flex-col items-center">
                  <span className="text-slate-400 inline-flex items-center gap-1 text-[10px]">
                    <CalendarDays className="w-3 h-3 text-indigo-500" aria-hidden="true" />
                    Cycle
                  </span>
                  <strong>{item.durationDays}d</strong>
                </div>
                <div className="flex flex-col items-center">
                  <span className="text-slate-400 inline-flex items-center gap-1 text-[10px]">
                    <ShoppingBag className="w-3 h-3 text-amber-500" aria-hidden="true" />
                    Sold
                  </span>
                  <strong className="tabular-nums">{item.soldCount}</strong>
                </div>
                <div className="flex flex-col items-center">
                  <span className="text-slate-400 inline-flex items-center gap-1 text-[10px]">
                    <TrendingUp className="w-3 h-3 text-emerald-600" aria-hidden="true" />
                    Rev
                  </span>
                  <strong className="text-emerald-600 tabular-nums">{formatRupees(item.revenue)}</strong>
                </div>
              </div>

              {canEdit && (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditing({ ...item });
                      setShowNew(false);
                    }}
                    className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800 transition"
                  >
                    <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                    Edit Plan
                  </button>
                  <button
                    type="button"
                    onClick={() => adminToggleHenCatalogItem(item.id)}
                    className={`inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold transition ${
                      item.enabled
                        ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 hover:bg-rose-100'
                        : 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100'
                    }`}
                  >
                    <Power className="w-3.5 h-3.5" aria-hidden="true" />
                    {item.enabled ? 'Disable' : 'Enable'}
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>

        {/* Buyers List */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-2.5 flex items-center gap-2">
            <Users className="w-4 h-4 text-pink-600" aria-hidden="true" />
            Recent Buyers
          </h3>
          <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
            {[
              ...(state.profile.username.trim() !== '' &&
              state.profile.username !== 'amira_farm' &&
              state.plans.reduce((s, p) => s + p.quantity, 0) > 0 &&
              !state.adminUsers.some(
                (u) => u.username.toLowerCase() === state.profile.username.toLowerCase()
              )
                ? [
                    {
                      username: state.profile.username,
                      hens: state.plans.reduce((s, p) => s + p.quantity, 0),
                    },
                  ]
                : []),
              ...state.adminUsers
                .filter((u) => u.hens > 0)
                .map((u) => ({ username: u.username, hens: u.hens })),
            ].map((b) => (
              <div key={b.username} className="py-2.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-7 h-7 rounded-lg bg-pink-50 dark:bg-pink-950/60 text-pink-600 text-[11px] font-extrabold flex items-center justify-center shrink-0">
                    {b.username.charAt(0).toUpperCase()}
                  </span>
                  <span className="font-semibold text-slate-800 dark:text-white truncate">
                    @{b.username}
                  </span>
                </div>
                <span className="inline-flex items-center gap-1 font-bold text-pink-600 tabular-nums shrink-0">
                  <Bird className="w-3.5 h-3.5" aria-hidden="true" />
                  {b.hens} hens
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Edit / Create Modal */}
        {editing && (
          <div
            className="fixed inset-0 z-[115] bg-slate-950/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
            onClick={() => setEditing(null)}
          >
            <form
              onClick={(e) => e.stopPropagation()}
              onSubmit={(e) => {
                e.preventDefault();
                if (!editing.name.trim()) return;
                adminSaveHenCatalogItem(editing);
                setEditing(null);
              }}
              className="w-full max-w-md max-h-[92dvh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-5 flex flex-col gap-3 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                  <Bird className="w-5 h-5 text-pink-600" aria-hidden="true" />
                  {showNew ? 'Add New Hen Plan' : `Edit ${editing.name}`}
                </h3>
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  aria-label="Close modal"
                  className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <label className="flex flex-col gap-1 text-xs">
                <span className="font-bold text-slate-600 dark:text-slate-300 inline-flex items-center gap-1">
                  <Tag className="w-3.5 h-3.5 text-pink-600" aria-hidden="true" />
                  Plan Name
                </span>
                <input
                  value={editing.name}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                  placeholder="e.g. GOLDEN DESI HEN"
                  className="px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-bold"
                />
              </label>

              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <label className="flex flex-col gap-1">
                  <span className="font-bold text-slate-600 dark:text-slate-300">Breed</span>
                  <select
                    value={editing.breed}
                    onChange={(e) => setEditing({ ...editing, breed: e.target.value as HenBreed })}
                    className="px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    <option value="farmi">Farmi</option>
                    <option value="desi">Desi</option>
                  </select>
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-bold text-slate-600 dark:text-slate-300">Price (PKR)</span>
                  <input
                    type="number"
                    value={editing.price}
                    onChange={(e) => setEditing({ ...editing, price: Number(e.target.value) })}
                    className="px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-bold"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-bold text-slate-600 dark:text-slate-300">Eggs / Day</span>
                  <input
                    type="number"
                    value={editing.dailyEggRate}
                    onChange={(e) => setEditing({ ...editing, dailyEggRate: Number(e.target.value) })}
                    className="px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-bold text-slate-600 dark:text-slate-300">Duration (Days)</span>
                  <input
                    type="number"
                    value={editing.durationDays}
                    onChange={(e) => setEditing({ ...editing, durationDays: Number(e.target.value) })}
                    className="px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </label>
              </div>

              <label className="flex flex-col gap-1 text-xs">
                <span className="font-bold text-slate-600 dark:text-slate-300">Purchase Limit per User</span>
                <input
                  type="number"
                  value={editing.purchaseLimit}
                  onChange={(e) => setEditing({ ...editing, purchaseLimit: Number(e.target.value) })}
                  className="px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </label>

              <label className="flex flex-col gap-1 text-xs">
                <span className="font-bold text-slate-600 dark:text-slate-300 inline-flex items-center gap-1">
                  <ImageIcon className="w-3.5 h-3.5 text-pink-600" aria-hidden="true" />
                  Image URL
                </span>
                <input
                  value={editing.imageUrl}
                  onChange={(e) => setEditing({ ...editing, imageUrl: e.target.value })}
                  placeholder="https://..."
                  className="px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </label>

              <div className="grid grid-cols-2 gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="py-2.5 rounded-xl text-xs font-bold border border-slate-300 dark:border-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold bg-pink-600 text-white hover:bg-pink-700"
                >
                  <Save className="w-4 h-4" aria-hidden="true" />
                  Save Plan
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    );
  }

  // Eggs Analytics & Live Pricing Page
  const isAdminProfile = state.adminAccounts.some(
    (a) => a.email.toLowerCase() === (state.profile.email ?? '').toLowerCase()
  );
  const adminUsernames = new Set(state.adminUsers.map((u) => u.username.toLowerCase()));
  const includeCurrentSeller =
    state.profile.username.trim() !== '' &&
    state.profile.username !== 'amira_farm' &&
    !isAdminProfile &&
    !adminUsernames.has(state.profile.username.toLowerCase());

  const sellerRows = [
    ...(includeCurrentSeller
      ? [{ username: state.profile.username, sold: state.eggsSold, earnings: state.eggsSold * state.eggRate }]
      : []),
    ...state.adminUsers.map((u) => ({ username: u.username, sold: u.eggsSold, earnings: u.eggsSold * state.eggRate })),
  ].sort((a, b) => b.sold - a.sold);

  const totalEggsSold = sellerRows.reduce((s, r) => s + r.sold, 0);
  const totalProduced =
    (includeCurrentSeller ? totalEggsCollected : 0) +
    state.adminUsers.reduce((s, u) => s + u.eggsCollected, 0);
  const eggWithdrawals = [...state.withdrawalRequests, ...state.adminWithdrawals].filter(
    (w) => w.source === 'egg-sale' && w.id !== 'wd-seed-1' && !['awd-201', 'awd-202'].includes(w.id)
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-2xl bg-amber-500 text-white flex items-center justify-center shadow-sm shrink-0">
          <Egg className="w-5 h-5" aria-hidden="true" />
        </div>
        <div>
          <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white leading-tight">
            Eggs Market &amp; Analytics
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Live Farmi &amp; Desi egg pricing, limits, sellers &amp; payouts
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3.5 flex items-center gap-2.5">
          <span className="w-9 h-9 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 flex items-center justify-center shrink-0">
            <Package className="w-4 h-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <span className="text-[10px] font-bold uppercase text-slate-400 block truncate">Produced</span>
            <p className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white tabular-nums">{totalProduced}</p>
          </div>
        </div>
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3.5 flex items-center gap-2.5">
          <span className="w-9 h-9 rounded-xl bg-pink-50 dark:bg-pink-950/60 text-pink-600 flex items-center justify-center shrink-0">
            <ShoppingBag className="w-4 h-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <span className="text-[10px] font-bold uppercase text-slate-400 block truncate">Eggs Sold</span>
            <p className="text-lg sm:text-xl font-extrabold text-pink-600 tabular-nums">{totalEggsSold}</p>
          </div>
        </div>
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3.5 flex items-center gap-2.5">
          <span className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 flex items-center justify-center shrink-0">
            <Banknote className="w-4 h-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <span className="text-[10px] font-bold uppercase text-slate-400 block truncate">Farmi / Desi</span>
            <p className="text-sm sm:text-base font-extrabold text-emerald-600 tabular-nums truncate">
              {formatRupees(state.eggRate)} / {formatRupees(state.desiEggRate)}
            </p>
          </div>
        </div>
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3.5 flex items-center gap-2.5">
          <span className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 flex items-center justify-center shrink-0">
            <Scale className="w-4 h-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <span className="text-[10px] font-bold uppercase text-slate-400 block truncate">Min Sell</span>
            <p className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white tabular-nums">
              {state.adminSettings.minEggSellQty ?? 1} Egg
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            updateMarketPricing({
              henUnitPrice: Number(farmiHen) || state.henUnitPrice,
              eggRate: Number(farmiEgg) || state.eggRate,
              desiHenUnitPrice: Number(desiHen) || state.desiHenUnitPrice,
              desiEggRate: Number(desiEgg) || state.desiEggRate,
              referralBonusEggs: Number(bonusEggs) || 0,
            });
            updateAdminSettings({ minEggSellQty: Math.max(1, Number(minSell) || 1) });
          }}
          className="lg:col-span-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 flex flex-col gap-3.5"
        >
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Egg className="w-4 h-4 text-pink-600" aria-hidden="true" />
            Live Rates &amp; Limits
          </h3>
          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <label className="flex flex-col gap-1">
              <span className="font-bold text-slate-500 inline-flex items-center gap-1">
                <Bird className="w-3 h-3 text-pink-500" aria-hidden="true" />
                Farmi Hen
              </span>
              <input type="number" value={farmiHen} onChange={(e) => setFarmiHen(e.target.value)} className="px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-bold tabular-nums" />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-bold text-slate-500 inline-flex items-center gap-1">
                <Egg className="w-3 h-3 text-pink-500" aria-hidden="true" />
                Farmi Egg
              </span>
              <input type="number" value={farmiEgg} onChange={(e) => setFarmiEgg(e.target.value)} className="px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-bold tabular-nums" />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-bold text-amber-700 dark:text-amber-400 inline-flex items-center gap-1">
                <Sparkles className="w-3 h-3" aria-hidden="true" />
                Desi Hen
              </span>
              <input type="number" value={desiHen} onChange={(e) => setDesiHen(e.target.value)} className="px-3 py-2.5 rounded-xl border border-amber-300 bg-amber-50/40 dark:bg-slate-950 font-bold tabular-nums" />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-bold text-amber-700 dark:text-amber-400 inline-flex items-center gap-1">
                <Sparkles className="w-3 h-3" aria-hidden="true" />
                Desi Egg
              </span>
              <input type="number" value={desiEgg} onChange={(e) => setDesiEgg(e.target.value)} className="px-3 py-2.5 rounded-xl border border-amber-300 bg-amber-50/40 dark:bg-slate-950 font-bold tabular-nums" />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-bold text-slate-500 inline-flex items-center gap-1">
                <Scale className="w-3 h-3 text-indigo-500" aria-hidden="true" />
                Min Sell Qty
              </span>
              <input type="number" min={1} value={minSell} onChange={(e) => setMinSell(e.target.value)} className="px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-bold tabular-nums" />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-bold text-slate-500 inline-flex items-center gap-1">
                <Gift className="w-3 h-3 text-pink-500" aria-hidden="true" />
                Ref. Bonus
              </span>
              <input type="number" min={0} value={bonusEggs} onChange={(e) => setBonusEggs(e.target.value)} className="px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-bold tabular-nums" />
            </label>
          </div>
          {canEdit && (
            <button type="submit" className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-pink-600 hover:bg-pink-700 text-white text-xs font-bold min-h-[42px]">
              <Save className="w-4 h-4" aria-hidden="true" />
              Save Live Egg Rates
            </button>
          )}
        </form>

        <div className="lg:col-span-7 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 flex flex-col gap-3">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Trophy className="w-4 h-4 text-amber-500" aria-hidden="true" />
            Top Egg Sellers
          </h3>
          <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
            {sellerRows.map((r, idx) => (
              <div key={r.username} className="py-2.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`w-6 h-6 rounded-lg text-[10px] font-extrabold flex items-center justify-center shrink-0 ${
                      idx === 0
                        ? 'bg-amber-100 text-amber-800'
                        : idx === 1
                          ? 'bg-slate-200 text-slate-700'
                          : idx === 2
                            ? 'bg-orange-100 text-orange-800'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <span className="font-semibold text-slate-800 dark:text-white truncate">
                    @{r.username}
                  </span>
                </div>
                <div className="flex items-center gap-3 shrink-0 tabular-nums">
                  <span className="text-slate-500 inline-flex items-center gap-1">
                    <Egg className="w-3 h-3 text-amber-500" aria-hidden="true" />
                    {r.sold}
                  </span>
                  <span className="font-bold text-emerald-600 min-w-[72px] text-right">
                    {formatRupees(r.earnings)}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {eggWithdrawals.length > 0 && (
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800">
              <p className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-2 flex items-center gap-1.5">
                <ArrowUpFromLine className="w-3.5 h-3.5 text-orange-600" aria-hidden="true" />
                Linked Egg-Sale Withdrawals ({eggWithdrawals.length})
              </p>
              <div className="flex flex-col gap-1.5 text-[11px]">
                {eggWithdrawals.slice(0, 4).map((w) => (
                  <div key={w.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 px-3 py-2">
                    <span className="text-slate-600 dark:text-slate-300">
                      {w.providerLabel} · <span className="font-mono">{w.accountNumber}</span>
                    </span>
                    <span className="font-bold text-slate-900 dark:text-white tabular-nums">
                      {formatRupees(w.amount)} ·{' '}
                      <span className={w.status === 'Approved' ? 'text-emerald-600' : w.status === 'Rejected' ? 'text-rose-600' : 'text-amber-600'}>
                        {w.status}
                      </span>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
