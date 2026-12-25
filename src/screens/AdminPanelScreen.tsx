import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownToLine,
  ArrowLeft,
  ArrowUpFromLine,
  Bell,
  Bird,
  CheckCheck,
  CreditCard,
  Crown,
  Egg,
  FileBarChart2,
  Gift,
  LayoutDashboard,
  Menu,
  MessageSquare,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Settings2,
  ShieldCheck,
  Sun,
  UserPlus,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { AdminCatalogSection } from '../components/admin/AdminCatalogSection';
import {
  AdminConfirmModal,
  type AdminConfirmConfig,
} from '../components/admin/AdminConfirmModal';
import { AdminDashboardSection } from '../components/admin/AdminDashboardSection';
import { AdminFinanceSection } from '../components/admin/AdminFinanceSection';
import { AdminGrowthSection } from '../components/admin/AdminGrowthSection';
import { AdminOpsSection } from '../components/admin/AdminOpsSection';
import { AdminUsersSection } from '../components/admin/AdminUsersSection';
import { useFarm } from '../context/FarmContext';
import type { ScreenId } from '../types/farm';

type AdminPageId =
  | 'dashboard'
  | 'users'
  | 'deposits'
  | 'withdrawals'
  | 'hens'
  | 'eggs'
  | 'payments'
  | 'referrals'
  | 'notifications'
  | 'tickets'
  | 'reports'
  | 'settings';

const ADMIN_PAGE_KEY = 'pinkcoop_admin_page_v1';
const VALID_ADMIN_PAGES = new Set<AdminPageId>([
  'dashboard',
  'users',
  'deposits',
  'withdrawals',
  'hens',
  'eggs',
  'payments',
  'referrals',
  'notifications',
  'tickets',
  'reports',
  'settings',
]);

function loadInitialAdminPage(): AdminPageId {
  try {
    const saved = sessionStorage.getItem(ADMIN_PAGE_KEY);
    if (saved && VALID_ADMIN_PAGES.has(saved as AdminPageId)) {
      return saved as AdminPageId;
    }
  } catch {
    // Ignore
  }
  return 'dashboard';
}

interface Props {
  onNavigate: (screen: ScreenId) => void;
}

export function AdminPanelScreen({ onNavigate }: Props) {
  const {
    state,
    activeAdmin,
    unreadAdminAlerts,
    markAdminAlertRead,
    markAllAdminAlertsRead,
    setViewAsUser,
    logAdminAction,
    showToast,
  } = useFarm();

  const [page, setPage] = useState<AdminPageId>(() => loadInitialAdminPage());

  useEffect(() => {
    try {
      sessionStorage.setItem(ADMIN_PAGE_KEY, page);
    } catch {
      // Ignore
    }
  }, [page]);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [alertsOpen, setAlertsOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [confirmCfg, setConfirmCfg] = useState<AdminConfirmConfig | null>(null);
  const liveAlerts = state.adminLiveAlerts ?? [];

  // Single Owner Admin mode — full control over every section
  const badges = useMemo(() => {
    const pendingDeposits =
      state.depositRequests.filter((d) => d.status === 'Pending').length +
      state.adminDeposits.filter((d) => d.status === 'Pending').length;
    const pendingWithdrawals =
      state.withdrawalRequests.filter((w) => w.status === 'Pending').length +
      state.adminWithdrawals.filter((w) => w.status === 'Pending').length;
    const openTickets = state.supportTickets.filter(
      (t) => t.status === 'Open' || t.status === 'In Progress'
    ).length;
    return { pendingDeposits, pendingWithdrawals, openTickets };
  }, [
    state.adminDeposits,
    state.adminWithdrawals,
    state.depositRequests,
    state.supportTickets,
    state.withdrawalRequests,
  ]);

  const navGroups: Array<{
    label: string;
    items: Array<{
      id: AdminPageId;
      label: string;
      subtitle: string;
      icon: typeof LayoutDashboard;
      badge?: number;
    }>;
  }> = [
    {
      label: 'Overview',
      items: [
        {
          id: 'dashboard',
          label: 'Dashboard',
          subtitle: 'Live KPIs, charts & activity',
          icon: LayoutDashboard,
        },
        {
          id: 'users',
          label: 'Users',
          subtitle: 'Directory, balances & bans',
          icon: Users,
        },
      ],
    },
    {
      label: 'Finance',
      items: [
        {
          id: 'deposits',
          label: 'Deposits',
          subtitle: 'Approve TIDs & screenshots',
          icon: ArrowDownToLine,
          badge: badges.pendingDeposits,
        },
        {
          id: 'withdrawals',
          label: 'Withdrawals',
          subtitle: 'Payout refs & auto-refunds',
          icon: ArrowUpFromLine,
          badge: badges.pendingWithdrawals,
        },
        {
          id: 'payments',
          label: 'Payment Methods',
          subtitle: 'Accounts, limits & QR codes',
          icon: CreditCard,
        },
      ],
    },
    {
      label: 'Marketplace',
      items: [
        {
          id: 'hens',
          label: 'Hens Plans',
          subtitle: 'Catalog, limits & buyers',
          icon: Bird,
        },
        {
          id: 'eggs',
          label: 'Eggs Market',
          subtitle: 'Farmi & Desi live rates',
          icon: Egg,
        },
        {
          id: 'referrals',
          label: 'Referrals & Rewards',
          subtitle: '1 Egg, 30 Farmi, 50 Desi',
          icon: Gift,
        },
      ],
    },
    {
      label: 'Operations',
      items: [
        {
          id: 'notifications',
          label: 'Announcements',
          subtitle: 'Banners, popups & alerts',
          icon: Bell,
        },
        {
          id: 'tickets',
          label: 'Support Tickets',
          subtitle: 'Chats & ban appeals',
          icon: MessageSquare,
          badge: badges.openTickets,
        },
        {
          id: 'reports',
          label: 'Ledger & Reports',
          subtitle: 'Filters, CSV & PDF exports',
          icon: FileBarChart2,
        },
        {
          id: 'settings',
          label: 'Settings & Audit',
          subtitle: 'Maintenance, owner & logs',
          icon: Settings2,
        },
      ],
    },
  ];

  const handleSelectPage = (next: AdminPageId) => {
    setPage(next);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleJump = (next: string) => {
    const valid: AdminPageId[] = [
      'dashboard',
      'users',
      'deposits',
      'withdrawals',
      'hens',
      'eggs',
      'payments',
      'referrals',
      'notifications',
      'tickets',
      'reports',
      'settings',
    ];
    if (valid.includes(next as AdminPageId)) {
      handleSelectPage(next as AdminPageId);
    }
  };

  const handleViewAsUser = (username: string) => {
    setViewAsUser(username);
    logAdminAction({
      action: 'VIEW_AS_USER',
      targetType: 'user',
      targetId: username,
      targetLabel: `@${username}`,
      oldValue: 'Admin Session',
      newValue: 'Read-only User Preview',
      reason: 'Inspected user account view from Admin Panel',
    });
    showToast(`Viewing @${username} in read-only mode`, 'info');
    onNavigate('home');
  };

  const activeNavMeta =
    navGroups.flatMap((g) => g.items).find((i) => i.id === page) ?? navGroups[0].items[0];
  const ActiveIcon = activeNavMeta.icon;
  const maintenanceOn = Boolean(state.adminSettings.maintenance?.enabled);

  const mobileQuickNav: Array<{
    id: AdminPageId | 'more';
    label: string;
    icon: typeof LayoutDashboard;
    badge?: number;
  }> = [
    { id: 'dashboard', label: 'Home', icon: LayoutDashboard },
    { id: 'users', label: 'Users', icon: Users },
    { id: 'deposits', label: 'Deposits', icon: ArrowDownToLine, badge: badges.pendingDeposits },
    { id: 'withdrawals', label: 'Payouts', icon: ArrowUpFromLine, badge: badges.pendingWithdrawals },
    { id: 'more', label: 'More', icon: Menu, badge: badges.openTickets },
  ];

  const renderSidebarContent = (collapsed: boolean, isMobile = false) => (
    <div className="flex flex-col h-full bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800">
      {/* Brand header */}
      <div className="h-16 px-4 flex items-center justify-between border-b border-slate-200 dark:border-slate-800 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-pink-600 to-rose-700 text-white flex items-center justify-center shadow-sm shrink-0">
            <ShieldCheck className="w-5 h-5" aria-hidden="true" />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <div className="text-sm font-extrabold tracking-tight text-slate-900 dark:text-white truncate">
                {state.adminSettings.appName || 'EggBazaar'}
              </div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-pink-600 dark:text-pink-400">
                Main Admin Console
              </div>
            </div>
          )}
        </div>
        {isMobile && (
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation"
            className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Single Owner Badge inside Drawer */}
      {!collapsed && (
        <div className="px-3 pt-3 pb-2 border-b border-slate-100 dark:border-slate-800">
          <div className="rounded-xl bg-gradient-to-r from-pink-50 to-rose-50 dark:from-pink-950/50 dark:to-rose-950/40 border border-pink-200/80 dark:border-pink-800/60 p-2.5 flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-pink-600 text-white flex items-center justify-center shrink-0">
              <Crown className="w-4 h-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                {activeAdmin.name}
              </p>
              <p className="text-[10px] font-semibold text-pink-700 dark:text-pink-300 truncate">
                Owner · Full Control
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Nav links */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 flex flex-col gap-5">
        {navGroups.map((group) => (
          <div key={group.label} className="flex flex-col gap-1">
            {!collapsed && (
              <div className="px-2.5 mb-1 text-[10px] font-extrabold uppercase tracking-widest text-slate-400 dark:text-slate-500">
                {group.label}
              </div>
            )}
            {group.items.map((item) => {
              const Icon = item.icon;
              const isActive = page === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectPage(item.id)}
                  title={collapsed ? item.label : undefined}
                  className={`relative flex items-center gap-2.5 px-2.5 py-2.5 rounded-xl text-xs font-semibold transition min-h-[42px] ${
                    isActive
                      ? 'bg-pink-600 text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  } ${collapsed ? 'justify-center' : ''}`}
                >
                  <span
                    className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-300'
                    }`}
                  >
                    <Icon className="w-4 h-4" aria-hidden="true" />
                  </span>
                  {!collapsed && (
                    <div className="min-w-0 flex-1 text-left">
                      <span className="block truncate font-bold leading-tight">{item.label}</span>
                      <span
                        className={`block truncate text-[10px] leading-tight mt-0.5 ${
                          isActive ? 'text-pink-100' : 'text-slate-400 dark:text-slate-500'
                        }`}
                      >
                        {item.subtitle}
                      </span>
                    </div>
                  )}
                  {item.badge && item.badge > 0 ? (
                    <span
                      className={`text-[10px] font-extrabold tabular-nums px-1.5 py-0.5 rounded-full shrink-0 ${
                        isActive
                          ? 'bg-white text-pink-700'
                          : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                      } ${collapsed ? 'absolute -top-0.5 -right-0.5 px-1.5 py-0 text-[9px]' : ''}`}
                    >
                      {item.badge}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Footer back to user panel */}
      <div className="p-3 border-t border-slate-200 dark:border-slate-800 shrink-0">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className={`w-full flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition min-h-[42px] ${
            collapsed ? 'justify-center' : ''
          }`}
        >
          <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
          {!collapsed && <span>Back to User App</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className={darkMode ? 'dark' : ''}>
      <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors overflow-x-clip">
        {/* Desktop Sidebar */}
        <aside
          className={`hidden lg:block shrink-0 transition-all duration-200 sticky top-0 h-screen ${
            sidebarCollapsed ? 'w-[76px]' : 'w-68'
          }`}
        >
          {renderSidebarContent(sidebarCollapsed)}
        </aside>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-[100] lg:hidden flex">
            <div
              className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
              onClick={() => setMobileMenuOpen(false)}
              aria-hidden="true"
            />
            <aside className="relative w-80 max-w-[88vw] h-full shadow-2xl z-10">
              {renderSidebarContent(false, true)}
            </aside>
          </div>
        )}

        {/* Main workspace */}
        <div className="flex-1 min-w-0 flex flex-col">
          {/* Top bar */}
          <header className="sticky top-0 z-30 h-16 px-3 sm:px-4 lg:px-6 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 sm:gap-3">
            <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation menu"
                className="lg:hidden w-9 h-9 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
              >
                <Menu className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setSidebarCollapsed((c) => !c)}
                aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                className="hidden lg:flex w-9 h-9 rounded-xl border border-slate-200 dark:border-slate-700 items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
              >
                {sidebarCollapsed ? (
                  <PanelLeftOpen className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <PanelLeftClose className="w-4 h-4" aria-hidden="true" />
                )}
              </button>

              <div className="w-8 h-8 rounded-lg bg-pink-50 dark:bg-pink-950/60 text-pink-600 dark:text-pink-300 flex items-center justify-center shrink-0">
                <ActiveIcon className="w-4 h-4" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h1 className="text-sm sm:text-base font-extrabold tracking-tight text-slate-900 dark:text-white truncate leading-tight">
                  {activeNavMeta.label}
                </h1>
                <p className="hidden sm:block text-[10px] font-medium text-slate-400 truncate leading-tight">
                  {activeNavMeta.subtitle}
                </p>
              </div>

              {maintenanceOn && (
                <button
                  type="button"
                  onClick={() => handleSelectPage('settings')}
                  title="Maintenance Mode is ON"
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-amber-100 dark:bg-amber-950 border border-amber-300 dark:border-amber-700 text-[10px] sm:text-[11px] font-bold text-amber-800 dark:text-amber-300 shrink-0"
                >
                  <Wrench className="w-3 h-3" aria-hidden="true" />
                  <span className="hidden sm:inline">Maintenance ON</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              {/* Single Main Admin Owner Pill */}
              <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-pink-50 dark:bg-pink-950/60 border border-pink-200 dark:border-pink-800">
                <Crown className="w-3.5 h-3.5 text-pink-600 dark:text-pink-400 shrink-0" aria-hidden="true" />
                <span className="text-xs font-extrabold text-pink-800 dark:text-pink-200">
                  {activeAdmin.name}
                </span>
                <span className="hidden xl:inline-flex px-1.5 py-0.5 rounded-md bg-pink-600 text-white text-[9px] font-extrabold uppercase tracking-wider">
                  Main Admin
                </span>
              </div>

              {/* Real-Time Alerts Bell */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setAlertsOpen((o) => !o)}
                  aria-label="Live admin alerts"
                  className="relative w-9 h-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition"
                >
                  <Bell className="w-4 h-4" aria-hidden="true" />
                  {unreadAdminAlerts > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-extrabold flex items-center justify-center tabular-nums shadow-sm animate-pulse">
                      {unreadAdminAlerts > 9 ? '9+' : unreadAdminAlerts}
                    </span>
                  )}
                </button>

                {alertsOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-40"
                      onClick={() => setAlertsOpen(false)}
                      aria-hidden="true"
                    />
                    <div className="fixed sm:absolute right-2 sm:right-0 top-16 sm:top-11 z-50 w-[calc(100vw-1rem)] sm:w-96 max-h-[75vh] flex flex-col rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden">
                      <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                          <h3 className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                            Live Alerts ({unreadAdminAlerts} unread)
                          </h3>
                        </div>
                        {liveAlerts.length > 0 && unreadAdminAlerts > 0 && (
                          <button
                            type="button"
                            onClick={markAllAdminAlertsRead}
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-pink-600 hover:underline shrink-0"
                          >
                            <CheckCheck className="w-3.5 h-3.5" aria-hidden="true" />
                            Mark all read
                          </button>
                        )}
                      </div>

                      <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                        {liveAlerts.length === 0 ? (
                          <div className="p-6 text-center text-xs text-slate-500">
                            No live alerts yet. New signups, deposits, withdrawals, and tickets appear here instantly.
                          </div>
                        ) : (
                          liveAlerts.map((alert) => {
                            const Icon =
                              alert.kind === 'new_user'
                                ? UserPlus
                                : alert.kind === 'new_deposit'
                                  ? ArrowDownToLine
                                  : alert.kind === 'new_withdrawal'
                                    ? ArrowUpFromLine
                                    : MessageSquare;
                            const iconCls =
                              alert.kind === 'new_user'
                                ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300'
                                : alert.kind === 'new_deposit'
                                  ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                                  : alert.kind === 'new_withdrawal'
                                    ? 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                                    : 'bg-pink-100 text-pink-700 dark:bg-pink-950 dark:text-pink-300';
                            return (
                              <button
                                key={alert.id}
                                type="button"
                                onClick={() => {
                                  markAdminAlertRead(alert.id);
                                  setAlertsOpen(false);
                                  handleSelectPage(alert.targetPage);
                                }}
                                className={`w-full text-left px-4 py-3 flex items-start gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition ${
                                  !alert.read ? 'bg-pink-50/50 dark:bg-pink-950/20' : ''
                                }`}
                              >
                                <span
                                  className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${iconCls}`}
                                >
                                  <Icon className="w-4 h-4" aria-hidden="true" />
                                </span>
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center justify-between gap-2">
                                    <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                                      {alert.title}
                                    </p>
                                    {!alert.read && (
                                      <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
                                    )}
                                  </div>
                                  <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-snug mt-0.5">
                                    {alert.detail}
                                  </p>
                                  <p className="text-[10px] text-slate-400 mt-1">{alert.timestamp}</p>
                                </div>
                              </button>
                            );
                          })
                        )}
                      </div>
                    </div>
                  </>
                )}
              </div>

              <button
                type="button"
                onClick={() => setDarkMode((d) => !d)}
                aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
                className="w-9 h-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-amber-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition"
              >
                {darkMode ? (
                  <Sun className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Moon className="w-4 h-4" aria-hidden="true" />
                )}
              </button>

              <button
                type="button"
                onClick={() => onNavigate('home')}
                aria-label="Back to User App"
                className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl bg-pink-600 hover:bg-pink-700 text-white text-xs font-bold transition shadow-sm"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">User App</span>
              </button>
            </div>
          </header>

          {/* Page Content */}
          <main className="flex-1 p-3 sm:p-4 lg:p-6 pb-24 lg:pb-8 max-w-[1440px] w-full mx-auto min-w-0">
            {page === 'dashboard' && <AdminDashboardSection onJump={handleJump} />}
            {page === 'users' && (
              <AdminUsersSection
                canEditMoney
                canBan
                onConfirm={setConfirmCfg}
                onViewAsUser={handleViewAsUser}
              />
            )}
            {page === 'deposits' && (
              <AdminFinanceSection
                mode="deposits"
                canProcess
                onConfirm={setConfirmCfg}
              />
            )}
            {page === 'withdrawals' && (
              <AdminFinanceSection
                mode="withdrawals"
                canProcess
                onConfirm={setConfirmCfg}
              />
            )}
            {page === 'hens' && <AdminCatalogSection mode="hens" canEdit />}
            {page === 'eggs' && <AdminCatalogSection mode="eggs" canEdit />}
            {page === 'payments' && (
              <AdminGrowthSection
                mode="payments"
                canEdit
                onConfirm={setConfirmCfg}
              />
            )}
            {page === 'referrals' && (
              <AdminGrowthSection
                mode="referrals"
                canEdit
                onConfirm={setConfirmCfg}
              />
            )}
            {page === 'notifications' && (
              <AdminGrowthSection
                mode="notifications"
                canEdit
                onConfirm={setConfirmCfg}
              />
            )}
            {page === 'tickets' && (
              <AdminOpsSection
                mode="tickets"
                isSuperAdmin
                onConfirm={setConfirmCfg}
              />
            )}
            {page === 'reports' && (
              <AdminOpsSection
                mode="reports"
                isSuperAdmin
                onConfirm={setConfirmCfg}
              />
            )}
            {page === 'settings' && (
              <AdminOpsSection
                mode="settings"
                isSuperAdmin
                onConfirm={setConfirmCfg}
              />
            )}
          </main>

          {/* Mobile Quick-Access Bottom Nav */}
          <nav
            aria-label="Admin quick navigation"
            className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-t border-slate-200 dark:border-slate-800 px-1.5 py-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] shadow-[0_-4px_20px_rgba(15,23,42,0.08)]"
          >
            <div className="grid grid-cols-5 gap-1">
              {mobileQuickNav.map((item) => {
                const Icon = item.icon;
                const active = item.id === 'more' ? mobileMenuOpen : page === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() =>
                      item.id === 'more' ? setMobileMenuOpen(true) : handleSelectPage(item.id)
                    }
                    className={`relative flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded-xl text-[10px] font-bold transition min-h-[48px] ${
                      active
                        ? 'text-pink-600 dark:text-pink-400 bg-pink-50 dark:bg-pink-950/60'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    <span className="relative">
                      <Icon className="w-4.5 h-4.5" aria-hidden="true" />
                      {item.badge && item.badge > 0 ? (
                        <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-amber-500 text-white text-[9px] font-extrabold flex items-center justify-center tabular-nums">
                          {item.badge}
                        </span>
                      ) : null}
                    </span>
                    <span className="truncate max-w-full">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </nav>
        </div>
      </div>

      <AdminConfirmModal
        config={confirmCfg}
        darkMode={darkMode}
        onClose={() => setConfirmCfg(null)}
      />
    </div>
  );
}
