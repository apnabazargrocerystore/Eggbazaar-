import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownToLine,
  ArrowUpFromLine,
  BadgeCheck,
  Banknote,
  Building2,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  Egg,
  FileCheck2,
  Hash,
  Image as ImageIcon,
  Landmark,
  Percent,
  Phone,
  Receipt,
  RefreshCw,
  Search,
  ShieldAlert,
  Smartphone,
  User,
  Wallet,
  X,
  XCircle,
} from 'lucide-react';
import { useFarm } from '../../context/FarmContext';
import { formatRupees } from '../../data/assets';
import type { RequestStatus } from '../../types/farm';
import type { AdminConfirmConfig } from './AdminConfirmModal';

interface Props {
  mode: 'deposits' | 'withdrawals';
  canProcess: boolean;
  onConfirm: (cfg: AdminConfirmConfig) => void;
}

function getProviderMeta(provider: string) {
  const p = provider.toLowerCase();
  if (p.includes('bank') || p.includes('meezan') || p.includes('hbl') || p.includes('ubl')) {
    return {
      icon: Landmark,
      bg: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-300',
      group: 'bank',
    };
  }
  if (p.includes('easy')) {
    return {
      icon: Smartphone,
      bg: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-300',
      group: 'easypaisa',
    };
  }
  if (p.includes('jazz')) {
    return {
      icon: Smartphone,
      bg: 'bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-300',
      group: 'jazzcash',
    };
  }
  return {
    icon: Building2,
    bg: 'bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-300',
    group: 'other',
  };
}

function normalizePkPhone11(raw?: string): string {
  const digits = (raw ?? '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('92')) return `0${digits.slice(2)}`;
  if (digits.length === 10 && digits.startsWith('3')) return `0${digits}`;
  return digits;
}

export function AdminFinanceSection({ mode, canProcess, onConfirm }: Props) {
  const {
    state,
    showToast,
    refreshCloudData,
    adminApproveDepositWithAudit,
    adminRejectDepositWithReason,
    adminApproveWithdrawalWithRef,
    adminRejectWithdrawalWithReason,
  } = useFarm();

  const [tab, setTab] = useState<RequestStatus>('Pending');
  const [search, setSearch] = useState('');
  const [providerFilter, setProviderFilter] = useState<'all' | 'easypaisa' | 'jazzcash' | 'bank'>('all');
  const [previewImg, setPreviewImg] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [lastAction, setLastAction] = useState<{
    tone: 'success' | 'danger';
    message: string;
    targetTab: RequestStatus;
  } | null>(null);

  const handleRefresh = async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      const res = await refreshCloudData();
      if (res.error) {
        showToast('Could not reach live database. Please check internet.', 'error');
      } else {
        showToast(`Synced latest ${mode} live.`, 'success');
      }
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    setLastAction(null);
    setTab('Pending');
    setSearch('');
    setProviderFilter('all');
  }, [mode]);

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
        // Ignore clipboard errors in restricted frames
      }
      document.body.removeChild(textarea);
    }
    setCopiedKey(key);
    showToast(`${label} copied`, 'info');
    window.setTimeout(() => setCopiedKey(null), 1600);
  };

  // Lookup map so every deposit/withdrawal shows the user's real full name, phone & email
  const userLookup = useMemo(() => {
    const map = new Map<string, { displayName: string; phone: string; email: string }>();
    map.set(state.profile.username.toLowerCase(), {
      displayName: state.profile.displayName,
      phone: state.profile.phone ?? '—',
      email: state.profile.email ?? '—',
    });
    state.adminUsers.forEach((u) => {
      map.set(u.username.toLowerCase(), {
        displayName: u.displayName,
        phone: u.phone || '—',
        email: u.email || '—',
      });
    });
    return map;
  }, [state.adminUsers, state.profile]);

  const deposits = useMemo(() => {
    const resolveUsername = (d: {
      username?: string;
      senderName?: string;
      senderNumber?: string;
    }): string => {
      if (d.username?.trim()) return d.username.trim();
      const phone = normalizePkPhone11(d.senderNumber);
      if (phone.length === 11) {
        const byPhone = state.adminUsers.find((u) => normalizePkPhone11(u.phone) === phone);
        if (byPhone) return byPhone.username;
      }
      const name = d.senderName?.trim().toLowerCase() ?? '';
      if (name) {
        const byName = state.adminUsers.find(
          (u) => u.displayName.trim().toLowerCase() === name
        );
        if (byName) return byName.username;
      }
      return state.profile.username;
    };

    const merged = [
      ...state.depositRequests
        .filter((d) => d.id !== 'dep-seed-1')
        .map((d) => {
          const uname = resolveUsername(d);
          return {
            ...d,
            username: uname,
            isCurrentUser: uname.toLowerCase() === state.profile.username.toLowerCase(),
          };
        }),
      ...state.adminDeposits
        .filter((d) => !['adep-101', 'adep-102', 'adep-103'].includes(d.id))
        .map((d) => ({ ...d, isCurrentUser: false })),
    ];
    const tidCounts: Record<string, number> = {};
    merged.forEach((d) => {
      const key = d.tid.trim().toLowerCase();
      tidCounts[key] = (tidCounts[key] ?? 0) + 1;
    });
    return { list: merged, tidCounts };
  }, [state.adminDeposits, state.adminUsers, state.depositRequests, state.profile.username]);

  const withdrawals = useMemo(() => {
    const ownerKey = state.profile.username.trim().toLowerCase();
    const resolveOwnerUsername = (w: {
      username?: string;
      accountNumber?: string;
      accountTitle?: string;
    }) => {
      const explicit = (w.username ?? '').trim().toLowerCase();
      if (explicit) {
        const hit = state.adminUsers.find((u) => u.username.trim().toLowerCase() === explicit);
        if (hit) return { username: hit.username, isCurrentUser: false };
        if (explicit === ownerKey) return { username: state.profile.username, isCurrentUser: true };
        return { username: w.username!, isCurrentUser: false };
      }
      const phone11 = normalizePkPhone11(w.accountNumber);
      if (phone11) {
        const hit = state.adminUsers.find((u) => normalizePkPhone11(u.phone) === phone11);
        if (hit) return { username: hit.username, isCurrentUser: false };
        if (normalizePkPhone11(state.profile.phone) === phone11) {
          return { username: state.profile.username, isCurrentUser: true };
        }
      }
      const titleLow = (w.accountTitle ?? '').trim().toLowerCase();
      if (titleLow) {
        const hit = state.adminUsers.find(
          (u) => (u.displayName ?? '').trim().toLowerCase() === titleLow
        );
        if (hit) return { username: hit.username, isCurrentUser: false };
      }
      return { username: state.profile.username, isCurrentUser: true };
    };

    const byId = new Map<string, (typeof state.adminWithdrawals)[number] & { isCurrentUser: boolean }>();
    const list: Array<(typeof state.adminWithdrawals)[number] & { isCurrentUser: boolean }> = [];
    for (const w of state.withdrawalRequests) {
      if (w.id === 'wd-seed-1') continue;
      const owner = resolveOwnerUsername(w);
      const entry = {
        ...w,
        username: owner.username,
        isCurrentUser: owner.isCurrentUser,
      };
      byId.set(w.id, entry);
      list.push(entry);
    }
    for (const w of state.adminWithdrawals) {
      if (['awd-201', 'awd-202'].includes(w.id) || byId.has(w.id)) continue;
      const owner = resolveOwnerUsername(w);
      const entry = {
        ...w,
        username: owner.username,
        isCurrentUser: owner.isCurrentUser,
      };
      byId.set(w.id, entry);
      list.push(entry);
    }
    return list;
  }, [state.adminUsers, state.adminWithdrawals, state.withdrawalRequests, state.profile.phone, state.profile.username]);

  const items = mode === 'deposits' ? deposits.list : withdrawals;

  const counts: Record<RequestStatus, number> = {
    Pending: items.filter((i) => i.status === 'Pending').length,
    Approved: items.filter((i) => i.status === 'Approved').length,
    Rejected: items.filter((i) => i.status === 'Rejected').length,
  };
  const totals: Record<RequestStatus, number> = {
    Pending: items.filter((i) => i.status === 'Pending').reduce((s, i) => s + i.amount, 0),
    Approved: items.filter((i) => i.status === 'Approved').reduce((s, i) => s + i.amount, 0),
    Rejected: items.filter((i) => i.status === 'Rejected').reduce((s, i) => s + i.amount, 0),
  };
  const grandTotal = totals.Pending + totals.Approved + totals.Rejected;
  const approvalPct =
    items.length > 0 ? Math.round((counts.Approved / items.length) * 100) : 0;

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (item.status !== tab) return false;
      if (providerFilter !== 'all') {
        const meta = getProviderMeta(item.providerLabel);
        if (meta.group !== providerFilter) return false;
      }
      if (q) {
        const info = userLookup.get(item.username.toLowerCase());
        const hay =
          'tid' in item
            ? `${item.username} ${info?.displayName ?? ''} ${item.senderName ?? ''} ${item.tid} ${item.providerLabel} ${item.senderNumber ?? ''} ${item.id}`
            : `${item.username} ${info?.displayName ?? ''} ${item.accountTitle} ${item.accountNumber} ${item.providerLabel} ${item.bankName ?? ''} ${item.payoutRef ?? ''} ${item.id}`;
        if (!hay.toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [items, providerFilter, search, tab, userLookup]);

  const isDeposit = mode === 'deposits';
  const HeaderIcon = isDeposit ? ArrowDownToLine : ArrowUpFromLine;

  const tabs: Array<{
    id: RequestStatus;
    icon: typeof Clock;
    activeText: string;
    bar: string;
    leftBorder: string;
  }> = [
    {
      id: 'Pending',
      icon: Clock,
      activeText: 'text-amber-600 dark:text-amber-400',
      bar: 'bg-amber-500',
      leftBorder: 'border-l-amber-500',
    },
    {
      id: 'Approved',
      icon: CheckCircle2,
      activeText: 'text-emerald-600 dark:text-emerald-400',
      bar: 'bg-emerald-500',
      leftBorder: 'border-l-emerald-500',
    },
    {
      id: 'Rejected',
      icon: XCircle,
      activeText: 'text-rose-600 dark:text-rose-400',
      bar: 'bg-rose-500',
      leftBorder: 'border-l-rose-500',
    },
  ];

  const statusMeta = tabs.find((t) => t.id === tab)!;

  return (
    <div className="flex flex-col gap-4">
      {/* Executive Header Banner */}
      <section
        className={`relative overflow-hidden rounded-3xl p-4 sm:p-5 text-white shadow-lg bg-gradient-to-br ${
          isDeposit
            ? 'from-emerald-700 via-teal-700 to-slate-900'
            : 'from-orange-600 via-amber-600 to-slate-900'
        }`}
      >
        <div className="absolute -right-10 -top-10 w-44 h-44 rounded-full bg-white/15 blur-2xl pointer-events-none" />
        <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center shrink-0 ring-1 ring-white/30">
              <HeaderIcon className="w-6 h-6 text-white" aria-hidden="true" />
            </div>
            <div>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/15 text-[10px] font-extrabold uppercase tracking-wider">
                <BadgeCheck className="w-3 h-3" aria-hidden="true" />
                {isDeposit ? 'Inbound Funds Control' : 'Outbound Payout Control'}
              </span>
              <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight mt-1">
                {isDeposit ? 'Deposit Requests' : 'Withdrawal Requests'}
              </h2>
              <p className="text-xs text-white/85 mt-0.5">
                {isDeposit
                  ? 'Full user name, account holder name, account type, sender number & TID on every request.'
                  : 'Full user name, account holder title, account type, account # & net payout details.'}
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => void handleRefresh()}
              disabled={refreshing}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-2xl bg-white/20 hover:bg-white/30 backdrop-blur border border-white/25 text-white text-xs font-extrabold transition min-h-[42px] disabled:opacity-60"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              {refreshing ? 'Syncing...' : 'Refresh'}
            </button>
            <div className="rounded-2xl bg-slate-950/25 backdrop-blur border border-white/15 px-4 py-3 flex items-center gap-4">
              <div>
                <span className="text-[10px] font-bold uppercase text-white/70 block">
                  Total Volume
                </span>
                <strong className="text-lg font-extrabold tabular-nums">
                  {formatRupees(grandTotal)}
                </strong>
              </div>
              <div className="h-8 w-px bg-white/20" />
              <div>
                <span className="text-[10px] font-bold uppercase text-white/70 block">
                  Approved
                </span>
                <strong className="text-lg font-extrabold tabular-nums">
                  {approvalPct}%
                </strong>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* KPI Status Cards */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-3.5">
        {tabs.map(({ id, icon: TIcon, activeText, bar }) => {
          const pct = grandTotal > 0 ? Math.round((totals[id] / grandTotal) * 100) : 0;
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`text-left rounded-2xl border p-3 sm:p-4 transition flex flex-col gap-1.5 ${
                active
                  ? 'bg-white dark:bg-slate-900 border-pink-500 shadow-md ring-1 ring-pink-200 dark:ring-pink-900'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between gap-1.5">
                <span
                  className={`text-[10px] sm:text-xs font-extrabold uppercase inline-flex items-center gap-1 truncate ${
                    active ? activeText : 'text-slate-500'
                  }`}
                >
                  <TIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  {id}
                </span>
                <span className="px-1.5 py-0.5 rounded-full text-[10px] font-extrabold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 tabular-nums shrink-0">
                  {counts[id]}
                </span>
              </div>
              <strong className="text-sm sm:text-lg font-extrabold text-slate-900 dark:text-white tabular-nums truncate">
                {formatRupees(totals[id])}
              </strong>
              <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden mt-0.5">
                <div
                  className={`h-full rounded-full ${bar} transition-all`}
                  style={{ width: `${Math.max(active ? 8 : 0, pct)}%` }}
                />
              </div>
            </button>
          );
        })}
      </div>

      {/* Instant Action Confirmation Banner */}
      {lastAction && (
        <div
          role="status"
          className={`rounded-2xl border p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shadow-sm ${
            lastAction.tone === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
              : 'bg-rose-50 dark:bg-rose-950/60 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
          }`}
        >
          <div className="flex items-center gap-2 text-xs font-bold">
            {lastAction.tone === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            ) : (
              <XCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            )}
            <span>{lastAction.message}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
            <button
              type="button"
              onClick={() => {
                setTab(lastAction.targetTab);
                setLastAction(null);
              }}
              className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-current/20 text-[11px] font-extrabold hover:opacity-90 transition"
            >
              View {lastAction.targetTab}
            </button>
            <button
              type="button"
              onClick={() => setLastAction(null)}
              aria-label="Dismiss message"
              className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* Search & Provider Filter Toolbar */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3 flex flex-col md:flex-row gap-2.5 md:items-center">
        <div className="relative flex-1 min-w-0">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              isDeposit
                ? 'Search name, @username, holder name, TID, number...'
                : 'Search name, @username, account holder, account #...'
            }
            className="w-full pl-9 pr-8 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-pink-500"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 md:pb-0">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'easypaisa', label: 'EasyPaisa' },
              { id: 'jazzcash', label: 'JazzCash' },
              { id: 'bank', label: 'Bank' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setProviderFilter(f.id)}
              className={`px-3 py-2 rounded-xl text-[11px] font-bold whitespace-nowrap transition shrink-0 ${
                providerFilter === f.id
                  ? 'bg-pink-600 text-white shadow-sm'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Cards Grid */}
      {visible.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-10 text-center flex flex-col items-center gap-2 text-slate-400">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
            <HeaderIcon className="w-6 h-6 opacity-45" aria-hidden="true" />
          </div>
          <p className="text-sm font-bold text-slate-600 dark:text-slate-300">
            No {tab.toLowerCase()} {mode} found
          </p>
          <p className="text-xs">
            {search || providerFilter !== 'all'
              ? 'Try clearing your search or payment method filter.'
              : `New ${mode} will appear here in realtime.`}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4">
          {isDeposit
            ? (visible as typeof deposits.list).map((d) => {
                const dupCount = deposits.tidCounts[d.tid.trim().toLowerCase()] ?? 0;
                const isDup = dupCount > 1;
                const pMeta = getProviderMeta(d.providerLabel);
                const ProvIcon = pMeta.icon;
                const userInfo = userLookup.get(d.username.toLowerCase());
                const holderName = d.senderName?.trim() || userInfo?.displayName || d.username;
                return (
                  <article
                    key={d.id}
                    className={`rounded-2xl bg-white dark:bg-slate-900 border border-l-4 ${
                      isDup
                        ? 'border-amber-400 border-l-amber-500 ring-1 ring-amber-300'
                        : `border-slate-200 dark:border-slate-800 ${statusMeta.leftBorder}`
                    } p-4 shadow-sm flex flex-col gap-3`}
                  >
                    {/* Top Header: User Full Name + @username + Amount */}
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${pMeta.bg}`}
                        >
                          <ProvIcon className="w-5 h-5" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
                            {userInfo?.displayName ?? d.username}
                          </p>
                          <p className="text-[11px] font-bold text-pink-600 flex items-center gap-1.5 flex-wrap">
                            <span>@{d.username}</span>
                            {userInfo?.phone && userInfo.phone !== '—' && (
                              <span className="text-slate-400 font-semibold">· {userInfo.phone}</span>
                            )}
                          </p>
                          <p className="text-[11px] text-slate-400 inline-flex items-center gap-1 mt-0.5">
                            <CalendarClock className="w-3 h-3 shrink-0" aria-hidden="true" />
                            {d.createdAt}
                          </p>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="text-base sm:text-xl font-extrabold text-emerald-600 tabular-nums block">
                          +{formatRupees(d.amount)}
                        </span>
                        <span className="text-[10px] font-bold uppercase text-slate-400">
                          {d.status} · #{d.id}
                        </span>
                      </div>
                    </div>

                    {isDup && (
                      <div className="flex items-center gap-2 text-[11px] font-bold text-amber-800 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 rounded-xl px-3 py-2">
                        <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>Duplicate TID Alert: {dupCount} requests match {d.tid}</span>
                      </div>
                    )}

                    {/* Complete Details Receipt Card */}
                    <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-700/60 p-3 text-xs flex flex-col gap-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-500 inline-flex items-center gap-1.5">
                          <User className="w-3.5 h-3.5 text-pink-600" aria-hidden="true" />
                          Account Holder
                        </span>
                        <span className="font-bold text-slate-900 dark:text-white text-right break-words">
                          {holderName}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-500 inline-flex items-center gap-1.5">
                          <Building2 className="w-3.5 h-3.5 text-indigo-600" aria-hidden="true" />
                          Account Type
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-bold text-slate-800 dark:text-slate-100">
                          {d.providerLabel}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-500 inline-flex items-center gap-1.5">
                          <Phone className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                          Sender Account #
                        </span>
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="font-mono font-bold text-slate-800 dark:text-slate-200 break-all text-right">
                            {d.senderNumber || 'Not provided'}
                          </span>
                          {d.senderNumber && (
                            <button
                              type="button"
                              onClick={() => handleCopy(d.senderNumber!, `snum-${d.id}`, 'Sender #')}
                              aria-label="Copy sender number"
                              className="p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-pink-400 text-slate-500 shrink-0"
                            >
                              {copiedKey === `snum-${d.id}` ? (
                                <Check className="w-3 h-3 text-emerald-600" />
                              ) : (
                                <Copy className="w-3 h-3" />
                              )}
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-200 dark:border-slate-700">
                        <span className="text-slate-500 inline-flex items-center gap-1.5">
                          <Hash className="w-3.5 h-3.5 text-pink-600" aria-hidden="true" />
                          Transaction ID (TID)
                        </span>
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="font-mono font-extrabold text-slate-900 dark:text-white break-all text-right">
                            {d.tid}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopy(d.tid, `tid-${d.id}`, 'TID')}
                            aria-label="Copy TID"
                            className="p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-pink-400 text-slate-500 shrink-0"
                          >
                            {copiedKey === `tid-${d.id}` ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </div>

                      {d.receivingAccount && (
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-slate-500 inline-flex items-center gap-1.5">
                            <Wallet className="w-3.5 h-3.5 text-teal-600" aria-hidden="true" />
                            Sent To
                          </span>
                          <span className="font-semibold text-slate-700 dark:text-slate-200 text-right break-words">
                            {d.receivingAccount}
                          </span>
                        </div>
                      )}

                      {d.screenshotUrl && (
                        <button
                          type="button"
                          onClick={() => setPreviewImg(d.screenshotUrl!)}
                          className="mt-0.5 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-pink-50 dark:bg-pink-950/60 text-pink-700 dark:text-pink-300 font-bold hover:bg-pink-100 self-start"
                        >
                          <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                          View Payment Screenshot
                        </button>
                      )}

                      {d.reviewedAt && d.status === 'Approved' && (
                        <p className="text-emerald-700 dark:text-emerald-300 font-semibold flex items-center gap-1.5 pt-1.5 border-t border-slate-200 dark:border-slate-700">
                          <FileCheck2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>Verified &amp; credited · {d.reviewedAt}</span>
                        </p>
                      )}

                      {d.rejectReason && (
                        <p className="text-rose-600 font-semibold flex items-start gap-1.5 pt-1.5 border-t border-slate-200 dark:border-slate-700">
                          <ShieldAlert className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                          <span>Rejected: {d.rejectReason}</span>
                        </p>
                      )}
                    </div>

                    {d.status === 'Pending' && canProcess && (
                      <div className="grid grid-cols-2 gap-2 pt-0.5">
                        <button
                          type="button"
                          onClick={() =>
                            onConfirm({
                              title: `Confirm Deposit · ${formatRupees(d.amount)}`,
                              description: 'Review details below and tap Confirm to credit the user wallet instantly.',
                              confirmLabel: 'Confirm & Credit',
                              tone: 'success',
                              summaryRows: [
                                { label: 'User', value: `${userInfo?.displayName ?? d.username} (@${d.username})` },
                                { label: 'Account Holder', value: holderName },
                                { label: 'Account Type', value: d.providerLabel },
                                { label: 'Sender Account #', value: d.senderNumber || 'Not provided', mono: true },
                                { label: 'Transaction ID (TID)', value: d.tid, mono: true },
                                { label: 'Credit Amount', value: `+${formatRupees(d.amount)}`, highlight: true },
                              ],
                              showReasonField: true,
                              defaultReason: `Verified TID ${d.tid} from ${holderName}`,
                              reasonLabel: 'Verification Note (Editable)',
                              reasonPlaceholder: `Verified TID ${d.tid} in ${d.providerLabel}`,
                              onConfirm: ({ reason }) => {
                                adminApproveDepositWithAudit(d.id, d.isCurrentUser, reason);
                                setLastAction({
                                  tone: 'success',
                                  message: `Deposit approved! ${formatRupees(d.amount)} credited to ${userInfo?.displayName ?? d.username} (@${d.username}).`,
                                  targetTab: 'Approved',
                                });
                              },
                            })
                          }
                          className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold transition shadow-sm min-h-[44px]"
                        >
                          <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onConfirm({
                              title: `Reject Deposit · @${d.username}`,
                              description: 'Select or enter a clear reason shown directly to the user.',
                              confirmLabel: 'Reject Deposit',
                              tone: 'danger',
                              summaryRows: [
                                { label: 'User', value: `${userInfo?.displayName ?? d.username} (@${d.username})` },
                                { label: 'Account Holder', value: holderName },
                                { label: 'Transaction ID (TID)', value: d.tid, mono: true },
                                { label: 'Amount', value: formatRupees(d.amount) },
                              ],
                              requireReason: true,
                              reasonLabel: 'Rejection Reason (Required) *',
                              reasonPresets: [
                                'TID not found in account',
                                'Duplicate TID submitted',
                                'Amount does not match',
                                'Invalid payment proof',
                              ],
                              reasonPlaceholder: 'Write reason shown to the user...',
                              onConfirm: ({ reason }) => {
                                adminRejectDepositWithReason(d.id, d.isCurrentUser, reason);
                                setLastAction({
                                  tone: 'danger',
                                  message: `Deposit rejected for @${d.username} (${formatRupees(d.amount)}). Reason sent to user.`,
                                  targetTab: 'Rejected',
                                });
                              },
                            })
                          }
                          className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold transition shadow-sm min-h-[44px]"
                        >
                          <XCircle className="w-4 h-4" aria-hidden="true" />
                          Reject
                        </button>
                      </div>
                    )}
                  </article>
                );
              })
            : (visible as typeof withdrawals).map((w) => {
                const feePct = state.adminSettings.withdrawFeePercent ?? 0;
                const fee = w.fee ?? Math.round((w.amount * feePct) / 100);
                const net = w.netAmount ?? w.amount - fee;
                const pMeta = getProviderMeta(w.providerLabel);
                const ProvIcon = pMeta.icon;
                const userInfo = userLookup.get(w.username.toLowerCase());
                const fullType = w.bankName
                  ? `${w.providerLabel} · ${w.bankName}`
                  : w.providerLabel;
                return (
                  <article
                    key={w.id}
                    className={`rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 border-l-4 ${statusMeta.leftBorder} p-4 shadow-sm flex flex-col gap-3`}
                  >
                    {/* Top Header: User Full Name + @username + Amount */}
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${pMeta.bg}`}
                        >
                          <ProvIcon className="w-5 h-5" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
                            {userInfo?.displayName ?? w.username}
                          </p>
                          <p className="text-[11px] font-bold text-pink-600 flex items-center gap-1.5 flex-wrap">
                            <span>@{w.username}</span>
                            {userInfo?.phone && userInfo.phone !== '—' && (
                              <span className="text-slate-400 font-semibold">· {userInfo.phone}</span>
                            )}
                          </p>
                          <p className="text-[11px] text-slate-400 inline-flex items-center gap-1 mt-0.5">
                            <CalendarClock className="w-3 h-3 shrink-0" aria-hidden="true" />
                            {w.createdAt}
                          </p>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="text-base sm:text-xl font-extrabold text-orange-600 tabular-nums block">
                          {formatRupees(w.amount)}
                        </span>
                        <span className="text-[10px] font-bold uppercase text-slate-400">
                          {w.status} · #{w.id}
                        </span>
                      </div>
                    </div>

                    {/* Complete Payout Details Receipt Card */}
                    <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-700/60 p-3 text-xs flex flex-col gap-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-500 inline-flex items-center gap-1.5">
                          <User className="w-3.5 h-3.5 text-pink-600" aria-hidden="true" />
                          Account Holder
                        </span>
                        <span className="font-bold text-slate-900 dark:text-white text-right break-words">
                          {w.accountTitle}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-500 inline-flex items-center gap-1.5">
                          <Building2 className="w-3.5 h-3.5 text-indigo-600" aria-hidden="true" />
                          Account Type
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-bold text-slate-800 dark:text-slate-100 text-right">
                          {fullType}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-500 inline-flex items-center gap-1.5">
                          <CreditCard className="w-3.5 h-3.5 text-indigo-600" aria-hidden="true" />
                          Account #
                        </span>
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="font-mono font-extrabold text-slate-900 dark:text-white break-all text-right">
                            {w.accountNumber}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              handleCopy(w.accountNumber, `acc-${w.id}`, 'Account #')
                            }
                            aria-label="Copy Account Number"
                            className="p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-pink-400 text-slate-500 shrink-0"
                          >
                            {copiedKey === `acc-${w.id}` ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-500 inline-flex items-center gap-1.5">
                          {w.source === 'egg-sale' ? (
                            <Egg className="w-3.5 h-3.5 text-lime-600" aria-hidden="true" />
                          ) : (
                            <Wallet className="w-3.5 h-3.5 text-sky-600" aria-hidden="true" />
                          )}
                          Source
                        </span>
                        <span className="font-bold text-slate-700 dark:text-slate-200">
                          {w.source === 'egg-sale'
                            ? `Egg Sale (${w.eggsSold ?? 0} eggs)`
                            : 'Wallet Balance'}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-200 dark:border-slate-700">
                        <span className="text-slate-500 inline-flex items-center gap-1.5">
                          <Percent className="w-3.5 h-3.5 text-amber-600" aria-hidden="true" />
                          Fee ({feePct}%)
                        </span>
                        <span className="font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
                          −{formatRupees(fee)}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5">
                          <Banknote className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                          Net Payout
                        </span>
                        <span className="text-sm font-extrabold text-emerald-600 tabular-nums">
                          {formatRupees(net)}
                        </span>
                      </div>

                      {w.payoutRef && (
                        <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-200 dark:border-slate-700">
                          <span className="text-slate-500 inline-flex items-center gap-1.5">
                            <Receipt className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                            Payout Ref / TID
                          </span>
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400 break-all">
                              {w.payoutRef}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleCopy(w.payoutRef!, `pref-${w.id}`, 'Payout Ref')}
                              aria-label="Copy payout reference"
                              className="p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-pink-400 text-slate-500 shrink-0"
                            >
                              {copiedKey === `pref-${w.id}` ? (
                                <Check className="w-3 h-3 text-emerald-600" />
                              ) : (
                                <Copy className="w-3 h-3" />
                              )}
                            </button>
                          </div>
                        </div>
                      )}

                      {w.reviewedAt && w.status === 'Approved' && (
                        <p className="text-emerald-700 dark:text-emerald-300 font-semibold flex items-center gap-1.5">
                          <FileCheck2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>Paid on {w.reviewedAt}</span>
                        </p>
                      )}

                      {w.rejectReason && (
                        <p className="text-rose-600 font-semibold flex items-start gap-1.5 pt-1.5 border-t border-slate-200 dark:border-slate-700">
                          <ShieldAlert className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                          <span>Rejected &amp; Refunded: {w.rejectReason}</span>
                        </p>
                      )}
                    </div>

                    {w.status === 'Pending' && canProcess && (
                      <div className="grid grid-cols-2 gap-2 pt-0.5">
                        <button
                          type="button"
                          onClick={() =>
                            onConfirm({
                              title: `Confirm Withdrawal Paid · ${formatRupees(net)}`,
                              description: 'Verify payout details below. You can keep the auto reference or paste your exact bank/wallet TID.',
                              confirmLabel: 'Confirm Paid',
                              tone: 'success',
                              summaryRows: [
                                { label: 'User', value: `${userInfo?.displayName ?? w.username} (@${w.username})` },
                                { label: 'Account Holder', value: w.accountTitle },
                                { label: 'Account Type', value: fullType },
                                { label: 'Account #', value: w.accountNumber, mono: true },
                                { label: 'Requested / Fee', value: `${formatRupees(w.amount)} / −${formatRupees(fee)}` },
                                { label: 'Net Payout', value: formatRupees(net), highlight: true },
                              ],
                              showRefField: true,
                              defaultRef: `PAY-${String(Date.now()).slice(-6)}`,
                              refLabel: 'Payment Reference / TID (Editable)',
                              refPlaceholder: 'Paste EasyPaisa/JazzCash/Bank TID',
                              onConfirm: ({ ref }) => {
                                adminApproveWithdrawalWithRef(w.id, w.isCurrentUser, ref);
                                setLastAction({
                                  tone: 'success',
                                  message: `Withdrawal marked Paid! ${formatRupees(net)} sent to ${w.accountTitle} (@${w.username}).`,
                                  targetTab: 'Approved',
                                });
                              },
                            })
                          }
                          className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold transition shadow-sm min-h-[44px]"
                        >
                          <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                          Mark Paid
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onConfirm({
                              title: `Reject Withdrawal · @${w.username}`,
                              description: 'Wallet balance will be refunded automatically and your reason shown to the user.',
                              confirmLabel: 'Reject & Refund',
                              tone: 'danger',
                              summaryRows: [
                                { label: 'User', value: `${userInfo?.displayName ?? w.username} (@${w.username})` },
                                { label: 'Account Holder', value: w.accountTitle },
                                { label: 'Account #', value: w.accountNumber, mono: true },
                                { label: 'Refund Amount', value: formatRupees(w.amount) },
                              ],
                              requireReason: true,
                              reasonLabel: 'Rejection Reason (Required) *',
                              reasonPresets: [
                                'Wrong account number',
                                'Account title mismatch',
                                'Invalid IBAN / Bank details',
                                'Duplicate withdrawal request',
                              ],
                              reasonPlaceholder: 'Write reason shown to the user...',
                              onConfirm: ({ reason }) => {
                                adminRejectWithdrawalWithReason(w.id, w.isCurrentUser, reason);
                                setLastAction({
                                  tone: 'danger',
                                  message: `Withdrawal rejected & refunded for @${w.username} (${formatRupees(w.amount)}).`,
                                  targetTab: 'Rejected',
                                });
                              },
                            })
                          }
                          className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold transition shadow-sm min-h-[44px]"
                        >
                          <XCircle className="w-4 h-4" aria-hidden="true" />
                          Reject &amp; Refund
                        </button>
                      </div>
                    )}
                  </article>
                );
              })}
        </div>
      )}

      {previewImg && (
        <div
          className="fixed inset-0 z-[120] bg-slate-950/85 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setPreviewImg(null)}
        >
          <div className="relative max-w-full max-h-[88dvh]" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setPreviewImg(null)}
              aria-label="Close screenshot preview"
              className="absolute -top-3 -right-3 w-9 h-9 rounded-full bg-white text-slate-900 shadow-lg flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
            <img
              src={previewImg}
              alt="Payment screenshot"
              className="max-w-full max-h-[85dvh] rounded-2xl border-4 border-white shadow-2xl object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}
