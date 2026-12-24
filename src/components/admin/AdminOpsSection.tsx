import { useMemo, useState } from 'react';
import {
  AlertOctagon,
  ArrowDownLeft,
  ArrowLeft,
  ArrowRight,
  ArrowUpFromLine,
  ArrowUpRight,
  Calendar,
  Clock,
  CreditCard,
  Crown,
  Download,
  FileBarChart2,
  FileText,
  Globe,
  Headphones,
  HelpCircle,
  History,
  Lock,
  MessageSquare,
  Percent,
  RotateCcw,
  Save,
  Search,
  Send,
  Settings2,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Tag,
  User,
  UserPlus,
  Users,
  Wallet,
  Wrench,
} from 'lucide-react';
import { useFarm } from '../../context/FarmContext';
import { formatRupees } from '../../data/assets';
import type { TicketStatus } from '../../types/farm';
import type { AdminConfirmConfig } from './AdminConfirmModal';
import { downloadCsv, exportPrintablePdf } from './adminExport';

interface Props {
  mode: 'tickets' | 'reports' | 'settings';
  isSuperAdmin: boolean;
  onConfirm: (cfg: AdminConfirmConfig) => void;
}

function getTicketCategoryIcon(cat: string) {
  if (cat === 'ban_appeal') return { icon: AlertOctagon, cls: 'bg-rose-100 text-rose-600 dark:bg-rose-950/60 dark:text-rose-300' };
  if (cat === 'deposit') return { icon: CreditCard, cls: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-300' };
  if (cat === 'withdrawal') return { icon: ArrowUpFromLine, cls: 'bg-orange-100 text-orange-600 dark:bg-orange-950/60 dark:text-orange-300' };
  return { icon: HelpCircle, cls: 'bg-sky-100 text-sky-600 dark:bg-sky-950/60 dark:text-sky-300' };
}

export function AdminOpsSection({ mode, isSuperAdmin, onConfirm }: Props) {
  const {
    state,
    activeAdmin,
    updateAdminSettings,
    adminReplyTicket,
    adminUpdateTicketStatus,
    adminSetMaintenance,
  } = useFarm();

  // Tickets (mobile master-detail toggle)
  const [activeTicketId, setActiveTicketId] = useState<string>(state.supportTickets[0]?.id ?? '');
  const [mobileShowChat, setMobileShowChat] = useState(false);
  const [replyText, setReplyText] = useState('');

  // Reports
  const [reportUser, setReportUser] = useState('all');
  const [reportDate, setReportDate] = useState('');

  // Settings & Maintenance
  const [appName, setAppName] = useState(state.adminSettings.appName ?? 'EggBazaar');
  const [minDep, setMinDep] = useState(String(state.adminSettings.minDeposit ?? 700));
  const [maxDep, setMaxDep] = useState(String(state.adminSettings.maxDeposit ?? 0));
  const [minWd, setMinWd] = useState(String(state.adminSettings.minWithdraw ?? 100));
  const [maxWd, setMaxWd] = useState(String(state.adminSettings.maxWithdraw ?? 100000));
  const [feePct, setFeePct] = useState(String(state.adminSettings.withdrawFeePercent ?? 0));
  const [wdTimings, setWdTimings] = useState(state.adminSettings.withdrawTimings ?? '');
  const [maintMsg, setMaintMsg] = useState(state.adminSettings.maintenance?.message ?? '');
  const [maintEnd, setMaintEnd] = useState(state.adminSettings.maintenance?.endTime ?? '');
  const [auditSearch, setAuditSearch] = useState('');

  const filteredLedger = useMemo(() => {
    return state.ledgerEntries.filter((l) => {
      if (reportUser !== 'all' && l.username !== reportUser) return false;
      if (reportDate && !l.timestamp.toLowerCase().includes(reportDate.toLowerCase())) return false;
      return true;
    });
  }, [reportDate, reportUser, state.ledgerEntries]);

  if (mode === 'tickets') {
    const activeTicket = state.supportTickets.find((t) => t.id === activeTicketId) ?? state.supportTickets[0];
    return (
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-sky-600 text-white flex items-center justify-center shadow-sm shrink-0">
            <Headphones className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white leading-tight">
              Support Tickets &amp; Ban Appeals
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Realtime conversations, statuses &amp; ban appeals
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Ticket list (hidden on mobile when chat is open) */}
          <div className={`${mobileShowChat ? 'hidden lg:flex' : 'flex'} lg:col-span-4 flex-col gap-2`}>
            {state.supportTickets.length === 0 ? (
              <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8 text-center text-xs text-slate-400">
                No tickets submitted yet.
              </div>
            ) : (
              state.supportTickets.map((t) => {
                const meta = getTicketCategoryIcon(t.category);
                const CIcon = meta.icon;
                const isSelected = activeTicket?.id === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setActiveTicketId(t.id);
                      setMobileShowChat(true);
                    }}
                    className={`text-left rounded-2xl border p-3.5 transition flex items-start gap-2.5 ${
                      isSelected
                        ? 'bg-pink-50 dark:bg-pink-950/50 border-pink-400 shadow-sm'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-pink-200'
                    }`}
                  >
                    <span className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${meta.cls}`}>
                      <CIcon className="w-4 h-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-900 dark:text-white truncate">{t.subject}</span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 shrink-0">
                          {t.status}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1">
                        @{t.username} ·{' '}
                        <span className={t.category === 'ban_appeal' ? 'text-rose-600 font-bold' : ''}>
                          {t.category.replace('_', ' ')}
                        </span>
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Chat Thread (hidden on mobile until ticket tapped) */}
          <div
            className={`${mobileShowChat ? 'flex' : 'hidden lg:flex'} lg:col-span-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 flex-col gap-3 min-h-[420px]`}
          >
            {activeTicket ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
                  <div className="flex items-center gap-2 min-w-0">
                    <button
                      type="button"
                      onClick={() => setMobileShowChat(false)}
                      aria-label="Back to ticket list"
                      className="lg:hidden w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center shrink-0"
                    >
                      <ArrowLeft className="w-4 h-4" />
                    </button>
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5 truncate">
                        <MessageSquare className="w-4 h-4 text-pink-600 shrink-0" aria-hidden="true" />
                        <span className="truncate">{activeTicket.subject}</span>
                      </h3>
                      <p className="text-[11px] text-slate-500">@{activeTicket.username} · {activeTicket.id}</p>
                    </div>
                  </div>
                  <select
                    value={activeTicket.status}
                    onChange={(e) => adminUpdateTicketStatus(activeTicket.id, e.target.value as TicketStatus)}
                    className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-bold"
                  >
                    <option value="Open">Open</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Resolved">Resolved</option>
                    <option value="Closed">Closed</option>
                  </select>
                </div>

                <div className="flex-1 overflow-y-auto flex flex-col gap-2.5 max-h-80 pr-1">
                  {activeTicket.messages.map((m) => {
                    const isAdmin = m.senderRole === 'admin';
                    return (
                      <div
                        key={m.id}
                        className={`flex items-end gap-2 max-w-[90%] sm:max-w-[82%] ${isAdmin ? 'self-end flex-row-reverse' : 'self-start'}`}
                      >
                        <span
                          className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                            isAdmin
                              ? 'bg-pink-100 text-pink-700 dark:bg-pink-950 dark:text-pink-300'
                              : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200'
                          }`}
                        >
                          {isAdmin ? <ShieldCheck className="w-3.5 h-3.5" /> : <User className="w-3.5 h-3.5" />}
                        </span>
                        <div
                          className={`rounded-2xl px-3.5 py-2.5 text-xs ${
                            isAdmin
                              ? 'bg-pink-600 text-white rounded-br-sm'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white rounded-bl-sm'
                          }`}
                        >
                          <p className="font-bold opacity-80 text-[10px] mb-0.5">{m.senderName} · {m.timestamp}</p>
                          <p className="leading-relaxed break-words">{m.text}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!replyText.trim()) return;
                    adminReplyTicket(activeTicket.id, replyText.trim());
                    setReplyText('');
                  }}
                  className="flex gap-2 pt-2 border-t border-slate-200 dark:border-slate-800"
                >
                  <input
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Write reply to user..."
                    className="flex-1 min-w-0 px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-pink-600 hover:bg-pink-700 text-white text-xs font-bold shrink-0"
                  >
                    <Send className="w-3.5 h-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">Reply</span>
                  </button>
                </form>
              </>
            ) : (
              <p className="text-sm text-slate-400 m-auto">No support tickets yet.</p>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (mode === 'reports') {
    const headers = ['Date', 'User', 'Type', 'Amount (PKR)', 'Before', 'After', 'Ref', 'Note'];
    const rows = filteredLedger.map((l) => [
      l.timestamp,
      l.username,
      l.type,
      l.amount,
      l.balanceBefore,
      l.balanceAfter,
      l.refId,
      l.note,
    ]);
    const totalCredits = filteredLedger.filter((l) => l.amount >= 0).reduce((s, l) => s + l.amount, 0);
    const totalDebits = filteredLedger.filter((l) => l.amount < 0).reduce((s, l) => s + Math.abs(l.amount), 0);

    return (
      <div className="flex flex-col gap-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-teal-600 text-white flex items-center justify-center shadow-sm shrink-0">
              <FileBarChart2 className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white leading-tight">
                Financial Ledger &amp; Reports
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Filter by user or date &amp; export CSV or printable PDF
              </p>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:flex gap-2">
            <button
              type="button"
              onClick={() => downloadCsv(`eggbazaar-ledger-${Date.now()}.csv`, headers, rows)}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold min-h-[42px]"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              Export CSV
            </button>
            <button
              type="button"
              onClick={() =>
                exportPrintablePdf(
                  'EggBazaar Financial Ledger Report',
                  `User: ${reportUser} · Records: ${rows.length}`,
                  headers,
                  rows
                )
              }
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-900 dark:bg-pink-600 text-white text-xs font-bold min-h-[42px]"
            >
              <FileText className="w-4 h-4" aria-hidden="true" />
              Export PDF
            </button>
          </div>
        </div>

        {/* Summary Strip */}
        <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3">
            <span className="text-[10px] font-bold uppercase text-slate-400 inline-flex items-center gap-1">
              <History className="w-3 h-3" aria-hidden="true" />
              Entries
            </span>
            <p className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white tabular-nums">{filteredLedger.length}</p>
          </div>
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3">
            <span className="text-[10px] font-bold uppercase text-slate-400 inline-flex items-center gap-1">
              <ArrowDownLeft className="w-3 h-3 text-emerald-600" aria-hidden="true" />
              Credits
            </span>
            <p className="text-sm sm:text-lg font-extrabold text-emerald-600 tabular-nums truncate">{formatRupees(totalCredits)}</p>
          </div>
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3">
            <span className="text-[10px] font-bold uppercase text-slate-400 inline-flex items-center gap-1">
              <ArrowUpRight className="w-3 h-3 text-rose-600" aria-hidden="true" />
              Debits
            </span>
            <p className="text-sm sm:text-lg font-extrabold text-rose-600 tabular-nums truncate">{formatRupees(totalDebits)}</p>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative sm:w-52">
            <Users className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
            <select value={reportUser} onChange={(e) => setReportUser(e.target.value)} className="w-full pl-8 pr-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold">
              <option value="all">All Users</option>
              {state.adminUsers.map((u) => <option key={u.id} value={u.username}>@{u.username}</option>)}
            </select>
          </div>
          <div className="relative flex-1 sm:max-w-xs">
            <Calendar className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
            <input value={reportDate} onChange={(e) => setReportDate(e.target.value)} placeholder="Filter date (e.g. 19 Dec)" className="w-full pl-8 pr-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs" />
          </div>
          {(reportUser !== 'all' || reportDate) && (
            <button
              type="button"
              onClick={() => {
                setReportUser('all');
                setReportDate('');
              }}
              className="inline-flex items-center justify-center gap-1 px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Reset
            </button>
          )}
        </div>

        {/* Mobile Ledger Cards */}
        <div className="md:hidden flex flex-col gap-2.5">
          {filteredLedger.map((l) => (
            <div key={l.id} className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3.5 flex flex-col gap-1.5 text-xs">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-bold text-slate-900 dark:text-white">@{l.username} · <span className="font-mono text-[10px] text-pink-600">{l.type}</span></p>
                  <p className="text-[10px] text-slate-400">{l.timestamp}</p>
                </div>
                <strong className={`tabular-nums shrink-0 ${l.amount >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                  {l.amount >= 0 ? '+' : ''}{formatRupees(l.amount)}
                </strong>
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-300">{l.note}</p>
              <p className="text-[10px] font-mono text-slate-400 inline-flex items-center gap-1">
                {formatRupees(l.balanceBefore)} <ArrowRight className="w-3 h-3" aria-hidden="true" /> {formatRupees(l.balanceAfter)}
              </p>
            </div>
          ))}
        </div>

        {/* Desktop Ledger Table */}
        <div className="hidden md:block rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-x-auto">
          <table className="w-full text-xs text-left min-w-[700px]">
            <thead className="bg-slate-50 dark:bg-slate-800/70 text-[10px] uppercase text-slate-400">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Before → After</th>
                <th className="px-4 py-3">Note</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredLedger.map((l) => (
                <tr key={l.id}>
                  <td className="px-4 py-2.5 text-slate-500 whitespace-nowrap">{l.timestamp}</td>
                  <td className="px-4 py-2.5 font-bold">@{l.username}</td>
                  <td className="px-4 py-2.5 font-mono text-[11px]">{l.type}</td>
                  <td className={`px-4 py-2.5 font-bold tabular-nums ${l.amount >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                    {l.amount >= 0 ? '+' : ''}{formatRupees(l.amount)}
                  </td>
                  <td className="px-4 py-2.5 tabular-nums text-slate-500">
                    {formatRupees(l.balanceBefore)} → {formatRupees(l.balanceAfter)}
                  </td>
                  <td className="px-4 py-2.5 text-slate-600 dark:text-slate-300">{l.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // Settings, Maintenance Mode, Admin Roles & Audit Log Viewer
  const maintOn = Boolean(state.adminSettings.maintenance?.enabled);
  const filteredAudits = state.auditLogs.filter((a) => {
    const q = auditSearch.trim().toLowerCase();
    return q
      ? a.action.toLowerCase().includes(q) ||
          a.actorName.toLowerCase().includes(q) ||
          a.targetLabel.toLowerCase().includes(q) ||
          a.reason.toLowerCase().includes(q)
      : true;
  });

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-2xl bg-slate-800 dark:bg-pink-600 text-white flex items-center justify-center shadow-sm shrink-0">
          <Settings2 className="w-5 h-5" aria-hidden="true" />
        </div>
        <div>
          <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white leading-tight">
            Settings, Maintenance &amp; Audit Log
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Limits, fees, RBAC roles, Maintenance Mode &amp; logs
          </p>
        </div>
      </div>

      {/* Prominent Maintenance Mode Card */}
      <div className={`rounded-2xl border-2 p-4 sm:p-5 flex flex-col gap-3.5 ${maintOn ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-400' : 'bg-white dark:bg-slate-900 border-amber-300 dark:border-amber-700'}`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${maintOn ? 'bg-rose-600 text-white' : 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'}`}>
              <Wrench className="w-5 h-5" aria-hidden="true" />
            </span>
            <div>
              <h3 className="font-bold text-slate-900 dark:text-white inline-flex items-center gap-1.5 flex-wrap">
                <span>Maintenance Mode:</span>
                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-extrabold ${maintOn ? 'bg-rose-600 text-white' : 'bg-emerald-100 text-emerald-800'}`}>
                  {maintOn ? <Lock className="w-3 h-3" /> : <Globe className="w-3 h-3" />}
                  {maintOn ? 'ON (Locked)' : 'OFF (Live)'}
                </span>
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                When ON, every user sees only the Maintenance screen. Admins remain active.
              </p>
            </div>
          </div>
          {isSuperAdmin && (
            <button
              type="button"
              onClick={() =>
                onConfirm({
                  title: maintOn ? 'Turn OFF Maintenance Mode?' : 'Enable Maintenance Mode?',
                  description: maintOn
                    ? 'Users will immediately regain access to EggBazaar.'
                    : 'Every user will instantly see the full-screen Maintenance notice.',
                  confirmLabel: maintOn ? 'Bring App Live' : 'Lock App (Maintenance ON)',
                  tone: maintOn ? 'success' : 'danger',
                  onConfirm: () =>
                    adminSetMaintenance({ enabled: !maintOn, message: maintMsg, endTime: maintEnd }),
                })
              }
              className={`w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold text-white shadow-sm min-h-[42px] shrink-0 ${
                maintOn ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-rose-600 hover:bg-rose-700'
              }`}
            >
              {maintOn ? <Globe className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
              {maintOn ? 'Turn Maintenance OFF' : 'Turn Maintenance ON'}
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
          <div className="relative">
            <MessageSquare className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
            <input value={maintMsg} onChange={(e) => setMaintMsg(e.target.value)} placeholder="Custom maintenance message" className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
          </div>
          <div className="relative">
            <Clock className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
            <input value={maintEnd} onChange={(e) => setMaintEnd(e.target.value)} placeholder="Optional end time (e.g. 08:00 PM PKT)" className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
          </div>
        </div>
      </div>

      {/* App Limits & Fees */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          updateAdminSettings({
            appName,
            minDeposit: Math.max(1, Number(minDep) || 700),
            maxDeposit: Math.max(0, Number(maxDep) || 0),
            minWithdraw: Number(minWd) || 100,
            maxWithdraw: Number(maxWd) || 100000,
            withdrawFeePercent: Math.max(0, Math.min(25, Number(feePct) || 0)),
            withdrawTimings: wdTimings,
          });
        }}
        className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 flex flex-col gap-3.5"
      >
        <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Settings2 className="w-4 h-4 text-pink-600" aria-hidden="true" />
          Platform Limits &amp; Fees
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
          <label className="flex flex-col gap-1"><span className="font-bold text-slate-500 inline-flex items-center gap-1"><Tag className="w-3 h-3" /> App Name</span><input value={appName} onChange={(e) => setAppName(e.target.value)} className="px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" /></label>
          <label className="flex flex-col gap-1"><span className="font-bold text-slate-500 inline-flex items-center gap-1"><ArrowDownLeft className="w-3 h-3 text-emerald-600" /> Min Deposit</span><input type="number" value={minDep} onChange={(e) => setMinDep(e.target.value)} className="px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" /></label>
          <label className="flex flex-col gap-1"><span className="font-bold text-slate-500 inline-flex items-center gap-1"><ArrowDownLeft className="w-3 h-3 text-emerald-600" /> Max Deposit (0 = Unlimited)</span><input type="number" min={0} value={maxDep} onChange={(e) => setMaxDep(e.target.value)} className="px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" /></label>
          <label className="flex flex-col gap-1"><span className="font-bold text-slate-500 inline-flex items-center gap-1"><ArrowUpRight className="w-3 h-3 text-orange-600" /> Min Withdraw</span><input type="number" value={minWd} onChange={(e) => setMinWd(e.target.value)} className="px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" /></label>
          <label className="flex flex-col gap-1"><span className="font-bold text-slate-500 inline-flex items-center gap-1"><ArrowUpRight className="w-3 h-3 text-orange-600" /> Max Withdraw</span><input type="number" value={maxWd} onChange={(e) => setMaxWd(e.target.value)} className="px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" /></label>
          <label className="flex flex-col gap-1"><span className="font-bold text-slate-500 inline-flex items-center gap-1"><Percent className="w-3 h-3 text-pink-600" /> Withdraw Fee (%)</span><input type="number" value={feePct} onChange={(e) => setFeePct(e.target.value)} className="px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" /></label>
        </div>
        <div className="relative">
          <Clock className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
          <input value={wdTimings} onChange={(e) => setWdTimings(e.target.value)} placeholder="Withdrawal timings (e.g. 9:00 AM – 10:00 PM PKT)" className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs" />
        </div>
        {isSuperAdmin && (
          <button type="submit" className="w-full sm:w-auto self-start inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl bg-pink-600 hover:bg-pink-700 text-white text-xs font-bold min-h-[42px]">
            <Save className="w-4 h-4" aria-hidden="true" />
            Save Settings
          </button>
        )}
      </form>

      {/* Single Main Admin Owner Card */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 flex flex-col gap-3">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Shield className="w-4 h-4 text-pink-600" aria-hidden="true" />
          Main Admin Owner Account
        </h3>
        <div className="rounded-2xl bg-gradient-to-r from-pink-50 via-white to-rose-50 dark:from-pink-950/40 dark:via-slate-900 dark:to-rose-950/30 border border-pink-200/80 dark:border-pink-800/60 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-12 h-12 rounded-2xl bg-gradient-to-br from-pink-600 to-rose-600 text-white flex items-center justify-center shadow-sm shrink-0">
              <Crown className="w-6 h-6" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <strong className="text-sm font-extrabold text-slate-900 dark:text-white">
                  {activeAdmin.name}
                </strong>
                <span className="px-2 py-0.5 rounded-full bg-pink-600 text-white text-[10px] font-extrabold uppercase tracking-wide">
                  Sole Owner
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                {activeAdmin.email}
              </p>
              <p className="text-[11px] font-bold text-emerald-600 inline-flex items-center gap-1 mt-1">
                <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                {activeAdmin.twoFactorEnabled ? '2FA Enabled · Full Platform Control' : 'Full Platform Control'}
              </p>
            </div>
          </div>
          <span className="self-start sm:self-center text-[11px] font-semibold text-slate-500 dark:text-slate-400 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
            Single Admin Mode — No extra sub-admins allowed
          </span>
        </div>
      </div>

      {/* Audit Log Viewer */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 flex flex-col gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <History className="w-4 h-4 text-pink-600" aria-hidden="true" />
            Immutable Audit Log
          </h3>
          <div className="relative sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
            <input value={auditSearch} onChange={(e) => setAuditSearch(e.target.value)} placeholder="Search action, actor, reason..." className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs" />
          </div>
        </div>

        {/* Mobile Audit Cards */}
        <div className="md:hidden flex flex-col gap-2">
          {filteredAudits.map((log) => (
            <div key={log.id} className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3 flex flex-col gap-1 text-[11px]">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono font-bold text-pink-600">{log.action}</span>
                <span className="text-[10px] text-slate-400 font-mono">{log.timestamp}</span>
              </div>
              <p className="text-slate-700 dark:text-slate-200">
                <strong>{log.actorName}</strong> ({log.actorRole}) · {log.targetLabel}
              </p>
              <p className="text-slate-500 inline-flex items-center gap-1 flex-wrap">
                <span>{log.oldValue}</span>
                <ArrowRight className="w-3 h-3 shrink-0" aria-hidden="true" />
                <strong className="text-slate-800 dark:text-white">{log.newValue}</strong>
              </p>
              <p className="text-slate-500 italic">{log.reason}</p>
            </div>
          ))}
        </div>

        {/* Desktop Audit Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-[11px] text-left min-w-[720px]">
            <thead className="text-[10px] uppercase text-slate-400 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-2 pr-3">When</th>
                <th className="py-2 pr-3">Who</th>
                <th className="py-2 pr-3">Action</th>
                <th className="py-2 pr-3">Old → New</th>
                <th className="py-2">Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredAudits.map((log) => (
                <tr key={log.id}>
                  <td className="py-2.5 pr-3 text-slate-400 whitespace-nowrap">{log.timestamp}</td>
                  <td className="py-2.5 pr-3 font-semibold">{log.actorName} <span className="text-slate-400">({log.actorRole})</span></td>
                  <td className="py-2.5 pr-3 font-mono font-bold text-pink-600">{log.action}</td>
                  <td className="py-2.5 pr-3">{log.oldValue} → <strong>{log.newValue}</strong></td>
                  <td className="py-2.5 text-slate-600 dark:text-slate-300">{log.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
