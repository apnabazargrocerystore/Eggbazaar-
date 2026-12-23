import { useState, type FormEvent } from 'react';
import { AlertCircle, Eye, EyeOff, Home, Lock, PlayCircle, User } from 'lucide-react';
import { useFarm } from '../context/FarmContext';
import { ASSETS } from '../data/assets';
import { AssetImg } from '../components/AssetImg';

export function LoginScreen() {
  const { login, setAuthStage, replayIntro } = useFarm();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState('');
  const [forgotOpen, setForgotOpen] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError('');
    const res = login(identifier, password);
    if (!res.ok) {
      setError(res.message);
    }
  };

  return (
    <div className="min-h-screen w-full pinkcoop-shell-bg flex flex-col justify-between p-4 sm:p-6 lg:p-10">
      {/* Top Bar */}
      <header className="w-full max-w-md lg:max-w-5xl mx-auto flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-full overflow-hidden pinkcoop-icon-ring bg-surface-container-lowest shrink-0">
            <AssetImg src={ASSETS.hen} alt="EggBazaar logo" zoom className="w-full h-full" />
          </div>
          <span className="w-0.5 h-6 bg-primary/45 rounded-full" aria-hidden="true" />
          <span className="font-headline text-xl font-bold tracking-wide text-on-surface uppercase">
            EggBazaar
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setAuthStage('app')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl pinkcoop-btn-lime text-xs font-extrabold transition whitespace-nowrap"
          >
            <Home className="w-4 h-4" aria-hidden="true" />
            Browse App
          </button>
          <button
            type="button"
            onClick={replayIntro}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-surface-container-lowest text-primary border border-outline shadow-sm text-xs font-bold hover:bg-surface-container-high transition whitespace-nowrap"
          >
            <PlayCircle className="w-4 h-4" aria-hidden="true" />
            Intro
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-md lg:max-w-5xl mx-auto flex items-center py-6">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 items-stretch">
          {/* Desktop Farm Showcase Left Column */}
          <aside className="hidden lg:flex lg:col-span-6 pinkcoop-card rounded-[32px] p-6 flex-col justify-between gap-5">
            <div className="w-full h-64 rounded-[24px] overflow-hidden border-4 border-white ring-1 ring-outline shadow-md">
              <AssetImg
                src={ASSETS.heroBanner}
                alt="EggBazaar 3D Farm with cute white hen on nest and pink barn"
                className="w-full h-full"
              />
            </div>

            <div className="flex flex-col gap-2">
              <h2 className="font-display text-3xl font-bold text-on-surface leading-tight text-balance">
                Buy Hens. Sell Eggs. Grow Your Business.
              </h2>
              <p className="text-sm font-semibold text-on-surface-variant leading-relaxed">
                Check your daily egg harvests, manage active FARMI HEN plans, sell eggs at steady
                rates, and track your referral rewards in one place.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-2xl bg-surface-container-lowest p-3 border border-outline">
                <span className="block text-[11px] font-bold text-on-surface-variant">
                  Farmi / Desi
                </span>
                <span className="font-headline text-sm sm:text-base font-bold text-primary tabular-nums">
                  700 / 1,000
                </span>
              </div>
              <div className="rounded-2xl bg-surface-container-lowest p-3 border border-outline">
                <span className="block text-[11px] font-bold text-on-surface-variant">
                  Egg Rates
                </span>
                <span className="font-headline text-sm sm:text-base font-bold text-on-surface tabular-nums">
                  Rs. 30 / 50
                </span>
              </div>
              <div className="rounded-2xl bg-surface-container-lowest p-3 border border-outline">
                <span className="block text-[11px] font-bold text-on-surface-variant">
                  Referral
                </span>
                <span className="font-headline text-lg font-bold text-on-surface tabular-nums">
                  +2 Eggs
                </span>
              </div>
            </div>
          </aside>

          {/* Login Form Card */}
          <section className="lg:col-span-6 pinkcoop-card rounded-[32px] p-5 sm:p-7 flex flex-col justify-center gap-5 animate-fade-up">
            {/* Mobile Compact Banner */}
            <div className="lg:hidden w-full h-36 rounded-[22px] overflow-hidden border-2 border-white ring-1 ring-outline shadow-md">
              <AssetImg
                src={ASSETS.heroBanner}
                alt="EggBazaar 3D Farm"
                className="w-full h-full"
              />
            </div>

            <div className="flex items-center gap-3.5">
              <div className="w-14 h-14 rounded-2xl overflow-hidden pinkcoop-icon-ring bg-surface-container-lowest shrink-0">
                <AssetImg src={ASSETS.hen} alt="EggBazaar Hen" zoom className="w-full h-full" />
              </div>
              <div>
                <h1 className="font-display text-3xl font-bold text-on-surface leading-tight">
                  Log In
                </h1>
                <p className="text-xs sm:text-sm font-bold text-on-surface-variant">
                  Sign in to manage your EggBazaar business
                </p>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-surface-container-lowest border-2 border-error/40 text-error text-xs font-bold"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="flex flex-col gap-3.5" noValidate>
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="login-identifier"
                  className="text-xs font-bold text-on-surface px-1"
                >
                  Username, 11-Digit Number, or @gmail.com
                </label>
                <div className="relative">
                  <User
                    className="w-4 h-4 text-primary absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="login-identifier"
                    type="text"
                    autoComplete="username"
                    placeholder="username, 03XX-XXXXXXX, or @gmail.com"
                    value={identifier}
                    onChange={(e) => {
                      setIdentifier(e.target.value);
                      setError('');
                    }}
                    className="w-full h-12 pl-10 pr-4 rounded-2xl bg-surface-container-lowest text-on-surface placeholder:text-on-surface-variant/45 border-2 border-outline font-body text-sm font-bold focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                {identifier.includes('@') &&
                  !identifier.trim().toLowerCase().endsWith('@gmail.com') && (
                    <span className="text-[11px] font-bold text-error px-1">
                      Invalid email! Must end with @gmail.com
                    </span>
                  )}
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="login-password"
                  className="text-xs font-bold text-on-surface px-1"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock
                    className="w-4 h-4 text-primary absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full h-12 pl-10 pr-12 rounded-2xl bg-surface-container-lowest text-on-surface placeholder:text-on-surface-variant/45 border-2 border-outline font-body text-sm font-bold focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-xl flex items-center justify-center text-primary hover:bg-surface-container-low"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Eye className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 px-1">
                <label className="inline-flex items-center gap-2 text-xs font-bold text-on-surface-variant cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 rounded border-outline text-primary focus:ring-primary"
                  />
                  Remember me
                </label>

                <button
                  type="button"
                  onClick={() => setForgotOpen((o) => !o)}
                  className="text-xs font-bold text-primary hover:underline underline-offset-2"
                >
                  Forgot password?
                </button>
              </div>

              {forgotOpen && (
                <div className="rounded-2xl bg-surface-container-lowest border border-outline p-3.5 text-xs font-semibold text-on-surface-variant flex flex-col gap-1.5">
                  <p className="font-bold text-on-surface">Need help accessing your account?</p>
                  <p>
                    Contact official EggBazaar Support from your registered @gmail.com address at{' '}
                    <a
                      href="mailto:eggbazar.online@gmail.com"
                      className="text-primary font-bold underline underline-offset-2"
                    >
                      eggbazar.online@gmail.com
                    </a>{' '}
                    to verify and recover your password.
                  </p>
                </div>
              )}

              <button
                type="submit"
                className="w-full py-3.5 rounded-2xl pinkcoop-btn-lime font-title text-lg font-bold transition mt-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                Log In
              </button>
            </form>

            <p className="text-center text-xs sm:text-sm font-bold text-on-surface-variant">
              New to EggBazaar?{' '}
              <button
                type="button"
                onClick={() => setAuthStage('signup')}
                className="text-primary underline underline-offset-2 hover:text-on-surface"
              >
                Create Account
              </button>
            </p>
          </section>
        </div>
      </main>

      <footer className="w-full max-w-md lg:max-w-5xl mx-auto text-center">
        <p className="text-xs font-bold text-on-surface-variant/85">
          EggBazaar · Buy Hens. Sell Eggs. Grow Your Business.
        </p>
      </footer>
    </div>
  );
}
