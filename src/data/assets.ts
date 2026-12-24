import heroBannerImg from '../assets/images/hero_farm_banner_1797888308509.jpg';
import henImg from '../assets/images/icon_3d_hen_1797888307837.jpg';
import eggBasketImg from '../assets/images/icon_3d_egg_basket_1797888307423.jpg';
import farmHouseImg from '../assets/images/icon_3d_farm_house_1797888308004.jpg';
import coinsEggsImg from '../assets/images/icon_3d_coins_eggs_1797888308224.jpg';
import giftBoxImg from '../assets/images/icon_3d_gift_box_1797888308861.jpg';
import qrJazzcashImg from '../assets/images/qr_jazzcash.jpg';
import qrZindigiImg from '../assets/images/qr_zindigi.jpg';
import qrAikImg from '../assets/images/qr_aik.jpg';
import type { DepositAccountConfig, FarmState, PayoutProvider } from '../types/farm';

export const PAYOUT_PROVIDERS: {
  id: PayoutProvider;
  label: string;
  placeholder: string;
  hint: string;
}[] = [
  {
    id: 'easypaisa',
    label: 'EasyPaisa',
    placeholder: '03XX-XXXXXXX',
    hint: '11-digit mobile number',
  },
  {
    id: 'jazzcash',
    label: 'JazzCash',
    placeholder: '03XX-XXXXXXX',
    hint: '11-digit mobile number',
  },
  {
    id: 'sadapay',
    label: 'SadaPay / NayaPay',
    placeholder: '03XX-XXXXXXX',
    hint: 'Mobile number or IBAN',
  },
  {
    id: 'bank',
    label: 'Bank Transfer',
    placeholder: 'PK00XXXX0000000000000000',
    hint: 'Account number or IBAN',
  },
];

export const DEPOSIT_ACCOUNTS: DepositAccountConfig[] = [
  {
    id: 'jazzcash',
    label: 'JazzCash',
    accountTitle: 'FAQIR Shop',
    accountNumber: '',
    bankName: 'Raast · Merchant QR',
    tillLabel: 'JazzCash Till ID',
    tillValue: '985319883',
    instructions:
      'Scan the JazzCash Raast QR code OR dial *786*10# and enter Till ID 985319883, then submit your TID below.',
    minAmount: 100,
    maxAmount: 50000,
    enabled: true,
    qrDataUrl: qrJazzcashImg,
  },
  {
    id: 'zindigi',
    label: 'Zindigi',
    accountTitle: 'Faqir Muhammad',
    accountNumber: '',
    bankName: 'JS Bank · Raast QR',
    tillLabel: 'IBAN (Masked)',
    tillValue: 'PK31JSBL***********0425',
    instructions:
      'Scan the Zindigi (JS Bank) Raast QR code from any banking or wallet app to pay instantly, then submit your TID below.',
    minAmount: 100,
    maxAmount: 100000,
    enabled: true,
    qrDataUrl: qrZindigiImg,
  },
  {
    id: 'aik',
    label: 'Aik',
    accountTitle: 'Faqir Muhammad',
    accountNumber: '',
    bankName: 'BankIslami · Raast QR',
    tillLabel: 'IBAN (Masked)',
    tillValue: 'PK***********0425',
    instructions:
      'Scan the Aik (BankIslami) Raast QR code from any banking or wallet app to pay instantly, then submit your TID below.',
    minAmount: 100,
    maxAmount: 250000,
    enabled: true,
    qrDataUrl: qrAikImg,
  },
];

export const ASSETS = {
  heroBanner: heroBannerImg,
  hen: henImg,
  eggBasket: eggBasketImg,
  farmHouse: farmHouseImg,
  coinsEggs: coinsEggsImg,
  giftBox: giftBoxImg,
} as const;

export const HEN_UNIT_PRICE = 700;
export const EGG_MARKET_RATE = 30;
export const DESI_HEN_UNIT_PRICE = 1000;
export const DESI_EGG_MARKET_RATE = 50;
export const PRICING_VERSION = 2;
export const HEN_PLAN_DURATION_DAYS = 300;
export const REFERRAL_BONUS_EGGS = 2;

export const PUBLIC_APP_URL = 'https://eggbazaar.netlify.app';

export function getPublicAppBaseUrl(): string {
  if (typeof window !== 'undefined' && window.location?.origin) {
    const origin = window.location.origin.replace(/\/+$/, '');
    if (
      /^https?:\/\//i.test(origin) &&
      !origin.includes('localhost') &&
      !origin.includes('127.0.0.1') &&
      !origin.includes('0.0.0.0')
    ) {
      return origin;
    }
  }
  return PUBLIC_APP_URL;
}

export function normalizeReferralCode(raw?: string | null): string {
  if (!raw) return '';
  return raw
    .trim()
    .replace(/^@/, '')
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '')
    .slice(0, 32);
}

export function buildReferralInviteUrl(username?: string | null): string {
  const base = getPublicAppBaseUrl();
  const clean = normalizeReferralCode(username);
  if (!clean) return base;
  return `${base}/?ref=${encodeURIComponent(clean)}`;
}

export function extractReferralCodeFromUrl(): string {
  if (typeof window === 'undefined') return '';
  try {
    const params = new URLSearchParams(window.location.search);
    const paramRef =
      params.get('ref') ||
      params.get('invite') ||
      params.get('code') ||
      params.get('r') ||
      '';
    if (paramRef) return normalizeReferralCode(paramRef);

    const pathMatch = window.location.pathname.match(/^\/ref\/([a-z0-9_@-]+)/i);
    if (pathMatch?.[1]) return normalizeReferralCode(pathMatch[1]);

    const hash = window.location.hash || '';
    const hashRefMatch = hash.match(/[?&](?:ref|invite|code|r)=([a-z0-9_@-]+)/i);
    if (hashRefMatch?.[1]) return normalizeReferralCode(hashRefMatch[1]);
  } catch {
    return '';
  }
  return '';
}

export const OFFICIAL_CONTACT_LINKS = {
  telegram: {
    label: 'Telegram',
    display: 't.me/eggbazaar',
    url: 'https://t.me/eggbazaar',
  },
  email: {
    label: 'Email Support',
    display: 'eggbazar.online@gmail.com',
    url: 'mailto:eggbazar.online@gmail.com',
  },
  facebook: {
    label: 'Facebook',
    display: 'facebook.com/share/1FVDUuLbPD',
    url: 'https://www.facebook.com/share/1FVDUuLbPD/',
  },
  whatsapp: {
    label: 'WhatsApp Channel',
    display: 'whatsapp.com/channel/0029VbEw81BK...',
    url: 'https://whatsapp.com/channel/0029VbEw81BK5cDJQSlNu32M',
  },
} as const;

export const INITIAL_FARM_STATE: FarmState = {
  profile: {
    username: '',
    displayName: '',
    email: '',
    phone: '',
    bio: '',
    referredBy: '',
    joinedDate: '',
  },
  walletBalance: 0,
  totalWithdrawn: 0,
  eggRate: EGG_MARKET_RATE,
  henUnitPrice: HEN_UNIT_PRICE,
  desiEggRate: DESI_EGG_MARKET_RATE,
  desiHenUnitPrice: DESI_HEN_UNIT_PRICE,
  pricingVersion: PRICING_VERSION,
  cleanLaunchVersion: 1,
  pendingHens: 0,
  pendingEggs: 0,
  eggsSold: 0,
  coopSecondsRemaining: 24 * 3600,
  plans: [],
  payoutAccounts: [],
  depositAccounts: DEPOSIT_ACCOUNTS,
  depositRequests: [],
  withdrawalRequests: [],
  referrals: {
    totalReferrals: 0,
    activeReferrals: 0,
    referralRewardsEggs: 0,
    claimedEggsCount: 0,
    farmiHenClaimed: false,
    desiHenClaimed: false,
    inviteUrl: PUBLIC_APP_URL,
  },
  transactions: [],
  notifications: [],
  preferences: {
    harvestAlerts: true,
    depositAlerts: true,
    referralAlerts: true,
    loginAlerts: true,
    twoFactorPreview: false,
  },
  adminUsers: [],
  adminDeposits: [],
  adminWithdrawals: [],
  adminSettings: {
    depositsEnabled: true,
    withdrawalsEnabled: true,
    maintenancePreview: false,
    referralBonusEggs: 1,
    eggsPerReferral: 1,
    refsForFarmiHen: 30,
    refsForDesiHen: 50,
    announcement: 'Farmi Hen Rs. 700 (Egg Rs. 30) & Desi Hen Rs. 1,000 (Egg Rs. 50) are now live!',
    appName: 'EggBazaar',
    logoUrl: ASSETS.hen,
    minDeposit: 100,
    maxDeposit: 100000,
    minWithdraw: 100,
    maxWithdraw: 100000,
    withdrawFeePercent: 0,
    minEggSellQty: 1,
    withdrawTimings: '09:00 AM – 10:00 PM PKT (5–30 mins processing)',
    supportTelegram: OFFICIAL_CONTACT_LINKS.telegram.url,
    supportEmail: OFFICIAL_CONTACT_LINKS.email.display,
    supportWhatsapp: OFFICIAL_CONTACT_LINKS.whatsapp.url,
    supportFacebook: OFFICIAL_CONTACT_LINKS.facebook.url,
    maintenance: {
      enabled: false,
      message: 'EggBazaar is upgrading servers to serve you faster. Please check back shortly.',
      endTime: '',
    },
  },
  adminAccounts: [
    {
      id: 'adm-super-1',
      name: 'Sajid Malik',
      email: 'eggbazar.online@gmail.com',
      role: 'super_admin',
      twoFactorEnabled: true,
      active: true,
      lastLogin: '22 Dec 2026 · 01:45 PM',
    },
  ],
  auditLogs: [],
  ledgerEntries: [],
  henCatalog: [
    {
      id: 'cat-farmi',
      name: 'FARMI HEN',
      breed: 'farmi',
      imageUrl: ASSETS.hen,
      price: HEN_UNIT_PRICE,
      dailyEggRate: 1,
      durationDays: 300,
      purchaseLimit: 50,
      soldCount: 0,
      revenue: 0,
      enabled: true,
    },
    {
      id: 'cat-desi',
      name: 'DESI HEN',
      breed: 'desi',
      imageUrl: ASSETS.hen,
      price: DESI_HEN_UNIT_PRICE,
      dailyEggRate: 1,
      durationDays: 300,
      purchaseLimit: 30,
      soldCount: 0,
      revenue: 0,
      enabled: true,
    },
  ],
  referralLevels: [
    { level: 1, commissionPercent: 5, requiredJoins: 1, freeEggs: 2 },
    { level: 2, commissionPercent: 2, requiredJoins: 5, freeEggs: 5 },
    { level: 3, commissionPercent: 1, requiredJoins: 15, freeEggs: 12 },
  ],
  announcements: [],
  supportTickets: [],
  adminLiveAlerts: [],
  currentUserBan: {
    banned: false,
    reason: '',
    instructions: '',
  },
  currentUserNotes: '',
};

export const REFERRAL_TEAM_MEMBERS: {
  username: string;
  hens: number;
  bonusEggs: number;
  joined: string;
  active: boolean;
}[] = [];

export function formatRupees(amount: number): string {
  return `Rs. ${amount.toLocaleString('en-IN')}`;
}

export function formatTodayLabel(): string {
  return new Date().toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatNowTimestamp(): string {
  const date = new Date();
  const dayPart = date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const timePart = date.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
  });
  return `${dayPart} · ${timePart}`;
}
