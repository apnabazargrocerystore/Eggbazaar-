import { useState, type ReactNode } from 'react';
import {
  AlertCircle,
  ArrowDownToLine,
  ArrowUpFromLine,
  Bell,
  CheckCircle2,
  Headset,
  Home,
  Info,
  LogIn,
  LogOut,
  Menu,
  ReceiptText,
  ShieldCheck,
  UserPlus,
  UserRound,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useFarm } from '../context/FarmContext';
import { ASSETS, formatRupees } from '../data/assets';
import type { ScreenId } from '../types/farm';
import { AssetImg } from './AssetImg';
import { Overlays, type SupportTab } from './Overlays';

interface AppShellProps {
  activeScreen: ScreenId;
  onNavigate: (screen: ScreenId) => void;
  children: ReactNode;
}

const BOTTOM_TABS: { id: ScreenId; label: string; isHomeIcon?: boolean; img?: string; zoom?: boolean }[] = [
  { id: 'home', label: 'Home', isHomeIcon: true },
  { id: 'buy-hen', label: 'Buy Hen', img: ASSETS.hen, zoom: true },
  { id: 'my-farm', label: 'My Farm', img: ASSETS.farmHouse },
  { id: 'sell-eggs', label: 'Sell Eggs', img: ASSETS.coinsEggs, zoom: true },
];

export function AppShell({ activeScreen, onNavigate, children }: AppShellProps) {
  const { state, unreadCount, toast, dismissToast, isAuthenticated, isAdmin, setAuthStage } = useFarm();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [supportTab, setSupportTab] = useState<SupportTab>(null);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [walletModalOpen, setWalletModalOpen] = useState(false);

  const isBuyFlow = activeScreen === 'buy-hen' || activeScreen === 'buy-hen-qty';

  const navItems: {
    id: ScreenId;
    label: string;
    img?: string;
    zoom?: boolean;
    icon?: typeof Home;
    action?: () => void;
  }[] = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'buy-hen', label: 'Buy Hen', img: ASSETS.hen, zoom: true },
    { id: 'my-farm', label: 'My Farm', img: ASSETS.farmHouse },
    { id: 'sell-eggs', label: 'Sell Eggs', img: ASSETS.coinsEggs, zoom: true },
    { id: 'transactions', label: 'Transaction History', img: ASSETS.eggBasket },
    { id: 'team-rewards', label: 'My Team', img: ASSETS.giftBox },
    ...(isAuthenticated
      ? [{ id: 'my-account' as ScreenId, label: 'My Account', icon: UserRound }]
      : []),
  ];

  const handleNavClick = (screen: ScreenId) => {
    if (!isAuthenticated && screen === 'my-account') {
      setDrawerOpen(false);
      setAuthStage('login');
      return;
    }
    onNavigate(screen);
    setDrawerOpen(false);
  };

  const pageTitleMap: Record<ScreenId, string> = {
    home: 'Home Dashboard',
    'buy-hen': 'Select Hens',
    'buy-hen-qty': 'Buy Hens',
    'my-farm': 'My Farm',
    'sell-eggs': 'Egg Sell Market',
    'team-rewards': 'Team Rewards',
    transactions: 'Transaction History',
    deposit: 'Deposit Funds',
    withdraw: 'Withdraw Earnings',
    'my-account': 'My Account',
    admin: 'Admin Panel',
  };

  return (
    <div className="min-h-screen w-full pinkcoop-shell-bg text-on-surface flex">
      {/* DESKTOP PERSISTENT SIDEBAR (echoes Stitch My Account Drawer) */}
      <aside
        aria-label="Desktop Navigation"
        className="hidden lg:flex lg:flex-col lg:w-72 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen p-4"
      >
        <div className="flex-1 pinkcoop-card rounded-[28px] p-4 flex flex-col gap-5 overflow-y-auto">
          {/* Brand Lockup */}
          <button
            type="button"
            onClick={() => handleNavClick('home')}
            className="flex items-center gap-3 px-2 py-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-2xl"
          >
            <div className="w-11 h-11 rounded-full overflow-hidden pinkcoop-icon-ring bg-surface-container-lowest shrink-0">
              <AssetImg src={ASSETS.hen} alt="EggBazaar logo" zoom className="w-full h-full" />
            </div>
            <span className="w-0.5 h-6 bg-primary/40 rounded-full" aria-hidden="true" />
            <span className="font-brand text-[21px] font-extrabold tracking-tight whitespace-nowrap leading-none">
              <span className="text-[#62002b]">Egg</span>
              <span className="text-[#c21869]">Bazaar</span>
            </span>
          </button>

          {/* Compact Wallet Card */}
          <div className="rounded-2xl bg-surface-container-lowest border border-outline p-3.5 flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-on-surface-variant">
                <Wallet className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
                EggBazaar Wallet
              </span>
              <button
                type="button"
                onClick={() => (isAuthenticated ? handleNavClick('my-account') : setAuthStage('login'))}
                className="text-[11px] font-bold text-primary hover:underline"
              >
                {isAuthenticated ? `@${state.profile.username}` : 'Guest Mode'}
              </button>
            </div>
            <p className="font-headline text-2xl text-on-surface tabular-nums">
              {isAuthenticated ? formatRupees(state.walletBalance) : 'Rs. 0'}
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleNavClick('deposit')}
                className={`inline-flex items-center justify-center gap-1.5 py-2 px-2 rounded-2xl text-xs font-extrabold transition active:scale-95 whitespace-nowrap pinkcoop-btn-lime ${
                  activeScreen === 'deposit' ? 'ring-2 ring-primary ring-offset-1' : ''
                }`}
              >
                <span className="w-6 h-6 rounded-full bg-white text-on-secondary flex items-center justify-center shadow-sm shrink-0">
                  <ArrowDownToLine className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
                <span>Deposit</span>
              </button>
              <button
                type="button"
                onClick={() => handleNavClick('withdraw')}
                className={`inline-flex items-center justify-center gap-1.5 py-2 px-2 rounded-2xl text-xs font-extrabold transition active:scale-95 whitespace-nowrap pinkcoop-btn-berry ${
                  activeScreen === 'withdraw' ? 'ring-2 ring-secondary ring-offset-1' : ''
                }`}
              >
                <span className="w-6 h-6 rounded-full bg-white text-primary flex items-center justify-center shadow-sm shrink-0">
                  <ArrowUpFromLine className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
                <span>Withdraw</span>
              </button>
            </div>
          </div>

          {/* Primary Menu Links */}
          <nav aria-label="Account Menu" className="flex flex-col gap-2">
            {navItems.map((item) => {
              const active =
                item.id === activeScreen || (item.id === 'buy-hen' && isBuyFlow);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`w-full flex items-center gap-3 p-2.5 rounded-2xl text-left transition ${
                    active
                      ? 'pinkcoop-btn-lime'
                      : 'bg-surface-container-lowest/85 text-on-surface border border-outline hover:bg-surface-container-high'
                  }`}
                >
                  {item.icon ? (
                    <span
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        active
                          ? 'bg-white/80 text-on-secondary'
                          : 'bg-surface-container-low text-primary border border-outline'
                      }`}
                    >
                      <item.icon className="w-5 h-5" aria-hidden="true" />
                    </span>
                  ) : (
                    <div className="w-9 h-9 rounded-xl overflow-hidden bg-surface-container-lowest border border-white shrink-0">
                      <AssetImg
                        src={item.img!}
                        alt=""
                        zoom={item.zoom}
                        className="w-full h-full"
                      />
                    </div>
                  )}
                  <span className="font-title text-[15px] font-semibold whitespace-nowrap truncate">
                    {item.label}
                  </span>
                </button>
              );
            })}
          </nav>

          {/* Secondary Utility Actions */}
          <div className="mt-auto pt-3 border-t border-outline flex flex-col gap-2">
            {isAdmin && (
              <button
                type="button"
                onClick={() => handleNavClick('admin')}
                className={`w-full flex items-center gap-3 p-2.5 rounded-2xl transition text-left ${
                  activeScreen === 'admin'
                    ? 'pinkcoop-btn-berry'
                    : 'bg-surface-container-lowest/85 text-on-surface border border-outline hover:bg-surface-container-high'
                }`}
              >
                <span
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                    activeScreen === 'admin'
                      ? 'bg-white text-primary'
                      : 'bg-surface-container-low text-primary border border-outline'
                  }`}
                >
                  <ShieldCheck className="w-5 h-5" aria-hidden="true" />
                </span>
                <span className="font-title text-[15px] font-semibold whitespace-nowrap">
                  Admin Panel
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setSupportTab('admin')}
              className="w-full flex items-center gap-3 p-2.5 rounded-2xl bg-surface-container-lowest/85 text-on-surface border border-outline hover:bg-surface-container-high transition text-left"
            >
              <span className="w-9 h-9 rounded-xl bg-surface-container-low text-primary border border-outline flex items-center justify-center shrink-0">
                <Headset className="w-5 h-5" aria-hidden="true" />
              </span>
              <span className="font-title text-[15px] font-semibold whitespace-nowrap">
                Support
              </span>
            </button>
            {isAuthenticated ? (
              <button
                type="button"
                onClick={() => setLogoutOpen(true)}
                className="w-full flex items-center gap-3 p-2.5 rounded-2xl bg-surface-container-lowest/85 text-primary border border-outline hover:bg-surface-container-high transition text-left"
              >
                <span className="w-9 h-9 rounded-xl bg-surface-container-low text-primary border border-outline flex items-center justify-center shrink-0">
                  <LogOut className="w-5 h-5" aria-hidden="true" />
                </span>
                <span className="font-title text-[15px] font-semibold whitespace-nowrap">
                  Log Out
                </span>
              </button>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setAuthStage('login')}
                  className="py-2.5 px-2 rounded-2xl pinkcoop-btn-berry font-title text-xs font-extrabold flex items-center justify-center gap-1.5"
                >
                  <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Log In</span>
                </button>
                <button
                  type="button"
                  onClick={() => setAuthStage('signup')}
                  className="py-2.5 px-2 rounded-2xl pinkcoop-btn-lime font-title text-xs font-extrabold flex items-center justify-center gap-1.5"
                >
                  <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Sign Up</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* MAIN COLUMN */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* MOBILE FIXED TOP HEADER (Exact Stitch Glossy Pill) */}
        <header className="lg:hidden fixed top-0 left-0 right-0 z-40 px-3 pt-2 pointer-events-none">
          <div className="max-w-md mx-auto pointer-events-auto flex items-center justify-between px-3 py-2 rounded-[26px] pinkcoop-card">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open My Account menu"
              className="inline-flex items-center justify-center w-11 h-11 rounded-2xl bg-surface-container-low text-primary border-2 border-outline shadow-sm hover:bg-surface-container-high active:translate-y-0.5 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary shrink-0"
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => handleNavClick('home')}
              className="flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-full px-1"
            >
              <div className="w-9 h-9 rounded-full overflow-hidden pinkcoop-icon-ring bg-surface-container-lowest shrink-0">
                <AssetImg src={ASSETS.hen} alt="EggBazaar logo" zoom className="w-full h-full" />
              </div>
              <span className="w-0.5 h-6 bg-primary/50 rounded-full" aria-hidden="true" />
              <span className="font-brand text-[19px] font-extrabold tracking-tight whitespace-nowrap leading-none">
                <span className="text-[#62002b]">Egg</span>
                <span className="text-[#c21869]">Bazaar</span>
              </span>
            </button>

            <button
              type="button"
              onClick={() => setNotifOpen(true)}
              aria-label={`Notifications (${unreadCount} unread)`}
              className="relative inline-flex items-center justify-center w-11 h-11 rounded-2xl bg-surface-container-low text-primary border-2 border-outline shadow-sm hover:bg-surface-container-high active:translate-y-0.5 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary shrink-0"
            >
              <Bell className="w-5 h-5" aria-hidden="true" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 inline-flex items-center justify-center min-w-[20px] h-5 px-1 rounded-full bg-primary text-on-primary border-2 border-white text-[11px] font-bold tabular-nums shadow-sm">
                  {unreadCount}
                </span>
              )}
            </button>
          </div>
        </header>

        {/* DESKTOP TOP BAR */}
        <header className="hidden lg:flex items-center justify-between gap-8 px-6 pt-5 pb-2 max-w-6xl w-full mx-auto">
          <div className="flex items-center gap-3 min-w-0">
            <h1 className="font-display text-3xl text-on-surface truncate">
              {pageTitleMap[activeScreen]}
            </h1>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setNotifOpen(true)}
              aria-label={`Notifications (${unreadCount} unread)`}
              className="relative inline-flex items-center justify-center w-11 h-11 rounded-2xl pinkcoop-card-soft text-primary hover:bg-surface-container-high transition"
            >
              <Bell className="w-5 h-5" aria-hidden="true" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 inline-flex items-center justify-center min-w-[20px] h-5 px-1 rounded-full bg-primary text-on-primary border-2 border-white text-[11px] font-bold tabular-nums shadow-sm">
                  {unreadCount}
                </span>
              )}
            </button>
            {!isAuthenticated && (
              <>
                <button
                  type="button"
                  onClick={() => setAuthStage('login')}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full pinkcoop-btn-berry font-title text-sm font-bold whitespace-nowrap shrink-0"
                >
                  <LogIn className="w-4 h-4" aria-hidden="true" />
                  <span>Log In</span>
                </button>
                <button
                  type="button"
                  onClick={() => setAuthStage('signup')}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full pinkcoop-card-soft text-primary font-title text-sm font-bold hover:bg-surface-container-high whitespace-nowrap shrink-0"
                >
                  <UserPlus className="w-4 h-4" aria-hidden="true" />
                  <span>Sign Up</span>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => handleNavClick(activeScreen === 'buy-hen' ? 'buy-hen-qty' : 'buy-hen')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full pinkcoop-btn-lime font-title text-sm font-semibold whitespace-nowrap shrink-0"
            >
              Buy Hen
            </button>
          </div>
        </header>

        {/* SCROLLABLE PAGE CONTENT */}
        <main className="flex-1 w-full max-w-md lg:max-w-6xl mx-auto pt-[84px] lg:pt-4 pb-28 lg:pb-10 px-0 lg:px-6">
          {!isAuthenticated && (
            <div className="px-4 lg:px-0 mb-3">
              <div className="rounded-2xl bg-white/95 border-2 border-white ring-1 ring-primary/25 shadow-sm px-3.5 py-2.5 flex items-center justify-between gap-2.5">
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-primary leading-tight">
                    Preview Mode · Full App Open
                  </p>
                  <p className="text-[11px] font-semibold text-on-surface-variant truncate">
                    Log in or sign up to deposit &amp; buy hens
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setAuthStage('login')}
                    className="px-3 py-1.5 rounded-full pinkcoop-btn-berry text-[11px] font-extrabold whitespace-nowrap"
                  >
                    Log In
                  </button>
                  <button
                    type="button"
                    onClick={() => setAuthStage('signup')}
                    className="px-3 py-1.5 rounded-full pinkcoop-btn-lime text-[11px] font-extrabold whitespace-nowrap"
                  >
                    Sign Up
                  </button>
                </div>
              </div>
            </div>
          )}
          {children}
        </main>
      </div>

      {/* MOBILE FIXED BOTTOM NAVIGATION BAR (Exact 4 Stitch items) */}
      <nav
        aria-label="Primary Navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 px-3 pb-1.5 pointer-events-none"
      >
        <div className="max-w-md mx-auto pointer-events-auto grid grid-cols-4 items-center gap-1 px-1.5 py-1 rounded-[22px] pinkcoop-card border-[3px]!">
          {BOTTOM_TABS.map((tab) => {
            const active =
              tab.id === activeScreen || (tab.id === 'buy-hen' && isBuyFlow);
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleNavClick(tab.id)}
                aria-current={active ? 'page' : undefined}
                className={`relative flex flex-col items-center justify-center gap-0.5 py-1 px-1 rounded-[16px] min-h-[48px] transition-all duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                  active
                    ? 'pinkcoop-btn-lime'
                    : 'bg-transparent hover:bg-surface-container-high/70'
                }`}
              >
                <span
                  className={`w-7 h-7 rounded-full flex items-center justify-center overflow-hidden p-[1px] transition-all duration-150 ${
                    active
                      ? 'bg-white border border-white ring-1 ring-[#69a100] shadow-sm'
                      : 'bg-surface-container-lowest border border-outline'
                  }`}
                >
                  {tab.isHomeIcon ? (
                    <span
                      className={`w-full h-full rounded-full flex items-center justify-center transition-colors duration-150 ${
                        active ? 'bg-secondary text-on-secondary' : 'bg-surface-container-low text-primary'
                      }`}
                    >
                      <Home className="w-4 h-4" aria-hidden="true" />
                    </span>
                  ) : (
                    <div className="w-full h-full rounded-full overflow-hidden">
                      <AssetImg
                        src={tab.img!}
                        alt=""
                        zoom={tab.zoom}
                        className="w-full h-full rounded-full"
                      />
                    </div>
                  )}
                </span>
                <span
                  className={`text-[10px] leading-tight whitespace-nowrap transition-colors duration-150 ${
                    active
                      ? 'text-on-secondary font-extrabold'
                      : 'text-primary/80 font-bold'
                  }`}
                >
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* MOBILE ACCOUNT DRAWER */}
      {drawerOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-on-primary-container/45 backdrop-blur-sm flex"
          role="dialog"
          aria-modal="true"
          aria-label="My Account Menu"
          onClick={() => setDrawerOpen(false)}
        >
          <div
            className="w-80 max-w-[86vw] h-full bg-surface text-on-surface border-r-4 border-white shadow-2xl p-4 flex flex-col gap-4 overflow-y-auto animate-drawer-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-outline">
              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  if (isAuthenticated) handleNavClick('my-account');
                  else setAuthStage('login');
                }}
                className="flex items-center gap-2.5 text-left rounded-2xl pr-2 hover:opacity-90 transition"
              >
                <div className="w-10 h-10 rounded-full overflow-hidden pinkcoop-icon-ring bg-surface-container-lowest">
                  <AssetImg src={ASSETS.hen} alt="" zoom className="w-full h-full" />
                </div>
                <div>
                  <h2 className="font-headline text-xl text-on-surface leading-tight">
                    {isAuthenticated ? 'My Account' : 'EggBazaar'}
                  </h2>
                  <p className="text-[11px] font-bold text-primary">
                    {isAuthenticated ? 'Open full profile page' : 'Log in or create account'}
                  </p>
                </div>
              </button>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close My Account menu"
                className="w-10 h-10 rounded-xl bg-surface-container-lowest text-primary border-2 border-outline flex items-center justify-center hover:bg-surface-container-high"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            {/* Wallet Mini Summary inside drawer */}
            <div className="rounded-2xl bg-surface-container-lowest border border-outline p-3.5 flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-on-surface-variant">EggBazaar Wallet</span>
                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false);
                    if (isAuthenticated) handleNavClick('my-account');
                    else setAuthStage('login');
                  }}
                  className="text-xs font-bold text-primary hover:underline"
                >
                  {isAuthenticated ? `@${state.profile.username}` : 'Guest Mode'}
                </button>
              </div>
              <p className="font-headline text-2xl text-on-surface tabular-nums">
                {isAuthenticated ? formatRupees(state.walletBalance) : 'Rs. 0'}
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleNavClick('deposit')}
                  className={`inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-2xl text-xs font-extrabold transition active:scale-95 whitespace-nowrap pinkcoop-btn-lime ${
                    activeScreen === 'deposit' ? 'ring-2 ring-primary ring-offset-1' : ''
                  }`}
                >
                  <span className="w-6 h-6 rounded-full bg-white text-on-secondary flex items-center justify-center shadow-sm shrink-0">
                    <ArrowDownToLine className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                  <span>Deposit</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleNavClick('withdraw')}
                  className={`inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-2xl text-xs font-extrabold transition active:scale-95 whitespace-nowrap pinkcoop-btn-berry ${
                    activeScreen === 'withdraw' ? 'ring-2 ring-secondary ring-offset-1' : ''
                  }`}
                >
                  <span className="w-6 h-6 rounded-full bg-white text-primary flex items-center justify-center shadow-sm shrink-0">
                    <ArrowUpFromLine className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                  <span>Withdraw</span>
                </button>
              </div>
            </div>

            <nav aria-label="Account Navigation" className="flex flex-col gap-2">
              {navItems.map((item) => {
                const active =
                  item.id === activeScreen || (item.id === 'buy-hen' && isBuyFlow);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavClick(item.id)}
                    className={`w-full flex items-center gap-3 p-2.5 rounded-2xl text-left transition ${
                      active
                        ? 'pinkcoop-btn-lime'
                        : 'bg-surface-container-low text-on-surface border-2 border-white ring-1 ring-outline shadow-sm hover:bg-surface-container-high'
                    }`}
                  >
                    {item.icon ? (
                      <span className="w-9 h-9 rounded-xl bg-surface-container-lowest border border-outline flex items-center justify-center text-primary shrink-0">
                        <item.icon className="w-5 h-5" aria-hidden="true" />
                      </span>
                    ) : (
                      <div className="w-9 h-9 rounded-xl overflow-hidden border border-white shrink-0">
                        <AssetImg
                          src={item.img!}
                          alt=""
                          zoom={item.zoom}
                          className="w-full h-full"
                        />
                      </div>
                    )}
                    <span className="font-title text-[15px] font-semibold">{item.label}</span>
                  </button>
                );
              })}

              {isAdmin && (
                <button
                  type="button"
                  onClick={() => handleNavClick('admin')}
                  className={`w-full flex items-center gap-3 p-2.5 rounded-2xl text-left transition ${
                    activeScreen === 'admin'
                      ? 'pinkcoop-btn-berry'
                      : 'bg-surface-container-low text-on-surface border-2 border-white ring-1 ring-outline shadow-sm hover:bg-surface-container-high'
                  }`}
                >
                  <span className="w-9 h-9 rounded-xl bg-surface-container-lowest border border-outline flex items-center justify-center text-primary shrink-0">
                    <ShieldCheck className="w-5 h-5" aria-hidden="true" />
                  </span>
                  <span className="font-title text-[15px] font-semibold">Admin Panel</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  setSupportTab('admin');
                }}
                className="w-full flex items-center gap-3 p-2.5 rounded-2xl bg-surface-container-low text-on-surface border-2 border-white ring-1 ring-outline shadow-sm hover:bg-surface-container-high text-left"
              >
                <span className="w-9 h-9 rounded-xl bg-surface-container-lowest border border-outline flex items-center justify-center text-primary shrink-0">
                  <Headset className="w-5 h-5" aria-hidden="true" />
                </span>
                <span className="font-title text-[15px] font-semibold">Support</span>
              </button>

              {isAuthenticated ? (
                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false);
                    setLogoutOpen(true);
                  }}
                  className="w-full flex items-center gap-3 p-2.5 rounded-2xl bg-surface-container-low text-primary border-2 border-white ring-1 ring-outline shadow-sm hover:bg-surface-container-high text-left"
                >
                  <span className="w-9 h-9 rounded-xl bg-surface-container-lowest border border-outline flex items-center justify-center text-primary shrink-0">
                    <LogOut className="w-5 h-5" aria-hidden="true" />
                  </span>
                  <span className="font-title text-[15px] font-semibold">Log Out</span>
                </button>
              ) : (
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setDrawerOpen(false);
                      setAuthStage('login');
                    }}
                    className="py-3 rounded-2xl pinkcoop-btn-berry font-title text-sm font-extrabold flex items-center justify-center gap-1.5"
                  >
                    <LogIn className="w-4 h-4" aria-hidden="true" />
                    <span>Log In</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDrawerOpen(false);
                      setAuthStage('signup');
                    }}
                    className="py-3 rounded-2xl pinkcoop-btn-lime font-title text-sm font-extrabold flex items-center justify-center gap-1.5"
                  >
                    <UserPlus className="w-4 h-4" aria-hidden="true" />
                    <span>Sign Up</span>
                  </button>
                </div>
              )}
            </nav>

            <div className="mt-auto pt-3 flex items-center justify-center gap-2 text-xs font-bold text-on-surface-variant">
              <Users className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Referred by {state.profile.referredBy}</span>
              <span aria-hidden="true">·</span>
              <ReceiptText className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{state.transactions.length} logs</span>
            </div>
          </div>
        </div>
      )}

      {/* SHARED MODALS */}
      <Overlays
        notifOpen={notifOpen}
        onCloseNotif={() => setNotifOpen(false)}
        supportTab={supportTab}
        onCloseSupport={() => setSupportTab(null)}
        onChangeSupportTab={(tab) => setSupportTab(tab)}
        logoutOpen={logoutOpen}
        onCloseLogout={() => setLogoutOpen(false)}
        walletModalOpen={walletModalOpen}
        walletModalMode="topup"
        onCloseWalletModal={() => setWalletModalOpen(false)}
        onNavigate={handleNavClick}
      />

      {/* TOAST FEEDBACK */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-24 lg:bottom-6 left-1/2 -translate-x-1/2 z-[60] max-w-[92vw] animate-toast-in"
        >
          <button
            type="button"
            onClick={dismissToast}
            className={`flex items-center gap-2.5 px-4 py-3 rounded-2xl border-2 border-white shadow-xl text-sm font-bold ${
              toast.tone === 'error'
                ? 'bg-error text-on-error'
                : toast.tone === 'info'
                  ? 'bg-primary text-on-primary'
                  : 'bg-secondary text-on-secondary'
            }`}
          >
            {toast.tone === 'error' ? (
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            ) : toast.tone === 'info' ? (
              <Info className="w-4 h-4 shrink-0" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            )}
            <span>{toast.message}</span>
          </button>
        </div>
      )}
    </div>
  );
}
