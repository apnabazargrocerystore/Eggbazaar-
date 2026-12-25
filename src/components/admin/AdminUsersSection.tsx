import { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpDown,
  ArrowUpRight,
  Ban,
  Bell,
  Bird,
  Calendar,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  CreditCard,
  Egg,
  Eye,
  Filter,
  Gift,
  History,
  KeyRound,
  Link2,
  Lock,
  Mail,
  MinusCircle,
  Phone,
  PlusCircle,
  RefreshCw,
  Save,
  Search,
  Send,
  ShieldAlert,
  StickyNote,
  UserCog,
  UserPlus,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useFarm } from '../../context/FarmContext';
import { formatRupees } from '../../data/assets';
import type { AdminConfirmConfig } from './AdminConfirmModal';

interface UnifiedUserRow {
  id: string;
  isCurrentUser: boolean;
  username: string;
  displayName: string;
  email: string;
  phone: string;
  accountNumber: string;
  joinedDate: string;
  referredBy: string;
  hens: number;
  eggsCollected: number;
  eggsSold: number;
  walletBalance: number;
  totalDeposits: number;
  totalWithdrawn: number;
  status: 'Active' | 'Suspended' | 'Banned';
  banReason?: string;
  banInstructions?: string;
  notes: string;
  totalReferrals: number;
}

interface Props {
  canEditMoney: boolean;
  canBan: boolean;
  onConfirm: (cfg: AdminConfirmConfig) => void;
  onViewAsUser: (username: string) => void;
}

const PAGE_SIZE = 6;

function getStatusBadge(status: UnifiedUserRow['status']) {
  if (status === 'Active') {
    return {
      cls: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300',
      icon: CheckCircle2,
    };
  }
  if (status === 'Banned') {
    return {
      cls: 'bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300',
      icon: Ban,
    };
  }
  return {
    cls: 'bg-amber-100 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300',
    icon: ShieldAlert,
  };
}

export function AdminUsersSection({ canEditMoney, canBan, onConfirm, onViewAsUser }: Props) {
  const {
    state,
    totalActiveHens,
    totalEggsCollected,
    showToast,
    adminAdjustUserWallet,
    adminBanUser,
    adminUnbanUser,
    adminUpdateUserNote,
    adminSendPasswordReset,
    adminSendPersonalNotification,
    refreshCloudData,
  } = useFarm();
  const [syncingUsers, setSyncingUsers] = useState(false);

  const handleRefreshUsers = async () => {
    setSyncingUsers(true);
    const res = await refreshCloudData();
    setSyncingUsers(false);
    if (res.error) {
      showToast('Could not sync users from server. Check connection or Firebase rules.', 'error');
    } else {
      showToast(`Live sync complete: ${res.users} registered ${res.users === 1 ? 'user' : 'users'} found.`, res.users > 0 ? 'success' : 'info');
    }
  };

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Active' | 'Suspended' | 'Banned'>('All');
  const [sortBy, setSortBy] = useState<'balance' | 'hens' | 'name'>('balance');
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [notifTitle, setNotifTitle] = useState('');
  const [notifBody, setNotifBody] = useState('');
  const [copiedRef, setCopiedRef] = useState(false);

  const handleCopyRefId = async (username: string) => {
    try {
      await navigator.clipboard.writeText(username);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = username;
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
    setCopiedRef(true);
    showToast(`Referral ID @${username} copied`, 'info');
    window.setTimeout(() => setCopiedRef(false), 1600);
  };

  const eggsPerReferral = state.adminSettings.eggsPerReferral ?? 1;
  const refsForFarmiHen = state.adminSettings.refsForFarmiHen ?? 30;
  const refsForDesiHen = state.adminSettings.refsForDesiHen ?? 50;

  const allUsers = useMemo<UnifiedUserRow[]>(() => {
    const adminUsernames = new Set(state.adminUsers.map((u) => u.username.toLowerCase()));
    const isAdminProfile = state.adminAccounts.some(
      (a) => a.email.toLowerCase() === (state.profile.email ?? '').toLowerCase()
    );
    const includeCurrent =
      state.profile.username.trim() !== '' &&
      state.profile.username !== 'amira_farm' &&
      !isAdminProfile &&
      !adminUsernames.has(state.profile.username.toLowerCase());

    const currentDeposits = state.depositRequests
      .filter((d) => d.status === 'Approved' && d.id !== 'dep-seed-1')
      .reduce((s, d) => s + d.amount, 0);
    const current: UnifiedUserRow = {
      id: 'current-user',
      isCurrentUser: true,
      username: state.profile.username,
      displayName: state.profile.displayName,
      email: state.profile.email ?? `${state.profile.username}@eggbazaar.app`,
      phone: state.profile.phone ?? '—',
      accountNumber: state.payoutAccounts[0]?.accountNumber ?? 'Not saved',
      joinedDate: state.profile.joinedDate,
      referredBy: state.profile.referredBy,
      hens: totalActiveHens,
      eggsCollected: totalEggsCollected,
      eggsSold: state.eggsSold,
      walletBalance: state.walletBalance,
      totalDeposits: currentDeposits,
      totalWithdrawn: state.totalWithdrawn,
      status: state.currentUserBan?.banned ? 'Banned' : 'Active',
      banReason: state.currentUserBan?.reason,
      banInstructions: state.currentUserBan?.instructions,
      notes: state.currentUserNotes ?? '',
      totalReferrals: state.referrals.totalReferrals,
    };

    const others: UnifiedUserRow[] = state.adminUsers.map((u) => {
      const uname = u.username.trim().replace(/^@/, '').toLowerCase();
      const directMatches = state.adminUsers.filter(
        (x) => (x.referredBy ?? '').trim().replace(/^@/, '').toLowerCase() === uname
      ).length;
      const ownedActiveHens = state.plans
        .filter(
          (p) =>
            p.status === 'Active' &&
            (p.ownerUsername ?? '').trim().replace(/^@/, '').toLowerCase() === uname
        )
        .reduce((sum, p) => sum + p.quantity, 0);
      return {
        id: u.id,
        isCurrentUser: false,
        username: u.username,
        displayName: u.displayName,
        email: u.email,
        phone: u.phone,
        accountNumber: u.accountNumber ?? u.phone,
        joinedDate: u.joinedDate,
        referredBy: u.referredBy,
        hens: Math.max(u.hens ?? 0, ownedActiveHens),
        eggsCollected: u.eggsCollected,
        eggsSold: u.eggsSold,
        walletBalance: u.walletBalance,
        totalDeposits: u.totalDeposits ?? 0,
        totalWithdrawn: u.totalWithdrawn,
        status: u.status,
        banReason: u.banReason,
        banInstructions: u.banInstructions,
        notes: u.notes ?? '',
        totalReferrals: Math.max(u.referralJoinsL1 ?? 0, directMatches),
      };
    });

    return includeCurrent ? [current, ...others] : others;
  }, [state, totalActiveHens, totalEggsCollected]);

  const userByUsername = useMemo(() => {
    const map = new Map<string, UnifiedUserRow>();
    allUsers.forEach((u) => {
      map.set(u.username.toLowerCase(), u);
    });
    return map;
  }, [allUsers]);

  const formatReferrerLabel = (refId: string) => {
    const clean = refId.trim().replace(/^@/, '');
    if (!clean || clean.toLowerCase() === 'none' || clean.toLowerCase() === 'direct') {
      return { id: '', name: 'Direct Signup', isDirect: true, user: undefined };
    }
    const found = userByUsername.get(clean.toLowerCase());
    return {
      id: clean,
      name: found?.displayName ?? clean,
      isDirect: false,
      user: found,
    };
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allUsers
      .filter((u) => (statusFilter === 'All' ? true : u.status === statusFilter))
      .filter((u) => {
        if (!q) return true;
        const refUser = userByUsername.get(u.referredBy.trim().replace(/^@/, '').toLowerCase());
        return (
          u.username.toLowerCase().includes(q) ||
          u.displayName.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          u.phone.toLowerCase().includes(q) ||
          u.referredBy.toLowerCase().includes(q) ||
          (refUser?.displayName.toLowerCase().includes(q) ?? false)
        );
      })
      .sort((a, b) => {
        if (sortBy === 'balance') return b.walletBalance - a.walletBalance;
        if (sortBy === 'hens') return b.hens - a.hens;
        return a.displayName.localeCompare(b.displayName);
      });
  }, [allUsers, search, statusFilter, sortBy, userByUsername]);

  const statusCounts = useMemo(
    () => ({
      All: allUsers.length,
      Active: allUsers.filter((u) => u.status === 'Active').length,
      Banned: allUsers.filter((u) => u.status === 'Banned').length,
    }),
    [allUsers]
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const selected = allUsers.find((u) => u.id === selectedId) ?? null;

  const openDetail = (u: UnifiedUserRow) => {
    setSelectedId(u.id);
    setNoteDraft(u.notes);
    setNotifTitle('');
    setNotifBody('');
  };

  const userLedger = selected
    ? state.ledgerEntries.filter((l) => l.username === selected.username)
    : [];

  return (
    <div className="flex flex-col gap-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-pink-600 text-white flex items-center justify-center shadow-sm shrink-0">
            <Users className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white leading-tight">
              Users Management
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Complete user profiles, hens, eggs, referrals, wallet &amp; account status
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-pink-50 dark:bg-pink-950/60 text-pink-700 dark:text-pink-300">
            <Users className="w-3 h-3" aria-hidden="true" />
            {statusCounts.All} Total
          </span>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
            <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
            {statusCounts.Active} Active
          </span>
          {statusCounts.Banned > 0 && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300">
              <Ban className="w-3 h-3" aria-hidden="true" />
              {statusCounts.Banned} Banned
            </span>
          )}
          <button
            type="button"
            onClick={handleRefreshUsers}
            disabled={syncingUsers}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-900 text-white dark:bg-pink-600 hover:opacity-90 disabled:opacity-60 transition cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncingUsers ? 'animate-spin' : ''}`} aria-hidden="true" />
            {syncingUsers ? 'Syncing...' : 'Refresh'}
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3 flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1 min-w-0">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search name, @username, referral ID, phone..."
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

        <div className="grid grid-cols-2 sm:flex gap-2">
          <div className="relative">
            <Filter className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as typeof statusFilter);
                setPage(1);
              }}
              className="w-full pl-8 pr-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-semibold text-slate-700 dark:text-slate-200"
            >
              <option value="All">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Suspended">Suspended</option>
              <option value="Banned">Banned</option>
            </select>
          </div>

          <div className="relative">
            <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="w-full pl-8 pr-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-semibold text-slate-700 dark:text-slate-200"
            >
              <option value="balance">Highest Balance</option>
              <option value="hens">Most Hens</option>
              <option value="name">Name A–Z</option>
            </select>
          </div>
        </div>
      </div>

      {/* Empty State */}
      {paged.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-10 text-center flex flex-col items-center gap-3 text-slate-500 dark:text-slate-400">
          <Users className="w-8 h-8 opacity-40" aria-hidden="true" />
          <p className="text-sm font-semibold">
            {allUsers.length === 0
              ? 'No registered users are currently in the cloud database.'
              : 'No users match your search filter.'}
          </p>
          {allUsers.length === 0 && (
            <button
              type="button"
              onClick={handleRefreshUsers}
              disabled={syncingUsers}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-pink-600 hover:bg-pink-700 text-white text-xs font-bold transition disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncingUsers ? 'animate-spin' : ''}`} aria-hidden="true" />
              {syncingUsers ? 'Syncing...' : 'Sync Users Now'}
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Mobile Card List */}
          <div className="md:hidden flex flex-col gap-2.5">
            {paged.map((u) => {
              const badge = getStatusBadge(u.status);
              const StatusIcon = badge.icon;
              return (
                <article
                  key={u.id}
                  className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3.5 shadow-sm flex flex-col gap-3"
                >
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-pink-500 to-rose-600 text-white text-sm font-extrabold flex items-center justify-center shrink-0">
                        {u.displayName.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <div className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
                          <span className="truncate">{u.displayName}</span>
                          {u.isCurrentUser && (
                            <span className="px-1.5 py-0.5 rounded bg-pink-100 dark:bg-pink-950 text-pink-700 dark:text-pink-300 text-[9px] shrink-0">
                              LIVE
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-400 truncate">
                          @{u.username} · {u.phone}
                        </p>
                      </div>
                    </div>
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${badge.cls}`}>
                      <StatusIcon className="w-3 h-3" aria-hidden="true" />
                      {u.status}
                    </span>
                  </div>

                  {/* Clear Referrer Badge on Mobile Card */}
                  {(() => {
                    const refInfo = formatReferrerLabel(u.referredBy);
                    return (
                      <div className="flex items-center justify-between gap-2 rounded-xl bg-purple-50/70 dark:bg-purple-950/40 border border-purple-200/70 dark:border-purple-900 px-2.5 py-1.5 text-[11px]">
                        <span className="inline-flex items-center gap-1 text-purple-700 dark:text-purple-300 font-bold shrink-0">
                          <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
                          Joined By
                        </span>
                        {refInfo.isDirect ? (
                          <span className="text-slate-500 font-semibold">Direct Signup</span>
                        ) : (
                          <span className="text-right truncate">
                            <strong className="text-slate-900 dark:text-white">{refInfo.name}</strong>
                            <span className="font-mono font-bold text-purple-700 dark:text-purple-300 ml-1">
                              (@{refInfo.id})
                            </span>
                          </span>
                        )}
                      </div>
                    );
                  })()}

                  <div className="grid grid-cols-3 gap-2 text-center bg-slate-50 dark:bg-slate-800/60 rounded-xl p-2.5 text-[11px]">
                    <div className="flex flex-col items-center">
                      <span className="text-slate-400 inline-flex items-center gap-1 text-[10px]">
                        <Wallet className="w-3 h-3 text-emerald-600" aria-hidden="true" />
                        Balance
                      </span>
                      <strong className="text-slate-900 dark:text-white tabular-nums mt-0.5">
                        {formatRupees(u.walletBalance)}
                      </strong>
                    </div>
                    <div className="flex flex-col items-center">
                      <span className="text-slate-400 inline-flex items-center gap-1 text-[10px]">
                        <Bird className="w-3 h-3 text-pink-600" aria-hidden="true" />
                        Hens
                      </span>
                      <strong className="text-slate-900 dark:text-white tabular-nums mt-0.5">
                        {u.hens} ({u.eggsSold} sold)
                      </strong>
                    </div>
                    <div className="flex flex-col items-center">
                      <span className="text-slate-400 inline-flex items-center gap-1 text-[10px]">
                        <UserPlus className="w-3 h-3 text-purple-600" aria-hidden="true" />
                        Refs
                      </span>
                      <strong className="text-slate-900 dark:text-white tabular-nums mt-0.5">
                        {u.totalReferrals}
                      </strong>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => openDetail(u)}
                    className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-slate-900 dark:bg-pink-600 text-white text-xs font-bold hover:opacity-90 transition min-h-[42px]"
                  >
                    <UserCog className="w-4 h-4" aria-hidden="true" />
                    View Full Details
                  </button>
                </article>
              );
            })}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm overflow-x-auto">
            <table className="w-full text-xs text-left min-w-[720px]">
              <thead className="bg-slate-50 dark:bg-slate-800/70 text-slate-500 dark:text-slate-400 uppercase text-[10px] tracking-wider">
                <tr>
                  <th className="px-4 py-3">User</th>
                  <th className="px-4 py-3">Joined By (Ref ID)</th>
                  <th className="px-4 py-3">Balance</th>
                  <th className="px-4 py-3">Hens / Eggs Sold</th>
                  <th className="px-4 py-3">Referrals</th>
                  <th className="px-4 py-3">Withdrawn</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {paged.map((u) => {
                  const badge = getStatusBadge(u.status);
                  const StatusIcon = badge.icon;
                  const refInfo = formatReferrerLabel(u.referredBy);
                  return (
                    <tr key={u.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-pink-500 to-rose-600 text-white text-xs font-extrabold flex items-center justify-center shrink-0">
                            {u.displayName.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                              <span>{u.displayName}</span>
                              {u.isCurrentUser && (
                                <span className="px-1.5 py-0.5 rounded bg-pink-100 dark:bg-pink-950 text-pink-700 dark:text-pink-300 text-[9px]">
                                  LIVE
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
                              <span>@{u.username}</span>
                              <span>·</span>
                              <span className="inline-flex items-center gap-0.5">
                                <Phone className="w-3 h-3" aria-hidden="true" />
                                {u.phone}
                              </span>
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        {refInfo.isDirect ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 text-[10px] font-bold">
                            Direct Signup
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => refInfo.user && openDetail(refInfo.user)}
                            className={`text-left group ${refInfo.user ? 'cursor-pointer' : 'cursor-default'}`}
                          >
                            <div className="font-bold text-slate-900 dark:text-white group-hover:text-purple-600 transition flex items-center gap-1">
                              <Link2 className="w-3 h-3 text-purple-600 shrink-0" aria-hidden="true" />
                              <span className="truncate max-w-[130px]">{refInfo.name}</span>
                            </div>
                            <span className="font-mono text-[10px] font-bold text-purple-600 dark:text-purple-400">
                              Ref ID: @{refInfo.id}
                            </span>
                          </button>
                        )}
                      </td>
                      <td className="px-4 py-3 font-bold tabular-nums text-slate-900 dark:text-white">
                        <span className="inline-flex items-center gap-1">
                          <Wallet className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                          {formatRupees(u.walletBalance)}
                        </span>
                      </td>
                      <td className="px-4 py-3 tabular-nums text-slate-600 dark:text-slate-300">
                        <div className="flex items-center gap-2">
                          <span className="inline-flex items-center gap-1">
                            <Bird className="w-3.5 h-3.5 text-pink-600" aria-hidden="true" />
                            {u.hens}
                          </span>
                          <span className="inline-flex items-center gap-1 text-amber-600">
                            <Egg className="w-3.5 h-3.5" aria-hidden="true" />
                            {u.eggsSold}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-bold tabular-nums text-purple-600">
                        {u.totalReferrals}
                      </td>
                      <td className="px-4 py-3 tabular-nums text-slate-600 dark:text-slate-300">
                        {formatRupees(u.totalWithdrawn)}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${badge.cls}`}>
                          <StatusIcon className="w-3 h-3" aria-hidden="true" />
                          {u.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => openDetail(u)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-pink-600 text-white text-[11px] font-bold hover:opacity-90 transition"
                        >
                          <UserCog className="w-3.5 h-3.5" aria-hidden="true" />
                          Details
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-slate-500">
          <span>
            Page <strong>{page}</strong> of <strong>{totalPages}</strong>
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold disabled:opacity-40"
            >
              <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
              Prev
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold disabled:opacity-40"
            >
              Next
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* User Detail Popup — Simple, Complete, Professional */}
      {selected && (
        <div
          className="fixed inset-0 z-[105] bg-slate-950/65 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-5"
          onClick={() => setSelectedId(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[92dvh] rounded-t-3xl sm:rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-3 p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 shrink-0 bg-slate-50/70 dark:bg-slate-950/40">
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-pink-500 to-rose-600 text-white text-lg font-extrabold flex items-center justify-center shrink-0 shadow-sm">
                  {selected.displayName.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white truncate">
                      {selected.displayName}
                    </h3>
                    {(() => {
                      const b = getStatusBadge(selected.status);
                      const SIcon = b.icon;
                      return (
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${b.cls}`}>
                          <SIcon className="w-3 h-3" aria-hidden="true" />
                          {selected.status}
                        </span>
                      );
                    })()}
                  </div>
                  <p className="text-xs font-bold text-pink-600 mt-0.5">
                    Username: @{selected.username}
                  </p>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 mt-1">
                    <span className="inline-flex items-center gap-1 break-all">
                      <Mail className="w-3 h-3" aria-hidden="true" />
                      {selected.email}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Phone className="w-3 h-3" aria-hidden="true" />
                      {selected.phone}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3 h-3" aria-hidden="true" />
                      Joined {selected.joinedDate}
                    </span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                aria-label="Close user detail"
                className="w-9 h-9 rounded-xl flex items-center justify-center hover:bg-slate-200 dark:hover:bg-slate-800 shrink-0"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="p-4 sm:p-5 overflow-y-auto flex flex-col gap-4 text-xs">
              {/* Complete Account Stats Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="rounded-xl bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200/70 dark:border-emerald-900 p-3 flex flex-col gap-1">
                  <span className="text-emerald-700 dark:text-emerald-300 inline-flex items-center gap-1 text-[10px] font-bold uppercase">
                    <Wallet className="w-3 h-3" aria-hidden="true" />
                    Current Balance
                  </span>
                  <strong className="text-base text-slate-900 dark:text-white tabular-nums">
                    {formatRupees(selected.walletBalance)}
                  </strong>
                </div>

                <div className="rounded-xl bg-purple-50/70 dark:bg-purple-950/40 border border-purple-200/70 dark:border-purple-900 p-3 flex flex-col gap-1">
                  <span className="text-purple-700 dark:text-purple-300 inline-flex items-center gap-1 text-[10px] font-bold uppercase">
                    <UserPlus className="w-3 h-3" aria-hidden="true" />
                    New Users (Refs)
                  </span>
                  <strong className="text-base text-slate-900 dark:text-white tabular-nums">
                    {selected.totalReferrals}
                  </strong>
                </div>

                <div className="rounded-xl bg-pink-50/70 dark:bg-pink-950/40 border border-pink-200/70 dark:border-pink-900 p-3 flex flex-col gap-1">
                  <span className="text-pink-700 dark:text-pink-300 inline-flex items-center gap-1 text-[10px] font-bold uppercase">
                    <Bird className="w-3 h-3" aria-hidden="true" />
                    Total Hens
                  </span>
                  <strong className="text-base text-slate-900 dark:text-white tabular-nums">
                    {selected.hens}
                  </strong>
                </div>

                <div className="rounded-xl bg-amber-50/70 dark:bg-amber-950/40 border border-amber-200/70 dark:border-amber-900 p-3 flex flex-col gap-1">
                  <span className="text-amber-700 dark:text-amber-300 inline-flex items-center gap-1 text-[10px] font-bold uppercase">
                    <Egg className="w-3 h-3" aria-hidden="true" />
                    Total Eggs
                  </span>
                  <strong className="text-base text-slate-900 dark:text-white tabular-nums">
                    {selected.eggsCollected}
                  </strong>
                </div>

                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/80 p-3 flex flex-col gap-1">
                  <span className="text-slate-500 inline-flex items-center gap-1 text-[10px] font-bold uppercase">
                    <Egg className="w-3 h-3 text-lime-600" aria-hidden="true" />
                    Eggs Sold
                  </span>
                  <strong className="text-sm text-slate-900 dark:text-white tabular-nums">
                    {selected.eggsSold}
                  </strong>
                </div>

                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/80 p-3 flex flex-col gap-1">
                  <span className="text-slate-500 inline-flex items-center gap-1 text-[10px] font-bold uppercase">
                    <ArrowDownLeft className="w-3 h-3 text-emerald-600" aria-hidden="true" />
                    Total Deposits
                  </span>
                  <strong className="text-sm text-emerald-600 tabular-nums">
                    {formatRupees(selected.totalDeposits)}
                  </strong>
                </div>

                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/80 p-3 flex flex-col gap-1">
                  <span className="text-slate-500 inline-flex items-center gap-1 text-[10px] font-bold uppercase">
                    <ArrowUpRight className="w-3 h-3 text-orange-600" aria-hidden="true" />
                    Total Withdrawn
                  </span>
                  <strong className="text-sm text-orange-600 tabular-nums">
                    {formatRupees(selected.totalWithdrawn)}
                  </strong>
                </div>

                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/80 p-3 flex flex-col gap-1">
                  <span className="text-slate-500 inline-flex items-center gap-1 text-[10px] font-bold uppercase">
                    <CreditCard className="w-3 h-3 text-indigo-600" aria-hidden="true" />
                    Saved Account #
                  </span>
                  <strong className="text-[11px] font-mono text-slate-900 dark:text-white break-all">
                    {selected.accountNumber}
                  </strong>
                </div>
              </div>

              {/* Login Credentials Box — Secure Password Handling */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex flex-col gap-1">
                  <span className="text-[11px] font-bold text-slate-500 uppercase flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-indigo-600" aria-hidden="true" />
                    Login &amp; Password
                  </span>
                  <p className="text-xs text-slate-700 dark:text-slate-200">
                    Username: <strong className="font-mono text-pink-600">@{selected.username}</strong>
                    <span className="mx-2 text-slate-300">|</span>
                    Password: <strong className="text-slate-500">Encrypted (Hidden)</strong>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onConfirm({
                      title: 'Send Password Reset Email',
                      description: `Sends a secure password reset link to ${selected.email}. For security, user passwords are encrypted and never displayed.`,
                      confirmLabel: 'Send Reset Link',
                      tone: 'warning',
                      onConfirm: () => adminSendPasswordReset(selected.email, selected.username),
                    })
                  }
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold shrink-0"
                >
                  <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
                  Reset Password
                </button>
              </div>

              {/* Simple Referral Info & Milestone Progress (No Levels!) */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 flex flex-col gap-3">
                <p className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Gift className="w-4 h-4 text-pink-600" aria-hidden="true" />
                  <span>Referral ID &amp; Rewards Progress</span>
                </p>

                {/* Clear Joined By + Own Ref ID Strip */}
                {(() => {
                  const refInfo = formatReferrerLabel(selected.referredBy);
                  const joinedMembers = allUsers.filter(
                    (u) =>
                      u.referredBy.trim().replace(/^@/, '').toLowerCase() ===
                      selected.username.toLowerCase()
                  );
                  return (
                    <>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <div className="rounded-xl bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-900 p-2.5 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <span className="text-[10px] font-bold uppercase text-purple-700 dark:text-purple-300 flex items-center gap-1">
                              <Link2 className="w-3 h-3" aria-hidden="true" />
                              Kis Ne Join Karwaya (Referrer)
                            </span>
                            {refInfo.isDirect ? (
                              <strong className="text-xs text-slate-700 dark:text-slate-200 block mt-0.5">
                                Direct Signup (No Referral ID)
                              </strong>
                            ) : (
                              <strong className="text-xs text-slate-900 dark:text-white block mt-0.5 truncate">
                                {refInfo.name}{' '}
                                <span className="font-mono text-purple-700 dark:text-purple-300">
                                  (@{refInfo.id})
                                </span>
                              </strong>
                            )}
                          </div>
                          {refInfo.user && (
                            <button
                              type="button"
                              onClick={() => openDetail(refInfo.user!)}
                              className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-purple-200 dark:border-purple-800 text-[10px] font-bold text-purple-700 dark:text-purple-300 hover:bg-purple-100 shrink-0"
                            >
                              Open
                            </button>
                          )}
                        </div>

                        <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-2.5 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <span className="text-[10px] font-bold uppercase text-slate-500 block">
                              Is User Ka Referral ID
                            </span>
                            <strong className="text-xs font-mono text-pink-600 block mt-0.5 truncate">
                              @{selected.username}
                            </strong>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleCopyRefId(selected.username)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[10px] font-bold text-slate-700 dark:text-slate-200 hover:border-pink-400 shrink-0"
                          >
                            {copiedRef ? (
                              <Check className="w-3 h-3 text-emerald-600" aria-hidden="true" />
                            ) : (
                              <Copy className="w-3 h-3" aria-hidden="true" />
                            )}
                            {copiedRef ? 'Copied' : 'Copy'}
                          </button>
                        </div>
                      </div>

                      {joinedMembers.length > 0 && (
                        <div className="rounded-xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700/80 p-2.5">
                          <span className="text-[10px] font-bold uppercase text-slate-500 block mb-1.5">
                            Joined Under @{selected.username} ({joinedMembers.length})
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {joinedMembers.map((m) => (
                              <button
                                key={m.id}
                                type="button"
                                onClick={() => openDetail(m)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-800 dark:text-slate-200 hover:border-pink-400 transition"
                              >
                                <span>{m.displayName}</span>
                                <span className="font-mono text-pink-600">@{m.username}</span>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </>
                  );
                })()}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200/70 dark:border-amber-900 p-2.5">
                    <span className="block text-[10px] font-bold text-amber-700 dark:text-amber-300 uppercase">
                      1 Ref = {eggsPerReferral} Free Egg
                    </span>
                    <strong className="text-base text-slate-900 dark:text-white tabular-nums mt-0.5 block">
                      {selected.totalReferrals * eggsPerReferral} Eggs
                    </strong>
                    <span className="text-[10px] text-slate-500">Earned from {selected.totalReferrals} refs</span>
                  </div>

                  <div
                    className={`rounded-xl border p-2.5 ${
                      selected.totalReferrals >= refsForFarmiHen
                        ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800'
                        : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <span className="block text-[10px] font-bold text-pink-700 dark:text-pink-300 uppercase">
                      {refsForFarmiHen} Refs = 1 Farmi Hen
                    </span>
                    <strong className="text-base text-slate-900 dark:text-white tabular-nums mt-0.5 block">
                      {selected.totalReferrals >= refsForFarmiHen
                        ? 'Unlocked!'
                        : `${selected.totalReferrals} / ${refsForFarmiHen}`}
                    </strong>
                    <span className="text-[10px] text-slate-500">
                      {selected.totalReferrals >= refsForFarmiHen
                        ? 'Free Farmi Hen earned'
                        : `${refsForFarmiHen - selected.totalReferrals} more needed`}
                    </span>
                  </div>

                  <div
                    className={`rounded-xl border p-2.5 ${
                      selected.totalReferrals >= refsForDesiHen
                        ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800'
                        : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <span className="block text-[10px] font-bold text-orange-700 dark:text-orange-300 uppercase">
                      {refsForDesiHen} Refs = 1 Desi Hen
                    </span>
                    <strong className="text-base text-slate-900 dark:text-white tabular-nums mt-0.5 block">
                      {selected.totalReferrals >= refsForDesiHen
                        ? 'Unlocked!'
                        : `${selected.totalReferrals} / ${refsForDesiHen}`}
                    </strong>
                    <span className="text-[10px] text-slate-500">
                      {selected.totalReferrals >= refsForDesiHen
                        ? 'Free Desi Hen earned'
                        : `${refsForDesiHen - selected.totalReferrals} more needed`}
                    </span>
                  </div>
                </div>
              </div>

              {/* Action Buttons: Separate Add Money, Deduct Money, Ban/Unban, View as User */}
              <div className="grid grid-cols-2 gap-2">
                {canEditMoney && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        onConfirm({
                          title: `Add Money · @${selected.username}`,
                          description: `Adds PKR directly to ${selected.displayName}'s wallet in realtime and records an audit entry.`,
                          confirmLabel: '+ Add Money',
                          tone: 'success',
                          requireAmount: true,
                          amountLabel: 'Amount to Add (PKR) *',
                          defaultAmount: '500',
                          requireReason: true,
                          reasonPlaceholder: 'e.g. Manual deposit credit / bonus',
                          onConfirm: ({ amount, reason }) => {
                            adminAdjustUserWallet({
                              targetId: selected.id,
                              isCurrentUser: selected.isCurrentUser,
                              delta: Math.abs(amount),
                              reason,
                            });
                          },
                        })
                      }
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-emerald-600 text-white font-bold hover:bg-emerald-700 transition min-h-[42px]"
                    >
                      <PlusCircle className="w-4 h-4" aria-hidden="true" />
                      Add Money
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        onConfirm({
                          title: `Deduct Money · @${selected.username}`,
                          description: `Deducts PKR from ${selected.displayName}'s wallet in realtime. Balance never goes below Rs. 0.`,
                          confirmLabel: '− Deduct Money',
                          tone: 'warning',
                          requireAmount: true,
                          amountLabel: 'Amount to Deduct (PKR) *',
                          defaultAmount: '200',
                          requireReason: true,
                          reasonPlaceholder: 'e.g. Duplicate credit correction',
                          onConfirm: ({ amount, reason }) => {
                            adminAdjustUserWallet({
                              targetId: selected.id,
                              isCurrentUser: selected.isCurrentUser,
                              delta: -Math.abs(amount),
                              reason,
                            });
                          },
                        })
                      }
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-orange-600 text-white font-bold hover:bg-orange-700 transition min-h-[42px]"
                    >
                      <MinusCircle className="w-4 h-4" aria-hidden="true" />
                      Deduct Money
                    </button>
                  </>
                )}

                {canBan && (
                  selected.status === 'Banned' ? (
                    <button
                      type="button"
                      onClick={() =>
                        onConfirm({
                          title: `Unban @${selected.username}?`,
                          description: 'Restores full account access immediately in realtime.',
                          confirmLabel: 'Unban Account',
                          tone: 'success',
                          requireReason: true,
                          onConfirm: ({ reason }) =>
                            adminUnbanUser({
                              targetId: selected.id,
                              isCurrentUser: selected.isCurrentUser,
                              reason,
                            }),
                        })
                      }
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-emerald-700 text-white font-bold hover:bg-emerald-800 transition min-h-[42px]"
                    >
                      <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                      Unban Account
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        onConfirm({
                          title: `Ban @${selected.username}?`,
                          description: 'User immediately sees the full-screen Ban screen with your reason & unban instructions.',
                          confirmLabel: 'Ban Account',
                          tone: 'danger',
                          requireReason: true,
                          requireInstructions: true,
                          onConfirm: ({ reason, instructions }) =>
                            adminBanUser({
                              targetId: selected.id,
                              isCurrentUser: selected.isCurrentUser,
                              reason,
                              instructions,
                            }),
                        })
                      }
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-rose-600 text-white font-bold hover:bg-rose-700 transition min-h-[42px]"
                    >
                      <Ban className="w-4 h-4" aria-hidden="true" />
                      Ban Account
                    </button>
                  )
                )}

                <button
                  type="button"
                  onClick={() => onViewAsUser(selected.username)}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-slate-800 text-white font-bold hover:bg-slate-700 transition min-h-[42px]"
                >
                  <Eye className="w-4 h-4" aria-hidden="true" />
                  View as User
                </button>
              </div>

              {/* Send Personal Notification */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 flex flex-col gap-2.5">
                <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Bell className="w-4 h-4 text-pink-600" aria-hidden="true" />
                  Send Personal Notification
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    value={notifTitle}
                    onChange={(e) => setNotifTitle(e.target.value)}
                    placeholder="Notification title"
                    className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                  <input
                    value={notifBody}
                    onChange={(e) => setNotifBody(e.target.value)}
                    placeholder="Message body"
                    className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (!notifTitle.trim() || !notifBody.trim()) return;
                    adminSendPersonalNotification({
                      username: selected.username,
                      isCurrentUser: selected.isCurrentUser,
                      title: notifTitle.trim(),
                      body: notifBody.trim(),
                    });
                    setNotifTitle('');
                    setNotifBody('');
                  }}
                  className="self-stretch sm:self-start inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-pink-600 text-white font-bold hover:bg-pink-700 transition"
                >
                  <Send className="w-3.5 h-3.5" aria-hidden="true" />
                  Send Notification
                </button>
              </div>

              {/* Admin Notes */}
              <div className="flex flex-col gap-1.5">
                <label className="font-bold text-slate-900 dark:text-white inline-flex items-center gap-1.5">
                  <StickyNote className="w-4 h-4 text-amber-500" aria-hidden="true" />
                  Private Admin Notes
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    value={noteDraft}
                    onChange={(e) => setNoteDraft(e.target.value)}
                    placeholder="Internal review note..."
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      adminUpdateUserNote({
                        targetId: selected.id,
                        isCurrentUser: selected.isCurrentUser,
                        note: noteDraft,
                      })
                    }
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 dark:bg-slate-700 text-white font-bold"
                  >
                    <Save className="w-3.5 h-3.5" aria-hidden="true" />
                    Save Note
                  </button>
                </div>
              </div>

              {/* Transaction Ledger */}
              <div>
                <p className="font-bold text-slate-900 dark:text-white mb-2 flex items-center gap-1.5">
                  <History className="w-4 h-4 text-slate-500" aria-hidden="true" />
                  Ledger History
                </p>
                {userLedger.length === 0 ? (
                  <p className="text-slate-400 text-[11px] bg-slate-50 dark:bg-slate-800/50 rounded-xl p-3">
                    No ledger movements recorded yet for this user.
                  </p>
                ) : (
                  <div className="flex flex-col gap-1.5">
                    {userLedger.slice(0, 6).map((l) => (
                      <div key={l.id} className="flex justify-between items-center gap-2 rounded-xl bg-slate-50 dark:bg-slate-800/70 px-3 py-2.5">
                        <div className="flex items-center gap-2 min-w-0">
                          {l.amount >= 0 ? (
                            <ArrowDownLeft className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
                          ) : (
                            <ArrowUpRight className="w-4 h-4 text-rose-600 shrink-0" aria-hidden="true" />
                          )}
                          <div className="min-w-0">
                            <span className="font-bold text-slate-800 dark:text-white">{l.type}</span>
                            <p className="text-[11px] text-slate-500 truncate">{l.note}</p>
                          </div>
                        </div>
                        <span className={`font-bold tabular-nums shrink-0 ${l.amount >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                          {l.amount >= 0 ? '+' : ''}{formatRupees(l.amount)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
