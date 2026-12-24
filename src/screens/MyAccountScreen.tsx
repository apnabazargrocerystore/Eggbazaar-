import { useState } from 'react';
import {
  AlertCircle,
  ArrowDownToLine,
  ArrowLeft,
  ArrowUpFromLine,
  BadgeCheck,
  Bell,
  Building2,
  Calendar,
  Check,
  CheckCheck,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Copy,
  CreditCard,
  ExternalLink,
  Eye,
  EyeOff,
  Globe,
  Headset,
  HelpCircle,
  Lock,
  LogOut,
  Mail,
  MessageCircle,
  Phone,
  Plus,
  ReceiptText,
  RotateCcw,
  Save,
  Send,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Trash2,
  UserRound,
  Users,
  Wallet,
} from 'lucide-react';
import { AssetImg } from '../components/AssetImg';
import { useFarm } from '../context/FarmContext';
import { ASSETS, OFFICIAL_CONTACT_LINKS, PAYOUT_PROVIDERS, buildReferralInviteUrl, formatRupees } from '../data/assets';
import type { AccountPreferences, PayoutProvider, ScreenId } from '../types/farm';
import type { SupportTab } from '../components/Overlays';

type AccountSection =
  | 'overview'
  | 'profile'
  | 'security'
  | 'payouts'
  | 'notifications'
  | 'help';

interface MyAccountScreenProps {
  onNavigate: (screen: ScreenId) => void;
  onOpenSupport: (tab: Exclude<SupportTab, null>) => void;
}

const FAQ_ITEMS = [
  {
    q: 'How do my FARMI HENS lay eggs?',
    a: 'Every active FARMI HEN produces 1 fresh egg every 24 hours for 300 days. Ready eggs appear in your Egg Balance and can be collected from the Home Dashboard or My Farm.',
  },
  {
    q: 'How do Deposit requests and TID approval work?',
    a: 'Open Deposit Funds, choose EasyPaisa, JazzCash, or Bank Transfer, send payment using the shown account number or QR code, and enter your TID. Once approved, funds are credited straight into your EggBazaar Wallet.',
  },
  {
    q: 'How do Withdrawals and Egg Market payouts work?',
    a: 'You can save your EasyPaisa, JazzCash, SadaPay/NayaPay, or bank account under Saved Payout Accounts. Use it directly when selling eggs or requesting a wallet withdrawal.',
  },
  {
    q: 'How do I earn Team Referral bonuses?',
    a: 'Share your personal invite link from Team Rewards. Whenever a friend joins and buys a FARMI HEN, you earn 2 bonus eggs directly in your account.',
  },
];

function SectionHeader({
  title,
  subtitle,
  onBack,
}: {
  title: string;
  subtitle: string;
  onBack: () => void;
}) {
  return (
    <div className="flex items-center gap-3">
      <button
        type="button"
        onClick={onBack}
        aria-label="Back to My Account"
        className="w-10 h-10 rounded-2xl pinkcoop-card-soft flex items-center justify-center text-primary hover:bg-surface-container-high active:translate-y-0.5 transition shrink-0"
      >
        <ArrowLeft className="w-5 h-5" aria-hidden="true" />
      </button>
      <div className="min-w-0">
        <h2 className="font-headline text-xl sm:text-2xl font-bold text-on-surface leading-tight truncate">
          {title}
        </h2>
        <p className="text-xs font-bold text-on-surface-variant">{subtitle}</p>
      </div>
    </div>
  );
}

function ToggleRow({
  title,
  description,
  checked,
  onToggle,
}: {
  title: string;
  description: string;
  checked: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      role="switch"
      aria-checked={checked}
      className="w-full p-3.5 rounded-2xl bg-surface-container-lowest border-2 border-outline flex items-center justify-between gap-3 text-left hover:bg-surface-container-low transition"
    >
      <div className="min-w-0">
        <p className="font-title text-sm font-bold text-on-surface">{title}</p>
        <p className="text-xs font-semibold text-on-surface-variant mt-0.5">{description}</p>
      </div>
      <span
        className={`relative w-12 h-7 rounded-full border-2 border-white shadow-inner transition-colors shrink-0 ${
          checked ? 'bg-secondary ring-1 ring-[#7ab800]' : 'bg-surface-container-high ring-1 ring-outline'
        }`}
      >
        <span
          className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow-md transition-transform ${
            checked ? 'translate-x-5' : 'translate-x-0.5'
          }`}
        />
      </span>
    </button>
  );
}

export function MyAccountScreen({ onNavigate, onOpenSupport }: MyAccountScreenProps) {
  const {
    state,
    totalActiveHens,
    dailyEggsTotal,
    totalEggsBalance,
    unreadCount,
    updateProfile,
    changePassword,
    updatePreferences,
    addPayoutAccount,
    deletePayoutAccount,
    markAllNotificationsRead,
    markNotificationRead,
    replayIntro,
    isAdmin,
    logout,
    showToast,
  } = useFarm();

  const [section, setSection] = useState<AccountSection>('overview');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Edit Profile form state
  const [displayName, setDisplayName] = useState(state.profile.displayName);
  const [email, setEmail] = useState(state.profile.email ?? '');
  const [phone, setPhone] = useState(state.profile.phone ?? '');
  const [bio, setBio] = useState(state.profile.bio ?? '');
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileSaved, setProfileSaved] = useState(false);

  // Security / Password state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [passError, setPassError] = useState<string | null>(null);
  const [passSaved, setPassSaved] = useState(false);

  // Payout account form state
  const [acctProvider, setAcctProvider] = useState<PayoutProvider>('easypaisa');
  const [acctTitle, setAcctTitle] = useState('');
  const [acctNumber, setAcctNumber] = useState('');
  const [acctBank, setAcctBank] = useState('');
  const [acctError, setAcctError] = useState<string | null>(null);
  const [showAddAcctForm, setShowAddAcctForm] = useState(false);

  // FAQ state
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  // Log out / reset inline confirmation
  const [confirmLogout, setConfirmLogout] = useState(false);

  const openProfileSection = () => {
    setDisplayName(state.profile.displayName);
    setEmail(state.profile.email ?? '');
    setPhone(state.profile.phone ?? '');
    setBio(state.profile.bio ?? '');
    setProfileError(null);
    setProfileSaved(false);
    setSection('profile');
  };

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
        // Ignore
      }
      document.body.removeChild(textarea);
    }
    setCopiedKey(key);
    showToast(`${label} copied!`, 'success');
    window.setTimeout(() => {
      setCopiedKey((prev) => (prev === key ? null : prev));
    }, 1800);
  };

  const handleProfileSave = (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError(null);
    setProfileSaved(false);
    const res = updateProfile({ displayName, email, phone, bio });
    if (!res.ok) {
      setProfileError(res.message);
      return;
    }
    setProfileSaved(true);
  };

  const handlePasswordSave = (e: React.FormEvent) => {
    e.preventDefault();
    setPassError(null);
    setPassSaved(false);
    const res = changePassword({ currentPassword, newPassword, confirmPassword });
    if (!res.ok) {
      setPassError(res.message);
      return;
    }
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setPassSaved(true);
  };

  const handleAddAccount = (e: React.FormEvent) => {
    e.preventDefault();
    setAcctError(null);
    const res = addPayoutAccount({
      provider: acctProvider,
      accountTitle: acctTitle,
      accountNumber: acctNumber,
      bankName: acctProvider === 'bank' ? acctBank : undefined,
    });
    if (!res.ok) {
      setAcctError(res.message);
      return;
    }
    setAcctTitle('');
    setAcctNumber('');
    setAcctBank('');
    setShowAddAcctForm(false);
  };

  const togglePref = (key: keyof AccountPreferences) => {
    updatePreferences({ [key]: !state.preferences[key] });
  };

  const activeProviderMeta =
    PAYOUT_PROVIDERS.find((p) => p.id === acctProvider) ?? PAYOUT_PROVIDERS[0];

  const getProviderIcon = (id: PayoutProvider) => {
    if (id === 'bank') return Building2;
    if (id === 'sadapay') return CreditCard;
    return Smartphone;
  };

  const navTabs: {
    id: AccountSection;
    label: string;
    icon: typeof UserRound;
    badge?: string;
  }[] = [
    { id: 'overview', label: 'Overview', icon: UserRound },
    { id: 'profile', label: 'Edit Profile', icon: Sparkles },
    { id: 'security', label: 'Security', icon: ShieldCheck },
    {
      id: 'payouts',
      label: 'Accounts',
      icon: CreditCard,
      badge: state.payoutAccounts.length ? String(state.payoutAccounts.length) : undefined,
    },
    {
      id: 'notifications',
      label: 'Alerts',
      icon: Bell,
      badge: unreadCount > 0 ? String(unreadCount) : undefined,
    },
    { id: 'help', label: 'Help & FAQ', icon: HelpCircle },
  ];

  return (
    <div className="px-4 lg:px-0 flex flex-col gap-4 lg:gap-5 animate-fade-up">
      {/* Mobile Page Header */}
      {section === 'overview' && (
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              aria-label="Back to Home"
              className="w-10 h-10 rounded-2xl pinkcoop-card-soft flex items-center justify-center text-primary hover:bg-surface-container-high active:translate-y-0.5 transition shrink-0"
            >
              <ArrowLeft className="w-5 h-5" aria-hidden="true" />
            </button>
            <div className="min-w-0">
              <h1 className="font-display text-2xl lg:hidden text-on-surface leading-tight truncate">
                My Account
              </h1>
              <p className="text-xs font-bold text-on-surface-variant">
                Manage your profile, security, payout accounts &amp; farm settings
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={openProfileSection}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full pinkcoop-btn-lime text-xs font-extrabold whitespace-nowrap shrink-0"
          >
            <span>Edit</span>
          </button>
        </div>
      )}

      {/* Horizontal Sub-page Pill Switcher (works smoothly on both desktop and mobile) */}
      <nav
        aria-label="Account Sections"
        className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar"
      >
        {navTabs.map((tab) => {
          const active = section === tab.id;
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => (tab.id === 'profile' ? openProfileSection() : setSection(tab.id))}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-extrabold whitespace-nowrap shrink-0 transition active:scale-[0.97] ${
                active
                  ? 'pinkcoop-btn-lime'
                  : 'bg-surface-container-lowest border-2 border-outline text-on-surface hover:bg-surface-container-high'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{tab.label}</span>
              {tab.badge && (
                <span
                  className={`min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-extrabold inline-flex items-center justify-center tabular-nums ${
                    active
                      ? 'bg-white text-on-secondary'
                      : 'bg-primary text-on-primary'
                  }`}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* ==================== OVERVIEW ==================== */}
      {section === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5 items-start">
          {/* LEFT COLUMN: Hero Profile + Wallet + Quick Farm Stats */}
          <div className="lg:col-span-7 flex flex-col gap-4">
            {/* Hero Profile Banner Card */}
            <section className="rounded-[28px] pinkcoop-card overflow-hidden">
              <div className="relative h-28 sm:h-32 w-full overflow-hidden border-b-2 border-white">
                <AssetImg
                  src={ASSETS.heroBanner}
                  alt="EggBazaar Farmer Banner"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#790033]/70 via-[#c21869]/25 to-transparent" />
                <div className="absolute top-3 right-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/90 border border-white shadow-sm text-[11px] font-extrabold text-primary">
                  <BadgeCheck className="w-3.5 h-3.5 text-[#69a100]" aria-hidden="true" />
                  <span>Verified Farmer</span>
                </div>
              </div>

              <div className="p-4 sm:p-5 -mt-12 relative flex flex-col gap-4">
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div className="flex items-end gap-3.5 min-w-0">
                    <div className="w-20 h-20 sm:w-22 sm:h-22 rounded-full p-1 bg-gradient-to-b from-secondary to-[#7ab800] border-4 border-white shadow-xl shrink-0">
                      <div className="w-full h-full rounded-full overflow-hidden bg-white border-2 border-white">
                        <AssetImg
                          src={ASSETS.hen}
                          alt={state.profile.displayName}
                          zoom
                          className="w-full h-full rounded-full"
                        />
                      </div>
                    </div>
                    <div className="min-w-0 pb-1">
                      <h2 className="font-display text-2xl font-bold text-on-surface leading-tight truncate">
                        {state.profile.displayName}
                      </h2>
                      <p className="font-mono text-xs font-bold text-primary truncate">
                        @{state.profile.username}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      handleCopy(
                        buildReferralInviteUrl(state.profile.username),
                        'invite-url',
                        'Invite link'
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-surface-container-lowest border-2 border-outline text-primary text-xs font-extrabold hover:bg-surface-container-high transition shrink-0 shadow-sm"
                  >
                    {copiedKey === 'invite-url' ? (
                      <>
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Copied Link</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Copy Invite</span>
                      </>
                    )}
                  </button>
                </div>

                {state.profile.bio && (
                  <p className="text-xs sm:text-sm font-semibold text-on-surface-variant leading-relaxed">
                    {state.profile.bio}
                  </p>
                )}

                {/* Meta chips row */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-outline/70 text-xs font-bold text-on-surface-variant">
                  <div className="flex items-center gap-2 min-w-0">
                    <Mail className="w-3.5 h-3.5 text-primary shrink-0" aria-hidden="true" />
                    <span className="truncate">{state.profile.email || 'Not added'}</span>
                  </div>
                  <div className="flex items-center gap-2 min-w-0">
                    <Calendar className="w-3.5 h-3.5 text-primary shrink-0" aria-hidden="true" />
                    <span className="truncate">Joined {state.profile.joinedDate}</span>
                  </div>
                  <div className="flex items-center gap-2 min-w-0">
                    <Users className="w-3.5 h-3.5 text-primary shrink-0" aria-hidden="true" />
                    <span className="truncate">By @{state.profile.referredBy}</span>
                  </div>
                </div>
              </div>
            </section>

            {/* Glossy Wallet Card */}
            <section className="rounded-[28px] pinkcoop-card p-4 sm:p-5 flex flex-col gap-3.5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-14 h-14 rounded-2xl bg-secondary border-2 border-white ring-1 ring-outline shadow-md flex items-center justify-center text-on-secondary shrink-0">
                    <Wallet className="w-7 h-7" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-on-surface-variant uppercase tracking-wide">
                      EggBazaar Wallet Balance
                    </p>
                    <p className="font-display text-3xl text-on-surface tabular-nums leading-tight">
                      {formatRupees(state.walletBalance)}
                    </p>
                  </div>
                </div>
                <div className="px-3.5 py-2 rounded-2xl bg-surface-container-lowest border border-outline text-right">
                  <p className="text-[11px] font-bold text-on-surface-variant">Total Withdrawn</p>
                  <p className="font-headline text-base text-primary tabular-nums leading-tight">
                    {formatRupees(state.totalWithdrawn)}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => onNavigate('deposit')}
                  className="inline-flex items-center justify-center gap-2 py-3 px-4 rounded-full pinkcoop-btn-lime font-title text-sm font-bold transition active:scale-[0.98]"
                >
                  <span className="w-7 h-7 rounded-full bg-white text-on-secondary flex items-center justify-center shadow-sm shrink-0">
                    <ArrowDownToLine className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <span>Deposit</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('withdraw')}
                  className="inline-flex items-center justify-center gap-2 py-3 px-4 rounded-full pinkcoop-btn-berry font-title text-sm font-bold transition active:scale-[0.98]"
                >
                  <span className="w-7 h-7 rounded-full bg-white text-primary flex items-center justify-center shadow-sm shrink-0">
                    <ArrowUpFromLine className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <span>Withdraw</span>
                </button>
              </div>
            </section>

            {/* Farm Snapshot 4-Stat Grid */}
            <section aria-label="Account Farm Stats" className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {[
                { label: 'Active Hens', value: totalActiveHens, img: ASSETS.hen, zoom: true },
                { label: 'Daily Eggs', value: `${dailyEggsTotal}/d`, img: ASSETS.eggBasket },
                { label: 'Egg Balance', value: totalEggsBalance, img: ASSETS.coinsEggs, zoom: true },
                { label: 'Team Friends', value: state.referrals.totalReferrals, img: ASSETS.giftBox },
              ].map((stat) => (
                <article
                  key={stat.label}
                  className="rounded-2xl pinkcoop-card-soft p-3 flex flex-col items-center text-center gap-1.5"
                >
                  <div className="w-11 h-11 rounded-xl overflow-hidden pinkcoop-icon-ring bg-white shrink-0">
                    <AssetImg src={stat.img} alt="" zoom={stat.zoom} className="w-full h-full" />
                  </div>
                  <p className="font-headline text-xl text-on-surface tabular-nums leading-tight">
                    {stat.value}
                  </p>
                  <p className="text-[11px] font-bold text-on-surface-variant">{stat.label}</p>
                </article>
              ))}
            </section>
          </div>

          {/* RIGHT COLUMN: Professional Account Menu */}
          <div className="lg:col-span-5 flex flex-col gap-4">
            {/* Account Settings Group */}
            <section className="rounded-[28px] pinkcoop-card p-4 flex flex-col gap-2.5">
              <h3 className="font-title text-base font-bold text-on-surface px-1">
                Account &amp; Security
              </h3>

              {[
                {
                  title: 'Edit Profile',
                  sub: 'Name, email, phone & farm bio',
                  icon: UserRound,
                  onClick: openProfileSection,
                },
                {
                  title: 'Security & Password',
                  sub: 'Password, 2FA preview & alerts',
                  icon: ShieldCheck,
                  onClick: () => setSection('security'),
                },
                {
                  title: 'Saved Payout Accounts',
                  sub: `${state.payoutAccounts.length} linked EasyPaisa / Bank accounts`,
                  icon: CreditCard,
                  onClick: () => setSection('payouts'),
                },
                {
                  title: 'Notifications & Alerts',
                  sub: unreadCount > 0 ? `${unreadCount} unread updates` : 'All caught up',
                  icon: Bell,
                  badge: unreadCount > 0 ? String(unreadCount) : undefined,
                  onClick: () => setSection('notifications'),
                },
              ].map((item) => (
                <button
                  key={item.title}
                  type="button"
                  onClick={item.onClick}
                  className="w-full p-3 rounded-2xl bg-surface-container-lowest border border-outline flex items-center justify-between gap-3 text-left hover:bg-surface-container-low active:translate-y-0.5 transition"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-10 h-10 rounded-xl bg-surface-container-low border border-outline text-primary flex items-center justify-center shrink-0">
                      <item.icon className="w-5 h-5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="font-title text-sm font-bold text-on-surface truncate">
                        {item.title}
                      </p>
                      <p className="text-[11px] font-bold text-on-surface-variant truncate">
                        {item.sub}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {item.badge && (
                      <span className="px-2 py-0.5 rounded-full bg-primary text-on-primary text-[11px] font-extrabold tabular-nums">
                        {item.badge}
                      </span>
                    )}
                    <ChevronRight className="w-4 h-4 text-primary" aria-hidden="true" />
                  </div>
                </button>
              ))}
            </section>

            {/* Farm & Finance Group */}
            <section className="rounded-[28px] pinkcoop-card p-4 flex flex-col gap-2.5">
              <h3 className="font-title text-base font-bold text-on-surface px-1">
                Farm &amp; Support
              </h3>

              {[
                ...(isAdmin
                  ? [
                      {
                        title: 'Admin Panel',
                        sub: 'Manage users, deposits, payouts & rates',
                        icon: ShieldCheck,
                        onClick: () => onNavigate('admin'),
                      },
                    ]
                  : []),
                {
                  title: 'Transaction History',
                  sub: `${state.transactions.length} deposits, sales & payouts`,
                  icon: ReceiptText,
                  onClick: () => onNavigate('transactions'),
                },
                {
                  title: 'My Team & Referrals',
                  sub: `${state.referrals.totalReferrals} invited friends · +${state.referrals.referralRewardsEggs} eggs`,
                  icon: Users,
                  onClick: () => onNavigate('team-rewards'),
                },
                {
                  title: 'Help & FAQ',
                  sub: 'Guides, support & app info',
                  icon: HelpCircle,
                  onClick: () => setSection('help'),
                },
                {
                  title: 'Replay Welcome Intro',
                  sub: 'Preview the splash & onboarding tour',
                  icon: Sparkles,
                  onClick: replayIntro,
                },
              ].map((item) => (
                <button
                  key={item.title}
                  type="button"
                  onClick={item.onClick}
                  className="w-full p-3 rounded-2xl bg-surface-container-lowest border border-outline flex items-center justify-between gap-3 text-left hover:bg-surface-container-low active:translate-y-0.5 transition"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-10 h-10 rounded-xl bg-surface-container-low border border-outline text-primary flex items-center justify-center shrink-0">
                      <item.icon className="w-5 h-5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="font-title text-sm font-bold text-on-surface truncate">
                        {item.title}
                      </p>
                      <p className="text-[11px] font-bold text-on-surface-variant truncate">
                        {item.sub}
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
                </button>
              ))}
            </section>

            {/* Session Actions */}
            <section className="rounded-[28px] pinkcoop-card p-4 flex flex-col gap-2.5">
              {!confirmLogout ? (
                <button
                  type="button"
                  onClick={() => setConfirmLogout(true)}
                  className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-2xl pinkcoop-btn-berry text-xs font-extrabold"
                >
                  <LogOut className="w-4 h-4" aria-hidden="true" />
                  <span>Log Out</span>
                </button>
              ) : (
                <div className="rounded-2xl bg-surface-container-lowest border border-outline p-3.5 flex flex-col gap-2.5 text-center">
                  <p className="text-xs font-bold text-on-surface">
                    Sign out of <span className="text-primary">@{state.profile.username}</span>?
                    Your data stays saved locally.
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        logout();
                        onNavigate('home');
                      }}
                      className="py-2 rounded-xl pinkcoop-btn-berry text-xs font-extrabold"
                    >
                      Yes, Log Out
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmLogout(false)}
                      className="py-2 rounded-xl bg-surface-container-low border border-outline text-on-surface text-xs font-extrabold"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </section>
          </div>
        </div>
      )}

      {/* ==================== EDIT PROFILE SUB-PAGE ==================== */}
      {section === 'profile' && (
        <div className="max-w-2xl w-full flex flex-col gap-4">
          <SectionHeader
            title="Edit Profile"
            subtitle="Keep your EggBazaar farmer profile up to date"
            onBack={() => setSection('overview')}
          />

          <form
            onSubmit={handleProfileSave}
            className="rounded-[28px] pinkcoop-card p-5 flex flex-col gap-4"
            noValidate
          >
            <div className="flex items-center gap-4 pb-3 border-b border-outline">
              <div className="w-16 h-16 rounded-full p-1 bg-secondary border-2 border-white shadow-md shrink-0">
                <div className="w-full h-full rounded-full overflow-hidden bg-white">
                  <AssetImg src={ASSETS.hen} alt="" zoom className="w-full h-full rounded-full" />
                </div>
              </div>
              <div className="min-w-0">
                <p className="font-headline text-lg text-on-surface truncate">
                  {state.profile.displayName}
                </p>
                <p className="font-mono text-xs font-bold text-primary">
                  @{state.profile.username}
                </p>
                <p className="text-[11px] font-bold text-on-surface-variant">
                  Member since {state.profile.joinedDate}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="prof-name" className="text-xs font-bold text-on-surface-variant">
                  Display Name *
                </label>
                <input
                  id="prof-name"
                  type="text"
                  value={displayName}
                  onChange={(e) => {
                    setDisplayName(e.target.value);
                    setProfileSaved(false);
                    setProfileError(null);
                  }}
                  placeholder="Your full name"
                  className="w-full px-3.5 py-2.5 rounded-2xl bg-surface-container-lowest border-2 border-outline text-sm font-bold text-on-surface focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="prof-user" className="text-xs font-bold text-on-surface-variant">
                  Username (Read-only)
                </label>
                <input
                  id="prof-user"
                  type="text"
                  value={`@${state.profile.username}`}
                  readOnly
                  className="w-full px-3.5 py-2.5 rounded-2xl bg-surface-container-low border-2 border-outline/60 font-mono text-sm font-bold text-on-surface-variant cursor-not-allowed"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="prof-email" className="text-xs font-bold text-on-surface-variant">
                  Email Address
                </label>
                <div className="relative">
                  <Mail
                    className="w-4 h-4 text-primary absolute left-3.5 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                  <input
                    id="prof-email"
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setProfileSaved(false);
                      setProfileError(null);
                    }}
                    placeholder="you@example.com"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-2xl bg-surface-container-lowest border-2 border-outline text-sm font-bold text-on-surface focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="prof-phone" className="text-xs font-bold text-on-surface-variant">
                  Phone / WhatsApp
                </label>
                <div className="relative">
                  <Phone
                    className="w-4 h-4 text-primary absolute left-3.5 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                  <input
                    id="prof-phone"
                    type="text"
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value);
                      setProfileSaved(false);
                      setProfileError(null);
                    }}
                    placeholder="03XX-XXXXXXX"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-2xl bg-surface-container-lowest border-2 border-outline font-mono text-sm font-bold text-on-surface focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition"
                  />
                </div>
              </div>

              <div className="sm:col-span-2 flex flex-col gap-1.5">
                <label htmlFor="prof-bio" className="text-xs font-bold text-on-surface-variant">
                  Farm Bio
                </label>
                <textarea
                  id="prof-bio"
                  rows={3}
                  value={bio}
                  onChange={(e) => {
                    setBio(e.target.value);
                    setProfileSaved(false);
                  }}
                  placeholder="Write a short note about your EggBazaar business…"
                  className="w-full px-3.5 py-2.5 rounded-2xl bg-surface-container-lowest border-2 border-outline text-sm font-semibold text-on-surface focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition resize-none"
                />
              </div>
            </div>

            {profileError && (
              <div
                role="alert"
                className="flex items-center gap-2 p-3 rounded-2xl bg-error/10 border border-error/30 text-error text-xs font-bold"
              >
                <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{profileError}</span>
              </div>
            )}

            {profileSaved && (
              <div className="flex items-center gap-2 p-3 rounded-2xl bg-secondary/35 border border-secondary text-on-secondary text-xs font-bold">
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Your profile changes have been saved.</span>
              </div>
            )}

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-full pinkcoop-btn-lime font-title text-base font-bold transition active:scale-[0.98]"
            >
              <Save className="w-4 h-4" aria-hidden="true" />
              <span>Save Profile Changes</span>
            </button>
          </form>
        </div>
      )}

      {/* ==================== SECURITY SUB-PAGE ==================== */}
      {section === 'security' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <div className="lg:col-span-12">
            <SectionHeader
              title="Security & Password"
              subtitle="Protect your account and update your sign-in password"
              onBack={() => setSection('overview')}
            />
          </div>

          <form
            onSubmit={handlePasswordSave}
            className="lg:col-span-7 rounded-[28px] pinkcoop-card p-5 flex flex-col gap-4"
            noValidate
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-xl bg-surface-container-low border border-outline flex items-center justify-center text-primary">
                  <Lock className="w-5 h-5" aria-hidden="true" />
                </span>
                <h3 className="font-title text-lg font-bold text-on-surface">Change Password</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline"
              >
                {showPass ? (
                  <>
                    <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Hide</span>
                  </>
                ) : (
                  <>
                    <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Show</span>
                  </>
                )}
              </button>
            </div>

            <div className="flex flex-col gap-3">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="sec-curr" className="text-xs font-bold text-on-surface-variant">
                  Current Password *
                </label>
                <input
                  id="sec-curr"
                  type={showPass ? 'text' : 'password'}
                  value={currentPassword}
                  onChange={(e) => {
                    setCurrentPassword(e.target.value);
                    setPassError(null);
                    setPassSaved(false);
                  }}
                  placeholder="Enter current password"
                  className="w-full px-3.5 py-2.5 rounded-2xl bg-surface-container-lowest border-2 border-outline text-sm font-bold text-on-surface focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="sec-new" className="text-xs font-bold text-on-surface-variant">
                    New Password *
                  </label>
                  <input
                    id="sec-new"
                    type={showPass ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => {
                      setNewPassword(e.target.value);
                      setPassError(null);
                      setPassSaved(false);
                    }}
                    placeholder="Min 6 characters"
                    className="w-full px-3.5 py-2.5 rounded-2xl bg-surface-container-lowest border-2 border-outline text-sm font-bold text-on-surface focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="sec-conf" className="text-xs font-bold text-on-surface-variant">
                    Confirm New Password *
                  </label>
                  <input
                    id="sec-conf"
                    type={showPass ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      setPassError(null);
                      setPassSaved(false);
                    }}
                    placeholder="Repeat new password"
                    className="w-full px-3.5 py-2.5 rounded-2xl bg-surface-container-lowest border-2 border-outline text-sm font-bold text-on-surface focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition"
                  />
                </div>
              </div>
            </div>

            {passError && (
              <div
                role="alert"
                className="flex items-center gap-2 p-3 rounded-2xl bg-error/10 border border-error/30 text-error text-xs font-bold"
              >
                <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{passError}</span>
              </div>
            )}

            {passSaved && (
              <div className="flex items-center gap-2 p-3 rounded-2xl bg-secondary/35 border border-secondary text-on-secondary text-xs font-bold">
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Password changed successfully.</span>
              </div>
            )}

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-full pinkcoop-btn-berry font-title text-base font-bold transition active:scale-[0.98]"
            >
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              <span>Update Password</span>
            </button>
          </form>

          <div className="lg:col-span-5 flex flex-col gap-4">
            <section className="rounded-[28px] pinkcoop-card p-5 flex flex-col gap-3">
              <h3 className="font-title text-base font-bold text-on-surface">
                Security Controls
              </h3>
              <ToggleRow
                title="Two-Factor Check (Preview)"
                description="Extra verification step before large withdrawals"
                checked={state.preferences.twoFactorPreview}
                onToggle={() => togglePref('twoFactorPreview')}
              />
              <ToggleRow
                title="Login Alerts"
                description="Notify when your account signs in from a new browser"
                checked={state.preferences.loginAlerts}
                onToggle={() => togglePref('loginAlerts')}
              />
            </section>

            <section className="rounded-[28px] pinkcoop-card p-5 flex flex-col gap-2.5">
              <h3 className="font-title text-base font-bold text-on-surface">Active Session</h3>
              <div className="rounded-2xl bg-surface-container-lowest border border-outline p-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-on-surface truncate">
                    Current Web Browser
                  </p>
                  <p className="text-xs font-bold text-on-surface-variant">
                    @{state.profile.username} · Local storage session
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-secondary/40 text-on-secondary text-[11px] font-extrabold shrink-0">
                  Active
                </span>
              </div>
            </section>
          </div>
        </div>
      )}

      {/* ==================== SAVED PAYOUT ACCOUNTS SUB-PAGE ==================== */}
      {section === 'payouts' && (
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <SectionHeader
              title="Saved Payout Accounts"
              subtitle="Used for Egg Sell Market direct payouts and Withdrawals"
              onBack={() => setSection('overview')}
            />
            <button
              type="button"
              onClick={() => {
                setShowAddAcctForm((v) => !v);
                setAcctError(null);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full pinkcoop-btn-lime text-xs font-extrabold whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>{showAddAcctForm ? 'Close Form' : 'Add Account'}</span>
            </button>
          </div>

          {showAddAcctForm && (
            <form
              onSubmit={handleAddAccount}
              className="rounded-[28px] pinkcoop-card p-5 flex flex-col gap-4 max-w-2xl"
              noValidate
            >
              <h3 className="font-title text-base font-bold text-on-surface">
                Link a New Payout Account
              </h3>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {PAYOUT_PROVIDERS.map((p) => {
                  const active = acctProvider === p.id;
                  const Icon = getProviderIcon(p.id);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setAcctProvider(p.id);
                        setAcctError(null);
                      }}
                      className={`p-2.5 rounded-2xl flex flex-col items-center gap-1.5 text-center transition ${
                        active
                          ? 'pinkcoop-btn-lime'
                          : 'bg-surface-container-lowest border border-outline text-on-surface hover:bg-surface-container-high'
                      }`}
                    >
                      <Icon className="w-4 h-4" aria-hidden="true" />
                      <span className="text-[11px] font-extrabold leading-tight">{p.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {acctProvider === 'bank' && (
                  <div className="sm:col-span-2 flex flex-col gap-1.5">
                    <label htmlFor="acct-bank" className="text-xs font-bold text-on-surface-variant">
                      Bank Name *
                    </label>
                    <input
                      id="acct-bank"
                      type="text"
                      value={acctBank}
                      onChange={(e) => setAcctBank(e.target.value)}
                      placeholder="e.g. Meezan Bank, HBL"
                      className="w-full px-3.5 py-2.5 rounded-2xl bg-surface-container-lowest border-2 border-outline text-sm font-bold text-on-surface focus:outline-none focus:border-primary"
                    />
                  </div>
                )}
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="acct-title" className="text-xs font-bold text-on-surface-variant">
                    Account Holder Name *
                  </label>
                  <input
                    id="acct-title"
                    type="text"
                    value={acctTitle}
                    onChange={(e) => setAcctTitle(e.target.value)}
                    placeholder="Full name"
                    className="w-full px-3.5 py-2.5 rounded-2xl bg-surface-container-lowest border-2 border-outline text-sm font-bold text-on-surface focus:outline-none focus:border-primary"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="acct-num" className="text-xs font-bold text-on-surface-variant">
                    {activeProviderMeta.hint} *
                  </label>
                  <input
                    id="acct-num"
                    type="text"
                    value={acctNumber}
                    onChange={(e) => setAcctNumber(e.target.value)}
                    placeholder={activeProviderMeta.placeholder}
                    className="w-full px-3.5 py-2.5 rounded-2xl bg-surface-container-lowest border-2 border-outline font-mono text-sm font-bold text-on-surface focus:outline-none focus:border-primary"
                  />
                </div>
              </div>

              {acctError && (
                <div
                  role="alert"
                  className="flex items-center gap-2 p-3 rounded-2xl bg-error/10 border border-error/30 text-error text-xs font-bold"
                >
                  <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{acctError}</span>
                </div>
              )}

              <button
                type="submit"
                className="w-full py-3 rounded-full pinkcoop-btn-berry font-title text-sm font-bold"
              >
                Save Payout Account
              </button>
            </form>
          )}

          {state.payoutAccounts.length === 0 ? (
            <div className="rounded-[28px] pinkcoop-card p-8 text-center">
              <p className="font-title text-base font-bold text-on-surface">
                No payout accounts linked yet
              </p>
              <p className="text-xs font-bold text-on-surface-variant mt-1">
                Add EasyPaisa, JazzCash, SadaPay, or your bank account for instant payouts.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {state.payoutAccounts.map((acct) => {
                const Icon = getProviderIcon(acct.provider);
                return (
                  <article
                    key={acct.id}
                    className="rounded-[24px] pinkcoop-card p-4 flex items-start justify-between gap-3"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <span className="w-12 h-12 rounded-2xl bg-surface-container-lowest pinkcoop-icon-ring flex items-center justify-center text-primary shrink-0">
                        <Icon className="w-6 h-6" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <p className="font-title text-base font-bold text-on-surface truncate">
                          {acct.providerLabel}
                        </p>
                        <p className="text-xs font-bold text-on-surface-variant truncate">
                          {acct.accountTitle}
                        </p>
                        <p className="font-mono text-xs font-bold text-primary mt-1 tabular-nums truncate">
                          {acct.accountNumber}
                        </p>
                        <p className="text-[11px] font-bold text-on-surface-variant/80 mt-0.5">
                          Added {acct.createdAt}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-col gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleCopy(acct.accountNumber, acct.id, 'Account number')}
                        aria-label={`Copy ${acct.providerLabel} number`}
                        className="w-9 h-9 rounded-xl bg-surface-container-lowest border border-outline flex items-center justify-center text-primary hover:bg-surface-container-high transition"
                      >
                        {copiedKey === acct.id ? (
                          <Check className="w-4 h-4" aria-hidden="true" />
                        ) : (
                          <Copy className="w-4 h-4" aria-hidden="true" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => deletePayoutAccount(acct.id)}
                        aria-label={`Remove ${acct.providerLabel} account`}
                        className="w-9 h-9 rounded-xl bg-surface-container-lowest border border-error/30 flex items-center justify-center text-error hover:bg-error/10 transition"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ==================== NOTIFICATIONS & ALERTS SUB-PAGE ==================== */}
      {section === 'notifications' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <div className="lg:col-span-12">
            <SectionHeader
              title="Notifications & Alerts"
              subtitle="Choose which farm alerts you want to receive"
              onBack={() => setSection('overview')}
            />
          </div>

          <section className="lg:col-span-5 rounded-[28px] pinkcoop-card p-5 flex flex-col gap-3">
            <h3 className="font-title text-base font-bold text-on-surface">Alert Preferences</h3>
            <ToggleRow
              title="Egg Harvest Alerts"
              description="Get notified when pending eggs are ready to collect"
              checked={state.preferences.harvestAlerts}
              onToggle={() => togglePref('harvestAlerts')}
            />
            <ToggleRow
              title="Deposit & Withdrawal Alerts"
              description="Updates when requests are submitted or approved"
              checked={state.preferences.depositAlerts}
              onToggle={() => togglePref('depositAlerts')}
            />
            <ToggleRow
              title="Referral Bonus Alerts"
              description="Alerts when invited friends buy FARMI HENS"
              checked={state.preferences.referralAlerts}
              onToggle={() => togglePref('referralAlerts')}
            />
          </section>

          <section className="lg:col-span-7 rounded-[28px] pinkcoop-card p-5 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-title text-base font-bold text-on-surface">
                Recent Updates ({state.notifications.length})
              </h3>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={markAllNotificationsRead}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full pinkcoop-btn-lime text-xs font-extrabold"
                >
                  <CheckCheck className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Mark all read</span>
                </button>
              )}
            </div>

            <div className="flex flex-col gap-2.5">
              {state.notifications.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => {
                    markNotificationRead(n.id);
                    if (n.targetScreen) onNavigate(n.targetScreen);
                  }}
                  className={`w-full text-left p-3.5 rounded-2xl border-2 transition ${
                    n.read
                      ? 'bg-surface-container-lowest/80 border-outline-variant hover:bg-surface-container-lowest'
                      : 'bg-surface-container-lowest border-primary/40 shadow-sm hover:bg-surface-container-low'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-title text-sm font-bold text-on-surface truncate">
                      {n.title}
                    </p>
                    {!n.read && (
                      <span className="text-[11px] font-extrabold text-primary shrink-0">New</span>
                    )}
                  </div>
                  <p className="text-xs font-semibold text-on-surface-variant mt-0.5 leading-relaxed">
                    {n.body}
                  </p>
                  <p className="text-[11px] font-bold text-primary/80 mt-1">{n.time}</p>
                </button>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* ==================== HELP & FAQ SUB-PAGE ==================== */}
      {section === 'help' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <div className="lg:col-span-12">
            <SectionHeader
              title="Help, FAQ & Support"
              subtitle="Everything you need to grow your EggBazaar business"
              onBack={() => setSection('overview')}
            />
          </div>

          <section className="lg:col-span-7 rounded-[28px] pinkcoop-card p-5 flex flex-col gap-2.5">
            <h3 className="font-title text-base font-bold text-on-surface mb-1">
              Frequently Asked Questions
            </h3>
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div
                  key={item.q}
                  className="rounded-2xl bg-surface-container-lowest border border-outline overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                    className="w-full p-3.5 flex items-center justify-between gap-3 text-left"
                  >
                    <span className="font-title text-sm font-bold text-on-surface">{item.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-primary shrink-0 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen && (
                    <div className="px-3.5 pb-3.5 pt-0 text-xs font-semibold text-on-surface-variant leading-relaxed border-t border-outline/50 pt-2.5">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </section>

          <div className="lg:col-span-5 flex flex-col gap-4">
            <section className="rounded-[28px] pinkcoop-card p-5 flex flex-col gap-2.5">
              <h3 className="font-title text-base font-bold text-on-surface">Contact &amp; Community</h3>
              <a
                href={OFFICIAL_CONTACT_LINKS.telegram.url}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full p-3 rounded-2xl bg-surface-container-lowest border border-outline flex items-center justify-between gap-3 text-left hover:bg-surface-container-low transition"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Send className="w-5 h-5 text-[#0088cc] shrink-0" aria-hidden="true" />
                  <div className="min-w-0">
                    <span className="block font-title text-sm font-bold text-on-surface">Telegram</span>
                    <span className="block text-[11px] font-bold text-on-surface-variant truncate">
                      {OFFICIAL_CONTACT_LINKS.telegram.display}
                    </span>
                  </div>
                </div>
                <ExternalLink className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
              </a>
              <a
                href={OFFICIAL_CONTACT_LINKS.whatsapp.url}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full p-3 rounded-2xl bg-surface-container-lowest border border-outline flex items-center justify-between gap-3 text-left hover:bg-surface-container-low transition"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <MessageCircle className="w-5 h-5 text-[#16a34a] shrink-0" aria-hidden="true" />
                  <div className="min-w-0">
                    <span className="block font-title text-sm font-bold text-on-surface">
                      WhatsApp Channel
                    </span>
                    <span className="block text-[11px] font-bold text-on-surface-variant truncate">
                      Join official EggBazaar channel
                    </span>
                  </div>
                </div>
                <ExternalLink className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
              </a>
              <a
                href={OFFICIAL_CONTACT_LINKS.facebook.url}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full p-3 rounded-2xl bg-surface-container-lowest border border-outline flex items-center justify-between gap-3 text-left hover:bg-surface-container-low transition"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Globe className="w-5 h-5 text-[#1877f2] shrink-0" aria-hidden="true" />
                  <div className="min-w-0">
                    <span className="block font-title text-sm font-bold text-on-surface">
                      Facebook Page
                    </span>
                    <span className="block text-[11px] font-bold text-on-surface-variant truncate">
                      Follow EggBazaar
                    </span>
                  </div>
                </div>
                <ExternalLink className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
              </a>
              <a
                href={OFFICIAL_CONTACT_LINKS.email.url}
                className="w-full p-3 rounded-2xl bg-surface-container-lowest border border-outline flex items-center justify-between gap-3 text-left hover:bg-surface-container-low transition"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Mail className="w-5 h-5 text-primary shrink-0" aria-hidden="true" />
                  <div className="min-w-0">
                    <span className="block font-title text-sm font-bold text-on-surface">
                      Email Support
                    </span>
                    <span className="block text-[11px] font-bold text-on-surface-variant truncate">
                      {OFFICIAL_CONTACT_LINKS.email.display}
                    </span>
                  </div>
                </div>
                <ExternalLink className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
              </a>
            </section>

            <section className="rounded-[28px] pinkcoop-card p-5 flex items-center justify-between gap-3">
              <div>
                <p className="font-title text-sm font-bold text-on-surface">EggBazaar</p>
                <p className="text-xs font-bold text-on-surface-variant">
                  Buy Hens. Sell Eggs. Grow Your Business.
                </p>
              </div>
              <button
                type="button"
                onClick={replayIntro}
                className="px-3.5 py-2 rounded-full pinkcoop-btn-lime text-xs font-extrabold whitespace-nowrap"
              >
                View Intro
              </button>
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
