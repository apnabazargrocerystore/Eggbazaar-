import { useMemo, useState } from 'react';
import {
  Activity,
  AlertCircle,
  ArrowDownToLine,
  ArrowRight,
  ArrowUpFromLine,
  BarChart3,
  Bird,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Clock,
  Crown,
  Egg,
  Eye,
  History,
  Landmark,
  LayoutDashboard,
  Percent,
  ShieldAlert,
  ShieldCheck,
  TrendingUp,
  UserPlus,
  Users,
  Wallet,
  Wrench,
  X,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useFarm } from '../../context/FarmContext';
import { formatRupees } from '../../data/assets';

interface Props {
  onJump: (page: string) => void;
}

function getActionMeta(action: string) {
  const key = action.toUpperCase();
  if (key.includes('BAN'))
    return {
      icon: ShieldAlert,
      cls: 'bg-rose-100 text-rose-600 dark:bg-rose-950/60 dark:text-rose-300',
    };
  if (key.includes('DEPOSIT'))
    return {
      icon: ArrowDownToLine,
      cls: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-300',
    };
  if (key.includes('WITHDRAW'))
    return {
      icon: ArrowUpFromLine,
      cls: 'bg-orange-100 text-orange-600 dark:bg-orange-950/60 dark:text-orange-300',
    };
  if (key.includes('BALANCE') || key.includes('WALLET'))
    return {
      icon: Wallet,
      cls: 'bg-teal-100 text-teal-600 dark:bg-teal-950/60 dark:text-teal-300',
    };
  if (key.includes('MAINT'))
    return {
      icon: Wrench,
      cls: 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300',
    };
  if (key.includes('VIEW'))
    return {
      icon: Eye,
      cls: 'bg-indigo-100 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-300',
    };
  return {
    icon: History,
    cls: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
  };
}

export function AdminDashboardSection({ onJump }: Props) {
  const { state, activeAdmin, totalActiveHens, totalEggsCollected } = useFarm();
  const [range, setRange] = useState<'daily' | 'weekly' | 'monthly'>('daily');
  const [dateFilter, setDateFilter] = useState('');

  const metrics = useMemo(() => {
    const adminUsernames = new Set(state.adminUsers.map((u) => u.username.toLowerCase()));
    const isAdminProfile = state.adminAccounts.some(
      (a) => a.email.toLowerCase() === (state.profile.email ?? '').toLowerCase()
    );
    const includeCurrent =
      state.profile.username.trim() !== '' &&
      state.profile.username !== 'amira_farm' &&
      !isAdminProfile &&
      !adminUsernames.has(state.profile.username.toLowerCase());

    const allUsers = [
      ...(includeCurrent
        ? [
            {
              username: state.profile.username,
              walletBalance: state.walletBalance,
              status: state.currentUserBan?.banned ? 'Banned' : 'Active',
              hens: totalActiveHens,
              eggsSold: state.eggsSold,
              eggsCollected: totalEggsCollected,
              totalWithdrawn: state.totalWithdrawn,
              joinedDate: state.profile.joinedDate,
            },
          ]
        : []),
      ...state.adminUsers,
    ];
    const allDeposits = [...state.depositRequests, ...state.adminDeposits].filter(
      (d) => !['dep-seed-1', 'adep-101', 'adep-102', 'adep-103'].includes(d.id)
    );
    const allWithdrawals = [...state.withdrawalRequests, ...state.adminWithdrawals].filter(
      (w) => !['wd-seed-1', 'awd-201', 'awd-202'].includes(w.id)
    );

    const approvedDeposits = allDeposits.filter((d) => d.status === 'Approved');
    const approvedWithdrawals = allWithdrawals.filter((w) => w.status === 'Approved');
    const pendingDepositsList = allDeposits.filter((d) => d.status === 'Pending');
    const pendingWithdrawalsList = allWithdrawals.filter((w) => w.status === 'Pending');

    const totalDeposits = approvedDeposits.reduce((s, d) => s + d.amount, 0);
    const totalWithdrawals = approvedWithdrawals.reduce((s, w) => s + w.amount, 0);
    const pendingDepositsAmt = pendingDepositsList.reduce((s, d) => s + d.amount, 0);
    const pendingWithdrawalsAmt = pendingWithdrawalsList.reduce((s, w) => s + w.amount, 0);
    const totalLiability = allUsers.reduce((s, u) => s + u.walletBalance, 0);
    const netCash = totalDeposits - totalWithdrawals;
    const hensSold = allUsers.reduce((s, u) => s + u.hens, 0);
    const eggsSold = allUsers.reduce((s, u) => s + u.eggsSold, 0);

    const avgDeposit =
      approvedDeposits.length > 0 ? Math.round(totalDeposits / approvedDeposits.length) : 0;
    const avgWithdrawal =
      approvedWithdrawals.length > 0
        ? Math.round(totalWithdrawals / approvedWithdrawals.length)
        : 0;
    const depositApprovalRate =
      allDeposits.length > 0
        ? Math.round((approvedDeposits.length / allDeposits.length) * 100)
        : 0;
    const reserveCoverage =
      totalLiability > 0 ? Math.min(100, Math.round((Math.max(0, netCash) / totalLiability) * 100)) : 0;

    const todayStr = new Date().toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
    const depositsToday = approvedDeposits
      .filter((d) => (d.reviewedAt ?? d.createdAt).includes(todayStr))
      .reduce((s, d) => s + d.amount, 0);
    const withdrawalsToday = approvedWithdrawals
      .filter((w) => (w.reviewedAt ?? w.createdAt).includes(todayStr))
      .reduce((s, w) => s + w.amount, 0);

    return {
      totalUsers: allUsers.length,
      newToday: allUsers.filter((u) => 'joinedDate' in u && String(u.joinedDate).includes(todayStr))
        .length,
      activeUsers: allUsers.filter((u) => u.status === 'Active').length,
      totalDeposits,
      depositsToday,
      totalWithdrawals,
      withdrawalsToday,
      pendingRequests: pendingDepositsList.length + pendingWithdrawalsList.length,
      pendingDeposits: pendingDepositsList.length,
      pendingWithdrawals: pendingWithdrawalsList.length,
      pendingDepositsAmt,
      pendingWithdrawalsAmt,
      hensSold,
      eggsSold,
      eggsProduced: allUsers.reduce((s, u) => s + u.eggsCollected, 0),
      totalLiability,
      netCash,
      avgDeposit,
      avgWithdrawal,
      depositApprovalRate,
      reserveCoverage,
      approvedDeposits,
      approvedWithdrawals,
    };
  }, [state, totalActiveHens, totalEggsCollected]);

  const chartData = useMemo(() => {
    // Build real series strictly from approved deposits, withdrawals, and egg activity
    const buckets = new Map<string, { name: string; deposits: number; withdrawals: number; eggs: number }>();

    const getBucketKey = (rawTs: string): string => {
      const datePart = rawTs.split('·')[0]?.trim() || rawTs;
      if (range === 'monthly') {
        const parts = datePart.split(' ');
        return parts.length >= 2 ? parts[1] : datePart;
      }
      if (range === 'weekly') {
        const dayNum = parseInt(datePart, 10);
        if (!Number.isNaN(dayNum)) {
          return `Wk ${Math.min(4, Math.ceil(dayNum / 7))}`;
        }
      }
      return datePart.slice(0, 6) || 'Live';
    };

    const ensureBucket = (key: string) => {
      let existing = buckets.get(key);
      if (!existing) {
        existing = { name: key, deposits: 0, withdrawals: 0, eggs: 0 };
        buckets.set(key, existing);
      }
      return existing;
    };

    metrics.approvedDeposits.forEach((d) => {
      const b = ensureBucket(getBucketKey(d.reviewedAt ?? d.createdAt));
      b.deposits += d.amount;
    });
    metrics.approvedWithdrawals.forEach((w) => {
      const b = ensureBucket(getBucketKey(w.reviewedAt ?? w.createdAt));
      b.withdrawals += w.amount;
    });
    state.transactions
      .filter(
        (t) =>
          (t.type === 'harvest' || t.type === 'sale') &&
          !['tx-100', 'tx-101', 'tx-102', 'tx-103', 'tx-104', 'tx-105'].includes(t.id)
      )
      .forEach((t) => {
        const b = ensureBucket(getBucketKey(t.timestamp));
        const match = t.amountLabel.match(/\d+/);
        if (t.type === 'harvest' && match) b.eggs += Number(match[0]);
      });

    if (buckets.size === 0) {
      const todayLabel = new Date().toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
      });
      return [{ name: todayLabel, deposits: 0, withdrawals: 0, eggs: 0 }];
    }

    return Array.from(buckets.values()).slice(-7);
  }, [metrics.approvedDeposits, metrics.approvedWithdrawals, range, state.transactions]);

  const kpiCards = [
    {
      label: 'Total Users',
      value: metrics.totalUsers,
      sub: `${metrics.activeUsers} active accounts`,
      icon: Users,
      accent: 'from-pink-500 to-rose-600',
      tint: 'bg-pink-50 text-pink-600 dark:bg-pink-950/60 dark:text-pink-300',
      go: 'users',
    },
    {
      label: 'New Signups',
      value: metrics.newToday,
      sub: 'Joined today',
      icon: UserPlus,
      accent: 'from-indigo-500 to-violet-600',
      tint: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-300',
      go: 'users',
    },
    {
      label: 'Active Users',
      value: metrics.activeUsers,
      sub: 'Verified & unbanned',
      icon: Activity,
      accent: 'from-emerald-500 to-teal-600',
      tint: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-300',
      go: 'users',
    },
    {
      label: 'Total Deposits',
      value: formatRupees(metrics.totalDeposits),
      sub: `Today: ${formatRupees(metrics.depositsToday)}`,
      icon: ArrowDownToLine,
      accent: 'from-teal-500 to-emerald-600',
      tint: 'bg-teal-50 text-teal-600 dark:bg-teal-950/60 dark:text-teal-300',
      go: 'deposits',
    },
    {
      label: 'Total Withdrawals',
      value: formatRupees(metrics.totalWithdrawals),
      sub: `Today: ${formatRupees(metrics.withdrawalsToday)}`,
      icon: ArrowUpFromLine,
      accent: 'from-orange-500 to-amber-600',
      tint: 'bg-orange-50 text-orange-600 dark:bg-orange-950/60 dark:text-orange-300',
      go: 'withdrawals',
    },
    {
      label: 'Pending Queue',
      value: metrics.pendingRequests,
      sub: `${metrics.pendingDeposits} dep · ${metrics.pendingWithdrawals} wd`,
      icon: Clock,
      accent: 'from-amber-400 to-orange-500',
      tint: 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-300',
      go: metrics.pendingDeposits >= metrics.pendingWithdrawals ? 'deposits' : 'withdrawals',
    },
    {
      label: 'Hens Sold',
      value: metrics.hensSold,
      sub: `${state.henCatalog.length} catalog plans`,
      icon: Bird,
      accent: 'from-fuchsia-500 to-pink-600',
      tint: 'bg-fuchsia-50 text-fuchsia-600 dark:bg-fuchsia-950/60 dark:text-fuchsia-300',
      go: 'hens',
    },
    {
      label: 'Eggs Sold',
      value: metrics.eggsSold,
      sub: `${metrics.eggsProduced} produced`,
      icon: Egg,
      accent: 'from-yellow-400 to-amber-500',
      tint: 'bg-yellow-50 text-amber-600 dark:bg-yellow-950/60 dark:text-amber-300',
      go: 'eggs',
    },
    {
      label: 'User Balances',
      value: formatRupees(metrics.totalLiability),
      sub: 'Total liability',
      icon: Wallet,
      accent: 'from-rose-500 to-red-600',
      tint: 'bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-300',
      go: 'reports',
    },
    {
      label: 'Net Cash Position',
      value: formatRupees(metrics.netCash),
      sub: 'Deposits − Payouts',
      icon: Landmark,
      accent: metrics.netCash >= 0 ? 'from-emerald-500 to-green-600' : 'from-rose-500 to-red-600',
      tint:
        metrics.netCash >= 0
          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
          : 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300',
      go: 'reports',
    },
  ];

  const recentActivity = state.auditLogs
    .filter((l) => !['aud-1001', 'aud-1002'].includes(l.id))
    .slice(0, 6)
    .filter((log) => {
      if (!dateFilter) return true;
      return log.timestamp.toLowerCase().includes(dateFilter.toLowerCase());
    });

  const maintOn = Boolean(state.adminSettings.maintenance?.enabled);

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      {/* Executive Owner Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-pink-950 to-rose-950 text-white p-4 sm:p-6 shadow-xl">
        <div
          className="absolute -right-12 -top-12 w-52 h-52 rounded-full bg-pink-500/20 blur-3xl pointer-events-none"
          aria-hidden="true"
        />
        <div
          className="absolute left-1/3 -bottom-16 w-48 h-48 rounded-full bg-emerald-500/10 blur-3xl pointer-events-none"
          aria-hidden="true"
        />

        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-gradient-to-br from-pink-500 to-rose-500 flex items-center justify-center shadow-lg shrink-0 ring-2 ring-white/20">
              <Crown className="w-6 h-6 sm:w-7 sm:h-7 text-white" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/15 text-[10px] font-extrabold uppercase tracking-wider text-pink-200">
                  <ShieldCheck className="w-3 h-3" aria-hidden="true" />
                  Main Admin Control
                </span>
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                    maintOn
                      ? 'bg-amber-400/20 text-amber-200'
                      : 'bg-emerald-400/20 text-emerald-200'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      maintOn ? 'bg-amber-300' : 'bg-emerald-300'
                    }`}
                  />
                  {maintOn ? 'Maintenance ON' : 'Platform Live'}
                </span>
              </div>
              <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight mt-1.5 leading-tight">
                Welcome back, {activeAdmin.name}
              </h2>
              <p className="text-xs sm:text-sm text-pink-100/80 mt-0.5">
                Full owner overview of deposits, payouts, hens, eggs &amp; user wallets.
              </p>
            </div>
          </div>

          {/* Quick Action Buttons */}
          <div className="grid grid-cols-2 sm:flex flex-wrap gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onJump('deposits')}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold transition shadow-md min-h-[42px]"
            >
              <ArrowDownToLine className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Deposits</span>
              {metrics.pendingDeposits > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-slate-950/20 text-[10px] tabular-nums">
                  {metrics.pendingDeposits}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => onJump('withdrawals')}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold transition shadow-md min-h-[42px]"
            >
              <ArrowUpFromLine className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Withdrawals</span>
              {metrics.pendingWithdrawals > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-slate-950/20 text-[10px] tabular-nums">
                  {metrics.pendingWithdrawals}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => onJump('users')}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/20 text-xs font-bold transition min-h-[42px]"
            >
              <Users className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Users</span>
            </button>
            <button
              type="button"
              onClick={() => onJump('eggs')}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/20 text-xs font-bold transition min-h-[42px]"
            >
              <Egg className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Rates</span>
            </button>
          </div>
        </div>
      </section>

      {/* Pending Action Alert Strip */}
      {metrics.pendingRequests > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
          {metrics.pendingDeposits > 0 && (
            <button
              type="button"
              onClick={() => onJump('deposits')}
              className="flex items-center justify-between gap-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 px-4 py-3 text-left hover:border-emerald-400 transition"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                  <ArrowDownToLine className="w-4 h-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-emerald-900 dark:text-emerald-200">
                    {metrics.pendingDeposits} Pending Deposit{metrics.pendingDeposits > 1 ? 's' : ''}
                  </p>
                  <p className="text-[11px] font-semibold text-emerald-700/80 dark:text-emerald-300/80 tabular-nums truncate">
                    Waiting review · {formatRupees(metrics.pendingDepositsAmt)}
                  </p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
            </button>
          )}
          {metrics.pendingWithdrawals > 0 && (
            <button
              type="button"
              onClick={() => onJump('withdrawals')}
              className="flex items-center justify-between gap-3 rounded-2xl bg-orange-50 dark:bg-orange-950/40 border border-orange-200 dark:border-orange-800 px-4 py-3 text-left hover:border-orange-400 transition"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-9 h-9 rounded-xl bg-orange-600 text-white flex items-center justify-center shrink-0">
                  <ArrowUpFromLine className="w-4 h-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-orange-900 dark:text-orange-200">
                    {metrics.pendingWithdrawals} Pending Withdrawal{metrics.pendingWithdrawals > 1 ? 's' : ''}
                  </p>
                  <p className="text-[11px] font-semibold text-orange-700/80 dark:text-orange-300/80 tabular-nums truncate">
                    Ready to pay · {formatRupees(metrics.pendingWithdrawalsAmt)}
                  </p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-orange-700 shrink-0" aria-hidden="true" />
            </button>
          )}
        </div>
      )}

      {/* Filters Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-center gap-2">
          <LayoutDashboard className="w-4 h-4 text-pink-600" aria-hidden="true" />
          <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
            Live Platform Metrics
          </h3>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <div className="relative flex-1 sm:flex-initial">
            <Calendar
              className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="text"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              placeholder="Filter activity date"
              className="w-full sm:w-44 pl-8 pr-7 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-pink-500"
            />
            {dateFilter && (
              <button
                type="button"
                onClick={() => setDateFilter('')}
                aria-label="Clear date filter"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
          <div className="grid grid-cols-3 sm:inline-flex rounded-xl bg-slate-200/70 dark:bg-slate-800 p-1 gap-1">
            {(['daily', 'weekly', 'monthly'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRange(r)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize transition ${
                  range === r
                    ? 'bg-white dark:bg-slate-900 text-pink-600 shadow-sm'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 10 Realtime KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-2.5 sm:gap-3.5">
        {kpiCards.map((c) => {
          const Icon = c.icon;
          return (
            <button
              key={c.label}
              type="button"
              onClick={() => onJump(c.go)}
              className="group relative overflow-hidden text-left rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3 sm:p-4 hover:border-pink-400 dark:hover:border-pink-700 hover:shadow-md transition flex flex-col gap-2 min-w-0"
            >
              <span
                className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${c.accent} opacity-80`}
                aria-hidden="true"
              />
              <div className="flex items-start justify-between gap-2 pt-0.5">
                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 leading-tight line-clamp-2">
                  {c.label}
                </span>
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${c.tint}`}
                >
                  <Icon className="w-4 h-4" aria-hidden="true" />
                </div>
              </div>
              <span className="text-base sm:text-xl font-extrabold text-slate-900 dark:text-white tabular-nums truncate">
                {c.value}
              </span>
              <div className="flex items-center justify-between gap-1 text-[10px] font-semibold text-slate-400 dark:text-slate-500">
                <span className="truncate">{c.sub}</span>
                <ChevronRight
                  className="w-3.5 h-3.5 shrink-0 opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 transition"
                  aria-hidden="true"
                />
              </div>
            </button>
          );
        })}
      </div>

      {/* Charts + Financial Health Insights */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 sm:gap-4">
        <div className="lg:col-span-7 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3.5 sm:p-4 shadow-sm min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <span className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 flex items-center justify-center">
                <TrendingUp className="w-4 h-4" aria-hidden="true" />
              </span>
              Deposits vs Withdrawals
            </h3>
            <div className="flex items-center gap-3 text-[10px] font-bold">
              <span className="inline-flex items-center gap-1 text-emerald-600">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                Deposits
              </span>
              <span className="inline-flex items-center gap-1 text-orange-600">
                <span className="w-2.5 h-2.5 rounded-full bg-orange-500" />
                Withdrawals
              </span>
            </div>
          </div>
          <div className="h-56 sm:h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 5, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#cbd5e1" opacity={0.35} />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="deposits"
                  stroke="#10b981"
                  strokeWidth={2}
                  fill="#10b981"
                  fillOpacity={0.18}
                  name="Deposits (PKR)"
                />
                <Area
                  type="monotone"
                  dataKey="withdrawals"
                  stroke="#f97316"
                  strokeWidth={2}
                  fill="#f97316"
                  fillOpacity={0.18}
                  name="Withdrawals (PKR)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 flex flex-col gap-3.5 sm:gap-4 min-w-0">
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3.5 sm:p-4 shadow-sm">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span className="w-8 h-8 rounded-xl bg-pink-50 dark:bg-pink-950/60 text-pink-600 flex items-center justify-center">
                  <BarChart3 className="w-4 h-4" aria-hidden="true" />
                </span>
                Eggs Sold Trend
              </h3>
              <span className="text-[10px] font-bold uppercase text-slate-400 px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800">
                {range}
              </span>
            </div>
            <div className="h-44 sm:h-48 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 5, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#cbd5e1" opacity={0.35} />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip />
                  <Bar dataKey="eggs" fill="#db2777" radius={[8, 8, 0, 0]} name="Eggs Sold" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Financial Health Snapshot */}
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3.5 sm:p-4 shadow-sm grid grid-cols-2 gap-2.5 text-xs">
            <div className="rounded-xl bg-emerald-50/70 dark:bg-emerald-950/40 p-2.5">
              <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300 inline-flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                Approval Rate
              </span>
              <p className="text-base font-extrabold text-slate-900 dark:text-white tabular-nums mt-0.5">
                {metrics.depositApprovalRate}%
              </p>
            </div>
            <div className="rounded-xl bg-indigo-50/70 dark:bg-indigo-950/40 p-2.5">
              <span className="text-[10px] font-bold text-indigo-700 dark:text-indigo-300 inline-flex items-center gap-1">
                <Percent className="w-3 h-3" aria-hidden="true" />
                Reserve Cover
              </span>
              <p className="text-base font-extrabold text-slate-900 dark:text-white tabular-nums mt-0.5">
                {metrics.reserveCoverage}%
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-2.5">
              <span className="text-[10px] font-bold text-slate-500 inline-flex items-center gap-1">
                <ArrowDownToLine className="w-3 h-3 text-teal-600" aria-hidden="true" />
                Avg Deposit
              </span>
              <p className="text-sm font-extrabold text-slate-900 dark:text-white tabular-nums mt-0.5">
                {formatRupees(metrics.avgDeposit)}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-2.5">
              <span className="text-[10px] font-bold text-slate-500 inline-flex items-center gap-1">
                <ArrowUpFromLine className="w-3 h-3 text-orange-600" aria-hidden="true" />
                Avg Payout
              </span>
              <p className="text-sm font-extrabold text-slate-900 dark:text-white tabular-nums mt-0.5">
                {formatRupees(metrics.avgWithdrawal)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Activity Feed */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3.5 sm:p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <span className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 text-pink-600 flex items-center justify-center">
              <History className="w-4 h-4" aria-hidden="true" />
            </span>
            Recent Main Admin Activity
          </h3>
          <button
            type="button"
            onClick={() => onJump('settings')}
            className="inline-flex items-center gap-1 text-xs font-bold text-pink-600 hover:underline"
          >
            Full Audit Log
            <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
        {recentActivity.length === 0 ? (
          <div className="py-8 flex flex-col items-center gap-2 text-center text-slate-400">
            <AlertCircle className="w-7 h-7 opacity-40" aria-hidden="true" />
            <p className="text-xs font-medium">
              {dateFilter
                ? 'No activity matches this date filter.'
                : 'No real admin activity yet.'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {recentActivity.map((log) => {
              const meta = getActionMeta(log.action);
              const ActIcon = meta.icon;
              return (
                <div key={log.id} className="py-3 flex items-start justify-between gap-3 text-xs">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <span
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${meta.cls}`}
                    >
                      <ActIcon className="w-4 h-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900 dark:text-white break-words">
                        {log.action}{' '}
                        <span className="font-semibold text-pink-600">· {log.targetLabel}</span>
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 break-words">
                        By <strong>{log.actorName}</strong> (Main Admin) — {log.reason}
                      </p>
                      <span className="sm:hidden inline-flex items-center gap-1 text-[10px] font-mono text-slate-400 mt-1">
                        <Clock className="w-3 h-3" aria-hidden="true" />
                        {log.timestamp}
                      </span>
                    </div>
                  </div>
                  <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-mono text-slate-400 shrink-0">
                    <Clock className="w-3 h-3" aria-hidden="true" />
                    {log.timestamp}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
