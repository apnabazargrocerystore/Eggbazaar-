import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Gift,
  Home,
  Lock,
  Mail,
  Phone,
  PlayCircle,
  ShieldCheck,
  User,
  UserPlus,
  XCircle,
} from 'lucide-react';
import { useFarm } from '../context/FarmContext';
import { ASSETS } from '../data/assets';
import { AssetImg } from '../components/AssetImg';

export function SignUpScreen() {
  const { signUp, isUsernameTaken, setAuthStage, replayIntro, pendingReferralCode } = useFarm();
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [referralCode, setReferralCode] = useState(pendingReferralCode || '');
  const [acceptedTerms, setAcceptedTerms] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (pendingReferralCode && !referralCode) {
      setReferralCode(pendingReferralCode);
    }
  }, [pendingReferralCode, referralCode]);

  const cleanUsername = username.trim().toLowerCase();
  const usernameFormatOk = /^[a-z0-9_]{4,20}$/.test(cleanUsername);
  const usernameTakenNow = cleanUsername.length >= 4 && isUsernameTaken(cleanUsername);

  const phoneDigits = phone.replace(/\D/g, '');
  const phoneValid11 = phoneDigits.length === 11 && phoneDigits.startsWith('03');

  const cleanEmail = email.trim().toLowerCase();
  const emailIsGmail =
    /^[a-z0-9](?:[a-z0-9._%+-]{1,62}[a-z0-9])?@gmail\.com$/i.test(cleanEmail);

  const pwChecks = {
    len: password.length >= 8,
    upper: /[A-Z]/.test(password),
    lower: /[a-z]/.test(password),
    num: /\d/.test(password),
    sym: /[^A-Za-z0-9]/.test(password),
  };
  const pwScore = Object.values(pwChecks).filter(Boolean).length;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (password !== confirmPassword) {
      setError('Passwords do not match. Please check and try again.');
      return;
    }
    if (!acceptedTerms) {
      setError('Please confirm that your details are real and agree to EggBazaar terms.');
      return;
    }

    const res = signUp({
      displayName,
      username,
      phone,
      email,
      password,
      referralCode,
    });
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
          {/* Desktop Brand Showcase */}
          <aside className="hidden lg:flex lg:col-span-5 pinkcoop-card rounded-[32px] p-6 flex-col justify-between gap-5">
            <div className="w-full aspect-[4/3] rounded-[24px] overflow-hidden border-4 border-white ring-1 ring-outline shadow-md">
              <AssetImg
                src={ASSETS.giftBox}
                alt="3D EggBazaar Gift Box with lime ribbon"
                className="w-full h-full"
              />
            </div>

            <div className="flex flex-col gap-2">
              <h2 className="font-display text-3xl font-bold text-on-surface leading-tight text-balance">
                Buy Hens. Sell Eggs. Grow Your Business.
              </h2>
              <p className="text-sm font-semibold text-on-surface-variant leading-relaxed">
                Register with your genuine details only. Our team contacts verified accounts via
                your mobile number and @gmail.com address for payouts and account support.
              </p>
            </div>

            <div className="flex flex-col gap-2.5 text-sm font-bold text-on-surface">
              <div className="rounded-2xl bg-surface-container-lowest p-3 border border-outline flex items-center justify-between">
                <span className="text-on-surface-variant">Mobile Check</span>
                <span className="tabular-nums text-primary">11 Digits (03XX)</span>
              </div>
              <div className="rounded-2xl bg-surface-container-lowest p-3 border border-outline flex items-center justify-between">
                <span className="text-on-surface-variant">Email Required</span>
                <span className="tabular-nums text-on-surface">@gmail.com Only</span>
              </div>
              <div className="rounded-2xl bg-surface-container-lowest p-3 border border-outline flex items-center justify-between">
                <span className="text-on-surface-variant">Password Policy</span>
                <span className="tabular-nums text-emerald-700">Strong (8+ Chars)</span>
              </div>
            </div>
          </aside>

          {/* Sign Up Form Card */}
          <section className="lg:col-span-7 pinkcoop-card rounded-[32px] p-5 sm:p-7 flex flex-col justify-center gap-4 animate-fade-up">
            <div className="flex items-center gap-3.5">
              <div className="w-14 h-14 rounded-2xl overflow-hidden pinkcoop-icon-ring bg-surface-container-lowest shrink-0">
                <AssetImg src={ASSETS.farmHouse} alt="EggBazaar Farm" className="w-full h-full" />
              </div>
              <div>
                <h1 className="font-display text-3xl font-bold text-on-surface leading-tight">
                  Sign Up
                </h1>
                <p className="text-xs sm:text-sm font-bold text-on-surface-variant">
                  Create your verified EggBazaar account
                </p>
              </div>
            </div>

            {/* Real Details Security Notice */}
            <div className="rounded-2xl bg-amber-50 border border-amber-300 px-3.5 py-2.5 flex items-start gap-2.5 text-[11px] sm:text-xs font-bold text-amber-900">
              <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" aria-hidden="true" />
              <span>
                Enter your <strong>original 11-digit mobile number</strong> and{' '}
                <strong>@gmail.com email</strong> carefully. Invalid or fake details will be
                permanently blocked from registering again.
              </span>
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-rose-50 border-2 border-error/50 text-error text-xs font-bold"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="flex flex-col gap-3" noValidate>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <label htmlFor="signup-name" className="text-xs font-bold text-on-surface px-1">
                    Original Full Name *
                  </label>
                  <div className="relative">
                    <UserPlus
                      className="w-4 h-4 text-primary absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      id="signup-name"
                      type="text"
                      autoComplete="name"
                      placeholder="e.g. Sara Khan"
                      value={displayName}
                      onChange={(e) => {
                        setDisplayName(e.target.value);
                        setError('');
                      }}
                      className="w-full h-11 pl-10 pr-3 rounded-2xl bg-surface-container-lowest text-on-surface placeholder:text-on-surface-variant/45 border-2 border-outline text-sm font-bold focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between px-1">
                    <label htmlFor="signup-username" className="text-xs font-bold text-on-surface">
                      Unique Username *
                    </label>
                    {cleanUsername.length >= 4 && (
                      <span
                        className={`text-[10px] font-extrabold inline-flex items-center gap-0.5 ${
                          !usernameFormatOk || usernameTakenNow
                            ? 'text-error'
                            : 'text-emerald-700'
                        }`}
                      >
                        {!usernameFormatOk ? (
                          'a-z, 0-9, _'
                        ) : usernameTakenNow ? (
                          <>
                            <XCircle className="w-3 h-3" /> Taken
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="w-3 h-3" /> Available
                          </>
                        )}
                      </span>
                    )}
                  </div>
                  <div className="relative">
                    <User
                      className="w-4 h-4 text-primary absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      id="signup-username"
                      type="text"
                      autoComplete="username"
                      placeholder="e.g. sara_farm"
                      value={username}
                      onChange={(e) => {
                        setUsername(e.target.value.toLowerCase().replace(/\s+/g, ''));
                        setError('');
                      }}
                      className={`w-full h-11 pl-10 pr-3 rounded-2xl bg-surface-container-lowest text-on-surface placeholder:text-on-surface-variant/45 border-2 text-sm font-bold focus:outline-none focus:ring-2 ${
                        usernameTakenNow
                          ? 'border-error focus:ring-error/30'
                          : 'border-outline focus:ring-primary'
                      }`}
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* 11-Digit Mobile Number */}
                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between px-1">
                    <label htmlFor="signup-phone" className="text-xs font-bold text-on-surface">
                      Mobile Number (11 Digits) *
                    </label>
                    <span
                      className={`text-[10px] font-extrabold tabular-nums ${
                        phoneDigits.length === 0
                          ? 'text-on-surface-variant'
                          : phoneValid11
                            ? 'text-emerald-700'
                            : 'text-error'
                      }`}
                    >
                      {phoneDigits.length}/11
                    </span>
                  </div>
                  <div className="relative">
                    <Phone
                      className="w-4 h-4 text-primary absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      id="signup-phone"
                      type="tel"
                      inputMode="numeric"
                      autoComplete="tel"
                      placeholder="03001234567"
                      value={phone}
                      onChange={(e) => {
                        setPhone(e.target.value.replace(/[^\d]/g, ''));
                        setError('');
                      }}
                      className={`w-full h-11 pl-10 pr-3 rounded-2xl bg-surface-container-lowest text-on-surface placeholder:text-on-surface-variant/45 border-2 font-mono text-sm font-bold focus:outline-none focus:ring-2 ${
                        phoneDigits.length > 0 && !phoneValid11
                          ? 'border-error focus:ring-error/30'
                          : 'border-outline focus:ring-primary'
                      }`}
                    />
                  </div>
                  {phoneDigits.length > 0 && !phoneValid11 && (
                    <span className="text-[10px] font-bold text-error px-1">
                      Number must be exactly 11 digits starting with 03.
                    </span>
                  )}
                </div>

                {/* @gmail.com Email Address */}
                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between px-1">
                    <label htmlFor="signup-email" className="text-xs font-bold text-on-surface">
                      Gmail Address *
                    </label>
                    {cleanEmail.length > 0 && (
                      <span
                        className={`text-[10px] font-extrabold ${
                          emailIsGmail ? 'text-emerald-700' : 'text-error'
                        }`}
                      >
                        {emailIsGmail ? 'Valid Gmail' : '@gmail.com required'}
                      </span>
                    )}
                  </div>
                  <div className="relative">
                    <Mail
                      className="w-4 h-4 text-primary absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      id="signup-email"
                      type="email"
                      autoComplete="email"
                      placeholder="yourname@gmail.com"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        setError('');
                      }}
                      className={`w-full h-11 pl-10 pr-3 rounded-2xl bg-surface-container-lowest text-on-surface placeholder:text-on-surface-variant/45 border-2 text-sm font-bold focus:outline-none focus:ring-2 ${
                        cleanEmail.length > 0 && !emailIsGmail
                          ? 'border-error focus:ring-error/30'
                          : 'border-outline focus:ring-primary'
                      }`}
                    />
                  </div>
                  {cleanEmail.length > 0 && !emailIsGmail && (
                    <span className="text-[10px] font-bold text-error px-1">
                      Invalid email! Must end with @gmail.com
                    </span>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <label
                    htmlFor="signup-password"
                    className="text-xs font-bold text-on-surface px-1"
                  >
                    Strong Password *
                  </label>
                  <div className="relative">
                    <Lock
                      className="w-4 h-4 text-primary absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      id="signup-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      placeholder="e.g. Farm@2026"
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        setError('');
                      }}
                      className="w-full h-11 pl-10 pr-10 rounded-2xl bg-surface-container-lowest text-on-surface placeholder:text-on-surface-variant/45 border-2 border-outline text-sm font-bold focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((s) => !s)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center text-primary hover:bg-surface-container-low"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <Eye className="w-4 h-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="flex flex-col gap-1">
                  <label
                    htmlFor="signup-confirm"
                    className="text-xs font-bold text-on-surface px-1"
                  >
                    Confirm Password *
                  </label>
                  <div className="relative">
                    <Lock
                      className="w-4 h-4 text-primary absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      id="signup-confirm"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      placeholder="Repeat password"
                      value={confirmPassword}
                      onChange={(e) => {
                        setConfirmPassword(e.target.value);
                        setError('');
                      }}
                      className="w-full h-11 pl-10 pr-3 rounded-2xl bg-surface-container-lowest text-on-surface placeholder:text-on-surface-variant/45 border-2 border-outline text-sm font-bold focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>
                </div>
              </div>

              {/* Password Strength Meter & Checklist */}
              {password.length > 0 && (
                <div className="rounded-2xl bg-surface-container-lowest border border-outline p-3 flex flex-col gap-2">
                  <div className="flex items-center justify-between text-[11px] font-extrabold">
                    <span className="text-on-surface-variant">Password Strength</span>
                    <span
                      className={
                        pwScore === 5
                          ? 'text-emerald-700'
                          : pwScore >= 3
                            ? 'text-amber-700'
                            : 'text-error'
                      }
                    >
                      {pwScore === 5 ? 'Strong' : pwScore >= 3 ? 'Medium' : 'Weak'}
                    </span>
                  </div>
                  <div className="grid grid-cols-5 gap-1">
                    {[1, 2, 3, 4, 5].map((i) => (
                      <div
                        key={i}
                        className={`h-1.5 rounded-full transition-colors ${
                          i <= pwScore
                            ? pwScore === 5
                              ? 'bg-emerald-500'
                              : pwScore >= 3
                                ? 'bg-amber-400'
                                : 'bg-error'
                            : 'bg-outline/40'
                        }`}
                      />
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-x-3 gap-y-1 text-[10px] font-bold">
                    {[
                      { ok: pwChecks.len, label: '8+ chars' },
                      { ok: pwChecks.upper, label: 'Uppercase (A-Z)' },
                      { ok: pwChecks.lower, label: 'Lowercase (a-z)' },
                      { ok: pwChecks.num, label: 'Number (0-9)' },
                      { ok: pwChecks.sym, label: 'Symbol (@#$!)' },
                    ].map((rule) => (
                      <span
                        key={rule.label}
                        className={`inline-flex items-center gap-1 ${
                          rule.ok ? 'text-emerald-700' : 'text-on-surface-variant'
                        }`}
                      >
                        {rule.ok ? (
                          <CheckCircle2 className="w-3 h-3" />
                        ) : (
                          <XCircle className="w-3 h-3 opacity-50" />
                        )}
                        {rule.label}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex flex-col gap-1">
                <label
                  htmlFor="signup-referral"
                  className="text-xs font-bold text-on-surface px-1"
                >
                  Referral ID (optional)
                </label>
                <div className="relative">
                  <Gift
                    className="w-4 h-4 text-primary absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="signup-referral"
                    type="text"
                    placeholder="Enter referrer username (optional)"
                    value={referralCode}
                    onChange={(e) => setReferralCode(e.target.value)}
                    className="w-full h-11 pl-10 pr-4 rounded-2xl bg-surface-container-lowest text-on-surface placeholder:text-on-surface-variant/45 border-2 border-outline font-mono text-xs font-bold focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                {referralCode.trim() && (
                  <p className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-700 px-1 pt-0.5">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      Invited by <span className="font-mono">@{referralCode.trim().replace(/^@/, '').toLowerCase()}</span> — referral reward will be linked on sign up.
                    </span>
                  </p>
                )}
              </div>

              <label className="inline-flex items-start gap-2 text-xs font-bold text-on-surface-variant px-1 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => setAcceptedTerms(e.target.checked)}
                  className="w-4 h-4 mt-0.5 rounded border-outline text-primary focus:ring-primary"
                />
                <span>
                  I confirm my name, 11-digit mobile number, and @gmail.com address are real and
                  belong to me.
                </span>
              </label>

              <button
                type="submit"
                className="w-full py-3.5 rounded-2xl pinkcoop-btn-lime font-title text-lg font-bold transition mt-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                Create Verified Account
              </button>
            </form>

            <p className="text-center text-xs sm:text-sm font-bold text-on-surface-variant">
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => setAuthStage('login')}
                className="text-primary underline underline-offset-2 hover:text-on-surface"
              >
                Log In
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
