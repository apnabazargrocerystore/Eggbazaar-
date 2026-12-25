import { Suspense, lazy, useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Info, Lock, LogIn, Megaphone, UserPlus, X } from 'lucide-react';
import { AppShell } from './components/AppShell';
import { Overlays, type SupportTab } from './components/Overlays';
import {
  BanOverlay,
  MaintenanceOverlay,
  ViewAsUserBanner,
} from './components/UserSystemGuards';
import { FarmProvider, useFarm } from './context/FarmContext';
import { HomeDashboard } from './screens/HomeDashboard';
import { SplashScreen } from './screens/SplashScreen';
import type { HenBreed, ScreenId } from './types/farm';

const ACTIVE_SCREEN_KEY = 'pinkcoop_active_screen_v1';
const SELECTED_BREED_KEY = 'pinkcoop_selected_breed_v1';
const VALID_SCREENS = new Set<ScreenId>([
  'home',
  'buy-hen',
  'buy-hen-qty',
  'my-farm',
  'sell-eggs',
  'team-rewards',
  'transactions',
  'deposit',
  'withdraw',
  'my-account',
  'admin',
]);

function readScreenFromHash(): ScreenId | null {
  try {
    const raw = window.location.hash.replace(/^#/, '').trim();
    if (raw && VALID_SCREENS.has(raw as ScreenId)) {
      return raw as ScreenId;
    }
  } catch {
    // Ignore
  }
  return null;
}

function loadInitialScreen(): ScreenId {
  const fromHash = readScreenFromHash();
  if (fromHash) return fromHash;
  try {
    const saved = sessionStorage.getItem(ACTIVE_SCREEN_KEY);
    if (saved && VALID_SCREENS.has(saved as ScreenId)) {
      return saved as ScreenId;
    }
  } catch {
    // Ignore
  }
  return 'home';
}

function loadInitialBreed(): HenBreed {
  try {
    const saved = sessionStorage.getItem(SELECTED_BREED_KEY);
    if (saved === 'desi' || saved === 'farmi') return saved;
  } catch {
    // Ignore
  }
  return 'farmi';
}

const AdminPanelScreen = lazy(() =>
  import('./screens/AdminPanelScreen').then((m) => ({ default: m.AdminPanelScreen }))
);
const BuyHenScreen = lazy(() =>
  import('./screens/BuyHenScreen').then((m) => ({ default: m.BuyHenScreen }))
);
const BuyHensQuantityScreen = lazy(() =>
  import('./screens/BuyHensQuantityScreen').then((m) => ({ default: m.BuyHensQuantityScreen }))
);
const DepositScreen = lazy(() =>
  import('./screens/DepositScreen').then((m) => ({ default: m.DepositScreen }))
);
const EggSellMarketScreen = lazy(() =>
  import('./screens/EggSellMarketScreen').then((m) => ({ default: m.EggSellMarketScreen }))
);
const LoginScreen = lazy(() =>
  import('./screens/LoginScreen').then((m) => ({ default: m.LoginScreen }))
);
const MyAccountScreen = lazy(() =>
  import('./screens/MyAccountScreen').then((m) => ({ default: m.MyAccountScreen }))
);
const MyFarmScreen = lazy(() =>
  import('./screens/MyFarmScreen').then((m) => ({ default: m.MyFarmScreen }))
);
const OnboardingScreen = lazy(() =>
  import('./screens/OnboardingScreen').then((m) => ({ default: m.OnboardingScreen }))
);
const SignUpScreen = lazy(() =>
  import('./screens/SignUpScreen').then((m) => ({ default: m.SignUpScreen }))
);
const TeamRewardsScreen = lazy(() =>
  import('./screens/TeamRewardsScreen').then((m) => ({ default: m.TeamRewardsScreen }))
);
const TransactionsScreen = lazy(() =>
  import('./screens/TransactionsScreen').then((m) => ({ default: m.TransactionsScreen }))
);
const WithdrawScreen = lazy(() =>
  import('./screens/WithdrawScreen').then((m) => ({ default: m.WithdrawScreen }))
);

function RouteLoadingFallback() {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 p-6">
      <div className="w-10 h-10 rounded-full border-4 border-[#ffd9e2] border-t-[#c21869] animate-spin" />
      <p className="font-brand text-xs font-bold tracking-wide text-[#790033]/70">
        Loading EggBazaar...
      </p>
    </div>
  );
}

function GlobalToast() {
  const { toast, dismissToast } = useFarm();
  if (!toast) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-24 lg:bottom-6 left-1/2 -translate-x-1/2 z-[130] max-w-[92vw] animate-toast-in"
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
  );
}

function PinkCoopRouter() {
  const {
    authStage,
    state,
    viewAsUser,
    setViewAsUser,
    authPrompt,
    closeAuthPrompt,
    openAuthPrompt,
    setAuthStage,
    isAuthenticated,
    isAdmin,
    adminRedirectPending,
    clearAdminRedirect,
  } = useFarm();
  const [screen, setScreen] = useState<ScreenId>(() => loadInitialScreen());
  const [selectedBreed, setSelectedBreed] = useState<HenBreed>(() => loadInitialBreed());
  const [quickSupportTab, setQuickSupportTab] = useState<SupportTab>(null);
  const [dismissedIds, setDismissedIds] = useState<string[]>([]);

  const matchingAnnouncements = state.announcements.filter((a) => {
    if (!a.active || dismissedIds.includes(a.id)) return false;
    if (a.targetUsernames === 'all') return true;
    return a.targetUsernames.some(
      (u) => u.toLowerCase() === state.profile.username.toLowerCase()
    );
  });
  const liveBanner = matchingAnnouncements.find((a) => a.kind === 'banner');
  const livePopup = matchingAnnouncements.find((a) => a.kind === 'popup');

  const navigate = (next: ScreenId) => {
    if (next === 'my-account' && !isAuthenticated) {
      openAuthPrompt('access your account');
      return;
    }
    setScreen(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setQuickSupportTab(null);
        closeAuthPrompt();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [closeAuthPrompt]);

  useEffect(() => {
    try {
      sessionStorage.setItem(SELECTED_BREED_KEY, selectedBreed);
    } catch {
      // Ignore
    }
  }, [selectedBreed]);

  useEffect(() => {
    try {
      sessionStorage.setItem(ACTIVE_SCREEN_KEY, screen);
    } catch {
      // Ignore
    }
    if (authStage === 'app') {
      const targetHash = `#${screen}`;
      if (window.location.hash !== targetHash) {
        window.history.replaceState(
          null,
          '',
          `${window.location.pathname}${window.location.search}${targetHash}`
        );
      }
    }
  }, [authStage, screen]);

  useEffect(() => {
    const onHashChange = () => {
      const next = readScreenFromHash();
      if (!next) return;
      if (next === 'my-account' && !isAuthenticated) return;
      if (next === 'admin' && !isAdmin) return;
      setScreen(next);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [isAdmin, isAuthenticated]);

  useEffect(() => {
    if (adminRedirectPending && isAdmin) {
      setScreen('admin');
      clearAdminRedirect();
      return;
    }
    if (screen === 'admin' && !isAdmin) {
      setScreen('home');
    }
    if (screen === 'my-account' && !isAuthenticated) {
      setScreen('home');
    }
  }, [adminRedirectPending, clearAdminRedirect, isAdmin, isAuthenticated, screen]);

  if (authStage === 'splash') {
    return (
      <>
        <SplashScreen />
        <GlobalToast />
      </>
    );
  }

  if (authStage === 'onboarding') {
    return (
      <>
        <Suspense fallback={<RouteLoadingFallback />}>
          <OnboardingScreen />
        </Suspense>
        <GlobalToast />
      </>
    );
  }

  if (authStage === 'login') {
    return (
      <>
        <Suspense fallback={<RouteLoadingFallback />}>
          <LoginScreen />
        </Suspense>
        <GlobalToast />
      </>
    );
  }

  if (authStage === 'signup') {
    return (
      <>
        <Suspense fallback={<RouteLoadingFallback />}>
          <SignUpScreen />
        </Suspense>
        <GlobalToast />
      </>
    );
  }

  if (screen === 'admin' && isAdmin) {
    return (
      <>
        <Suspense fallback={<RouteLoadingFallback />}>
          <AdminPanelScreen onNavigate={navigate} />
        </Suspense>
        <GlobalToast />
      </>
    );
  }

  return (
    <>
      {viewAsUser && (
        <ViewAsUserBanner
          onReturn={() => {
            setViewAsUser(null);
            navigate('admin');
          }}
        />
      )}
      <AppShell activeScreen={screen} onNavigate={navigate}>
        {liveBanner && (
          <div className="px-4 lg:px-0 mb-3">
            <div className="rounded-2xl bg-gradient-to-r from-primary to-pink-600 text-white px-4 py-3 flex items-start gap-3 shadow-md">
              <Megaphone className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="font-title text-sm font-bold leading-tight">{liveBanner.title}</p>
                <p className="text-xs font-semibold text-white/90 mt-0.5">{liveBanner.message}</p>
              </div>
              <button
                type="button"
                aria-label="Dismiss announcement"
                onClick={() => setDismissedIds((prev) => [...prev, liveBanner.id])}
                className="p-1 rounded-lg hover:bg-white/20 shrink-0"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
        <Suspense fallback={<RouteLoadingFallback />}>
          {screen === 'home' && (
            <HomeDashboard
              onNavigate={navigate}
              onOpenSupport={(tab) => setQuickSupportTab(tab)}
            />
          )}
          {screen === 'buy-hen' && (
            <BuyHenScreen
              onNavigate={navigate}
              onSelectBreed={(breed) => {
                setSelectedBreed(breed);
                navigate('buy-hen-qty');
              }}
            />
          )}
          {screen === 'buy-hen-qty' && (
            <BuyHensQuantityScreen
              onNavigate={navigate}
              breed={selectedBreed}
              onSelectBreed={setSelectedBreed}
            />
          )}
          {screen === 'my-farm' && (
            <MyFarmScreen
              onNavigate={navigate}
              onSelectBreedToBuy={(breed) => {
                setSelectedBreed(breed);
                navigate('buy-hen-qty');
              }}
            />
          )}
          {screen === 'sell-eggs' && <EggSellMarketScreen onNavigate={navigate} />}
          {screen === 'team-rewards' && <TeamRewardsScreen onNavigate={navigate} />}
          {screen === 'transactions' && <TransactionsScreen onNavigate={navigate} />}
          {screen === 'deposit' && <DepositScreen onNavigate={navigate} />}
          {screen === 'withdraw' && <WithdrawScreen onNavigate={navigate} />}
          {screen === 'my-account' && isAuthenticated && (
            <MyAccountScreen
              onNavigate={navigate}
              onOpenSupport={(tab) => setQuickSupportTab(tab)}
            />
          )}
        </Suspense>

        {/* Triggered directly from Home Dashboard Support & Community cards */}
        {quickSupportTab && (
          <Overlays
            notifOpen={false}
            onCloseNotif={() => {}}
            supportTab={quickSupportTab}
            onCloseSupport={() => setQuickSupportTab(null)}
            onChangeSupportTab={(tab) => setQuickSupportTab(tab)}
            logoutOpen={false}
            onCloseLogout={() => {}}
            walletModalOpen={false}
            walletModalMode="topup"
            onCloseWalletModal={() => {}}
            onNavigate={navigate}
          />
        )}
      </AppShell>

      {state.adminSettings.maintenance?.enabled && (
        <MaintenanceOverlay onOpenAdmin={() => navigate('admin')} />
      )}
      {!state.adminSettings.maintenance?.enabled && state.currentUserBan?.banned && (
        <BanOverlay onOpenAdmin={() => navigate('admin')} />
      )}
      {!state.adminSettings.maintenance?.enabled &&
        !state.currentUserBan?.banned &&
        livePopup && (
          <div className="fixed inset-0 z-[120] bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="w-full max-w-sm rounded-[28px] pinkcoop-card p-5 flex flex-col gap-3 text-center shadow-2xl">
              <div className="w-12 h-12 rounded-2xl bg-primary text-white mx-auto flex items-center justify-center shadow-md">
                <Megaphone className="w-6 h-6" aria-hidden="true" />
              </div>
              <h3 className="font-headline text-xl font-bold text-on-surface">
                {livePopup.title}
              </h3>
              <p className="text-sm font-semibold text-on-surface-variant leading-relaxed">
                {livePopup.message}
              </p>
              <button
                type="button"
                onClick={() => setDismissedIds((prev) => [...prev, livePopup.id])}
                className="w-full py-3 rounded-2xl pinkcoop-btn-lime font-title text-sm font-bold"
              >
                Got it!
              </button>
            </div>
          </div>
        )}
      {authPrompt?.open && (
        <div
          className="fixed inset-0 z-[125] bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Account Required"
          onClick={closeAuthPrompt}
        >
          <div
            className="w-full max-w-sm rounded-[28px] pinkcoop-card p-5 sm:p-6 flex flex-col gap-4 text-center shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-14 h-14 rounded-2xl bg-primary text-white mx-auto flex items-center justify-center border-2 border-white shadow-md">
              <Lock className="w-7 h-7" aria-hidden="true" />
            </div>
            <div>
              <h3 className="font-display text-2xl font-extrabold text-on-surface leading-tight">
                Log In or Sign Up First
              </h3>
              <p className="text-xs sm:text-sm font-semibold text-on-surface-variant mt-1.5 leading-relaxed">
                You are browsing EggBazaar in guest mode. Please create a verified account or log in
                to <strong>{authPrompt.actionLabel}</strong>.
              </p>
            </div>
            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => {
                  closeAuthPrompt();
                  setAuthStage('signup');
                }}
                className="w-full py-3 rounded-full pinkcoop-btn-lime font-title text-sm sm:text-base font-extrabold flex items-center justify-center gap-2 transition active:scale-[0.98]"
              >
                <UserPlus className="w-4 h-4" aria-hidden="true" />
                <span>Sign Up (New Account)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  closeAuthPrompt();
                  setAuthStage('login');
                }}
                className="w-full py-3 rounded-full pinkcoop-btn-berry font-title text-sm sm:text-base font-extrabold flex items-center justify-center gap-2 transition active:scale-[0.98]"
              >
                <LogIn className="w-4 h-4" aria-hidden="true" />
                <span>Log In</span>
              </button>
              <button
                type="button"
                onClick={closeAuthPrompt}
                className="w-full py-2 text-xs font-extrabold text-on-surface-variant hover:text-primary transition"
              >
                Continue Browsing App
              </button>
            </div>
          </div>
        </div>
      )}
      <GlobalToast />
    </>
  );
}

export default function App() {
  return (
    <FarmProvider>
      <PinkCoopRouter />
    </FarmProvider>
  );
}
