import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { doc, getDoc, onSnapshot, runTransaction, setDoc } from 'firebase/firestore';
import {
  OperationType,
  db,
  logFirestoreSyncError,
  stripUndefinedDeep,
  testFirestoreConnection,
} from '../lib/firebase';
import {
  DESI_EGG_MARKET_RATE,
  DESI_HEN_UNIT_PRICE,
  EGG_MARKET_RATE,
  HEN_UNIT_PRICE,
  INITIAL_FARM_STATE,
  PAYOUT_PROVIDERS,
  PRICING_VERSION,
  buildReferralInviteUrl,
  extractReferralCodeFromUrl,
  formatNowTimestamp,
  formatRupees,
  formatTodayLabel,
  normalizeReferralCode,
} from '../data/assets';
import type {
  AccountPreferences,
  AdminAccount,
  AdminDepositItem,
  AdminDirectoryUser,
  AdminLiveAlert,
  AdminRole,
  AdminSettings,
  AdminWithdrawalItem,
  AnnouncementItem,
  AuditLogEntry,
  AuthStage,
  DepositAccountConfig,
  DepositRequest,
  FarmNotification,
  FarmState,
  FarmTransaction,
  HenBreed,
  HenCatalogItem,
  HenPlan,
  LedgerEntry,
  LocalAccount,
  PaymentMethodId,
  PayoutAccount,
  PayoutProvider,
  ReferralLevelConfig,
  SupportTicket,
  TicketStatus,
  WithdrawalRequest,
} from '../types/farm';

const STORAGE_KEY = 'pinkcoop_farm_state_v1';
const ACCOUNTS_KEY = 'pinkcoop_accounts_v1';
const SESSION_KEY = 'pinkcoop_session_v1';
const ONBOARDED_KEY = 'pinkcoop_onboarded_v1';
const BLOCKED_SIGNUPS_KEY = 'pinkcoop_blocked_signups_v1';
const PENDING_REF_KEY = 'pinkcoop_pending_ref_v1';
const AUTH_STAGE_KEY = 'pinkcoop_auth_stage_v1';
const SPLASH_SEEN_KEY = 'pinkcoop_splash_seen_tab_v1';
const SYNC_CHANNEL_NAME = 'eggbazaar-realtime-sync';

function loadInitialAuthStage(): AuthStage {
  try {
    if (sessionStorage.getItem(SPLASH_SEEN_KEY) === 'true') {
      const saved = sessionStorage.getItem(AUTH_STAGE_KEY);
      if (saved === 'app' || saved === 'login' || saved === 'signup' || saved === 'onboarding') {
        return saved;
      }
      return 'app';
    }
  } catch {
    // Ignore restricted sessionStorage environments
  }
  return 'splash';
}

export interface BuyHenReceipt {
  refId: string;
  planName: string;
  breed: HenBreed;
  breedLabel: string;
  quantity: number;
  unitPrice: number;
  eggRate: number;
  totalCost: number;
  dailyEggs: number;
  durationDays: number;
  totalExpectedEggs: number;
  estimatedTotalValue: number;
  methodLabel: string;
  newTotalHens: number;
  remainingWalletBalance: number;
  timestamp: string;
}

export interface SellEggsReceipt {
  refId: string;
  breed: HenBreed;
  breedLabel: string;
  eggsSold: number;
  eggRate: number;
  payout: number;
  destinationType: 'wallet' | 'external';
  destinationTitle: string;
  destinationDetail: string;
  payoutStatus: 'Instant Credit' | 'Pending Admin Approval';
  remainingTotalEggs: number;
  newWalletBalance: number;
  timestamp: string;
}

interface PurchaseResult {
  ok: boolean;
  message: string;
  receipt?: BuyHenReceipt;
}

interface SellResult {
  ok: boolean;
  message: string;
  payout?: number;
  receipt?: SellEggsReceipt;
}

interface AuthResult {
  ok: boolean;
  message: string;
  needsPasswordRestore?: boolean;
  restoreUsername?: string;
}

interface SignUpPayload {
  displayName: string;
  username: string;
  email: string;
  phone: string;
  password: string;
  referralCode?: string;
}

interface AddPayoutInput {
  provider: PayoutProvider;
  accountTitle: string;
  accountNumber: string;
  bankName?: string;
}

interface AddPayoutResult {
  ok: boolean;
  message: string;
  account?: PayoutAccount;
}

interface FarmContextValue {
  state: FarmState;
  authStage: AuthStage;
  hasCompletedOnboarding: boolean;
  isAuthenticated: boolean;
  isAdmin: boolean;
  adminRedirectPending: boolean;
  clearAdminRedirect: () => void;
  authPrompt: { open: boolean; actionLabel: string } | null;
  openAuthPrompt: (actionLabel?: string) => void;
  closeAuthPrompt: () => void;
  setAuthStage: (stage: AuthStage) => void;
  finishSplash: () => void;
  completeOnboarding: (nextStage?: 'login' | 'signup') => void;
  replayIntro: () => void;
  login: (identifier: string, password: string) => Promise<AuthResult>;
  restoreMissingAccountLogin: (payload: {
    username: string;
    email: string;
    phone: string;
    newPassword: string;
  }) => Promise<AuthResult>;
  signUp: (payload: SignUpPayload) => AuthResult;
  pendingReferralCode: string;
  clearPendingReferralCode: () => void;
  refreshCloudData: () => Promise<{ users: number; error?: string }>;
  isUsernameTaken: (username: string) => boolean;
  logout: () => void;
  totalActiveHens: number;
  farmiHensCount: number;
  desiHensCount: number;
  farmiDailyEggs: number;
  desiDailyEggs: number;
  farmiDailyEggValue: number;
  desiDailyEggValue: number;
  dailyEggValueTotal: number;
  dailyEggsTotal: number;
  totalEggsBalance: number;
  farmiEggsBalance: number;
  desiEggsBalance: number;
  totalEggsCollected: number;
  totalHenInvestment: number;
  totalProfitEggs: number;
  totalApprovedDeposits: number;
  pendingDepositAmount: number;
  hasApprovedDeposit: boolean;
  unreadCount: number;
  unreadAdminAlerts: number;
  coopCyclePercent: number;
  toast: { id: number; message: string; tone: 'success' | 'info' | 'error' } | null;
  showToast: (message: string, tone?: 'success' | 'info' | 'error') => void;
  dismissToast: () => void;
  buyHens: (quantity: number, method?: PaymentMethodId, breed?: HenBreed) => PurchaseResult;
  buyBothHens: (farmiQty: number, desiQty: number) => PurchaseResult;
  sellEggs: (quantity: number, payoutDestinationId?: string, breed?: HenBreed) => SellResult;
  addPayoutAccount: (input: AddPayoutInput) => AddPayoutResult;
  deletePayoutAccount: (id: string) => void;
  submitDepositRequest: (input: {
    amount: number;
    provider: string;
    tid: string;
    senderName?: string;
    senderNumber?: string;
    receivingAccount?: string;
  }) => PurchaseResult;
  approveDepositRequest: (id: string) => void;
  rejectDepositRequest: (id: string) => void;
  submitWithdrawalRequest: (input: {
    amount: number;
    provider: PayoutProvider;
    accountTitle: string;
    accountNumber: string;
    bankName?: string;
    saveAccount?: boolean;
  }) => PurchaseResult;
  approveWithdrawalRequest: (id: string) => void;
  rejectWithdrawalRequest: (id: string) => void;
  collectPendingEggs: () => void;
  claimReferralRewards: (kind?: 'eggs' | 'farmi' | 'desi' | 'all') => PurchaseResult;
  requestWithdrawal: (amount: number, methodLabel: string) => PurchaseResult;
  topUpWallet: (amount: number) => void;
  markAllNotificationsRead: () => void;
  markNotificationRead: (id: string) => void;
  markAllAdminAlertsRead: () => void;
  markAdminAlertRead: (id: string) => void;
  updateProfile: (input: {
    displayName: string;
    email?: string;
    phone?: string;
    bio?: string;
  }) => AuthResult;
  changePassword: (input: {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
  }) => AuthResult;
  updatePreferences: (patch: Partial<AccountPreferences>) => void;
  updateMarketPricing: (input: {
    henUnitPrice: number;
    eggRate: number;
    desiHenUnitPrice?: number;
    desiEggRate?: number;
    referralBonusEggs: number;
  }) => AuthResult;
  updateDepositAccount: (account: DepositAccountConfig) => AuthResult;
  addDepositAccount: (account: Omit<DepositAccountConfig, 'id'>) => AuthResult;
  deleteDepositAccount: (id: string) => void;
  updateAdminSettings: (patch: Partial<AdminSettings>) => void;
  adminAdjustUserWallet: (input: {
    targetId: string;
    isCurrentUser: boolean;
    delta: number;
    reason: string;
  }) => AuthResult;
  adminGiftEggs: (input: {
    targetId: string;
    isCurrentUser: boolean;
    eggs: number;
  }) => AuthResult;
  adminToggleUserStatus: (userId: string) => void;
  adminApproveDeposit: (id: string, isCurrentUser: boolean) => void;
  adminRejectDeposit: (id: string, isCurrentUser: boolean) => void;
  adminApproveWithdrawal: (id: string, isCurrentUser: boolean) => void;
  adminRejectWithdrawal: (id: string, isCurrentUser: boolean) => void;
  // Extended Enterprise Admin Panel actions
  activeAdmin: AdminAccount;
  setActiveAdminId: (id: string) => void;
  viewAsUser: string | null;
  setViewAsUser: (username: string | null) => void;
  logAdminAction: (entry: Omit<AuditLogEntry, 'id' | 'timestamp' | 'actorName' | 'actorEmail' | 'actorRole'>) => void;
  adminBanUser: (input: { targetId: string; isCurrentUser: boolean; reason: string; instructions: string }) => AuthResult;
  adminUnbanUser: (input: { targetId: string; isCurrentUser: boolean; reason: string }) => AuthResult;
  adminUpdateUserNote: (input: { targetId: string; isCurrentUser: boolean; note: string }) => void;
  adminSendPersonalNotification: (input: { username: string; isCurrentUser: boolean; title: string; body: string }) => void;
  adminSendPasswordReset: (email: string, username: string) => void;
  adminApproveDepositWithAudit: (id: string, isCurrentUser: boolean, note?: string) => void;
  adminRejectDepositWithReason: (id: string, isCurrentUser: boolean, reason: string) => void;
  adminApproveWithdrawalWithRef: (id: string, isCurrentUser: boolean, payoutRef: string) => void;
  adminRejectWithdrawalWithReason: (id: string, isCurrentUser: boolean, reason: string) => void;
  adminSaveHenCatalogItem: (item: HenCatalogItem) => void;
  adminToggleHenCatalogItem: (id: string) => void;
  adminSaveReferralLevels: (levels: ReferralLevelConfig[], reason: string) => void;
  adminCreateAnnouncement: (input: Omit<AnnouncementItem, 'id' | 'createdAt' | 'createdBy'>) => void;
  adminToggleAnnouncement: (id: string) => void;
  adminDeleteAnnouncement: (id: string) => void;
  adminReplyTicket: (ticketId: string, text: string, status?: TicketStatus) => void;
  adminUpdateTicketStatus: (ticketId: string, status: TicketStatus) => void;
  submitSupportTicket: (input: { subject: string; category: SupportTicket['category']; message: string }) => void;
  adminSetMaintenance: (input: { enabled: boolean; message: string; endTime: string }) => void;
  adminAddOrUpdateAccount: (account: AdminAccount) => void;
  adminToggleAccountActive: (id: string) => void;
}

const FarmContext = createContext<FarmContextValue | null>(null);

// Simple local hash for client-only demo auth storage (no real backend/secrets)
function encodeLocalPass(raw: string): string {
  let h = 2166136261;
  const salted = `pinkcoop::${raw}`;
  for (let i = 0; i < salted.length; i += 1) {
    h ^= salted.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `pc_${(h >>> 0).toString(16)}`;
}

// Demo accounts removed for live production mode
const LEGACY_DEMO_USERNAMES = new Set(['amira_farm']);

// Reserved Owner Admin account (password stored strictly as salted hash)
const LEGACY_OWNER_PASSWORD_HASH = 'pc_9193b7e';
const OWNER_ADMIN_ACCOUNT: LocalAccount = {
  username: 'Faqeersajid',
  displayName: 'Sajid Malik',
  email: 'eggbazar.online@gmail.com',
  phone: '',
  passwordHash: 'pc_45a5337e',
  referredBy: 'Owner',
  joinedDate: '22 Dec 2026',
};

function ensureOwnerAccount(list: LocalAccount[]): LocalAccount[] {
  const cleaned = list.filter(
    (a) => a && !LEGACY_DEMO_USERNAMES.has((a.username ?? '').toLowerCase())
  );
  const idx = cleaned.findIndex(
    (a) => a.username.toLowerCase() === OWNER_ADMIN_ACCOUNT.username.toLowerCase()
  );
  if (idx === -1) return [OWNER_ADMIN_ACCOUNT, ...cleaned];
  if (cleaned[idx].passwordHash === LEGACY_OWNER_PASSWORD_HASH) {
    return cleaned.map((a, i) =>
      i === idx ? { ...a, passwordHash: OWNER_ADMIN_ACCOUNT.passwordHash } : a
    );
  }
  return cleaned;
}

const FALLBACK_REFERRERS = new Set(['', 'none', 'direct', 'eggbazaar_official', 'owner']);

function cleanRefKey(raw?: string | null): string {
  return (raw ?? '').trim().replace(/^@/, '').toLowerCase();
}

function isFallbackReferrer(raw?: string | null): boolean {
  return FALLBACK_REFERRERS.has(cleanRefKey(raw));
}

function pickPreferredReferrer(first?: string | null, second?: string | null): string {
  const a = (first ?? '').trim().replace(/^@/, '');
  const b = (second ?? '').trim().replace(/^@/, '');
  if (!isFallbackReferrer(a)) return a;
  if (!isFallbackReferrer(b)) return b;
  return a || b || 'eggbazaar_official';
}

function isRealNonOwnerAccount(acc?: LocalAccount | null): acc is LocalAccount {
  if (!acc || !acc.username) return false;
  const u = acc.username.trim().toLowerCase();
  if (!u || LEGACY_DEMO_USERNAMES.has(u)) return false;
  if (u === OWNER_ADMIN_ACCOUNT.username.toLowerCase()) return false;
  return true;
}

function mergeAccountLists(
  primary: LocalAccount[],
  secondary: LocalAccount[]
): LocalAccount[] {
  const map = new Map<string, LocalAccount>();
  for (const raw of secondary) {
    if (!raw || !raw.username) continue;
    const key = raw.username.trim().toLowerCase();
    if (!key || LEGACY_DEMO_USERNAMES.has(key)) continue;
    map.set(key, raw);
  }
  for (const raw of primary) {
    if (!raw || !raw.username) continue;
    const key = raw.username.trim().toLowerCase();
    if (!key || LEGACY_DEMO_USERNAMES.has(key)) continue;
    const prev = map.get(key);
    if (!prev) {
      map.set(key, raw);
    } else {
      map.set(key, {
        ...prev,
        ...raw,
        phone: raw.phone || prev.phone,
        email: raw.email || prev.email,
        displayName: raw.displayName || prev.displayName,
        referredBy: pickPreferredReferrer(raw.referredBy, prev.referredBy),
        joinedDate: raw.joinedDate || prev.joinedDate,
      });
    }
  }
  return ensureOwnerAccount(Array.from(map.values()));
}

function accountToAdminUser(acc: LocalAccount): AdminDirectoryUser {
  const username = acc.username.trim().toLowerCase();
  return {
    id: `usr-${username}`,
    username,
    displayName: acc.displayName || acc.username,
    email: acc.email || `${username}@eggbazaar.app`,
    phone: acc.phone || '',
    joinedDate: acc.joinedDate || formatTodayLabel(),
    referredBy: pickPreferredReferrer(acc.referredBy, 'eggbazaar_official'),
    hens: 0,
    eggsCollected: 0,
    eggsSold: 0,
    walletBalance: 0,
    totalDeposits: 0,
    totalWithdrawn: 0,
    status: 'Active',
  };
}

function mergeAdminUsers(
  primary: AdminDirectoryUser[],
  secondary: AdminDirectoryUser[],
  allAccounts: LocalAccount[]
): AdminDirectoryUser[] {
  const map = new Map<string, AdminDirectoryUser>();
  const ownerKey = OWNER_ADMIN_ACCOUNT.username.toLowerCase();

  const ingest = (list: AdminDirectoryUser[], preferIncoming: boolean) => {
    for (const u of list) {
      if (!u || !u.username) continue;
      const key = u.username.trim().toLowerCase();
      if (!key || key === ownerKey || LEGACY_DUMMY_USER_IDS.has(u.id) || LEGACY_DUMMY_USERNAMES.has(key)) {
        continue;
      }
      const prev = map.get(key);
      if (!prev) {
        map.set(key, {
          ...u,
          referredBy: pickPreferredReferrer(u.referredBy, ''),
        });
      } else {
        const base = preferIncoming ? prev : u;
        const top = preferIncoming ? u : prev;
        const topDep = top.totalDeposits ?? 0;
        const baseDep = base.totalDeposits ?? 0;
        const topTs = top.walletUpdatedAt ?? 0;
        const baseTs = base.walletUpdatedAt ?? 0;
        const pickBaseWallet =
          baseTs > topTs || (baseTs === topTs && baseDep > topDep);
        const sameBonusEpoch =
          baseTs === topTs &&
          (top.freeEggsClaimed ?? 0) === (base.freeEggsClaimed ?? 0) &&
          Boolean(top.depositBonusEggAwarded) === Boolean(base.depositBonusEggAwarded);
        map.set(key, {
          ...base,
          ...top,
          id: base.id || top.id,
          username: top.username || base.username,
          displayName: top.displayName || base.displayName,
          email: top.email || base.email,
          phone: top.phone || base.phone,
          joinedDate: top.joinedDate || base.joinedDate,
          referredBy: pickPreferredReferrer(top.referredBy, base.referredBy),
          referralJoinsL1: Math.max(top.referralJoinsL1 ?? 0, base.referralJoinsL1 ?? 0),
          hens: Math.max(top.hens ?? 0, base.hens ?? 0),
          eggsCollected: Math.max(top.eggsCollected ?? 0, base.eggsCollected ?? 0),
          eggsSold: Math.max(top.eggsSold ?? 0, base.eggsSold ?? 0),
          walletBalance: pickBaseWallet ? base.walletBalance ?? 0 : top.walletBalance ?? 0,
          totalWithdrawn: pickBaseWallet ? base.totalWithdrawn ?? 0 : top.totalWithdrawn ?? 0,
          totalDeposits: Math.max(topDep, baseDep),
          freeEggsClaimed: Math.max(top.freeEggsClaimed ?? 0, base.freeEggsClaimed ?? 0),
          bonusEggs: sameBonusEpoch
            ? Math.min(base.bonusEggs ?? 0, top.bonusEggs ?? 0)
            : pickBaseWallet
              ? base.bonusEggs ?? 0
              : top.bonusEggs ?? 0,
          depositBonusEggAwarded: Boolean(
            top.depositBonusEggAwarded || base.depositBonusEggAwarded
          ),
          referralBonusAwardedToReferrer: Boolean(
            top.referralBonusAwardedToReferrer || base.referralBonusAwardedToReferrer
          ),
          walletUpdatedAt: Math.max(topTs, baseTs) || undefined,
          notes: top.notes ?? base.notes,
        });
      }
    }
  };

  ingest(secondary, false);
  ingest(primary, true);

  for (const acc of allAccounts) {
    if (!isRealNonOwnerAccount(acc)) continue;
    const key = acc.username.trim().toLowerCase();
    const prev = map.get(key);
    if (!prev) {
      map.set(key, accountToAdminUser(acc));
    } else if (isFallbackReferrer(prev.referredBy) && !isFallbackReferrer(acc.referredBy)) {
      map.set(key, {
        ...prev,
        referredBy: pickPreferredReferrer(acc.referredBy, prev.referredBy),
      });
    }
  }

  const merged = Array.from(map.values());
  const refCounts = new Map<string, number>();
  for (const u of merged) {
    const ref = cleanRefKey(u.referredBy);
    if (ref && !FALLBACK_REFERRERS.has(ref) && ref !== cleanRefKey(u.username)) {
      refCounts.set(ref, (refCounts.get(ref) ?? 0) + 1);
    }
  }
  return merged.map((u) => {
    const liveCount = refCounts.get(cleanRefKey(u.username)) ?? 0;
    const nextCount = Math.max(u.referralJoinsL1 ?? 0, liveCount);
    return u.referralJoinsL1 === nextCount ? u : { ...u, referralJoinsL1: nextCount };
  });
}

interface BlockedSignups {
  emails: string[];
  phones: string[];
}

function loadBlockedSignups(): BlockedSignups {
  try {
    const raw = localStorage.getItem(BLOCKED_SIGNUPS_KEY);
    if (!raw) return { emails: [], phones: [] };
    const parsed = JSON.parse(raw) as Partial<BlockedSignups>;
    return {
      emails: Array.isArray(parsed.emails) ? parsed.emails : [],
      phones: Array.isArray(parsed.phones) ? parsed.phones : [],
    };
  } catch {
    return { emails: [], phones: [] };
  }
}

function saveBlockedSignups(data: BlockedSignups) {
  try {
    localStorage.setItem(BLOCKED_SIGNUPS_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }
}

const GMAIL_REGEX = /^[a-z0-9](?:[a-z0-9._%+-]{1,62}[a-z0-9])?@gmail\.com$/i;
const FAKE_EMAIL_PREFIXES = new Set([
  'test', 'fake', 'abc', 'abcd', 'asdf', 'qwerty', 'demo', 'temp', 'sample', 'user', 'none', 'spam', 'aaa', 'xxx',
]);
const FAKE_NAMES = new Set([
  'test', 'fake', 'asdf', 'qwerty', 'abc', 'abcd', 'user', 'admin', 'demo', 'none', 'name', 'sample', 'xxx',
]);

function normalizePhoneDigits(raw: string): string {
  return raw.replace(/\D/g, '');
}

function normalizePkPhone11(raw?: string): string {
  const digits = normalizePhoneDigits(raw ?? '');
  if (digits.length === 12 && digits.startsWith('92')) return `0${digits.slice(2)}`;
  if (digits.length === 10 && digits.startsWith('3')) return `0${digits}`;
  return digits;
}

function resolveDepositOwner(
  req: { username?: string; senderName?: string; senderNumber?: string },
  adminUsers: AdminDirectoryUser[],
  fallbackProfile: { username: string; displayName: string; phone?: string }
): {
  username: string;
  displayName: string;
  phone: string;
  matchedAdminUser: AdminDirectoryUser | null;
} {
  const cleanUname = req.username?.trim().toLowerCase() ?? '';
  if (cleanUname) {
    const byUname = adminUsers.find((u) => u.username.trim().toLowerCase() === cleanUname);
    if (byUname) {
      return {
        username: byUname.username,
        displayName: byUname.displayName,
        phone: byUname.phone ?? '',
        matchedAdminUser: byUname,
      };
    }
    if (cleanUname === fallbackProfile.username.trim().toLowerCase()) {
      return {
        username: fallbackProfile.username,
        displayName: fallbackProfile.displayName,
        phone: fallbackProfile.phone ?? '',
        matchedAdminUser: null,
      };
    }
    return {
      username: req.username!.trim(),
      displayName: req.senderName?.trim() || req.username!.trim(),
      phone: req.senderNumber?.trim() || '',
      matchedAdminUser: null,
    };
  }

  const reqPhone = normalizePkPhone11(req.senderNumber);
  if (reqPhone.length === 11) {
    const byPhone = adminUsers.find((u) => normalizePkPhone11(u.phone) === reqPhone);
    if (byPhone) {
      return {
        username: byPhone.username,
        displayName: byPhone.displayName,
        phone: byPhone.phone ?? '',
        matchedAdminUser: byPhone,
      };
    }
  }

  const reqName = req.senderName?.trim().toLowerCase() ?? '';
  if (reqName) {
    const byName = adminUsers.find((u) => u.displayName.trim().toLowerCase() === reqName);
    if (byName) {
      return {
        username: byName.username,
        displayName: byName.displayName,
        phone: byName.phone ?? '',
        matchedAdminUser: byName,
      };
    }
  }

  return {
    username: fallbackProfile.username,
    displayName: req.senderName?.trim() || fallbackProfile.displayName,
    phone: req.senderNumber?.trim() || fallbackProfile.phone || '',
    matchedAdminUser: null,
  };
}

function isOwnerUsername(username?: string | null): boolean {
  if (!username) return false;
  return username.trim().toLowerCase() === OWNER_ADMIN_ACCOUNT.username.toLowerCase();
}

function getActiveWalletBalance(st: FarmState, activeUsername?: string | null): number {
  if (!activeUsername || isOwnerUsername(activeUsername)) return st.walletBalance;
  const key = activeUsername.trim().toLowerCase();
  const userRow = st.adminUsers.find((u) => u.username.trim().toLowerCase() === key);
  return userRow ? userRow.walletBalance ?? 0 : 0;
}

function updateActiveWalletBalance(
  prev: FarmState,
  activeUsername: string | null | undefined,
  nextBalance: number,
  extraWithdrawn = 0
): Pick<FarmState, 'walletBalance' | 'adminUsers' | 'totalWithdrawn'> {
  const safeBal = Math.max(0, nextBalance);
  if (!activeUsername || isOwnerUsername(activeUsername)) {
    return {
      walletBalance: safeBal,
      adminUsers: prev.adminUsers,
      totalWithdrawn: prev.totalWithdrawn + extraWithdrawn,
    };
  }
  const key = activeUsername.trim().toLowerCase();
  const now = Date.now();
  const exists = prev.adminUsers.some((u) => u.username.trim().toLowerCase() === key);
  if (!exists) {
    return {
      walletBalance: safeBal,
      adminUsers: prev.adminUsers,
      totalWithdrawn: prev.totalWithdrawn + extraWithdrawn,
    };
  }
  return {
    walletBalance: prev.walletBalance,
    totalWithdrawn: prev.totalWithdrawn,
    adminUsers: prev.adminUsers.map((u) =>
      u.username.trim().toLowerCase() === key
        ? {
            ...u,
            walletBalance: safeBal,
            totalWithdrawn: (u.totalWithdrawn ?? 0) + extraWithdrawn,
            walletUpdatedAt: now,
          }
        : u
    ),
  };
}

function reconcileApprovedDepositsIntoUsers(
  adminUsers: AdminDirectoryUser[],
  depositRequests: DepositRequest[],
  fallbackProfile: { username: string; displayName: string; phone?: string }
): { users: AdminDirectoryUser[]; changed: boolean; healed: Array<{ username: string; added: number }> } {
  if (!Array.isArray(adminUsers) || adminUsers.length === 0) {
    return { users: adminUsers, changed: false, healed: [] };
  }
  const approvedByUser = new Map<string, number>();
  for (const dep of depositRequests ?? []) {
    if (!dep || dep.status !== 'Approved' || !(dep.amount > 0)) continue;
    if (LEGACY_DUMMY_DEPOSIT_IDS.has(dep.id)) continue;
    const owner = resolveDepositOwner(dep, adminUsers, fallbackProfile);
    if (!owner.matchedAdminUser) continue;
    const key = owner.matchedAdminUser.username.trim().toLowerCase();
    if (isOwnerUsername(key)) continue;
    approvedByUser.set(key, (approvedByUser.get(key) ?? 0) + dep.amount);
  }
  if (approvedByUser.size === 0) {
    return { users: adminUsers, changed: false, healed: [] };
  }
  let changed = false;
  const healed: Array<{ username: string; added: number }> = [];
  const now = Date.now();
  const nextUsers = adminUsers.map((u) => {
    const key = u.username.trim().toLowerCase();
    const approvedSum = approvedByUser.get(key) ?? 0;
    const recordedDeposits = u.totalDeposits ?? 0;
    const missing = approvedSum - recordedDeposits;
    if (missing > 0) {
      changed = true;
      healed.push({ username: u.username, added: missing });
      return {
        ...u,
        walletBalance: (u.walletBalance ?? 0) + missing,
        totalDeposits: approvedSum,
        walletUpdatedAt: now,
      };
    }
    return u;
  });
  return { users: nextUsers, changed, healed };
}

function getActiveBonusEggs(st: FarmState, activeUsername?: string | null): number {
  if (!activeUsername || isOwnerUsername(activeUsername)) {
    return Math.max(0, st.referrals?.availableBonusEggs ?? 0);
  }
  const key = activeUsername.trim().toLowerCase();
  const userRow = st.adminUsers.find((u) => u.username.trim().toLowerCase() === key);
  return Math.max(0, userRow?.bonusEggs ?? 0);
}

function deductActiveBonusEggs(
  prev: FarmState,
  activeUsername: string | null | undefined,
  count: number
): Pick<FarmState, 'referrals' | 'adminUsers'> {
  if (count <= 0) return { referrals: prev.referrals, adminUsers: prev.adminUsers };
  if (!activeUsername || isOwnerUsername(activeUsername)) {
    return {
      referrals: {
        ...prev.referrals,
        availableBonusEggs: Math.max(0, (prev.referrals.availableBonusEggs ?? 0) - count),
      },
      adminUsers: prev.adminUsers,
    };
  }
  const key = activeUsername.trim().toLowerCase();
  const now = Date.now();
  return {
    referrals: prev.referrals,
    adminUsers: prev.adminUsers.map((u) =>
      u.username.trim().toLowerCase() === key
        ? {
            ...u,
            bonusEggs: Math.max(0, (u.bonusEggs ?? 0) - count),
            walletUpdatedAt: now,
          }
        : u
    ),
  };
}

function reconcileDepositAndReferralBonusEggs(st: FarmState): {
  state: FarmState;
  changed: boolean;
} {
  if (!Array.isArray(st.adminUsers) || st.adminUsers.length === 0) {
    return { state: st, changed: false };
  }
  const depositorBonus = Math.max(
    0,
    Math.floor(st.adminSettings?.referralBonusEggs ?? st.adminSettings?.eggsPerReferral ?? 1)
  );
  const referrerBonus = Math.max(
    0,
    Math.floor(st.adminSettings?.eggsPerReferral ?? st.adminSettings?.referralBonusEggs ?? 1)
  );
  if (depositorBonus === 0 && referrerBonus === 0) {
    return { state: st, changed: false };
  }

  let changed = false;
  const now = Date.now();
  const ts = formatNowTimestamp();
  const nextUsers = st.adminUsers.map((u) => ({ ...u }));
  let nextReferrals = { ...st.referrals };
  const newTxs: FarmTransaction[] = [];
  const newNotifs: FarmNotification[] = [];
  const existingTxIds = new Set((st.transactions ?? []).map((t) => t.id));
  const existingNotifIds = new Set((st.notifications ?? []).map((n) => n.id));
  const ownerKey = OWNER_ADMIN_ACCOUNT.username.toLowerCase();

  for (let i = 0; i < nextUsers.length; i++) {
    const u = nextUsers[i];
    const uKey = u.username.trim().toLowerCase();
    if (isOwnerUsername(uKey)) continue;
    const hasDeposited = (u.totalDeposits ?? 0) > 0;
    if (!hasDeposited) continue;

    // 1. Depositor free bonus egg(s) on first approved deposit
    if (!u.depositBonusEggAwarded && depositorBonus > 0) {
      changed = true;
      u.bonusEggs = (u.bonusEggs ?? 0) + depositorBonus;
      u.freeEggsClaimed = (u.freeEggsClaimed ?? 0) + depositorBonus;
      u.depositBonusEggAwarded = true;
      u.walletUpdatedAt = now;
      const txId = `tx-depbonus-${uKey}`;
      if (!existingTxIds.has(txId)) {
        newTxs.push({
          id: txId,
          type: 'referral',
          title: `Free Deposit Bonus (+${depositorBonus} ${depositorBonus === 1 ? 'Egg' : 'Eggs'})`,
          detail: `@${u.username} received ${depositorBonus} free bonus ${depositorBonus === 1 ? 'egg' : 'eggs'} on first deposit`,
          amountLabel: `+${depositorBonus} ${depositorBonus === 1 ? 'Egg' : 'Eggs'}`,
          positive: true,
          timestamp: ts,
          method: 'Auto Bonus',
        });
      }
      const nId = `notif-depbonus-${uKey}`;
      if (!existingNotifIds.has(nId)) {
        newNotifs.push({
          id: nId,
          title: `Free Bonus Egg Awarded!`,
          body: `@${u.username} received +${depositorBonus} free ${depositorBonus === 1 ? 'egg' : 'eggs'} for completing their first deposit.`,
          time: 'Just now',
          read: false,
          targetScreen: 'sell-eggs',
        });
      }
    }

    // 2. Referrer free bonus egg(s) on referred friend's first approved deposit
    if (!u.referralBonusAwardedToReferrer && referrerBonus > 0) {
      const refKey = cleanRefKey(u.referredBy);
      if (refKey && !FALLBACK_REFERRERS.has(refKey) && refKey !== uKey) {
        if (refKey === ownerKey) {
          changed = true;
          const ownerRefs = nextUsers.filter((x) => cleanRefKey(x.referredBy) === ownerKey);
          nextReferrals = {
            ...nextReferrals,
            totalReferrals: Math.max(nextReferrals.totalReferrals ?? 0, ownerRefs.length),
            activeReferrals: Math.max(
              nextReferrals.activeReferrals ?? 0,
              ownerRefs.filter((x) => (x.totalDeposits ?? 0) > 0 || x.hens > 0).length
            ),
            referralRewardsEggs: (nextReferrals.referralRewardsEggs ?? 0) + referrerBonus,
            claimedEggsCount: (nextReferrals.claimedEggsCount ?? 0) + referrerBonus,
            availableBonusEggs: (nextReferrals.availableBonusEggs ?? 0) + referrerBonus,
            lastClaimAt: ts,
          };
          u.referralBonusAwardedToReferrer = true;
          u.walletUpdatedAt = now;
          const txId = `tx-refbonus-${uKey}`;
          if (!existingTxIds.has(txId)) {
            newTxs.push({
              id: txId,
              type: 'referral',
              title: `Referral Bonus (+${referrerBonus} Free ${referrerBonus === 1 ? 'Egg' : 'Eggs'})`,
              detail: `@${u.username} deposited · Auto reward credited to @${OWNER_ADMIN_ACCOUNT.username}`,
              amountLabel: `+${referrerBonus} ${referrerBonus === 1 ? 'Egg' : 'Eggs'}`,
              positive: true,
              timestamp: ts,
              method: 'Auto Referral Bonus',
            });
          }
          const nId = `notif-refbonus-${uKey}`;
          if (!existingNotifIds.has(nId)) {
            newNotifs.push({
              id: nId,
              title: 'Referral Free Egg Earned!',
              body: `Your referral @${u.username} deposited! +${referrerBonus} free ${referrerBonus === 1 ? 'egg has' : 'eggs have'} been added to your account.`,
              time: 'Just now',
              read: false,
              targetScreen: 'sell-eggs',
            });
          }
        } else {
          const refIdx = nextUsers.findIndex((x) => x.username.trim().toLowerCase() === refKey);
          if (refIdx >= 0) {
            changed = true;
            nextUsers[refIdx] = {
              ...nextUsers[refIdx],
              bonusEggs: (nextUsers[refIdx].bonusEggs ?? 0) + referrerBonus,
              freeEggsClaimed: (nextUsers[refIdx].freeEggsClaimed ?? 0) + referrerBonus,
              walletUpdatedAt: now,
            };
            u.referralBonusAwardedToReferrer = true;
            u.walletUpdatedAt = now;
            const txId = `tx-refbonus-${uKey}`;
            if (!existingTxIds.has(txId)) {
              newTxs.push({
                id: txId,
                type: 'referral',
                title: `Referral Bonus (+${referrerBonus} Free ${referrerBonus === 1 ? 'Egg' : 'Eggs'})`,
                detail: `@${u.username} deposited · Auto reward credited to @${nextUsers[refIdx].username}`,
                amountLabel: `+${referrerBonus} ${referrerBonus === 1 ? 'Egg' : 'Eggs'}`,
                positive: true,
                timestamp: ts,
                method: 'Auto Referral Bonus',
              });
            }
          }
        }
      }
    }
  }

  // Heal Owner's referral bonus counters if a non-owner snapshot previously reset them to 0
  const ownerRefRewardedCount = nextUsers.filter(
    (u) =>
      !isOwnerUsername(u.username) &&
      u.referralBonusAwardedToReferrer &&
      cleanRefKey(u.referredBy) === ownerKey
  ).length;
  const expectedOwnerRefEggs = ownerRefRewardedCount * referrerBonus;
  if (
    ownerRefRewardedCount > 0 &&
    (nextReferrals.referralRewardsEggs ?? 0) < expectedOwnerRefEggs
  ) {
    const missingEggs = expectedOwnerRefEggs - (nextReferrals.referralRewardsEggs ?? 0);
    const ownerRefs = nextUsers.filter((x) => cleanRefKey(x.referredBy) === ownerKey);
    changed = true;
    nextReferrals = {
      ...nextReferrals,
      totalReferrals: Math.max(nextReferrals.totalReferrals ?? 0, ownerRefs.length),
      activeReferrals: Math.max(
        nextReferrals.activeReferrals ?? 0,
        ownerRefs.filter((x) => (x.totalDeposits ?? 0) > 0 || x.hens > 0).length
      ),
      referralRewardsEggs: expectedOwnerRefEggs,
      claimedEggsCount: Math.max(nextReferrals.claimedEggsCount ?? 0, expectedOwnerRefEggs),
      availableBonusEggs: (nextReferrals.availableBonusEggs ?? 0) + missingEggs,
      lastClaimAt: nextReferrals.lastClaimAt || ts,
    };
  }
  // Never let Owner's availableBonusEggs exceed lifetime referralRewardsEggs (fixes stale duplicate bonus egg)
  if ((nextReferrals.availableBonusEggs ?? 0) > (nextReferrals.referralRewardsEggs ?? 0)) {
    changed = true;
    nextReferrals = {
      ...nextReferrals,
      availableBonusEggs: Math.max(0, nextReferrals.referralRewardsEggs ?? 0),
    };
  }

  if (!changed) return { state: st, changed: false };
  return {
    changed: true,
    state: {
      ...st,
      adminUsers: nextUsers,
      referrals: nextReferrals,
      transactions: [...newTxs, ...(st.transactions ?? [])],
      notifications: [...newNotifs, ...(st.notifications ?? [])],
    },
  };
}

function isPlanOwnedBy(plan: HenPlan, activeUsername?: string | null): boolean {
  if (!activeUsername || isOwnerUsername(activeUsername)) {
    return !plan.ownerUsername || isOwnerUsername(plan.ownerUsername);
  }
  return (plan.ownerUsername ?? '').trim().toLowerCase() === activeUsername.trim().toLowerCase();
}

function getEffectivePlanEggsSold(plan: HenPlan): number {
  const inferred = Math.max(0, (plan.collectedEggs ?? 0) - (plan.availableToSell ?? 0));
  return Math.max(plan.eggsSold ?? 0, inferred);
}

function getEffectivePlanDropKey(plan: HenPlan): string {
  if (plan.lastMorningDropKey) return plan.lastMorningDropKey;
  if (typeof plan.lastAccrualAt === 'number' && plan.lastAccrualAt > 0) {
    return getPktDateKey(getLastMorningDropMs(plan.lastAccrualAt));
  }
  return '';
}

function mergeHenPlans(primary: HenPlan[], secondary: HenPlan[]): HenPlan[] {
  const byId = new Map<string, HenPlan>();
  const order: string[] = [];

  const upsert = (plan: HenPlan, isPrimary: boolean) => {
    if (!plan?.id) return;
    const prev = byId.get(plan.id);
    if (!prev) {
      byId.set(plan.id, plan);
      order.push(plan.id);
      return;
    }
    const base = isPrimary ? prev : plan;
    const top = isPrimary ? plan : prev;
    const ownerUsername = top.ownerUsername || base.ownerUsername;

    // Strict monotonic invariant: sold eggs can NEVER resurrect across refresh, re-login, or stale tabs
    const mergedCollected = Math.max(base.collectedEggs ?? 0, top.collectedEggs ?? 0);
    const mergedSold = Math.max(getEffectivePlanEggsSold(base), getEffectivePlanEggsSold(top));
    const mergedAvailable = Math.max(0, mergedCollected - mergedSold);
    const mergedRemaining = Math.min(
      base.remainingDays ?? base.totalDays ?? 300,
      top.remainingDays ?? top.totalDays ?? 300
    );
    const mergedLastAccrualAt = Math.max(base.lastAccrualAt ?? 0, top.lastAccrualAt ?? 0);
    const baseDropKey = getEffectivePlanDropKey(base);
    const topDropKey = getEffectivePlanDropKey(top);
    const mergedDropKey =
      baseDropKey && topDropKey
        ? baseDropKey >= topDropKey
          ? baseDropKey
          : topDropKey
        : baseDropKey || topDropKey || undefined;
    const mergedPurchasedAt =
      base.purchasedAt && top.purchasedAt
        ? Math.min(base.purchasedAt, top.purchasedAt)
        : base.purchasedAt ?? top.purchasedAt;

    byId.set(plan.id, {
      ...base,
      ...top,
      ownerUsername,
      dailyEggRate: 1,
      collectedEggs: mergedCollected,
      eggsSold: mergedSold,
      availableToSell: mergedAvailable,
      remainingDays: mergedRemaining,
      status: mergedRemaining === 0 ? 'Completed' : 'Active',
      lastAccrualAt: mergedLastAccrualAt || undefined,
      lastMorningDropKey: mergedDropKey,
      purchasedAt: mergedPurchasedAt,
    });
  };

  for (const p of primary) upsert(p, true);
  for (const p of secondary) upsert(p, false);
  return order.map((id) => byId.get(id)!).filter(Boolean);
}

function mergeTransactions(
  primary: FarmTransaction[],
  secondary: FarmTransaction[]
): FarmTransaction[] {
  const seen = new Set<string>();
  const out: FarmTransaction[] = [];
  for (const tx of primary) {
    if (!tx?.id || seen.has(tx.id)) continue;
    seen.add(tx.id);
    out.push(tx);
  }
  for (const tx of secondary) {
    if (!tx?.id || seen.has(tx.id)) continue;
    seen.add(tx.id);
    out.push(tx);
  }
  return out;
}

function reconcileLostHenPurchases(st: FarmState): {
  state: FarmState;
  changed: boolean;
} {
  if (!Array.isArray(st.adminUsers) || st.adminUsers.length === 0) {
    return { state: st, changed: false };
  }
  let changed = false;
  const now = Date.now();
  const today = formatTodayLabel();
  const ts = formatNowTimestamp();
  const existingPlans = Array.isArray(st.plans) ? st.plans : [];
  const nextPlans = [...existingPlans];
  const nextUsers = st.adminUsers.map((u) => ({ ...u }));
  const newTxs: FarmTransaction[] = [];
  const newNotifs: FarmNotification[] = [];
  const existingPlanIds = new Set(existingPlans.map((p) => p.id));
  const existingTxIds = new Set((st.transactions ?? []).map((t) => t.id));
  const existingNotifIds = new Set((st.notifications ?? []).map((n) => n.id));
  const farmiPrice = st.henUnitPrice > 0 ? st.henUnitPrice : 700;
  const desiPrice = st.desiHenUnitPrice > 0 ? st.desiHenUnitPrice : farmiPrice;
  const eggRate = st.eggRate > 0 ? st.eggRate : 40;
  const withdrawals = Array.isArray(st.withdrawalRequests) ? st.withdrawalRequests : [];

  for (let i = 0; i < nextUsers.length; i++) {
    const u = nextUsers[i];
    const uKey = u.username.trim().toLowerCase();
    if (!uKey || isOwnerUsername(uKey)) continue;

    const ownedPlans = nextPlans.filter(
      (p) => (p.ownerUsername ?? '').trim().toLowerCase() === uKey
    );
    const activeOwnedQty = ownedPlans
      .filter((p) => p.status === 'Active')
      .reduce((sum, p) => sum + p.quantity, 0);

    if (activeOwnedQty > (u.hens ?? 0)) {
      u.hens = activeOwnedQty;
      changed = true;
    }

    const recoveryPlanId = `plan-recovered-${uKey}`;
    if (
      (u.hens ?? 0) > 0 ||
      ownedPlans.length > 0 ||
      existingPlanIds.has(recoveryPlanId) ||
      (u.totalDeposits ?? 0) <= 0
    ) {
      continue;
    }

    const userPhone11 = normalizePkPhone11(u.phone);
    const hasWithdrawal = withdrawals.some((w) => {
      if (w.status === 'Rejected') return false;
      const wPhone = normalizePkPhone11(w.accountNumber);
      const wTitle = (w.accountTitle ?? '').trim().toLowerCase();
      return (
        (userPhone11 && wPhone === userPhone11) ||
        (wTitle && wTitle === (u.displayName ?? '').trim().toLowerCase())
      );
    });
    if (hasWithdrawal) continue;

    const soldBonusEggs = Math.max(0, (u.freeEggsClaimed ?? 0) - (u.bonusEggs ?? 0));
    const soldBonusValue = soldBonusEggs * eggRate;
    const missingSpend =
      (u.totalDeposits ?? 0) + soldBonusValue - (u.walletBalance ?? 0) - (u.totalWithdrawn ?? 0);

    if (missingSpend < Math.min(farmiPrice, desiPrice)) continue;

    const isDesi = missingSpend % desiPrice === 0 && missingSpend % farmiPrice !== 0;
    const unitPrice = isDesi ? desiPrice : farmiPrice;
    const qty = Math.floor(missingSpend / unitPrice);
    if (qty <= 0) continue;

    const breed: HenBreed = isDesi ? 'desi' : 'farmi';
    const breedLabel = isDesi ? 'DESI HEN' : 'FARMI HEN';
    const planName = `${breedLabel} #1`;
    const recoveredPlan: HenPlan = {
      id: recoveryPlanId,
      name: planName,
      breed,
      ownerUsername: u.username,
      purchasedDate: today,
      quantity: qty,
      dailyEggRate: 1,
      collectedEggs: qty,
      availableToSell: qty,
      eggsSold: 0,
      totalDays: 300,
      remainingDays: 300,
      unitPrice,
      status: 'Active',
      lastAccrualAt: now,
      lastMorningDropKey: getPktDateKey(getLastMorningDropMs(now)),
      purchasedAt: now,
    };

    nextPlans.unshift(recoveredPlan);
    existingPlanIds.add(recoveryPlanId);
    u.hens = qty;
    changed = true;

    const txId = `tx-recovered-${uKey}`;
    if (!existingTxIds.has(txId)) {
      newTxs.push({
        id: txId,
        type: 'purchase',
        title: `Bought ${qty} ${qty === 1 ? breedLabel : `${breedLabel}S`}`,
        detail: `${planName} · Restored to @${u.username} My Farm + ${qty} starter ${qty === 1 ? 'egg' : 'eggs'}`,
        amountLabel: `-${formatRupees(qty * unitPrice)}`,
        positive: false,
        timestamp: ts,
        method: 'EggBazaar Wallet',
      });
    }

    const notifId = `notif-recovered-${uKey}`;
    if (!existingNotifIds.has(notifId)) {
      newNotifs.push({
        id: notifId,
        title: `${breedLabel} Restored to My Farm!`,
        body: `@${u.username}'s purchased ${qty} ${qty === 1 ? breedLabel : `${breedLabel}S`} (+${qty} starter ${qty === 1 ? 'egg' : 'eggs'}) ${qty === 1 ? 'is' : 'are'} now active in My Farm.`,
        time: 'Just now',
        read: false,
        targetScreen: 'my-farm',
      });
    }
  }

  if (!changed) return { state: st, changed: false };
  return {
    changed: true,
    state: {
      ...st,
      plans: nextPlans,
      adminUsers: nextUsers,
      transactions: [...newTxs, ...(st.transactions ?? [])],
      notifications: [...newNotifs, ...(st.notifications ?? [])],
    },
  };
}

function mergeDepositLists(
  primary: DepositRequest[],
  secondary: DepositRequest[],
  decisions: Map<
    string,
    {
      status: 'Approved' | 'Rejected';
      reviewedAt: string;
      rejectReason?: string;
      username?: string;
    }
  >
): DepositRequest[] {
  const byId = new Map<string, DepositRequest>();
  const order: string[] = [];

  const upsert = (item: DepositRequest) => {
    if (!item?.id) return;
    const prev = byId.get(item.id);
    if (!prev) {
      byId.set(item.id, item);
      order.push(item.id);
      return;
    }
    const prevDecided = prev.status !== 'Pending';
    const nextDecided = item.status !== 'Pending';
    if (prevDecided && !nextDecided) {
      byId.set(item.id, {
        ...item,
        status: prev.status,
        reviewedAt: prev.reviewedAt ?? item.reviewedAt,
        rejectReason: prev.rejectReason ?? item.rejectReason,
        username: prev.username ?? item.username,
      });
    } else if (!prevDecided && nextDecided) {
      byId.set(item.id, {
        ...prev,
        ...item,
        username: item.username ?? prev.username,
      });
    } else {
      byId.set(item.id, {
        ...prev,
        ...item,
        username: prev.username ?? item.username,
      });
    }
  };

  primary.forEach(upsert);
  secondary.forEach(upsert);

  return order.map((id) => {
    const item = byId.get(id)!;
    const dec = decisions.get(id);
    if (dec && item.status === 'Pending') {
      return {
        ...item,
        status: dec.status,
        reviewedAt: dec.reviewedAt,
        rejectReason: dec.rejectReason ?? item.rejectReason,
        username: dec.username ?? item.username,
      };
    }
    return item;
  });
}

function mergeAdminDepositLists(
  primary: AdminDepositItem[],
  secondary: AdminDepositItem[],
  decisions: Map<
    string,
    {
      status: 'Approved' | 'Rejected';
      reviewedAt: string;
      rejectReason?: string;
      username?: string;
    }
  >
): AdminDepositItem[] {
  const byId = new Map<string, AdminDepositItem>();
  const order: string[] = [];

  const upsert = (item: AdminDepositItem) => {
    if (!item?.id) return;
    const prev = byId.get(item.id);
    if (!prev) {
      byId.set(item.id, item);
      order.push(item.id);
      return;
    }
    const prevDecided = prev.status !== 'Pending';
    const nextDecided = item.status !== 'Pending';
    if (prevDecided && !nextDecided) {
      byId.set(item.id, {
        ...item,
        status: prev.status,
        reviewedAt: prev.reviewedAt ?? item.reviewedAt,
        rejectReason: prev.rejectReason ?? item.rejectReason,
      });
    } else {
      byId.set(item.id, { ...prev, ...item });
    }
  };

  primary.forEach(upsert);
  secondary.forEach(upsert);

  return order.map((id) => {
    const item = byId.get(id)!;
    const dec = decisions.get(id);
    if (dec && item.status === 'Pending') {
      return {
        ...item,
        status: dec.status,
        reviewedAt: dec.reviewedAt,
        rejectReason: dec.rejectReason ?? item.rejectReason,
      };
    }
    return item;
  });
}

function resolveWithdrawalOwner(
  w: { username?: string; accountNumber?: string; accountTitle?: string },
  users: AdminDirectoryUser[],
  fallbackProfile: { username: string; displayName: string; phone?: string }
): { username: string; isOwner: boolean; user?: AdminDirectoryUser } {
  const ownerKey = OWNER_ADMIN_ACCOUNT.username.toLowerCase();
  const explicit = (w.username ?? '').trim().toLowerCase();
  if (explicit) {
    const hit = users.find((u) => u.username.trim().toLowerCase() === explicit);
    if (hit) return { username: hit.username, isOwner: false, user: hit };
    if (explicit === ownerKey) {
      return { username: OWNER_ADMIN_ACCOUNT.username, isOwner: true };
    }
    return { username: w.username!, isOwner: false };
  }
  const phone11 = normalizePkPhone11(w.accountNumber);
  if (phone11) {
    const hit = users.find((u) => normalizePkPhone11(u.phone) === phone11);
    if (hit) return { username: hit.username, isOwner: false, user: hit };
    if (normalizePkPhone11(fallbackProfile.phone) === phone11) {
      return { username: OWNER_ADMIN_ACCOUNT.username, isOwner: isOwnerUsername(fallbackProfile.username) };
    }
  }
  const titleLow = (w.accountTitle ?? '').trim().toLowerCase();
  if (titleLow) {
    const hit = users.find((u) => (u.displayName ?? '').trim().toLowerCase() === titleLow);
    if (hit) return { username: hit.username, isOwner: false, user: hit };
  }
  return {
    username: fallbackProfile.username || OWNER_ADMIN_ACCOUNT.username,
    isOwner: isOwnerUsername(fallbackProfile.username || OWNER_ADMIN_ACCOUNT.username),
  };
}

function mergeWithdrawalLists(
  primary: WithdrawalRequest[],
  secondary: WithdrawalRequest[],
  decisions: Map<
    string,
    {
      status: 'Approved' | 'Rejected';
      reviewedAt: string;
      payoutRef?: string;
      rejectReason?: string;
      username?: string;
    }
  >
): WithdrawalRequest[] {
  const byId = new Map<string, WithdrawalRequest>();
  const order: string[] = [];

  const upsert = (item: WithdrawalRequest) => {
    if (!item?.id) return;
    const prev = byId.get(item.id);
    if (!prev) {
      byId.set(item.id, item);
      order.push(item.id);
      return;
    }
    const prevDecided = prev.status !== 'Pending';
    const nextDecided = item.status !== 'Pending';
    const username = prev.username || item.username;
    if (prevDecided && !nextDecided) {
      byId.set(item.id, {
        ...item,
        username,
        status: prev.status,
        payoutRef: prev.payoutRef ?? item.payoutRef,
        reviewedAt: prev.reviewedAt ?? item.reviewedAt,
        rejectReason: prev.rejectReason ?? item.rejectReason,
      });
    } else {
      byId.set(item.id, { ...prev, ...item, username });
    }
  };

  primary.forEach(upsert);
  secondary.forEach(upsert);

  return order.map((id) => {
    const item = byId.get(id)!;
    const dec = decisions.get(id);
    if (dec && item.status === 'Pending') {
      return {
        ...item,
        status: dec.status,
        reviewedAt: dec.reviewedAt,
        payoutRef: dec.payoutRef ?? item.payoutRef,
        rejectReason: dec.rejectReason ?? item.rejectReason,
        username: dec.username ?? item.username,
      };
    }
    return item;
  });
}

function mergeAdminWithdrawalLists(
  primary: AdminWithdrawalItem[],
  secondary: AdminWithdrawalItem[],
  decisions: Map<
    string,
    {
      status: 'Approved' | 'Rejected';
      reviewedAt: string;
      payoutRef?: string;
      rejectReason?: string;
      username?: string;
    }
  >
): AdminWithdrawalItem[] {
  const byId = new Map<string, AdminWithdrawalItem>();
  const order: string[] = [];

  const upsert = (item: AdminWithdrawalItem) => {
    if (!item?.id) return;
    const prev = byId.get(item.id);
    if (!prev) {
      byId.set(item.id, item);
      order.push(item.id);
      return;
    }
    const prevDecided = prev.status !== 'Pending';
    const nextDecided = item.status !== 'Pending';
    if (prevDecided && !nextDecided) {
      byId.set(item.id, {
        ...item,
        status: prev.status,
        payoutRef: prev.payoutRef ?? item.payoutRef,
        reviewedAt: prev.reviewedAt ?? item.reviewedAt,
        rejectReason: prev.rejectReason ?? item.rejectReason,
      });
    } else {
      byId.set(item.id, { ...prev, ...item });
    }
  };

  primary.forEach(upsert);
  secondary.forEach(upsert);

  return order.map((id) => {
    const item = byId.get(id)!;
    const dec = decisions.get(id);
    if (dec && item.status === 'Pending') {
      return {
        ...item,
        status: dec.status,
        reviewedAt: dec.reviewedAt,
        payoutRef: dec.payoutRef ?? item.payoutRef,
        rejectReason: dec.rejectReason ?? item.rejectReason,
      };
    }
    return item;
  });
}

function isFakePhonePattern(digits: string): boolean {
  if (/^(\d)\1+$/.test(digits)) return true; // 00000000000, 11111111111
  if (digits === '12345678901' || digits === '01234567890' || digits === '98765432109') return true;
  if (digits.startsWith('0300000') || digits.startsWith('0311111') || digits.startsWith('0322222')) return true;
  return false;
}

function isFakeEmail(email: string): boolean {
  const local = email.split('@')[0]?.toLowerCase() ?? '';
  if (FAKE_EMAIL_PREFIXES.has(local)) return true;
  if (/^(.)\1{2,}$/.test(local)) return true;
  return false;
}

function loadAccounts(): LocalAccount[] {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    const parsed = raw ? (JSON.parse(raw) as LocalAccount[]) : [];
    return ensureOwnerAccount(Array.isArray(parsed) ? parsed : []);
  } catch {
    return [OWNER_ADMIN_ACCOUNT];
  }
}

const CLEAN_LAUNCH_VERSION = 1;
const LEGACY_DUMMY_USER_IDS = new Set(['usr-saba', 'usr-hassan', 'usr-nida', 'usr-bilal', 'usr-fatima']);
const LEGACY_DUMMY_USERNAMES = new Set([
  'amira_farm', 'saba_coop', 'hassan_eggs', 'hassan_farm', 'nida_farm', 'bilal_coop', 'bilal_eggs', 'fatima_hen', 'zain_coop',
]);
const LEGACY_DUMMY_DEPOSIT_IDS = new Set(['dep-seed-1', 'adep-101', 'adep-102', 'adep-103']);
const LEGACY_DUMMY_WITHDRAWAL_IDS = new Set(['wd-seed-1', 'awd-201', 'awd-202']);
const LEGACY_DUMMY_AUDIT_IDS = new Set(['aud-1001', 'aud-1002']);
const LEGACY_DUMMY_LEDGER_IDS = new Set(['ldg-201', 'ldg-202', 'ldg-203', 'ldg-204']);
const LEGACY_DUMMY_TICKET_IDS = new Set(['tkt-901', 'tkt-902']);
const LEGACY_DUMMY_TX_IDS = new Set(['tx-100', 'tx-101', 'tx-102', 'tx-103', 'tx-104', 'tx-105']);
const LEGACY_DUMMY_NOTIF_IDS = new Set(['notif-1', 'notif-2', 'notif-3']);

function sanitizeFarmState(parsed: Partial<FarmState>): FarmState {
  if (!parsed || !Array.isArray(parsed.plans) || typeof parsed.walletBalance !== 'number') {
    return INITIAL_FARM_STATE;
  }
  const needsCleanLaunchWipe = parsed.cleanLaunchVersion !== CLEAN_LAUNCH_VERSION;
    const needsPricingMigration = parsed.pricingVersion !== PRICING_VERSION;
    const normalizedPlans: HenPlan[] = parsed.plans.map((p, idx) => {
      const inferredBreed: HenBreed =
        p.breed === 'desi' || p.name.toUpperCase().includes('DESI')
          ? 'desi'
          : needsPricingMigration && idx === 1 && parsed.plans!.length === 2 && p.id === 'plan-2'
            ? 'desi'
            : 'farmi';
      if (needsPricingMigration && p.id === 'plan-2' && inferredBreed === 'desi') {
        return {
          ...p,
          name: 'DESI HEN #1',
          breed: 'desi',
          unitPrice: DESI_HEN_UNIT_PRICE,
        };
      }
      return {
        ...p,
        breed: inferredBreed,
        unitPrice:
          needsPricingMigration && inferredBreed === 'farmi'
            ? HEN_UNIT_PRICE
            : needsPricingMigration && inferredBreed === 'desi'
              ? DESI_HEN_UNIT_PRICE
              : p.unitPrice,
      };
    });

    const isLegacyDemoProfile = LEGACY_DEMO_USERNAMES.has(
      (parsed.profile?.username ?? '').toLowerCase()
    );
    const cleanedPlans = isLegacyDemoProfile
      ? []
      : normalizedPlans.filter((p) => p.id !== 'plan-1' && p.id !== 'plan-2');
    const cleanedTransactions = isLegacyDemoProfile
      ? []
      : (Array.isArray(parsed.transactions) ? parsed.transactions : []).filter(
          (t) => t && !LEGACY_DUMMY_TX_IDS.has(t.id)
        );
    const cleanedNotifications = isLegacyDemoProfile
      ? []
      : (Array.isArray(parsed.notifications) ? parsed.notifications : []).filter(
          (n) => n && !LEGACY_DUMMY_NOTIF_IDS.has(n.id)
        );
    const cleanedPayoutAccounts = isLegacyDemoProfile
      ? []
      : (Array.isArray(parsed.payoutAccounts) ? parsed.payoutAccounts : []).filter(
          (a) => a.id !== 'acct-demo-1'
        );

    const hasLegacyDummyDepositAccounts =
      !Array.isArray(parsed.depositAccounts) ||
      parsed.depositAccounts.length === 0 ||
      parsed.depositAccounts.some(
        (a) =>
          !a ||
          a.accountNumber === '0345-5550199' ||
          a.accountNumber === '0301-5550188' ||
          a.accountNumber === '0215-0105550199' ||
          a.tillValue === '98245102' ||
          a.tillValue === '77412065' ||
          a.tillValue === 'PK36MEZN0002150105550199' ||
          (a.accountTitle ?? '').trim().toLowerCase() === 'eggbazaar official' ||
          (a.accountTitle ?? '').trim().toLowerCase() === 'eggbazaar enterprises'
      );
    const cleanedDepositAccounts = (
      hasLegacyDummyDepositAccounts
        ? INITIAL_FARM_STATE.depositAccounts
        : parsed.depositAccounts ?? INITIAL_FARM_STATE.depositAccounts
    ).map((a) => {
      let next = a;
      if (next.id === 'zindigi' && next.tillValue === 'PK31JSBL***********0425') {
        next = { ...next, tillLabel: 'IBAN', tillValue: 'PK31JSBL9999903177730425' };
      }
      if (next.id === 'aik' && next.tillValue === 'PK***********0425') {
        next = { ...next, tillLabel: 'IBAN', tillValue: 'PK10BKIP9999903177730425' };
      }
      if (
        (next.id === 'jazzcash' || next.id === 'zindigi' || next.id === 'aik') &&
        (next.minAmount === 100 ||
          next.maxAmount === 50000 ||
          next.maxAmount === 100000 ||
          next.maxAmount === 250000)
      ) {
        next = { ...next, minAmount: 700, maxAmount: 0 };
      }
      return next;
    });
    const rawSettings = parsed.adminSettings ?? INITIAL_FARM_STATE.adminSettings;
    const cleanedAdminSettings = {
      ...INITIAL_FARM_STATE.adminSettings,
      ...rawSettings,
      minDeposit:
        !rawSettings.minDeposit || rawSettings.minDeposit === 100
          ? 700
          : rawSettings.minDeposit,
      maxDeposit:
        rawSettings.maxDeposit === 100000 || rawSettings.maxDeposit === 500000
          ? 0
          : (rawSettings.maxDeposit ?? 0),
      maintenance: {
        ...INITIAL_FARM_STATE.adminSettings.maintenance!,
        ...(rawSettings.maintenance ?? {}),
      },
    };

    if (needsCleanLaunchWipe) {
      return {
        ...INITIAL_FARM_STATE,
        cleanLaunchVersion: CLEAN_LAUNCH_VERSION,
        henUnitPrice: needsPricingMigration
          ? HEN_UNIT_PRICE
          : typeof parsed.henUnitPrice === 'number'
            ? parsed.henUnitPrice
            : HEN_UNIT_PRICE,
        eggRate: needsPricingMigration
          ? EGG_MARKET_RATE
          : typeof parsed.eggRate === 'number'
            ? parsed.eggRate
            : EGG_MARKET_RATE,
        desiHenUnitPrice: needsPricingMigration
          ? DESI_HEN_UNIT_PRICE
          : typeof parsed.desiHenUnitPrice === 'number'
            ? parsed.desiHenUnitPrice
            : DESI_HEN_UNIT_PRICE,
        desiEggRate: needsPricingMigration
          ? DESI_EGG_MARKET_RATE
          : typeof parsed.desiEggRate === 'number'
            ? parsed.desiEggRate
            : DESI_EGG_MARKET_RATE,
        pricingVersion: PRICING_VERSION,
        depositAccounts: cleanedDepositAccounts,
        adminSettings: cleanedAdminSettings,
        adminAccounts: INITIAL_FARM_STATE.adminAccounts,
        henCatalog:
          Array.isArray(parsed.henCatalog) && parsed.henCatalog.length > 0
            ? parsed.henCatalog.map((c) => ({ ...c, soldCount: 0, revenue: 0 }))
            : INITIAL_FARM_STATE.henCatalog,
        referralLevels:
          Array.isArray(parsed.referralLevels) && parsed.referralLevels.length > 0
            ? parsed.referralLevels
            : INITIAL_FARM_STATE.referralLevels,
        preferences: {
          ...INITIAL_FARM_STATE.preferences,
          ...(parsed.preferences ?? {}),
        },
      };
    }

    return {
      ...INITIAL_FARM_STATE,
      ...parsed,
      cleanLaunchVersion: CLEAN_LAUNCH_VERSION,
      walletBalance: isLegacyDemoProfile ? 0 : parsed.walletBalance,
      totalWithdrawn: isLegacyDemoProfile ? 0 : (parsed.totalWithdrawn ?? 0),
      pendingHens: isLegacyDemoProfile ? 0 : (parsed.pendingHens ?? 0),
      pendingEggs: isLegacyDemoProfile ? 0 : (parsed.pendingEggs ?? 0),
      eggsSold: isLegacyDemoProfile ? 0 : (parsed.eggsSold ?? 0),
      plans: cleanedPlans,
      transactions: cleanedTransactions,
      notifications: cleanedNotifications,
      henUnitPrice: needsPricingMigration
        ? HEN_UNIT_PRICE
        : typeof parsed.henUnitPrice === 'number'
          ? parsed.henUnitPrice
          : HEN_UNIT_PRICE,
      eggRate: needsPricingMigration
        ? EGG_MARKET_RATE
        : typeof parsed.eggRate === 'number'
          ? parsed.eggRate
          : EGG_MARKET_RATE,
      desiHenUnitPrice: needsPricingMigration
        ? DESI_HEN_UNIT_PRICE
        : typeof parsed.desiHenUnitPrice === 'number'
          ? parsed.desiHenUnitPrice
          : DESI_HEN_UNIT_PRICE,
      desiEggRate: needsPricingMigration
        ? DESI_EGG_MARKET_RATE
        : typeof parsed.desiEggRate === 'number'
          ? parsed.desiEggRate
          : DESI_EGG_MARKET_RATE,
      pricingVersion: PRICING_VERSION,
      payoutAccounts: cleanedPayoutAccounts,
      profile: isLegacyDemoProfile
        ? INITIAL_FARM_STATE.profile
        : {
            ...INITIAL_FARM_STATE.profile,
            ...(parsed.profile ?? {}),
          },
      referrals: isLegacyDemoProfile
        ? INITIAL_FARM_STATE.referrals
        : {
            ...INITIAL_FARM_STATE.referrals,
            ...(parsed.referrals ?? {}),
            inviteUrl:
              parsed.referrals?.inviteUrl && !parsed.referrals.inviteUrl.includes('eggbazaar.app')
                ? parsed.referrals.inviteUrl
                : buildReferralInviteUrl(parsed.profile?.username),
          },
      depositAccounts: cleanedDepositAccounts,
      adminUsers: (Array.isArray(parsed.adminUsers) ? parsed.adminUsers : []).filter(
        (u) =>
          u &&
          !LEGACY_DUMMY_USER_IDS.has(u.id) &&
          !LEGACY_DUMMY_USERNAMES.has((u.username ?? '').toLowerCase())
      ),
      adminDeposits: (Array.isArray(parsed.adminDeposits) ? parsed.adminDeposits : []).filter(
        (d) => d && !LEGACY_DUMMY_DEPOSIT_IDS.has(d.id) && !LEGACY_DUMMY_USERNAMES.has((d.username ?? '').toLowerCase())
      ),
      adminWithdrawals: (Array.isArray(parsed.adminWithdrawals) ? parsed.adminWithdrawals : []).filter(
        (w) => w && !LEGACY_DUMMY_WITHDRAWAL_IDS.has(w.id) && !LEGACY_DUMMY_USERNAMES.has((w.username ?? '').toLowerCase())
      ),
      depositRequests: (Array.isArray(parsed.depositRequests) ? parsed.depositRequests : []).filter(
        (d) => d && !LEGACY_DUMMY_DEPOSIT_IDS.has(d.id)
      ),
      withdrawalRequests: (Array.isArray(parsed.withdrawalRequests) ? parsed.withdrawalRequests : []).filter(
        (w) => w && !LEGACY_DUMMY_WITHDRAWAL_IDS.has(w.id)
      ),
      adminSettings: cleanedAdminSettings,
      adminAccounts: INITIAL_FARM_STATE.adminAccounts,
      auditLogs: (Array.isArray(parsed.auditLogs) ? parsed.auditLogs : []).filter(
        (l) => l && !LEGACY_DUMMY_AUDIT_IDS.has(l.id)
      ),
      ledgerEntries: (Array.isArray(parsed.ledgerEntries) ? parsed.ledgerEntries : []).filter(
        (l) => l && !LEGACY_DUMMY_LEDGER_IDS.has(l.id) && !LEGACY_DUMMY_USERNAMES.has((l.username ?? '').toLowerCase())
      ),
      henCatalog:
        Array.isArray(parsed.henCatalog) && parsed.henCatalog.length > 0
          ? parsed.henCatalog.map((c) =>
              (c.id === 'cat-farmi' && c.soldCount === 15) ||
              (c.id === 'cat-desi' && c.soldCount === 5)
                ? { ...c, soldCount: 0, revenue: 0 }
                : c
            )
          : INITIAL_FARM_STATE.henCatalog,
      referralLevels:
        Array.isArray(parsed.referralLevels) && parsed.referralLevels.length > 0
          ? parsed.referralLevels
          : INITIAL_FARM_STATE.referralLevels,
      announcements: (Array.isArray(parsed.announcements) ? parsed.announcements : []).filter(
        (a) => a && a.id !== 'ann-1'
      ),
      supportTickets: (Array.isArray(parsed.supportTickets) ? parsed.supportTickets : []).filter(
        (t) => t && !LEGACY_DUMMY_TICKET_IDS.has(t.id) && !LEGACY_DUMMY_USERNAMES.has((t.username ?? '').toLowerCase())
      ),
      adminLiveAlerts: (Array.isArray(parsed.adminLiveAlerts) ? parsed.adminLiveAlerts : []).filter(
        (a) => a && !LEGACY_DUMMY_USERNAMES.has((a.username ?? '').toLowerCase())
      ),
      currentUserBan: parsed.currentUserBan ?? INITIAL_FARM_STATE.currentUserBan,
      currentUserNotes: parsed.currentUserNotes ?? '',
      preferences: {
        ...INITIAL_FARM_STATE.preferences,
        ...(parsed.preferences ?? {}),
      },
    };
}

function loadInitialState(): FarmState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_FARM_STATE;
    const parsed = JSON.parse(raw) as Partial<FarmState>;
    return sanitizeFarmState(parsed);
  } catch {
    return INITIAL_FARM_STATE;
  }
}

function loadSessionUser(): string | null {
  try {
    const val = localStorage.getItem(SESSION_KEY);
    if (!val || LEGACY_DEMO_USERNAMES.has(val.toLowerCase())) return null;
    return val;
  } catch {
    return null;
  }
}

function loadOnboarded(): boolean {
  try {
    return localStorage.getItem(ONBOARDED_KEY) === 'true';
  } catch {
    return false;
  }
}

function loadPendingReferralCode(): string {
  const fromUrl = extractReferralCodeFromUrl();
  if (fromUrl) {
    try {
      localStorage.setItem(PENDING_REF_KEY, fromUrl);
    } catch {
      // Ignore storage failures
    }
    return fromUrl;
  }
  try {
    return normalizeReferralCode(localStorage.getItem(PENDING_REF_KEY));
  } catch {
    return '';
  }
}

const MS_PER_DAY = 86_400_000;
const PKT_OFFSET_MS = 5 * 60 * 60 * 1000; // Pakistan Standard Time (UTC+5)
const MORNING_HOUR_PKT = 6; // Every morning at 06:00 AM PKT

function getPktDateKey(ms: number): string {
  const pkt = new Date(ms + PKT_OFFSET_MS);
  const y = pkt.getUTCFullYear();
  const m = String(pkt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(pkt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getLastMorningDropMs(nowMs: number): number {
  const pkt = new Date(nowMs + PKT_OFFSET_MS);
  const dropUtc =
    Date.UTC(
      pkt.getUTCFullYear(),
      pkt.getUTCMonth(),
      pkt.getUTCDate(),
      MORNING_HOUR_PKT,
      0,
      0,
      0
    ) - PKT_OFFSET_MS;
  return dropUtc <= nowMs ? dropUtc : dropUtc - MS_PER_DAY;
}

function getNextMorningDropMs(nowMs: number): number {
  return getLastMorningDropMs(nowMs) + MS_PER_DAY;
}

function getSecondsUntilNextMorning(nowMs: number): number {
  return Math.max(1, Math.min(86400, Math.ceil((getNextMorningDropMs(nowMs) - nowMs) / 1000)));
}

function countMorningDropsBetween(
  anchorMs: number,
  nowMs: number
): { count: number; lastDropMs: number } {
  const firstDrop = getNextMorningDropMs(anchorMs);
  const lastDrop = getLastMorningDropMs(nowMs);
  if (lastDrop < firstDrop) {
    return { count: 0, lastDropMs: anchorMs };
  }
  const count = Math.floor((lastDrop - firstDrop) / MS_PER_DAY) + 1;
  return { count, lastDropMs: lastDrop };
}

function hasPendingMorningEggDrop(st: FarmState, nowMs: number): boolean {
  if (!Array.isArray(st.plans) || st.plans.length === 0) return false;
  const lastDropMs = getLastMorningDropMs(nowMs);
  const targetDropKey = getPktDateKey(lastDropMs);
  const existingTxIds = new Set((st.transactions ?? []).map((t) => t.id));
  for (const plan of st.plans) {
    if (plan.status !== 'Active' || plan.remainingDays <= 0 || plan.quantity <= 0) continue;
    if (typeof plan.lastAccrualAt !== 'number' || plan.lastAccrualAt <= 0) continue;
    if (typeof plan.purchasedAt === 'number' && plan.purchasedAt >= lastDropMs) continue;
    const effectiveDropKey = getEffectivePlanDropKey(plan);
    if (effectiveDropKey && effectiveDropKey >= targetDropKey) continue;
    const { count: elapsedMornings } = countMorningDropsBetween(plan.lastAccrualAt, nowMs);
    if (elapsedMornings < 1) continue;
    const ownerKey = (plan.ownerUsername || OWNER_ADMIN_ACCOUNT.username).trim().toLowerCase();
    const txId = `tx-morning-${ownerKey}-${targetDropKey}`;
    if (!plan.lastMorningDropKey && existingTxIds.has(txId)) continue;
    return true;
  }
  return false;
}

function runAutoDailyEggAccrual(
  prev: FarmState,
  nowMs: number
): FarmState {
  if (prev.plans.length === 0) {
    return prev;
  }

  const targetLastDropMs = getLastMorningDropMs(nowMs);
  const targetDropKey = getPktDateKey(targetLastDropMs);
  const existingTxIds = new Set((prev.transactions ?? []).map((t) => t.id));
  const existingNotifIds = new Set((prev.notifications ?? []).map((n) => n.id));

  let anyChanged = false;
  let totalAddedAll = 0;
  const perOwner = new Map<
    string,
    { username: string; farmi: number; desi: number; total: number; lastDropMs: number }
  >();

  const updatedPlans = prev.plans.map((plan) => {
    if (plan.status !== 'Active' || plan.remainingDays <= 0 || plan.quantity <= 0) return plan;

    if (typeof plan.lastAccrualAt !== 'number' || plan.lastAccrualAt <= 0) {
      anyChanged = true;
      return {
        ...plan,
        lastAccrualAt: nowMs,
        lastMorningDropKey: plan.lastMorningDropKey || targetDropKey,
        eggsSold: getEffectivePlanEggsSold(plan),
      };
    }

    const effectiveDropKey = getEffectivePlanDropKey(plan);
    if (effectiveDropKey && effectiveDropKey >= targetDropKey) {
      return plan;
    }

    if (typeof plan.purchasedAt === 'number' && plan.purchasedAt >= targetLastDropMs) {
      anyChanged = true;
      return {
        ...plan,
        lastMorningDropKey: targetDropKey,
        eggsSold: getEffectivePlanEggsSold(plan),
      };
    }

    const { count: elapsedMornings, lastDropMs } = countMorningDropsBetween(
      plan.lastAccrualAt,
      nowMs
    );
    if (elapsedMornings < 1) return plan;

    const ownerUsername = plan.ownerUsername || OWNER_ADMIN_ACCOUNT.username;
    const ownerKey = ownerUsername.trim().toLowerCase();
    const dropKey = getPktDateKey(lastDropMs);
    const txIdForDrop = `tx-morning-${ownerKey}-${dropKey}`;

    // Legacy safety lock: if this owner's morning harvest TX already exists for this exact PKT date
    // and the plan didn't yet carry lastMorningDropKey, stamp it without adding duplicate eggs.
    if (!plan.lastMorningDropKey && existingTxIds.has(txIdForDrop)) {
      anyChanged = true;
      return {
        ...plan,
        lastAccrualAt: Math.max(plan.lastAccrualAt, lastDropMs),
        lastMorningDropKey: dropKey,
        eggsSold: getEffectivePlanEggsSold(plan),
      };
    }

    const daysToCredit = Math.min(plan.remainingDays, elapsedMornings);
    if (daysToCredit <= 0) return plan;

    // Strictly 1 fresh egg per active hen per morning (06:00 AM PKT)
    const earned = daysToCredit * plan.quantity;
    const nextRemaining = Math.max(0, plan.remainingDays - daysToCredit);
    const breed: HenBreed = plan.breed === 'desi' ? 'desi' : 'farmi';
    const bucket = perOwner.get(ownerKey) ?? {
      username: ownerUsername,
      farmi: 0,
      desi: 0,
      total: 0,
      lastDropMs,
    };
    if (breed === 'desi') bucket.desi += earned;
    else bucket.farmi += earned;
    bucket.total += earned;
    if (lastDropMs > bucket.lastDropMs) bucket.lastDropMs = lastDropMs;
    perOwner.set(ownerKey, bucket);

    totalAddedAll += earned;
    anyChanged = true;
    const currentSold = getEffectivePlanEggsSold(plan);
    const nextCollected = plan.collectedEggs + earned;
    return {
      ...plan,
      dailyEggRate: 1,
      collectedEggs: nextCollected,
      eggsSold: currentSold,
      availableToSell: Math.max(0, nextCollected - currentSold),
      remainingDays: nextRemaining,
      status: nextRemaining === 0 ? ('Completed' as const) : ('Active' as const),
      lastAccrualAt: lastDropMs,
      lastMorningDropKey: dropKey,
    };
  });

  if (!anyChanged) return prev;

  if (totalAddedAll <= 0) {
    return { ...prev, plans: updatedPlans, lastEggAccrualAt: nowMs };
  }

  const ts = formatNowTimestamp();
  const newTxs: FarmTransaction[] = [];
  const newNotifs: FarmNotification[] = [];
  const nextUsers = Array.isArray(prev.adminUsers)
    ? prev.adminUsers.map((u) => {
        const hit = perOwner.get(u.username.trim().toLowerCase());
        if (!hit || isOwnerUsername(u.username)) return u;
        return {
          ...u,
          eggsCollected: (u.eggsCollected ?? 0) + hit.total,
        };
      })
    : prev.adminUsers;

  for (const [ownerKey, bucket] of perOwner.entries()) {
    const pktKey = getPktDateKey(bucket.lastDropMs);
    const parts: string[] = [];
    if (bucket.farmi > 0) parts.push(`${bucket.farmi} Farmi`);
    if (bucket.desi > 0) parts.push(`${bucket.desi} Desi`);
    const detailText = `${parts.join(' + ')} morning ${bucket.total === 1 ? 'egg' : 'eggs'} added automatically for @${bucket.username} (1 egg/hen/day)`;

    const txId = `tx-morning-${ownerKey}-${pktKey}`;
    if (!existingTxIds.has(txId)) {
      newTxs.push({
        id: txId,
        type: 'harvest',
        title: 'Morning Daily Egg Harvest',
        detail: detailText,
        amountLabel: `+${bucket.total} ${bucket.total === 1 ? 'Egg' : 'Eggs'}`,
        positive: true,
        timestamp: ts,
      });
    }

    const notifId = `notif-morning-${ownerKey}-${pktKey}`;
    if (!existingNotifIds.has(notifId)) {
      newNotifs.push({
        id: notifId,
        title: `+${bucket.total} Morning ${bucket.total === 1 ? 'Egg' : 'Eggs'} Ready!`,
        body: `${detailText}. Sell anytime or keep stocking in your account.`,
        time: 'Just now',
        read: false,
        targetScreen: 'my-farm',
      });
    }
  }

  return {
    ...prev,
    plans: updatedPlans,
    adminUsers: nextUsers,
    lastEggAccrualAt: nowMs,
    transactions: [...newTxs, ...(prev.transactions ?? [])],
    notifications: [...newNotifs, ...(prev.notifications ?? [])],
  };
}

export function FarmProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<FarmState>(() => loadInitialState());
  const [accounts, setAccounts] = useState<LocalAccount[]>(() => loadAccounts());
  const [sessionUsername, setSessionUsername] = useState<string | null>(() => loadSessionUser());
  const [hasCompletedOnboarding, setHasCompletedOnboarding] = useState<boolean>(() =>
    loadOnboarded()
  );
  // Show branded Splash on first open in a tab; on refresh restore the exact active stage
  const [authStage, setAuthStage] = useState<AuthStage>(() => loadInitialAuthStage());
  const [replayPending, setReplayPending] = useState(false);
  const [pendingReferralCode, setPendingReferralCode] = useState<string>(() =>
    loadPendingReferralCode()
  );
  const [openedFromReferralRef] = useState<boolean>(() => Boolean(extractReferralCodeFromUrl()));
  const clearPendingReferralCode = useCallback(() => {
    setPendingReferralCode('');
    try {
      localStorage.removeItem(PENDING_REF_KEY);
    } catch {
      // Ignore
    }
  }, []);
  const [authPrompt, setAuthPrompt] = useState<{ open: boolean; actionLabel: string } | null>(null);
  const [adminRedirectPending, setAdminRedirectPending] = useState(false);
  const clearAdminRedirect = useCallback(() => setAdminRedirectPending(false), []);
  const [activeAdminId, setActiveAdminId] = useState<string>('adm-super-1');
  const [viewAsUser, setViewAsUser] = useState<string | null>(null);
  const [toast, setToast] = useState<{
    id: number;
    message: string;
    tone: 'success' | 'info' | 'error';
  } | null>(null);

  const openAuthPrompt = useCallback((actionLabel = 'continue') => {
    setAuthPrompt({ open: true, actionLabel });
  }, []);

  const closeAuthPrompt = useCallback(() => {
    setAuthPrompt(null);
  }, []);

  const isExternalStateSyncRef = useRef(false);
  const isExternalAccountsSyncRef = useRef(false);
  const isCloudStateIncomingRef = useRef(false);
  const isCloudAccountsIncomingRef = useRef(false);
  const lastCloudStateFingerprintRef = useRef<string>('');
  const lastCloudAccountsFingerprintRef = useRef<string>('');
  const stateCloudReadyRef = useRef(false);
  const accountsCloudReadyRef = useRef(false);
  const pendingDirtyStateRef = useRef(false);
  const pendingDirtyAccountsRef = useRef(false);
  const pendingLocalAccountsRef = useRef<LocalAccount[]>([]);
  const pendingLocalUsersRef = useRef<AdminDirectoryUser[]>([]);
  const pendingLocalAlertsRef = useRef<AdminLiveAlert[]>([]);
  const pendingLocalDepositsRef = useRef<DepositRequest[]>([]);
  const pendingLocalWithdrawalsRef = useRef<WithdrawalRequest[]>([]);
  const pendingLocalPlansRef = useRef<HenPlan[]>([]);
  const pendingLocalTransactionsRef = useRef<FarmTransaction[]>([]);
  const pendingDepositDecisionsRef = useRef<
    Map<
      string,
      {
        status: 'Approved' | 'Rejected';
        reviewedAt: string;
        rejectReason?: string;
        username?: string;
      }
    >
  >(new Map());
  const pendingWithdrawalDecisionsRef = useRef<
    Map<
      string,
      {
        status: 'Approved' | 'Rejected';
        reviewedAt: string;
        payoutRef?: string;
        rejectReason?: string;
        username?: string;
      }
    >
  >(new Map());
  const stateRef = useRef<FarmState>(state);
  const accountsRef = useRef<LocalAccount[]>(accounts);
  const sessionUsernameRef = useRef<string | null>(sessionUsername);
  const morningAccrualInFlightRef = useRef(false);
  stateRef.current = state;
  accountsRef.current = accounts;
  sessionUsernameRef.current = sessionUsername;
  const channelRef = useRef<BroadcastChannel | null>(null);
  const latestAlertIdRef = useRef<string | null>(
    state.adminLiveAlerts?.[0]?.id ?? null
  );

  const persistNewSignupToCloud = useCallback(
    async (
      newAccount: LocalAccount,
      newAdminUserEntry: AdminDirectoryUser,
      newUserAlert: AdminLiveAlert
    ) => {
      const accountsDocRef = doc(db, 'accounts', 'registry');
      const stateDocRef = doc(db, 'app_state', 'global');
      const newUname = newAccount.username.trim().toLowerCase();
      const refKey = cleanRefKey(newAccount.referredBy);

      const syncAccountsDoc = async () => {
        try {
          await runTransaction(db, async (tx) => {
            const snap = await tx.get(accountsDocRef);
            const existing = snap.exists()
              ? ((snap.data() as { list?: LocalAccount[] })?.list ?? [])
              : [];
            const merged = stripUndefinedDeep(
              mergeAccountLists([newAccount, ...accountsRef.current], existing)
            );
            lastCloudAccountsFingerprintRef.current = JSON.stringify(merged);
            tx.set(accountsDocRef, { list: merged, updatedAt: Date.now() }, { merge: true });
          });
        } catch {
          const snap = await getDoc(accountsDocRef).catch(() => null);
          const existing =
            snap && snap.exists()
              ? ((snap.data() as { list?: LocalAccount[] })?.list ?? [])
              : [];
          const merged = stripUndefinedDeep(
            mergeAccountLists([newAccount, ...accountsRef.current], existing)
          );
          lastCloudAccountsFingerprintRef.current = JSON.stringify(merged);
          await setDoc(
            accountsDocRef,
            { list: merged, updatedAt: Date.now() },
            { merge: true }
          );
        }
        pendingLocalAccountsRef.current = pendingLocalAccountsRef.current.filter(
          (a) => a.username.trim().toLowerCase() !== newUname
        );
      };

      const syncStateDirectory = async () => {
        try {
          await runTransaction(db, async (tx) => {
            const snap = await tx.get(stateDocRef);
            if (!snap.exists()) return;
            const rawPayload = (snap.data() as { payload?: FarmState })?.payload;
            if (!rawPayload || !Array.isArray(rawPayload.plans)) return;
            const cleanRemote = sanitizeFarmState(rawPayload);
            const mergedUsers = mergeAdminUsers(
              cleanRemote.adminUsers,
              [newAdminUserEntry],
              [newAccount, ...accountsRef.current]
            ).map((u) =>
              refKey && refKey !== newUname && cleanRefKey(u.username) === refKey
                ? {
                    ...u,
                    referralJoinsL1: Math.max(
                      u.referralJoinsL1 ?? 0,
                      cleanRemote.adminUsers.filter(
                        (x) => cleanRefKey(x.referredBy) === refKey
                      ).length + (cleanRefKey(newAdminUserEntry.referredBy) === refKey ? 1 : 0)
                    ),
                  }
                : u
            );
            const existingAlerts = Array.isArray(cleanRemote.adminLiveAlerts)
              ? cleanRemote.adminLiveAlerts
              : [];
            const hasAlert = existingAlerts.some((a) => a.id === newUserAlert.id);
            const mergedAlerts = hasAlert
              ? existingAlerts
              : [newUserAlert, ...existingAlerts].slice(0, 50);
            const nextPayload = stripUndefinedDeep({
              ...cleanRemote,
              adminUsers: mergedUsers,
              adminLiveAlerts: mergedAlerts,
            });
            const { coopSecondsRemaining: _skip, ...fpObj } = nextPayload;
            lastCloudStateFingerprintRef.current = JSON.stringify(fpObj);
            tx.set(stateDocRef, { payload: nextPayload, updatedAt: Date.now() }, { merge: true });
          });
        } catch {
          const snap = await getDoc(stateDocRef).catch(() => null);
          if (!snap || !snap.exists()) return;
          const rawPayload = (snap.data() as { payload?: FarmState })?.payload;
          if (!rawPayload || !Array.isArray(rawPayload.plans)) return;
          const cleanRemote = sanitizeFarmState(rawPayload);
          const mergedUsers = mergeAdminUsers(
            cleanRemote.adminUsers,
            [newAdminUserEntry],
            [newAccount, ...accountsRef.current]
          );
          const existingAlerts = Array.isArray(cleanRemote.adminLiveAlerts)
            ? cleanRemote.adminLiveAlerts
            : [];
          const hasAlert = existingAlerts.some((a) => a.id === newUserAlert.id);
          const mergedAlerts = hasAlert
            ? existingAlerts
            : [newUserAlert, ...existingAlerts].slice(0, 50);
          const nextPayload = stripUndefinedDeep({
            ...cleanRemote,
            adminUsers: mergedUsers,
            adminLiveAlerts: mergedAlerts,
          });
          const { coopSecondsRemaining: _skip, ...fpObj } = nextPayload;
          lastCloudStateFingerprintRef.current = JSON.stringify(fpObj);
          await setDoc(stateDocRef, { payload: nextPayload, updatedAt: Date.now() }, { merge: true });
        }
        pendingLocalUsersRef.current = pendingLocalUsersRef.current.filter(
          (u) => u.username.trim().toLowerCase() !== newUname
        );
        pendingLocalAlertsRef.current = pendingLocalAlertsRef.current.filter(
          (a) => a.id !== newUserAlert.id
        );
      };

      await Promise.all([
        syncAccountsDoc().catch((error) => {
          logFirestoreSyncError(error, OperationType.WRITE, 'accounts/registry');
        }),
        syncStateDirectory().catch((error) => {
          logFirestoreSyncError(error, OperationType.WRITE, 'app_state/global');
        }),
      ]);
    },
    []
  );

  const persistNewDepositToCloud = useCallback(
    async (
      newReq: DepositRequest,
      depAlert: AdminLiveAlert,
      txEntry: FarmTransaction,
      notifEntry: FarmNotification
    ) => {
      const stateDocRef = doc(db, 'app_state', 'global');
      const applyToRemote = (rawPayload: FarmState): FarmState => {
        const cleanRemote = sanitizeFarmState(rawPayload);
        const existingDeposits = Array.isArray(cleanRemote.depositRequests)
          ? cleanRemote.depositRequests
          : [];
        const hasDep = existingDeposits.some((d) => d.id === newReq.id);
        const mergedDeposits = mergeDepositLists(
          hasDep ? existingDeposits : [newReq, ...existingDeposits],
          pendingLocalDepositsRef.current,
          pendingDepositDecisionsRef.current
        );
        const existingAlerts = Array.isArray(cleanRemote.adminLiveAlerts)
          ? cleanRemote.adminLiveAlerts
          : [];
        const mergedAlerts = existingAlerts.some((a) => a.id === depAlert.id)
          ? existingAlerts
          : [depAlert, ...existingAlerts].slice(0, 50);
        const existingTxs = Array.isArray(cleanRemote.transactions) ? cleanRemote.transactions : [];
        const mergedTxs = existingTxs.some((t) => t.id === txEntry.id)
          ? existingTxs
          : [txEntry, ...existingTxs];
        const existingNotifs = Array.isArray(cleanRemote.notifications)
          ? cleanRemote.notifications
          : [];
        const mergedNotifs = existingNotifs.some((n) => n.id === notifEntry.id)
          ? existingNotifs
          : [notifEntry, ...existingNotifs];
        return stripUndefinedDeep({
          ...cleanRemote,
          depositRequests: mergedDeposits,
          adminLiveAlerts: mergedAlerts,
          transactions: mergedTxs,
          notifications: mergedNotifs,
        });
      };

      try {
        try {
          await runTransaction(db, async (tx) => {
            const snap = await tx.get(stateDocRef);
            if (!snap.exists()) return;
            const rawPayload = (snap.data() as { payload?: FarmState })?.payload;
            if (!rawPayload || !Array.isArray(rawPayload.plans)) return;
            const nextPayload = applyToRemote(rawPayload);
            const { coopSecondsRemaining: _skip, ...fpObj } = nextPayload;
            lastCloudStateFingerprintRef.current = JSON.stringify(fpObj);
            tx.set(stateDocRef, { payload: nextPayload, updatedAt: Date.now() }, { merge: true });
          });
        } catch {
          const snap = await getDoc(stateDocRef);
          if (!snap.exists()) return;
          const rawPayload = (snap.data() as { payload?: FarmState })?.payload;
          if (!rawPayload || !Array.isArray(rawPayload.plans)) return;
          const nextPayload = applyToRemote(rawPayload);
          const { coopSecondsRemaining: _skip, ...fpObj } = nextPayload;
          lastCloudStateFingerprintRef.current = JSON.stringify(fpObj);
          await setDoc(stateDocRef, { payload: nextPayload, updatedAt: Date.now() }, { merge: true });
        }
        pendingLocalDepositsRef.current = pendingLocalDepositsRef.current.filter(
          (d) => d.id !== newReq.id
        );
      } catch (error) {
        logFirestoreSyncError(error, OperationType.WRITE, 'app_state/global');
      }
    },
    []
  );

  const persistHenPurchaseToCloud = useCallback(
    async (
      newPlans: HenPlan[],
      buyerUsername: string,
      totalCost: number,
      txEntry: FarmTransaction,
      notifEntry: FarmNotification,
      hensAdded: number
    ) => {
      const stateDocRef = doc(db, 'app_state', 'global');
      const buyerKey = buyerUsername.trim().toLowerCase();
      const now = Date.now();
      const newPlanIds = new Set(newPlans.map((p) => p.id));

      const applyToRemote = (rawPayload: FarmState): FarmState => {
        const cleanRemote = sanitizeFarmState(rawPayload);
        const mergedPlans = mergeHenPlans(
          [...newPlans, ...pendingLocalPlansRef.current],
          cleanRemote.plans
        );
        const mergedTxs = mergeTransactions(
          [txEntry, ...pendingLocalTransactionsRef.current],
          cleanRemote.transactions
        );
        const existingNotifs = Array.isArray(cleanRemote.notifications)
          ? cleanRemote.notifications
          : [];
        const mergedNotifs = existingNotifs.some((n) => n.id === notifEntry.id)
          ? existingNotifs
          : [notifEntry, ...existingNotifs];

        let nextRootWallet = cleanRemote.walletBalance;
        let nextUsers = cleanRemote.adminUsers;
        const alreadyPurchased = cleanRemote.plans.some((p) => newPlanIds.has(p.id));
        if (!alreadyPurchased) {
          if (isOwnerUsername(buyerKey)) {
            nextRootWallet = Math.max(0, (cleanRemote.walletBalance ?? 0) - totalCost);
          } else {
            const allUsers = mergeAdminUsers(
              cleanRemote.adminUsers,
              pendingLocalUsersRef.current,
              accountsRef.current
            );
            nextUsers = allUsers.map((u) => {
              if (u.username.trim().toLowerCase() !== buyerKey) return u;
              const ownedQty = mergedPlans
                .filter(
                  (p) =>
                    p.status === 'Active' &&
                    (p.ownerUsername ?? '').trim().toLowerCase() === buyerKey
                )
                .reduce((sum, p) => sum + p.quantity, 0);
              return {
                ...u,
                walletBalance: Math.max(0, (u.walletBalance ?? 0) - totalCost),
                hens: Math.max((u.hens ?? 0) + hensAdded, ownedQty),
                walletUpdatedAt: now,
              };
            });
          }
        }

        return stripUndefinedDeep({
          ...cleanRemote,
          walletBalance: nextRootWallet,
          adminUsers: nextUsers,
          plans: mergedPlans,
          transactions: mergedTxs,
          notifications: mergedNotifs,
        });
      };

      try {
        try {
          await runTransaction(db, async (tx) => {
            const snap = await tx.get(stateDocRef);
            if (!snap.exists()) return;
            const rawPayload = (snap.data() as { payload?: FarmState })?.payload;
            if (!rawPayload || !Array.isArray(rawPayload.plans)) return;
            const nextPayload = applyToRemote(rawPayload);
            const { coopSecondsRemaining: _skip, ...fpObj } = nextPayload;
            lastCloudStateFingerprintRef.current = JSON.stringify(fpObj);
            tx.set(stateDocRef, { payload: nextPayload, updatedAt: Date.now() }, { merge: true });
          });
        } catch {
          const snap = await getDoc(stateDocRef);
          if (!snap.exists()) return;
          const rawPayload = (snap.data() as { payload?: FarmState })?.payload;
          if (!rawPayload || !Array.isArray(rawPayload.plans)) return;
          const nextPayload = applyToRemote(rawPayload);
          const { coopSecondsRemaining: _skip, ...fpObj } = nextPayload;
          lastCloudStateFingerprintRef.current = JSON.stringify(fpObj);
          await setDoc(stateDocRef, { payload: nextPayload, updatedAt: Date.now() }, { merge: true });
        }
        pendingLocalPlansRef.current = pendingLocalPlansRef.current.filter(
          (p) => !newPlanIds.has(p.id)
        );
        pendingLocalTransactionsRef.current = pendingLocalTransactionsRef.current.filter(
          (t) => t.id !== txEntry.id
        );
      } catch (error) {
        logFirestoreSyncError(error, OperationType.WRITE, 'app_state/global');
      }
    },
    []
  );

  const persistEggSaleToCloud = useCallback(
    async (args: {
      sellerUsername: string;
      breed: HenBreed;
      quantity: number;
      payout: number;
      isWallet: boolean;
      txEntry: FarmTransaction;
      notifEntry: FarmNotification;
      withdrawalReq?: WithdrawalRequest;
      alertEntry?: AdminLiveAlert;
    }) => {
      const stateDocRef = doc(db, 'app_state', 'global');
      const { sellerUsername, breed, quantity, payout, isWallet, txEntry, notifEntry, withdrawalReq, alertEntry } = args;
      const isDesi = breed === 'desi';
      const sellerKey = sellerUsername.trim().toLowerCase();
      const now = Date.now();

      const applyToRemote = (rawPayload: FarmState): FarmState | null => {
        const cleanRemote = sanitizeFarmState(rawPayload);
        if ((cleanRemote.transactions ?? []).some((t) => t.id === txEntry.id)) {
          return null;
        }
        let toDeduct = quantity;
        const updatedPlans = cleanRemote.plans.map((p) => {
          if (!isPlanOwnedBy(p, sellerUsername)) return p;
          if (toDeduct <= 0 || p.availableToSell <= 0) return p;
          if ((p.breed ?? 'farmi') !== breed) return p;
          const take = Math.min(p.availableToSell, toDeduct);
          toDeduct -= take;
          const nextSold = getEffectivePlanEggsSold(p) + take;
          return {
            ...p,
            eggsSold: nextSold,
            availableToSell: Math.max(0, (p.collectedEggs ?? 0) - nextSold),
          };
        });

        let nextReferrals = cleanRemote.referrals;
        let nextUsers = cleanRemote.adminUsers;
        let nextRootWallet = cleanRemote.walletBalance;

        if (!isDesi && toDeduct > 0) {
          if (isOwnerUsername(sellerKey)) {
            nextReferrals = {
              ...nextReferrals,
              availableBonusEggs: Math.max(0, (nextReferrals.availableBonusEggs ?? 0) - toDeduct),
            };
          } else {
            nextUsers = nextUsers.map((u) =>
              u.username.trim().toLowerCase() === sellerKey
                ? {
                    ...u,
                    bonusEggs: Math.max(0, (u.bonusEggs ?? 0) - toDeduct),
                    walletUpdatedAt: now,
                  }
                : u
            );
          }
        }

        if (isWallet) {
          if (isOwnerUsername(sellerKey)) {
            nextRootWallet = (nextRootWallet ?? 0) + payout;
          } else {
            nextUsers = nextUsers.map((u) =>
              u.username.trim().toLowerCase() === sellerKey
                ? {
                    ...u,
                    walletBalance: (u.walletBalance ?? 0) + payout,
                    eggsSold: (u.eggsSold ?? 0) + quantity,
                    walletUpdatedAt: now,
                  }
                : u
            );
          }
        } else if (!isOwnerUsername(sellerKey)) {
          nextUsers = nextUsers.map((u) =>
            u.username.trim().toLowerCase() === sellerKey
              ? {
                  ...u,
                  eggsSold: (u.eggsSold ?? 0) + quantity,
                }
              : u
          );
        }

        const mergedTxs = mergeTransactions(
          [txEntry, ...pendingLocalTransactionsRef.current],
          cleanRemote.transactions
        );
        const existingNotifs = Array.isArray(cleanRemote.notifications) ? cleanRemote.notifications : [];
        const mergedNotifs = existingNotifs.some((n) => n.id === notifEntry.id)
          ? existingNotifs
          : [notifEntry, ...existingNotifs];
        const nextWds =
          withdrawalReq && !cleanRemote.withdrawalRequests.some((w) => w.id === withdrawalReq.id)
            ? [withdrawalReq, ...cleanRemote.withdrawalRequests]
            : cleanRemote.withdrawalRequests;
        const existingAlerts = Array.isArray(cleanRemote.adminLiveAlerts) ? cleanRemote.adminLiveAlerts : [];
        const nextAlerts =
          alertEntry && !existingAlerts.some((a) => a.id === alertEntry.id)
            ? [alertEntry, ...existingAlerts].slice(0, 50)
            : existingAlerts;

        return stripUndefinedDeep({
          ...cleanRemote,
          walletBalance: nextRootWallet,
          referrals: nextReferrals,
          adminUsers: nextUsers,
          eggsSold: (cleanRemote.eggsSold ?? 0) + quantity,
          plans: updatedPlans,
          withdrawalRequests: nextWds,
          transactions: mergedTxs,
          notifications: mergedNotifs,
          adminLiveAlerts: nextAlerts,
        });
      };

      try {
        try {
          await runTransaction(db, async (tx) => {
            const snap = await tx.get(stateDocRef);
            if (!snap.exists()) return;
            const rawPayload = (snap.data() as { payload?: FarmState })?.payload;
            if (!rawPayload || !Array.isArray(rawPayload.plans)) return;
            const nextPayload = applyToRemote(rawPayload);
            if (!nextPayload) return;
            const { coopSecondsRemaining: _skip, ...fpObj } = nextPayload;
            lastCloudStateFingerprintRef.current = JSON.stringify(fpObj);
            tx.set(stateDocRef, { payload: nextPayload, updatedAt: Date.now() }, { merge: true });
          });
        } catch {
          const snap = await getDoc(stateDocRef);
          if (!snap.exists()) return;
          const rawPayload = (snap.data() as { payload?: FarmState })?.payload;
          if (!rawPayload || !Array.isArray(rawPayload.plans)) return;
          const nextPayload = applyToRemote(rawPayload);
          if (!nextPayload) return;
          const { coopSecondsRemaining: _skip, ...fpObj } = nextPayload;
          lastCloudStateFingerprintRef.current = JSON.stringify(fpObj);
          await setDoc(stateDocRef, { payload: nextPayload, updatedAt: Date.now() }, { merge: true });
        }
        pendingLocalTransactionsRef.current = pendingLocalTransactionsRef.current.filter(
          (t) => t.id !== txEntry.id
        );
      } catch (error) {
        logFirestoreSyncError(error, OperationType.WRITE, 'app_state/global');
      }
    },
    []
  );

  // Atomically credit scheduled 06:00 AM PKT morning eggs strictly once per PKT day in Firestore
  const persistMorningEggsToCloud = useCallback(async (nowMs: number) => {
    if (!stateCloudReadyRef.current || morningAccrualInFlightRef.current) return;
    morningAccrualInFlightRef.current = true;
    const stateDocRef = doc(db, 'app_state', 'global');
    try {
      await runTransaction(db, async (tx) => {
        const snap = await tx.get(stateDocRef);
        if (!snap.exists()) return;
        const rawPayload = (snap.data() as { payload?: FarmState })?.payload;
        if (!rawPayload || !Array.isArray(rawPayload.plans)) return;
        const cleanRemote = sanitizeFarmState(rawPayload);
        const accrued = runAutoDailyEggAccrual(cleanRemote, nowMs);
        if (accrued === cleanRemote) return;
        const nextPayload = stripUndefinedDeep(accrued);
        const { coopSecondsRemaining: _skip, ...fpObj } = nextPayload;
        lastCloudStateFingerprintRef.current = JSON.stringify(fpObj);
        tx.set(stateDocRef, { payload: nextPayload, updatedAt: Date.now() }, { merge: true });
      });
    } catch (error) {
      logFirestoreSyncError(error, OperationType.WRITE, 'app_state/global');
    } finally {
      morningAccrualInFlightRef.current = false;
    }
  }, []);

  const persistDepositDecisionToCloud = useCallback(
    async (
      id: string,
      status: 'Approved' | 'Rejected',
      opts: {
        reason: string;
        reviewedAt: string;
        adminEmail: string;
        auditLog?: AuditLogEntry;
      }
    ): Promise<{ ok: boolean; error?: string; username?: string; amount?: number }> => {
      const stateDocRef = doc(db, 'app_state', 'global');
      let resolvedUsername = '';
      let resolvedAmount = 0;

      const applyDecision = (rawPayload: FarmState): FarmState | null => {
        const cleanRemote = sanitizeFarmState(rawPayload);
        const allKnownUsers = mergeAdminUsers(
          cleanRemote.adminUsers,
          pendingLocalUsersRef.current,
          accountsRef.current
        );
        const depTarget = cleanRemote.depositRequests.find((r) => r.id === id);
        const adminTarget = cleanRemote.adminDeposits.find((d) => d.id === id);
        const target = depTarget ?? adminTarget;
        if (!target) return null;

        resolvedAmount = target.amount;
        if (target.status !== 'Pending') {
          resolvedUsername =
            (adminTarget?.username ??
              resolveDepositOwner(target, allKnownUsers, cleanRemote.profile).username) ||
            cleanRemote.profile.username;
          // Heal user balance if an earlier race marked Approved without crediting wallet
          const healed = reconcileApprovedDepositsIntoUsers(
            allKnownUsers,
            cleanRemote.depositRequests,
            cleanRemote.profile
          );
          if (!healed.changed) return null;
          return stripUndefinedDeep({
            ...cleanRemote,
            adminUsers: healed.users,
          });
        }

        const owner = depTarget
          ? resolveDepositOwner(depTarget, allKnownUsers, cleanRemote.profile)
          : {
              username: adminTarget!.username,
              displayName:
                allKnownUsers.find(
                  (u) => u.username.toLowerCase() === adminTarget!.username.toLowerCase()
                )?.displayName ?? adminTarget!.username,
              phone: '',
              matchedAdminUser:
                allKnownUsers.find(
                  (u) => u.username.toLowerCase() === adminTarget!.username.toLowerCase()
                ) ?? null,
            };

        resolvedUsername = owner.username;
        const ownerKey = owner.username.trim().toLowerCase();
        const isRootProfileOwner =
          ownerKey === cleanRemote.profile.username.trim().toLowerCase();

        const nextDepositRequests = depTarget
          ? cleanRemote.depositRequests.map((r) =>
              r.id === id
                ? {
                    ...r,
                    username: owner.username,
                    status,
                    reviewedAt: opts.reviewedAt,
                    ...(status === 'Rejected' ? { rejectReason: opts.reason } : {}),
                  }
                : r
            )
          : cleanRemote.depositRequests;

        const nextAdminDeposits = adminTarget
          ? cleanRemote.adminDeposits.map((d) =>
              d.id === id
                ? {
                    ...d,
                    status,
                    reviewedAt: opts.reviewedAt,
                    ...(status === 'Rejected' ? { rejectReason: opts.reason } : {}),
                  }
                : d
            )
          : cleanRemote.adminDeposits;

        const nowMs = Date.now();
        const nextAdminUsers =
          status === 'Approved'
            ? allKnownUsers.map((u) =>
                u.username.trim().toLowerCase() === ownerKey
                  ? {
                      ...u,
                      walletBalance: (u.walletBalance ?? 0) + target.amount,
                      totalDeposits: (u.totalDeposits ?? 0) + target.amount,
                      walletUpdatedAt: nowMs,
                    }
                  : u
              )
            : allKnownUsers;

        const shouldCreditRootWallet =
          status === 'Approved' && (isRootProfileOwner || !owner.matchedAdminUser);
        const nextWalletBalance = shouldCreditRootWallet
          ? cleanRemote.walletBalance + target.amount
          : cleanRemote.walletBalance;

        const beforeBal = owner.matchedAdminUser
          ? owner.matchedAdminUser.walletBalance ?? 0
          : cleanRemote.walletBalance;

        const nextLedger =
          status === 'Approved'
            ? [
                {
                  id: `ldg-${Date.now()}`,
                  username: owner.username,
                  type: 'deposit' as const,
                  amount: target.amount,
                  balanceBefore: beforeBal,
                  balanceAfter: beforeBal + target.amount,
                  refId: target.tid,
                  note: `${target.providerLabel} deposit approved (${opts.reason})`,
                  createdBy: opts.adminEmail,
                  timestamp: opts.reviewedAt,
                },
                ...cleanRemote.ledgerEntries,
              ]
            : cleanRemote.ledgerEntries;

        const nextAuditLogs = opts.auditLog
          ? cleanRemote.auditLogs.some((a) => a.id === opts.auditLog!.id)
            ? cleanRemote.auditLogs
            : [opts.auditLog, ...cleanRemote.auditLogs]
          : cleanRemote.auditLogs;

        const nextTransactions = depTarget
          ? cleanRemote.transactions.map((tx) =>
              tx.id === `tx-${id}`
                ? {
                    ...tx,
                    title:
                      status === 'Approved'
                        ? `Deposit Approved (${target.providerLabel})`
                        : `Deposit Rejected (${target.providerLabel})`,
                    detail:
                      status === 'Approved'
                        ? `${depTarget.senderName ? `${depTarget.senderName} · ` : ''}TID: ${target.tid} · Added to EggBazaar Wallet`
                        : `TID: ${target.tid} · Reason: ${opts.reason}`,
                    method: status === 'Approved' ? target.providerLabel : 'Rejected',
                  }
                : tx
            )
          : cleanRemote.transactions;

        const notifId = `notif-depdec-${status.toLowerCase()}-${id}`;
        const nextNotifications = depTarget
          ? cleanRemote.notifications.some((n) => n.id === notifId)
            ? cleanRemote.notifications
            : [
                {
                  id: notifId,
                  title:
                    status === 'Approved'
                      ? 'Deposit Approved!'
                      : `Deposit Rejected (${formatRupees(target.amount)})`,
                  body:
                    status === 'Approved'
                      ? `${formatRupees(target.amount)} via ${target.providerLabel} (TID: ${target.tid}) added to @${owner.username}'s wallet.`
                      : `Reason: ${opts.reason}`,
                  time: 'Just now',
                  read: false,
                  targetScreen: 'deposit' as const,
                },
                ...cleanRemote.notifications,
              ]
          : cleanRemote.notifications;

        const nextStateCandidate: FarmState = {
          ...cleanRemote,
          walletBalance: nextWalletBalance,
          depositRequests: nextDepositRequests,
          adminDeposits: nextAdminDeposits,
          adminUsers: nextAdminUsers,
          ledgerEntries: nextLedger,
          auditLogs: nextAuditLogs,
          transactions: nextTransactions,
          notifications: nextNotifications,
        };
        const withBonusEggs =
          status === 'Approved'
            ? reconcileDepositAndReferralBonusEggs(nextStateCandidate).state
            : nextStateCandidate;
        return stripUndefinedDeep(withBonusEggs);
      };

      try {
        try {
          await runTransaction(db, async (tx) => {
            const snap = await tx.get(stateDocRef);
            if (!snap.exists()) {
              throw new Error('Cloud database document not found.');
            }
            const rawPayload = (snap.data() as { payload?: FarmState })?.payload;
            if (!rawPayload || !Array.isArray(rawPayload.plans)) {
              throw new Error('Cloud state is invalid.');
            }
            const nextPayload = applyDecision(rawPayload);
            if (!nextPayload) return;
            const { coopSecondsRemaining: _skip, ...fpObj } = nextPayload;
            lastCloudStateFingerprintRef.current = JSON.stringify(fpObj);
            tx.set(stateDocRef, { payload: nextPayload, updatedAt: Date.now() }, { merge: true });
          });
        } catch {
          const snap = await getDoc(stateDocRef);
          if (!snap.exists()) {
            throw new Error('Could not reach cloud database.');
          }
          const rawPayload = (snap.data() as { payload?: FarmState })?.payload;
          if (!rawPayload || !Array.isArray(rawPayload.plans)) {
            throw new Error('Cloud state is invalid.');
          }
          const nextPayload = applyDecision(rawPayload);
          if (nextPayload) {
            const { coopSecondsRemaining: _skip, ...fpObj } = nextPayload;
            lastCloudStateFingerprintRef.current = JSON.stringify(fpObj);
            await setDoc(stateDocRef, { payload: nextPayload, updatedAt: Date.now() }, { merge: true });
          }
        }
        pendingDepositDecisionsRef.current.delete(id);
        return { ok: true, username: resolvedUsername, amount: resolvedAmount };
      } catch (error) {
        pendingDepositDecisionsRef.current.delete(id);
        const msg = error instanceof Error ? error.message : String(error);
        logFirestoreSyncError(error, OperationType.WRITE, 'app_state/global');
        return { ok: false, error: msg };
      }
    },
    []
  );

  const persistNewWithdrawalToCloud = useCallback(
    async (
      newReq: WithdrawalRequest,
      wdAlert: AdminLiveAlert,
      txEntry: FarmTransaction,
      notifEntry: FarmNotification,
      requesterUsername: string,
      deductAmount: number
    ) => {
      const stateDocRef = doc(db, 'app_state', 'global');
      const reqKey = requesterUsername.trim().toLowerCase();
      const now = Date.now();

      const applyToRemote = (rawPayload: FarmState): FarmState => {
        const cleanRemote = sanitizeFarmState(rawPayload);
        const alreadyExists = (cleanRemote.withdrawalRequests ?? []).some((w) => w.id === newReq.id);
        const mergedWithdrawals = mergeWithdrawalLists(
          alreadyExists ? cleanRemote.withdrawalRequests : [newReq, ...cleanRemote.withdrawalRequests],
          pendingLocalWithdrawalsRef.current,
          pendingWithdrawalDecisionsRef.current
        );
        const existingAlerts = Array.isArray(cleanRemote.adminLiveAlerts) ? cleanRemote.adminLiveAlerts : [];
        const mergedAlerts = existingAlerts.some((a) => a.id === wdAlert.id)
          ? existingAlerts
          : [wdAlert, ...existingAlerts].slice(0, 50);
        const mergedTxs = mergeTransactions(
          [txEntry, ...pendingLocalTransactionsRef.current],
          cleanRemote.transactions
        );
        const existingNotifs = Array.isArray(cleanRemote.notifications) ? cleanRemote.notifications : [];
        const mergedNotifs = existingNotifs.some((n) => n.id === notifEntry.id)
          ? existingNotifs
          : [notifEntry, ...existingNotifs];

        let nextRootWallet = cleanRemote.walletBalance;
        let nextUsers = cleanRemote.adminUsers;
        if (!alreadyExists && deductAmount > 0) {
          if (isOwnerUsername(reqKey)) {
            nextRootWallet = Math.max(0, (cleanRemote.walletBalance ?? 0) - deductAmount);
          } else {
            const allUsers = mergeAdminUsers(
              cleanRemote.adminUsers,
              pendingLocalUsersRef.current,
              accountsRef.current
            );
            nextUsers = allUsers.map((u) =>
              u.username.trim().toLowerCase() === reqKey
                ? {
                    ...u,
                    walletBalance: Math.max(0, (u.walletBalance ?? 0) - deductAmount),
                    walletUpdatedAt: now,
                  }
                : u
            );
          }
        }

        return stripUndefinedDeep({
          ...cleanRemote,
          walletBalance: nextRootWallet,
          adminUsers: nextUsers,
          withdrawalRequests: mergedWithdrawals,
          adminLiveAlerts: mergedAlerts,
          transactions: mergedTxs,
          notifications: mergedNotifs,
        });
      };

      try {
        try {
          await runTransaction(db, async (tx) => {
            const snap = await tx.get(stateDocRef);
            if (!snap.exists()) return;
            const rawPayload = (snap.data() as { payload?: FarmState })?.payload;
            if (!rawPayload || !Array.isArray(rawPayload.plans)) return;
            const nextPayload = applyToRemote(rawPayload);
            const { coopSecondsRemaining: _skip, ...fpObj } = nextPayload;
            lastCloudStateFingerprintRef.current = JSON.stringify(fpObj);
            tx.set(stateDocRef, { payload: nextPayload, updatedAt: Date.now() }, { merge: true });
          });
        } catch {
          const snap = await getDoc(stateDocRef);
          if (!snap.exists()) return;
          const rawPayload = (snap.data() as { payload?: FarmState })?.payload;
          if (!rawPayload || !Array.isArray(rawPayload.plans)) return;
          const nextPayload = applyToRemote(rawPayload);
          const { coopSecondsRemaining: _skip, ...fpObj } = nextPayload;
          lastCloudStateFingerprintRef.current = JSON.stringify(fpObj);
          await setDoc(stateDocRef, { payload: nextPayload, updatedAt: Date.now() }, { merge: true });
        }
        pendingLocalWithdrawalsRef.current = pendingLocalWithdrawalsRef.current.filter(
          (w) => w.id !== newReq.id
        );
        pendingLocalTransactionsRef.current = pendingLocalTransactionsRef.current.filter(
          (t) => t.id !== txEntry.id
        );
        pendingLocalAlertsRef.current = pendingLocalAlertsRef.current.filter(
          (a) => a.id !== wdAlert.id
        );
      } catch (error) {
        logFirestoreSyncError(error, OperationType.WRITE, 'app_state/global');
      }
    },
    []
  );

  const persistWithdrawalDecisionToCloud = useCallback(
    async (
      id: string,
      status: 'Approved' | 'Rejected',
      opts: {
        payoutRef?: string;
        reason?: string;
        reviewedAt: string;
        adminEmail: string;
        auditLog?: AuditLogEntry;
      }
    ): Promise<{ ok: boolean; error?: string; username?: string; amount?: number }> => {
      const stateDocRef = doc(db, 'app_state', 'global');
      let resolvedUsername = '';
      let resolvedAmount = 0;

      const applyDecision = (rawPayload: FarmState): FarmState | null => {
        const cleanRemote = sanitizeFarmState(rawPayload);
        const allKnownUsers = mergeAdminUsers(
          cleanRemote.adminUsers,
          pendingLocalUsersRef.current,
          accountsRef.current
        );
        const wdTarget = cleanRemote.withdrawalRequests.find((w) => w.id === id);
        const adminTarget = cleanRemote.adminWithdrawals.find((w) => w.id === id);
        const target = wdTarget ?? adminTarget;
        if (!target) return null;

        resolvedAmount = target.amount;
        const owner = resolveWithdrawalOwner(
          {
            username: target.username || adminTarget?.username,
            accountNumber: target.accountNumber,
            accountTitle: target.accountTitle,
          },
          allKnownUsers,
          cleanRemote.profile
        );
        resolvedUsername = owner.username;
        if (target.status !== 'Pending') {
          return null;
        }

        const nowMs = Date.now();
        const shouldRefund = status === 'Rejected' && target.source !== 'egg-sale';
        let nextRootWallet = cleanRemote.walletBalance;
        let nextRootWithdrawn = cleanRemote.totalWithdrawn;
        let nextUsers = allKnownUsers;

        if (status === 'Approved') {
          if (owner.isOwner) {
            nextRootWithdrawn = (nextRootWithdrawn ?? 0) + target.amount;
          } else {
            nextUsers = allKnownUsers.map((u) =>
              u.username.trim().toLowerCase() === owner.username.trim().toLowerCase()
                ? {
                    ...u,
                    totalWithdrawn: (u.totalWithdrawn ?? 0) + target.amount,
                    walletUpdatedAt: nowMs,
                  }
                : u
            );
          }
        } else if (shouldRefund) {
          if (owner.isOwner) {
            nextRootWallet = (nextRootWallet ?? 0) + target.amount;
          } else {
            nextUsers = allKnownUsers.map((u) =>
              u.username.trim().toLowerCase() === owner.username.trim().toLowerCase()
                ? {
                    ...u,
                    walletBalance: (u.walletBalance ?? 0) + target.amount,
                    walletUpdatedAt: nowMs,
                  }
                : u
            );
          }
        }

        const nextWds = cleanRemote.withdrawalRequests.map((w) =>
          w.id === id
            ? {
                ...w,
                status,
                reviewedAt: opts.reviewedAt,
                payoutRef: status === 'Approved' ? opts.payoutRef ?? w.payoutRef : w.payoutRef,
                rejectReason: status === 'Rejected' ? opts.reason ?? w.rejectReason : w.rejectReason,
                username: owner.username,
              }
            : w
        );
        const nextAdminWds = cleanRemote.adminWithdrawals.map((w) =>
          w.id === id
            ? {
                ...w,
                status,
                reviewedAt: opts.reviewedAt,
                payoutRef: status === 'Approved' ? opts.payoutRef ?? w.payoutRef : w.payoutRef,
                rejectReason: status === 'Rejected' ? opts.reason ?? w.rejectReason : w.rejectReason,
              }
            : w
        );
        const nextTxs = cleanRemote.transactions.map((tx) => {
          if (tx.id !== `tx-${id}`) return tx;
          return status === 'Approved'
            ? {
                ...tx,
                title: `Withdrawal Paid (${target.providerLabel})`,
                detail: `Sent to ${target.accountTitle} · ${target.accountNumber}${opts.payoutRef ? ` · Ref: ${opts.payoutRef}` : ''}`,
                method: target.providerLabel,
              }
            : {
                ...tx,
                title: `Withdrawal Rejected (${target.providerLabel})`,
                detail: `${shouldRefund ? 'Refunded to wallet · ' : ''}Reason: ${opts.reason || 'Rejected by admin'}`,
                method: shouldRefund ? 'Refunded' : 'Rejected',
              };
        });
        const notifEntry: FarmNotification = {
          id: `notif-wd-${status.toLowerCase()}-${id}`,
          title:
            status === 'Approved'
              ? 'Withdrawal Paid!'
              : `Withdrawal Rejected (${formatRupees(target.amount)})`,
          body:
            status === 'Approved'
              ? `${formatRupees(target.amount)} sent to ${target.providerLabel} (${target.accountNumber})${opts.payoutRef ? ` · Ref: ${opts.payoutRef}` : ''}.`
              : `Reason: ${opts.reason || 'Rejected by admin'}. ${shouldRefund ? 'Refunded to wallet.' : 'Please contact support.'}`,
          time: 'Just now',
          read: false,
          targetScreen: 'withdraw',
        };
        const nextNotifs = cleanRemote.notifications.some((n) => n.id === notifEntry.id)
          ? cleanRemote.notifications
          : [notifEntry, ...cleanRemote.notifications];
        const nextAuditLogs = opts.auditLog
          ? [opts.auditLog, ...(cleanRemote.auditLogs ?? [])]
          : cleanRemote.auditLogs;

        return stripUndefinedDeep({
          ...cleanRemote,
          walletBalance: nextRootWallet,
          totalWithdrawn: nextRootWithdrawn,
          adminUsers: nextUsers,
          withdrawalRequests: nextWds,
          adminWithdrawals: nextAdminWds,
          transactions: nextTxs,
          notifications: nextNotifs,
          auditLogs: nextAuditLogs,
        });
      };

      try {
        try {
          await runTransaction(db, async (tx) => {
            const snap = await tx.get(stateDocRef);
            if (!snap.exists()) return;
            const rawPayload = (snap.data() as { payload?: FarmState })?.payload;
            if (!rawPayload || !Array.isArray(rawPayload.plans)) return;
            const nextPayload = applyDecision(rawPayload);
            if (!nextPayload) return;
            const { coopSecondsRemaining: _skip, ...fpObj } = nextPayload;
            lastCloudStateFingerprintRef.current = JSON.stringify(fpObj);
            tx.set(stateDocRef, { payload: nextPayload, updatedAt: Date.now() }, { merge: true });
          });
        } catch {
          const snap = await getDoc(stateDocRef);
          if (!snap.exists()) throw new Error('Cloud state missing.');
          const rawPayload = (snap.data() as { payload?: FarmState })?.payload;
          if (!rawPayload || !Array.isArray(rawPayload.plans)) {
            throw new Error('Cloud state is invalid.');
          }
          const nextPayload = applyDecision(rawPayload);
          if (nextPayload) {
            const { coopSecondsRemaining: _skip, ...fpObj } = nextPayload;
            lastCloudStateFingerprintRef.current = JSON.stringify(fpObj);
            await setDoc(stateDocRef, { payload: nextPayload, updatedAt: Date.now() }, { merge: true });
          }
        }
        pendingWithdrawalDecisionsRef.current.delete(id);
        return { ok: true, username: resolvedUsername, amount: resolvedAmount };
      } catch (error) {
        pendingWithdrawalDecisionsRef.current.delete(id);
        const msg = error instanceof Error ? error.message : String(error);
        logFirestoreSyncError(error, OperationType.WRITE, 'app_state/global');
        return { ok: false, error: msg };
      }
    },
    []
  );

  const refreshCloudData = useCallback(async (): Promise<{ users: number; error?: string }> => {
    try {
      const accountsDocRef = doc(db, 'accounts', 'registry');
      const stateDocRef = doc(db, 'app_state', 'global');

      // Flush any unsent local signups before reading
      if (pendingLocalAccountsRef.current.length > 0 && pendingLocalUsersRef.current.length > 0) {
        const queuedAccs = [...pendingLocalAccountsRef.current];
        for (const acc of queuedAccs) {
          const usr = pendingLocalUsersRef.current.find(
            (u) => u.username.trim().toLowerCase() === acc.username.trim().toLowerCase()
          );
          const al =
            pendingLocalAlertsRef.current.find(
              (a) => (a.username ?? '').trim().toLowerCase() === acc.username.trim().toLowerCase()
            ) ?? {
              id: `alert-usr-${acc.username}-${Date.now()}`,
              kind: 'new_user' as const,
              title: 'New Verified User Joined',
              detail: `${acc.displayName} (@${acc.username}) · ${acc.phone} · ${acc.email} · Ref @${acc.referredBy}`,
              username: acc.username,
              targetPage: 'users' as const,
              read: false,
              timestamp: formatNowTimestamp(),
            };
          if (usr) {
            await persistNewSignupToCloud(acc, usr, al);
          }
        }
      }

      const [accSnap, stSnap] = await Promise.all([
        getDoc(accountsDocRef),
        getDoc(stateDocRef),
      ]);

      let mergedAccs = accountsRef.current;
      if (accSnap.exists()) {
        accountsCloudReadyRef.current = true;
        const remoteList = (accSnap.data() as { list?: LocalAccount[] })?.list;
        if (Array.isArray(remoteList)) {
          mergedAccs = mergeAccountLists(
            [...pendingLocalAccountsRef.current, ...accountsRef.current],
            remoteList
          );
          accountsRef.current = mergedAccs;
          isExternalAccountsSyncRef.current = true;
          isCloudAccountsIncomingRef.current = true;
          lastCloudAccountsFingerprintRef.current = JSON.stringify(ensureOwnerAccount(remoteList));
          setAccounts(mergedAccs);
        }
      }

      let totalRealUsers = 0;
      if (stSnap.exists()) {
        stateCloudReadyRef.current = true;
        const rawPayload = (stSnap.data() as { payload?: FarmState })?.payload;
        if (rawPayload && Array.isArray(rawPayload.plans)) {
          const cleanNext = sanitizeFarmState(rawPayload);
          // Clear any pending deposit decision once Firestore confirms it
          [...cleanNext.depositRequests, ...cleanNext.adminDeposits].forEach((d) => {
            const dec = pendingDepositDecisionsRef.current.get(d.id);
            if (dec && d.status === dec.status) {
              pendingDepositDecisionsRef.current.delete(d.id);
            }
          });
          pendingLocalDepositsRef.current = pendingLocalDepositsRef.current.filter(
            (ld) => !cleanNext.depositRequests.some((d) => d.id === ld.id)
          );
          [...cleanNext.withdrawalRequests, ...cleanNext.adminWithdrawals].forEach((w) => {
            const dec = pendingWithdrawalDecisionsRef.current.get(w.id);
            if (dec && w.status === dec.status) {
              pendingWithdrawalDecisionsRef.current.delete(w.id);
            }
          });
          pendingLocalWithdrawalsRef.current = pendingLocalWithdrawalsRef.current.filter(
            (lw) => !cleanNext.withdrawalRequests.some((w) => w.id === lw.id)
          );
          pendingLocalPlansRef.current = pendingLocalPlansRef.current.filter(
            (lp) => !cleanNext.plans.some((p) => p.id === lp.id)
          );
          pendingLocalTransactionsRef.current = pendingLocalTransactionsRef.current.filter(
            (lt) => !cleanNext.transactions.some((t) => t.id === lt.id)
          );
          const mergedUsers = mergeAdminUsers(
            cleanNext.adminUsers,
            [...pendingLocalUsersRef.current],
            mergedAccs
          );
          totalRealUsers = mergedUsers.length;
          isExternalStateSyncRef.current = true;
          isCloudStateIncomingRef.current = true;
          setState((prev) => {
            const mergedFinalUsers = mergeAdminUsers(
              cleanNext.adminUsers,
              [...pendingLocalUsersRef.current, ...prev.adminUsers],
              mergedAccs
            );
            const finalDeposits = mergeDepositLists(
              cleanNext.depositRequests,
              pendingLocalDepositsRef.current,
              pendingDepositDecisionsRef.current
            );
            const reconciled = reconcileApprovedDepositsIntoUsers(
              mergedFinalUsers,
              finalDeposits,
              cleanNext.profile
            );
            const finalUsers = reconciled.users;
            const finalAdminDeposits = mergeAdminDepositLists(
              cleanNext.adminDeposits,
              prev.adminDeposits,
              pendingDepositDecisionsRef.current
            );
            const finalWithdrawals = mergeWithdrawalLists(
              cleanNext.withdrawalRequests,
              pendingLocalWithdrawalsRef.current,
              pendingWithdrawalDecisionsRef.current
            );
            const finalAdminWithdrawals = mergeAdminWithdrawalLists(
              cleanNext.adminWithdrawals,
              prev.adminWithdrawals,
              pendingWithdrawalDecisionsRef.current
            );
            const finalPlans = mergeHenPlans(
              mergeHenPlans(pendingLocalPlansRef.current, cleanNext.plans),
              prev.plans
            );
            const finalTxs = mergeTransactions(
              mergeTransactions(pendingLocalTransactionsRef.current, cleanNext.transactions),
              prev.transactions
            );
            totalRealUsers = finalUsers.length;
            const activeUname = sessionUsernameRef.current;
            const activeAcc = activeUname
              ? mergedAccs.find(
                  (a) => a.username.trim().toLowerCase() === activeUname.trim().toLowerCase()
                )
              : null;
            const baseNext: FarmState = {
              ...cleanNext,
              plans: finalPlans,
              transactions: finalTxs,
              depositRequests: finalDeposits,
              adminDeposits: finalAdminDeposits,
              withdrawalRequests: finalWithdrawals,
              adminWithdrawals: finalAdminWithdrawals,
              profile: activeAcc
                ? {
                    ...cleanNext.profile,
                    username: activeAcc.username,
                    displayName: activeAcc.displayName,
                    email: activeAcc.email,
                    phone: activeAcc.phone,
                    referredBy: activeAcc.referredBy,
                    joinedDate: activeAcc.joinedDate,
                  }
                : cleanNext.profile,
              referrals: activeAcc
                ? {
                    ...cleanNext.referrals,
                    inviteUrl: buildReferralInviteUrl(activeAcc.username),
                  }
                : cleanNext.referrals,
              adminUsers: finalUsers,
              coopSecondsRemaining: prev.coopSecondsRemaining,
            };
            const withBonus = reconcileDepositAndReferralBonusEggs(baseNext).state;
            const withRecovered = reconcileLostHenPurchases(withBonus).state;
            return withRecovered;
          });
          if (hasPendingMorningEggDrop(cleanNext, Date.now())) {
            void persistMorningEggsToCloud(Date.now());
          }
        }
      } else {
        setState((prev) => {
          const finalUsers = mergeAdminUsers(
            prev.adminUsers,
            pendingLocalUsersRef.current,
            mergedAccs
          );
          totalRealUsers = finalUsers.length;
          return { ...prev, adminUsers: finalUsers };
        });
      }

      return { users: totalRealUsers };
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      logFirestoreSyncError(error, OperationType.GET, 'app_state/global');
      return { users: 0, error: msg };
    }
  }, [persistMorningEggsToCloud, persistNewSignupToCloud]);

  // Retry syncing queued signups automatically whenever the browser comes back online
  useEffect(() => {
    const onOnline = () => {
      void refreshCloudData();
    };
    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
  }, [refreshCloudData]);

  // Connect to owner's Firebase Firestore (eggbazar-4bf04) for real-time cross-device sync
  useEffect(() => {
    void testFirestoreConnection();

    const stateDocRef = doc(db, 'app_state', 'global');
    const accountsDocRef = doc(db, 'accounts', 'registry');

    const unsubState = onSnapshot(
      stateDocRef,
      (snap) => {
        stateCloudReadyRef.current = true;
        if (!snap.exists()) {
          if (pendingDirtyStateRef.current) {
            pendingDirtyStateRef.current = false;
            setState((prev) => ({ ...prev }));
          }
          return;
        }
        const incoming = snap.data() as { payload?: FarmState };
        const rawNext = incoming?.payload;
        if (!rawNext || !Array.isArray(rawNext.plans)) return;

        const cleanNext = sanitizeFarmState(rawNext);
        const { coopSecondsRemaining: _skipRaw, ...restRaw } = rawNext;
        const { coopSecondsRemaining: _skipClean, ...restClean } = cleanNext;
        const rawFp = JSON.stringify(restRaw);
        const fp = JSON.stringify(restClean);
        const hadDummyData = rawFp !== fp;

        // Clear confirmed pending local deposits and decisions from remote snapshot
        [...cleanNext.depositRequests, ...cleanNext.adminDeposits].forEach((d) => {
          const dec = pendingDepositDecisionsRef.current.get(d.id);
          if (dec && d.status === dec.status) {
            pendingDepositDecisionsRef.current.delete(d.id);
          }
        });
        pendingLocalDepositsRef.current = pendingLocalDepositsRef.current.filter(
          (ld) => !cleanNext.depositRequests.some((d) => d.id === ld.id)
        );
        [...cleanNext.withdrawalRequests, ...cleanNext.adminWithdrawals].forEach((w) => {
          const dec = pendingWithdrawalDecisionsRef.current.get(w.id);
          if (dec && w.status === dec.status) {
            pendingWithdrawalDecisionsRef.current.delete(w.id);
          }
        });
        pendingLocalWithdrawalsRef.current = pendingLocalWithdrawalsRef.current.filter(
          (lw) => !cleanNext.withdrawalRequests.some((w) => w.id === lw.id)
        );
        pendingLocalPlansRef.current = pendingLocalPlansRef.current.filter(
          (lp) => !cleanNext.plans.some((p) => p.id === lp.id)
        );
        pendingLocalTransactionsRef.current = pendingLocalTransactionsRef.current.filter(
          (lt) => !cleanNext.transactions.some((t) => t.id === lt.id)
        );
        const hasPendingDepositWork =
          pendingLocalDepositsRef.current.length > 0 ||
          pendingDepositDecisionsRef.current.size > 0 ||
          pendingLocalWithdrawalsRef.current.length > 0 ||
          pendingWithdrawalDecisionsRef.current.size > 0 ||
          pendingLocalPlansRef.current.length > 0 ||
          pendingLocalTransactionsRef.current.length > 0;

        const hasMissingApprovedCredit =
          reconcileApprovedDepositsIntoUsers(
            cleanNext.adminUsers,
            cleanNext.depositRequests,
            cleanNext.profile
          ).changed ||
          reconcileDepositAndReferralBonusEggs(cleanNext).changed ||
          reconcileLostHenPurchases(cleanNext).changed;

        if (hasPendingMorningEggDrop(cleanNext, Date.now()) && sessionUsernameRef.current) {
          void persistMorningEggsToCloud(Date.now());
        }

        if (
          !hadDummyData &&
          pendingLocalUsersRef.current.length === 0 &&
          !hasPendingDepositWork &&
          !hasMissingApprovedCredit &&
          fp === lastCloudStateFingerprintRef.current
        ) {
          return;
        }

        const newestAlert = cleanNext.adminLiveAlerts?.[0];
        const isBrandNewAlert =
          Boolean(newestAlert) &&
          newestAlert!.id !== latestAlertIdRef.current &&
          !newestAlert!.read;
        latestAlertIdRef.current = newestAlert?.id ?? null;

        if (
          !hadDummyData &&
          pendingLocalUsersRef.current.length === 0 &&
          !hasPendingDepositWork &&
          !hasMissingApprovedCredit
        ) {
          // Only suppress echoing back when Firestore was already clean and no pending signup/deposit/heal needs merging
          lastCloudStateFingerprintRef.current = fp;
          isCloudStateIncomingRef.current = true;
          isExternalStateSyncRef.current = true;
        }
        setState((prev) => {
          const allKnownAccounts = mergeAccountLists(
            pendingLocalAccountsRef.current,
            accountsRef.current
          );
          const mergedRawUsers = mergeAdminUsers(
            cleanNext.adminUsers,
            [...pendingLocalUsersRef.current, ...prev.adminUsers],
            allKnownAccounts
          );
          const mergedDeposits = mergeDepositLists(
            cleanNext.depositRequests,
            pendingLocalDepositsRef.current,
            pendingDepositDecisionsRef.current
          );
          const mergedUsers = reconcileApprovedDepositsIntoUsers(
            mergedRawUsers,
            mergedDeposits,
            cleanNext.profile
          ).users;
          const mergedAdminDeposits = mergeAdminDepositLists(
            cleanNext.adminDeposits,
            prev.adminDeposits,
            pendingDepositDecisionsRef.current
          );
          const mergedWithdrawals = mergeWithdrawalLists(
            cleanNext.withdrawalRequests,
            pendingLocalWithdrawalsRef.current,
            pendingWithdrawalDecisionsRef.current
          );
          const mergedAdminWithdrawals = mergeAdminWithdrawalLists(
            cleanNext.adminWithdrawals,
            prev.adminWithdrawals,
            pendingWithdrawalDecisionsRef.current
          );
          const mergedPlans = mergeHenPlans(
            mergeHenPlans(pendingLocalPlansRef.current, cleanNext.plans),
            prev.plans
          );
          const mergedTxs = mergeTransactions(
            mergeTransactions(pendingLocalTransactionsRef.current, cleanNext.transactions),
            prev.transactions
          );
          const existingAlertIds = new Set(
            (cleanNext.adminLiveAlerts ?? []).map((a) => a.id)
          );
          const missingPendingAlerts = pendingLocalAlertsRef.current.filter(
            (a) => !existingAlertIds.has(a.id)
          );
          const mergedAlerts = [
            ...missingPendingAlerts,
            ...(cleanNext.adminLiveAlerts ?? []),
          ].slice(0, 50);

          // Keep the active logged-in user's identity intact if another device pushed state
          const activeUname = sessionUsernameRef.current;
          const activeAcc = activeUname
            ? allKnownAccounts.find(
                (a) => a.username.trim().toLowerCase() === activeUname.trim().toLowerCase()
              )
            : null;
          const keepProfile = activeAcc
            ? {
                ...cleanNext.profile,
                username: activeAcc.username,
                displayName: activeAcc.displayName,
                email: activeAcc.email,
                phone: activeAcc.phone,
                referredBy: activeAcc.referredBy,
                joinedDate: activeAcc.joinedDate,
              }
            : cleanNext.profile;
          const keepReferrals = activeAcc
            ? {
                ...cleanNext.referrals,
                inviteUrl: buildReferralInviteUrl(activeAcc.username),
              }
            : cleanNext.referrals;

          const nextSnapshotState: FarmState = {
            ...cleanNext,
            plans: mergedPlans,
            transactions: mergedTxs,
            depositRequests: mergedDeposits,
            adminDeposits: mergedAdminDeposits,
            withdrawalRequests: mergedWithdrawals,
            adminWithdrawals: mergedAdminWithdrawals,
            profile: keepProfile,
            referrals: keepReferrals,
            adminUsers: mergedUsers,
            adminLiveAlerts: mergedAlerts,
            coopSecondsRemaining: prev.coopSecondsRemaining,
          };
          const withBonus = reconcileDepositAndReferralBonusEggs(nextSnapshotState).state;
          const withRecovered = reconcileLostHenPurchases(withBonus).state;
          return withRecovered;
        });

        if (isBrandNewAlert && newestAlert) {
          setToast({
            id: Date.now() + Math.floor(Math.random() * 1000),
            message: `${newestAlert.title}: ${newestAlert.detail}`,
            tone: 'info',
          });
        }
      },
      (error) => {
        logFirestoreSyncError(error, OperationType.GET, 'app_state/global');
      }
    );

    const unsubAccounts = onSnapshot(
      accountsDocRef,
      (snap) => {
        accountsCloudReadyRef.current = true;
        if (!snap.exists()) {
          if (pendingDirtyAccountsRef.current) {
            pendingDirtyAccountsRef.current = false;
            setAccounts((prev) => [...prev]);
          }
          return;
        }
        const incoming = snap.data() as { list?: LocalAccount[] };
        const next = incoming?.list;
        if (!Array.isArray(next)) return;

        const merged = mergeAccountLists(
          [...pendingLocalAccountsRef.current, ...accountsRef.current],
          next
        );
        const fp = JSON.stringify(merged);
        const remoteFp = JSON.stringify(ensureOwnerAccount(next));
        if (fp === lastCloudAccountsFingerprintRef.current && fp === remoteFp) return;

        if (fp === remoteFp) {
          lastCloudAccountsFingerprintRef.current = fp;
          isCloudAccountsIncomingRef.current = true;
          isExternalAccountsSyncRef.current = true;
        }
        accountsRef.current = merged;
        setAccounts(merged);

        // Immediately reconcile any real accounts missing from state.adminUsers
        setState((prev) => {
          const nextUsers = mergeAdminUsers(prev.adminUsers, pendingLocalUsersRef.current, merged);
          if (
            nextUsers.length === prev.adminUsers.length &&
            nextUsers.every((u, i) => {
              const p = prev.adminUsers[i];
              return (
                p &&
                p.username === u.username &&
                p.referredBy === u.referredBy &&
                (p.referralJoinsL1 ?? 0) === (u.referralJoinsL1 ?? 0)
              );
            })
          ) {
            return prev;
          }
          return { ...prev, adminUsers: nextUsers };
        });
      },
      (error) => {
        logFirestoreSyncError(error, OperationType.GET, 'accounts/registry');
      }
    );

    return () => {
      unsubState();
      unsubAccounts();
    };
  }, []);

  // Set up cross-tab real-time channel so Admin Panel & User Panel stay 100% live in sync
  useEffect(() => {
    const applyIncomingState = (raw: string | null) => {
      if (!raw) return;
      try {
        const rawNext = JSON.parse(raw) as FarmState;
        if (!rawNext || !Array.isArray(rawNext.plans)) return;
        const next = sanitizeFarmState(rawNext);
        const newestAlert = next.adminLiveAlerts?.[0];
        const isBrandNewAlert =
          Boolean(newestAlert) && newestAlert!.id !== latestAlertIdRef.current && !newestAlert!.read;
        latestAlertIdRef.current = newestAlert?.id ?? null;
        isExternalStateSyncRef.current = true;
        setState((prev) => ({
          ...next,
          adminUsers: mergeAdminUsers(
            next.adminUsers,
            [...pendingLocalUsersRef.current, ...prev.adminUsers],
            accountsRef.current
          ),
        }));
        if (isBrandNewAlert && newestAlert) {
          setToast({
            id: Date.now() + Math.floor(Math.random() * 1000),
            message: `${newestAlert.title}: ${newestAlert.detail}`,
            tone: 'info',
          });
        }
      } catch {
        // Ignore malformed external payload
      }
    };

    const applyIncomingAccounts = (raw: string | null) => {
      if (!raw) return;
      try {
        const next = JSON.parse(raw) as LocalAccount[];
        if (!Array.isArray(next)) return;
        isExternalAccountsSyncRef.current = true;
        setAccounts((prev) =>
          mergeAccountLists([...pendingLocalAccountsRef.current, ...prev], next)
        );
      } catch {
        // Ignore
      }
    };

    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) applyIncomingState(e.newValue);
      if (e.key === ACCOUNTS_KEY) applyIncomingAccounts(e.newValue);
    };
    window.addEventListener('storage', onStorage);

    let channel: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== 'undefined') {
      try {
        channel = new BroadcastChannel(SYNC_CHANNEL_NAME);
        channelRef.current = channel;
        channel.onmessage = (event) => {
          const data = event.data as { type?: string; raw?: string } | null;
          if (!data?.type || !data.raw) return;
          if (data.type === 'STATE_UPDATE') applyIncomingState(data.raw);
          if (data.type === 'ACCOUNTS_UPDATE') applyIncomingAccounts(data.raw);
        };
      } catch {
        // Ignore restricted BroadcastChannel environments
      }
    }

    return () => {
      window.removeEventListener('storage', onStorage);
      channel?.close();
      channelRef.current = null;
    };
  }, []);

  useEffect(() => {
    latestAlertIdRef.current = state.adminLiveAlerts?.[0]?.id ?? null;
    if (isExternalStateSyncRef.current) {
      isExternalStateSyncRef.current = false;
      isCloudStateIncomingRef.current = false;
      return;
    }
    try {
      const serialized = JSON.stringify(state);
      localStorage.setItem(STORAGE_KEY, serialized);
      channelRef.current?.postMessage({ type: 'STATE_UPDATE', raw: serialized });
    } catch {
      // Ignore storage quota errors gracefully
    }

    if (isCloudStateIncomingRef.current) {
      isCloudStateIncomingRef.current = false;
      return;
    }

    // Guest / logged-out sessions are strictly read-only and must never write global state to Firestore
    if (!sessionUsernameRef.current) return;

    // Debounced Firestore sync excluding 1s countdown ticks to preserve write quota
    const { coopSecondsRemaining: _skipSec, ...persistable } = state;
    const fp = JSON.stringify(persistable);
    if (fp === lastCloudStateFingerprintRef.current) return;

    const timer = window.setTimeout(() => {
      if (!stateCloudReadyRef.current || !sessionUsernameRef.current) {
        pendingDirtyStateRef.current = true;
        return;
      }
      pendingDirtyStateRef.current = false;
      const stateDocRef = doc(db, 'app_state', 'global');
      const cleanedLocal = stripUndefinedDeep(persistable);
      void (async () => {
        try {
          await runTransaction(db, async (tx) => {
            const snap = await tx.get(stateDocRef);
            const remotePayload = snap.exists()
              ? ((snap.data() as { payload?: FarmState })?.payload ?? null)
              : null;
            const mergedUsers = remotePayload
              ? mergeAdminUsers(
                  cleanedLocal.adminUsers ?? [],
                  [...pendingLocalUsersRef.current, ...(remotePayload.adminUsers ?? [])],
                  accountsRef.current
                )
              : cleanedLocal.adminUsers ?? [];
            const remoteAlerts = Array.isArray(remotePayload?.adminLiveAlerts)
              ? remotePayload!.adminLiveAlerts
              : [];
            const alertIds = new Set((cleanedLocal.adminLiveAlerts ?? []).map((a) => a.id));
            const mergedAlerts = [
              ...(cleanedLocal.adminLiveAlerts ?? []),
              ...remoteAlerts.filter((a) => !alertIds.has(a.id)),
            ].slice(0, 50);
            const emptyDecisions = new Map<
              string,
              { status: 'Approved' | 'Rejected'; reviewedAt: string; rejectReason?: string; username?: string }
            >();
            // Only atomic persistDepositDecisionToCloud may flip Pending -> Approved/Rejected in Firestore
            const mergedDeposits = mergeDepositLists(
              remotePayload?.depositRequests ?? [],
              [...pendingLocalDepositsRef.current, ...(cleanedLocal.depositRequests ?? [])].filter(
                (d) => !pendingDepositDecisionsRef.current.has(d.id)
              ),
              emptyDecisions
            );
            const mergedAdminDeposits = mergeAdminDepositLists(
              remotePayload?.adminDeposits ?? [],
              (cleanedLocal.adminDeposits ?? []).filter(
                (d) => !pendingDepositDecisionsRef.current.has(d.id)
              ),
              emptyDecisions
            );
            const emptyWdDecisions = new Map<
              string,
              { status: 'Approved' | 'Rejected'; reviewedAt: string; payoutRef?: string; rejectReason?: string; username?: string }
            >();
            const mergedWithdrawals = mergeWithdrawalLists(
              remotePayload?.withdrawalRequests ?? [],
              [...pendingLocalWithdrawalsRef.current, ...(cleanedLocal.withdrawalRequests ?? [])].filter(
                (w) => !pendingWithdrawalDecisionsRef.current.has(w.id)
              ),
              emptyWdDecisions
            );
            const mergedAdminWithdrawals = mergeAdminWithdrawalLists(
              remotePayload?.adminWithdrawals ?? [],
              (cleanedLocal.adminWithdrawals ?? []).filter(
                (w) => !pendingWithdrawalDecisionsRef.current.has(w.id)
              ),
              emptyWdDecisions
            );
            const healedUsers = reconcileApprovedDepositsIntoUsers(
              mergedUsers,
              mergedDeposits,
              remotePayload?.profile ?? cleanedLocal.profile
            ).users;
            const isNonOwnerSession =
              !sessionUsernameRef.current || !isOwnerUsername(sessionUsernameRef.current);
            const protectedGlobal =
              isNonOwnerSession && remotePayload
                ? {
                    profile: remotePayload.profile,
                    walletBalance: remotePayload.walletBalance,
                    totalWithdrawn: remotePayload.totalWithdrawn,
                    eggsSold: remotePayload.eggsSold,
                    referrals: remotePayload.referrals,
                    adminSettings: remotePayload.adminSettings,
                    depositAccounts: remotePayload.depositAccounts,
                    henCatalog: remotePayload.henCatalog,
                    henUnitPrice: remotePayload.henUnitPrice,
                    desiHenUnitPrice: remotePayload.desiHenUnitPrice,
                    eggRate: remotePayload.eggRate,
                    desiEggRate: remotePayload.desiEggRate,
                    announcements: remotePayload.announcements,
                    adminAccounts: remotePayload.adminAccounts,
                    payoutAccounts: remotePayload.payoutAccounts,
                  }
                : {};
            const mergedPlans = mergeHenPlans(
              mergeHenPlans(pendingLocalPlansRef.current, cleanedLocal.plans ?? []),
              remotePayload?.plans ?? []
            );
            const mergedTxs = mergeTransactions(
              mergeTransactions(
                pendingLocalTransactionsRef.current,
                cleanedLocal.transactions ?? []
              ),
              remotePayload?.transactions ?? []
            );
            const withBonus = reconcileDepositAndReferralBonusEggs({
              ...cleanedLocal,
              ...protectedGlobal,
              plans: mergedPlans,
              transactions: mergedTxs,
              depositRequests: mergedDeposits,
              adminDeposits: mergedAdminDeposits,
              withdrawalRequests: mergedWithdrawals,
              adminWithdrawals: mergedAdminWithdrawals,
              adminUsers: healedUsers,
              adminLiveAlerts: mergedAlerts,
            } as FarmState).state;
            const reconciledPayload = reconcileLostHenPurchases(withBonus).state;
            const finalPayload = stripUndefinedDeep(reconciledPayload);
            lastCloudStateFingerprintRef.current = JSON.stringify(finalPayload);
            tx.set(stateDocRef, { payload: finalPayload, updatedAt: Date.now() }, { merge: true });
          });
        } catch {
          try {
            const snap = await getDoc(stateDocRef).catch(() => null);
            const remotePayload =
              snap && snap.exists()
                ? ((snap.data() as { payload?: FarmState })?.payload ?? null)
                : null;
            const mergedUsers = remotePayload
              ? mergeAdminUsers(
                  cleanedLocal.adminUsers ?? [],
                  [...pendingLocalUsersRef.current, ...(remotePayload.adminUsers ?? [])],
                  accountsRef.current
                )
              : cleanedLocal.adminUsers ?? [];
            const emptyDecisions = new Map<
              string,
              { status: 'Approved' | 'Rejected'; reviewedAt: string; rejectReason?: string; username?: string }
            >();
            const mergedDeposits = mergeDepositLists(
              remotePayload?.depositRequests ?? [],
              [...pendingLocalDepositsRef.current, ...(cleanedLocal.depositRequests ?? [])].filter(
                (d) => !pendingDepositDecisionsRef.current.has(d.id)
              ),
              emptyDecisions
            );
            const mergedAdminDeposits = mergeAdminDepositLists(
              remotePayload?.adminDeposits ?? [],
              (cleanedLocal.adminDeposits ?? []).filter(
                (d) => !pendingDepositDecisionsRef.current.has(d.id)
              ),
              emptyDecisions
            );
            const emptyWdDecisions = new Map<
              string,
              { status: 'Approved' | 'Rejected'; reviewedAt: string; payoutRef?: string; rejectReason?: string; username?: string }
            >();
            const mergedWithdrawals = mergeWithdrawalLists(
              remotePayload?.withdrawalRequests ?? [],
              [...pendingLocalWithdrawalsRef.current, ...(cleanedLocal.withdrawalRequests ?? [])].filter(
                (w) => !pendingWithdrawalDecisionsRef.current.has(w.id)
              ),
              emptyWdDecisions
            );
            const mergedAdminWithdrawals = mergeAdminWithdrawalLists(
              remotePayload?.adminWithdrawals ?? [],
              (cleanedLocal.adminWithdrawals ?? []).filter(
                (w) => !pendingWithdrawalDecisionsRef.current.has(w.id)
              ),
              emptyWdDecisions
            );
            const healedUsers = reconcileApprovedDepositsIntoUsers(
              mergedUsers,
              mergedDeposits,
              remotePayload?.profile ?? cleanedLocal.profile
            ).users;
            const isNonOwnerSession =
              !sessionUsernameRef.current || !isOwnerUsername(sessionUsernameRef.current);
            const protectedGlobal =
              isNonOwnerSession && remotePayload
                ? {
                    profile: remotePayload.profile,
                    walletBalance: remotePayload.walletBalance,
                    totalWithdrawn: remotePayload.totalWithdrawn,
                    eggsSold: remotePayload.eggsSold,
                    referrals: remotePayload.referrals,
                    adminSettings: remotePayload.adminSettings,
                    depositAccounts: remotePayload.depositAccounts,
                    henCatalog: remotePayload.henCatalog,
                    henUnitPrice: remotePayload.henUnitPrice,
                    desiHenUnitPrice: remotePayload.desiHenUnitPrice,
                    eggRate: remotePayload.eggRate,
                    desiEggRate: remotePayload.desiEggRate,
                    announcements: remotePayload.announcements,
                    adminAccounts: remotePayload.adminAccounts,
                    payoutAccounts: remotePayload.payoutAccounts,
                  }
                : {};
            const mergedPlans = mergeHenPlans(
              mergeHenPlans(pendingLocalPlansRef.current, cleanedLocal.plans ?? []),
              remotePayload?.plans ?? []
            );
            const mergedTxs = mergeTransactions(
              mergeTransactions(
                pendingLocalTransactionsRef.current,
                cleanedLocal.transactions ?? []
              ),
              remotePayload?.transactions ?? []
            );
            const withBonus = reconcileDepositAndReferralBonusEggs({
              ...cleanedLocal,
              ...protectedGlobal,
              plans: mergedPlans,
              transactions: mergedTxs,
              depositRequests: mergedDeposits,
              adminDeposits: mergedAdminDeposits,
              withdrawalRequests: mergedWithdrawals,
              adminWithdrawals: mergedAdminWithdrawals,
              adminUsers: healedUsers,
            } as FarmState).state;
            const reconciledPayload = reconcileLostHenPurchases(withBonus).state;
            const finalPayload = stripUndefinedDeep(reconciledPayload);
            lastCloudStateFingerprintRef.current = JSON.stringify(finalPayload);
            await setDoc(stateDocRef, { payload: finalPayload, updatedAt: Date.now() }, { merge: true });
          } catch (error) {
            pendingDirtyStateRef.current = true;
            logFirestoreSyncError(error, OperationType.WRITE, 'app_state/global');
          }
        }
      })();
    }, 1200);

    return () => window.clearTimeout(timer);
  }, [state]);

  useEffect(() => {
    if (isExternalAccountsSyncRef.current) {
      isExternalAccountsSyncRef.current = false;
      isCloudAccountsIncomingRef.current = false;
      return;
    }
    try {
      const serialized = JSON.stringify(accounts);
      localStorage.setItem(ACCOUNTS_KEY, serialized);
      channelRef.current?.postMessage({ type: 'ACCOUNTS_UPDATE', raw: serialized });
    } catch {
      // Ignore
    }

    if (isCloudAccountsIncomingRef.current) {
      isCloudAccountsIncomingRef.current = false;
      return;
    }

    const fp = JSON.stringify(accounts);
    if (fp === lastCloudAccountsFingerprintRef.current) return;

    const timer = window.setTimeout(() => {
      if (!accountsCloudReadyRef.current) {
        pendingDirtyAccountsRef.current = true;
        return;
      }
      pendingDirtyAccountsRef.current = false;
      const accountsDocRef = doc(db, 'accounts', 'registry');
      void (async () => {
        try {
          await runTransaction(db, async (tx) => {
            const snap = await tx.get(accountsDocRef);
            const existing = snap.exists()
              ? ((snap.data() as { list?: LocalAccount[] })?.list ?? [])
              : [];
            const merged = stripUndefinedDeep(
              mergeAccountLists([...pendingLocalAccountsRef.current, ...accounts], existing)
            );
            lastCloudAccountsFingerprintRef.current = JSON.stringify(merged);
            tx.set(accountsDocRef, { list: merged, updatedAt: Date.now() }, { merge: true });
          });
        } catch {
          try {
            const snap = await getDoc(accountsDocRef).catch(() => null);
            const existing =
              snap && snap.exists()
                ? ((snap.data() as { list?: LocalAccount[] })?.list ?? [])
                : [];
            const merged = stripUndefinedDeep(
              mergeAccountLists([...pendingLocalAccountsRef.current, ...accounts], existing)
            );
            lastCloudAccountsFingerprintRef.current = JSON.stringify(merged);
            await setDoc(accountsDocRef, { list: merged, updatedAt: Date.now() }, { merge: true });
          } catch (error) {
            pendingDirtyAccountsRef.current = true;
            logFirestoreSyncError(error, OperationType.WRITE, 'accounts/registry');
          }
        }
      })();
    }, 800);

    return () => window.clearTimeout(timer);
  }, [accounts]);

  useEffect(() => {
    try {
      if (sessionUsername) {
        localStorage.setItem(SESSION_KEY, sessionUsername);
      } else {
        localStorage.removeItem(SESSION_KEY);
      }
    } catch {
      // Ignore
    }
  }, [sessionUsername]);

  useEffect(() => {
    try {
      if (hasCompletedOnboarding) {
        localStorage.setItem(ONBOARDED_KEY, 'true');
      } else {
        localStorage.removeItem(ONBOARDED_KEY);
      }
    } catch {
      // Ignore
    }
  }, [hasCompletedOnboarding]);

  // Keep profile hydrated from active session account without triggering a cloud write on login/refresh
  useEffect(() => {
    if (!sessionUsername) return;
    const active = accounts.find(
      (a) => a.username.toLowerCase() === sessionUsername.toLowerCase()
    );
    if (!active) return;
    setState((prev) => {
      const nextInviteUrl = buildReferralInviteUrl(active.username);
      if (
        prev.profile.username.trim().toLowerCase() === active.username.toLowerCase() &&
        prev.referrals.inviteUrl === nextInviteUrl
      ) {
        return prev;
      }
      isCloudStateIncomingRef.current = true;
      return {
        ...prev,
        profile: {
          ...prev.profile,
          username: active.username,
          displayName: active.displayName,
          email: active.email,
          phone: active.phone,
          referredBy: active.referredBy,
          joinedDate: active.joinedDate,
        },
        referrals: {
          ...prev.referrals,
          inviteUrl: nextInviteUrl,
        },
      };
    });
  }, [accounts, sessionUsername]);

  // Align countdown to 06:00 AM PKT on initial load without ever running egg accrual on stale localStorage
  useEffect(() => {
    const nowMs = Date.now();
    setState((prev) => ({
      ...prev,
      coopSecondsRemaining: getSecondsUntilNextMorning(nowMs),
    }));
  }, []);

  // Live countdown to 06:00 AM PKT & atomic cloud morning egg laying (1 egg/hen/day, strictly once per PKT day)
  useEffect(() => {
    if (!sessionUsername) return;
    const timer = window.setInterval(() => {
      const nowMs = Date.now();
      const nextSec = getSecondsUntilNextMorning(nowMs);
      setState((prev) =>
        prev.coopSecondsRemaining === nextSec
          ? prev
          : { ...prev, coopSecondsRemaining: nextSec }
      );
      if (
        stateCloudReadyRef.current &&
        hasPendingMorningEggDrop(stateRef.current, nowMs)
      ) {
        void persistMorningEggsToCloud(nowMs);
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [persistMorningEggsToCloud, sessionUsername]);

  // Auto-dismiss toast
  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(t);
  }, [toast]);

  const showToast = useCallback(
    (message: string, tone: 'success' | 'info' | 'error' = 'success') => {
      setToast({ id: Date.now(), message, tone });
    },
    []
  );

  const dismissToast = useCallback(() => setToast(null), []);

  useEffect(() => {
    if (authStage === 'splash') return;
    try {
      sessionStorage.setItem(SPLASH_SEEN_KEY, 'true');
      sessionStorage.setItem(AUTH_STAGE_KEY, authStage);
    } catch {
      // Ignore
    }
  }, [authStage]);

  const finishSplash = useCallback(() => {
    try {
      sessionStorage.setItem(SPLASH_SEEN_KEY, 'true');
    } catch {
      // Ignore
    }
    if (replayPending) {
      setReplayPending(false);
      setAuthStage('onboarding');
    } else if (!sessionUsername && openedFromReferralRef && pendingReferralCode) {
      // Open Sign Up directly with the referrer's username pre-filled
      setAuthStage('signup');
    } else {
      // Show the full application professionally even before login (guest preview mode)
      setAuthStage('app');
    }
  }, [openedFromReferralRef, pendingReferralCode, replayPending, sessionUsername]);

  const completeOnboarding = useCallback((nextStage: 'login' | 'signup' = 'signup') => {
    setHasCompletedOnboarding(true);
    setReplayPending(false);
    setAuthStage(nextStage);
  }, []);

  const replayIntro = useCallback(() => {
    setReplayPending(true);
    setAuthStage('splash');
  }, []);

  const loginAttemptsRef = useRef<{ count: number; lockUntil: number }>({ count: 0, lockUntil: 0 });

  const isUsernameTaken = useCallback(
    (rawUsername: string) => {
      const clean = rawUsername.trim().toLowerCase();
      if (!clean) return false;
      if (clean === OWNER_ADMIN_ACCOUNT.username.toLowerCase()) return true;
      return (
        accounts.some((a) => a.username.toLowerCase() === clean) ||
        state.adminUsers.some((u) => u.username.toLowerCase() === clean)
      );
    },
    [accounts, state.adminUsers]
  );

  const login = useCallback(
    async (identifier: string, password: string): Promise<AuthResult> => {
      const now = Date.now();
      if (loginAttemptsRef.current.lockUntil > now) {
        const secs = Math.ceil((loginAttemptsRef.current.lockUntil - now) / 1000);
        return {
          ok: false,
          message: `Too many wrong login attempts. Please wait ${secs} seconds and try again.`,
        };
      }

      const rawId = identifier.trim();
      const cleanId = rawId.toLowerCase();
      const cleanDigits = normalizePhoneDigits(rawId);

      if (!rawId) {
        return { ok: false, message: 'Please enter your registered username, 11-digit number, or @gmail.com email.' };
      }
      if (rawId.includes('@') && !cleanId.endsWith('@gmail.com')) {
        return {
          ok: false,
          message: 'Invalid email! Only a valid registered @gmail.com address is allowed.',
        };
      }
      if (/^[\d\s\-()+]+$/.test(rawId) && cleanDigits.length !== 11) {
        return {
          ok: false,
          message: 'Invalid mobile number! Please enter your exact 11-digit mobile number.',
        };
      }
      if (!password || password.length < 6) {
        return { ok: false, message: 'Please enter your valid account password.' };
      }

      const matchAccount = (list: LocalAccount[]) =>
        list.find((acc) => {
          const accPhone = normalizePhoneDigits(acc.phone ?? '');
          return (
            acc.username.toLowerCase() === cleanId ||
            acc.email.toLowerCase() === cleanId ||
            (cleanDigits.length === 11 && accPhone === cleanDigits)
          );
        });

      let currentList = ensureOwnerAccount(
        mergeAccountLists(pendingLocalAccountsRef.current, accountsRef.current)
      );
      let found = matchAccount(currentList);

      // If not found locally, check live Firestore accounts/registry before failing
      if (!found) {
        try {
          const accSnap = await getDoc(doc(db, 'accounts', 'registry'));
          if (accSnap.exists()) {
            accountsCloudReadyRef.current = true;
            const remoteList = (accSnap.data() as { list?: LocalAccount[] })?.list;
            if (Array.isArray(remoteList)) {
              currentList = mergeAccountLists(currentList, remoteList);
              accountsRef.current = currentList;
              isExternalAccountsSyncRef.current = true;
              isCloudAccountsIncomingRef.current = true;
              setAccounts(currentList);
              found = matchAccount(currentList);
            }
          }
        } catch {
          // Proceed to orphan/credential check gracefully
        }
      }

      // Check if user profile exists in adminUsers but password record is missing from accounts/registry
      if (!found) {
        const matchOrphan = (users: AdminDirectoryUser[]) =>
          users.find((u) => {
            const uPhone = normalizePhoneDigits(u.phone ?? '');
            return (
              u.username.trim().toLowerCase() === cleanId ||
              u.email.trim().toLowerCase() === cleanId ||
              (cleanDigits.length === 11 && uPhone === cleanDigits)
            );
          });

        let orphan = matchOrphan(state.adminUsers);
        if (!orphan) {
          try {
            const stSnap = await getDoc(doc(db, 'app_state', 'global'));
            if (stSnap.exists()) {
              const rawPayload = (stSnap.data() as { payload?: FarmState })?.payload;
              if (rawPayload && Array.isArray(rawPayload.adminUsers)) {
                orphan = matchOrphan(rawPayload.adminUsers);
              }
            }
          } catch {
            // Ignore
          }
        }
        if (
          orphan &&
          orphan.username.trim().toLowerCase() !== OWNER_ADMIN_ACCOUNT.username.toLowerCase()
        ) {
          return {
            ok: false,
            needsPasswordRestore: true,
            restoreUsername: orphan.username,
            message:
              'Your account exists in EggBazaar, but its password record was cleared during an earlier sync glitch. Verify your username, @gmail.com email, and 11-digit phone below to set your password and log in.',
          };
        }
      }

      if (!found || found.passwordHash !== encodeLocalPass(password)) {
        loginAttemptsRef.current.count += 1;
        if (loginAttemptsRef.current.count >= 5) {
          loginAttemptsRef.current.lockUntil = Date.now() + 60_000;
          loginAttemptsRef.current.count = 0;
          return {
            ok: false,
            message: 'Account temporarily locked for 60 seconds after 5 failed login attempts.',
          };
        }
        const remaining = 5 - loginAttemptsRef.current.count;
        return {
          ok: false,
          message: `Invalid credentials! Real registered details required (${remaining} attempts left).`,
        };
      }

      loginAttemptsRef.current = { count: 0, lockUntil: 0 };

      const loggingInAsAdmin = state.adminAccounts.some(
        (adm) => adm.active && adm.email.trim().toLowerCase() === found!.email.trim().toLowerCase()
      );

      isCloudStateIncomingRef.current = true;
      setState((prev) => ({
        ...prev,
        profile: {
          ...prev.profile,
          username: found!.username,
          displayName: found!.displayName,
          email: found!.email,
          phone: found!.phone,
          referredBy: found!.referredBy,
          joinedDate: found!.joinedDate,
        },
        referrals: {
          ...prev.referrals,
          inviteUrl: buildReferralInviteUrl(found!.username),
        },
      }));
      setSessionUsername(found.username);
      setHasCompletedOnboarding(true);
      setAuthPrompt(null);
      setAdminRedirectPending(loggingInAsAdmin);
      setAuthStage('app');
      void refreshCloudData();
      showToast(
        loggingInAsAdmin
          ? `Welcome back, ${found.displayName}! Opening Admin Panel...`
          : `Welcome back, ${found.displayName}!`,
        'success'
      );
      return { ok: true, message: 'Signed in successfully.' };
    },
    [refreshCloudData, showToast, state.adminAccounts, state.adminUsers]
  );

  const restoreMissingAccountLogin = useCallback(
    async (payload: {
      username: string;
      email: string;
      phone: string;
      newPassword: string;
    }): Promise<AuthResult> => {
      const cleanUsername = payload.username.trim().replace(/^@/, '').toLowerCase();
      const cleanEmail = payload.email.trim().toLowerCase();
      const cleanDigits = normalizePhoneDigits(payload.phone);
      const pw = payload.newPassword;

      if (!cleanUsername || !cleanEmail || cleanDigits.length !== 11) {
        return {
          ok: false,
          message: 'Please enter your exact registered username, @gmail.com email, and 11-digit mobile number.',
        };
      }
      if (
        cleanUsername === OWNER_ADMIN_ACCOUNT.username.toLowerCase() ||
        cleanEmail === OWNER_ADMIN_ACCOUNT.email.toLowerCase()
      ) {
        return {
          ok: false,
          message: 'Owner admin account cannot use this restore option.',
        };
      }

      const hasMinLen = pw.length >= 8;
      const hasUpper = /[A-Z]/.test(pw);
      const hasLower = /[a-z]/.test(pw);
      const hasNumber = /\d/.test(pw);
      const hasSymbol = /[^A-Za-z0-9]/.test(pw);
      if (!hasMinLen || !hasUpper || !hasLower || !hasNumber || !hasSymbol) {
        return {
          ok: false,
          message:
            'Weak password! Use at least 8 characters with uppercase (A-Z), lowercase (a-z), a number (0-9), and a symbol (@#$%!).',
        };
      }

      const accountsDocRef = doc(db, 'accounts', 'registry');
      const stateDocRef = doc(db, 'app_state', 'global');
      let remoteAccounts: LocalAccount[] = [];
      let directoryUsers: AdminDirectoryUser[] = [...state.adminUsers];

      try {
        const [accSnap, stSnap] = await Promise.all([
          getDoc(accountsDocRef),
          getDoc(stateDocRef),
        ]);
        if (accSnap.exists()) {
          const list = (accSnap.data() as { list?: LocalAccount[] })?.list;
          if (Array.isArray(list)) remoteAccounts = list;
        }
        if (stSnap.exists()) {
          const rawPayload = (stSnap.data() as { payload?: FarmState })?.payload;
          if (rawPayload && Array.isArray(rawPayload.adminUsers)) {
            directoryUsers = mergeAdminUsers(rawPayload.adminUsers, directoryUsers, remoteAccounts);
          }
        }
      } catch {
        // Fallback to local state if temporarily offline
      }

      const existingKnown = mergeAccountLists(accountsRef.current, remoteAccounts);
      const alreadyHasAuth = existingKnown.some(
        (a) =>
          a.username.trim().toLowerCase() === cleanUsername ||
          a.email.trim().toLowerCase() === cleanEmail ||
          (cleanDigits.length === 11 && normalizePhoneDigits(a.phone ?? '') === cleanDigits)
      );
      if (alreadyHasAuth) {
        return {
          ok: false,
          message: 'This account already has a saved password. Please log in normally using your password.',
        };
      }

      const orphan = directoryUsers.find(
        (u) =>
          u.username.trim().toLowerCase() === cleanUsername &&
          u.email.trim().toLowerCase() === cleanEmail &&
          normalizePhoneDigits(u.phone ?? '') === cleanDigits
      );
      if (!orphan) {
        return {
          ok: false,
          message:
            'Details did not match your registered profile. Check your exact username, @gmail.com email, and 11-digit phone number.',
        };
      }

      const restoredAccount: LocalAccount = {
        username: orphan.username.trim().toLowerCase(),
        displayName: orphan.displayName,
        email: orphan.email.trim().toLowerCase(),
        phone: normalizePhoneDigits(orphan.phone),
        passwordHash: encodeLocalPass(pw),
        referredBy: pickPreferredReferrer(orphan.referredBy, 'eggbazaar_official'),
        joinedDate: orphan.joinedDate || formatTodayLabel(),
      };

      pendingLocalAccountsRef.current = [
        restoredAccount,
        ...pendingLocalAccountsRef.current.filter(
          (a) => a.username.toLowerCase() !== restoredAccount.username
        ),
      ];

      const merged = mergeAccountLists([restoredAccount], existingKnown);
      accountsRef.current = merged;
      setAccounts(merged);

      try {
        await runTransaction(db, async (tx) => {
          const snap = await tx.get(accountsDocRef);
          const cur = snap.exists()
            ? ((snap.data() as { list?: LocalAccount[] })?.list ?? [])
            : [];
          const nextList = stripUndefinedDeep(mergeAccountLists([restoredAccount], cur));
          lastCloudAccountsFingerprintRef.current = JSON.stringify(nextList);
          tx.set(accountsDocRef, { list: nextList, updatedAt: Date.now() }, { merge: true });
        });
        pendingLocalAccountsRef.current = pendingLocalAccountsRef.current.filter(
          (a) => a.username.toLowerCase() !== restoredAccount.username
        );
      } catch {
        try {
          await setDoc(
            accountsDocRef,
            { list: stripUndefinedDeep(merged), updatedAt: Date.now() },
            { merge: true }
          );
          pendingLocalAccountsRef.current = pendingLocalAccountsRef.current.filter(
            (a) => a.username.toLowerCase() !== restoredAccount.username
          );
        } catch (error) {
          logFirestoreSyncError(error, OperationType.WRITE, 'accounts/registry');
        }
      }

      setState((prev) => ({
        ...prev,
        profile: {
          ...prev.profile,
          username: restoredAccount.username,
          displayName: restoredAccount.displayName,
          email: restoredAccount.email,
          phone: restoredAccount.phone,
          referredBy: restoredAccount.referredBy,
          joinedDate: restoredAccount.joinedDate,
        },
        referrals: {
          ...prev.referrals,
          inviteUrl: buildReferralInviteUrl(restoredAccount.username),
        },
      }));
      loginAttemptsRef.current = { count: 0, lockUntil: 0 };
      setSessionUsername(restoredAccount.username);
      setHasCompletedOnboarding(true);
      setAuthPrompt(null);
      setAdminRedirectPending(false);
      setAuthStage('app');
      showToast(`Account restored! Welcome back, ${restoredAccount.displayName}!`, 'success');
      return { ok: true, message: 'Account restored and signed in.' };
    },
    [showToast, state.adminUsers]
  );

  const signUp = useCallback(
    (payload: SignUpPayload): AuthResult => {
      const displayName = payload.displayName.trim().replace(/\s+/g, ' ');
      const rawUsername = payload.username.trim().toLowerCase();
      const username = rawUsername;
      const email = payload.email.trim().toLowerCase();
      const phoneDigits = normalizePhoneDigits(payload.phone);
      const password = payload.password;
      let storedRef = '';
      try {
        storedRef = localStorage.getItem(PENDING_REF_KEY) || '';
      } catch {
        // Ignore
      }
      const normalizedInputRef = normalizeReferralCode(
        payload.referralCode || pendingReferralCode || storedRef || extractReferralCodeFromUrl()
      );
      const referredBy =
        normalizedInputRef && normalizedInputRef !== username
          ? normalizedInputRef
          : 'eggbazaar_official';

      const blocked = loadBlockedSignups();
      const blockAttempt = (badEmail?: string, badPhone?: string) => {
        let changed = false;
        const nextEmails = [...blocked.emails];
        const nextPhones = [...blocked.phones];
        if (badEmail && badEmail.length >= 4 && !nextEmails.includes(badEmail)) {
          nextEmails.push(badEmail);
          changed = true;
        }
        if (badPhone && badPhone.length >= 4 && !nextPhones.includes(badPhone)) {
          nextPhones.push(badPhone);
          changed = true;
        }
        if (changed) saveBlockedSignups({ emails: nextEmails, phones: nextPhones });
      };

      // 1. Check permanent blacklist from earlier invalid/fake registration attempts
      if (email && blocked.emails.includes(email)) {
        return {
          ok: false,
          message:
            'This email address is permanently blocked because invalid/fake details were submitted earlier.',
        };
      }
      if (phoneDigits && blocked.phones.includes(phoneDigits)) {
        return {
          ok: false,
          message:
            'This mobile number is permanently blocked because invalid/fake details were submitted earlier.',
        };
      }

      // 2. Full Name strict validation (real name, letters & spaces only)
      if (
        displayName.length < 3 ||
        !/^[a-zA-Z\s'.-]+$/.test(displayName) ||
        FAKE_NAMES.has(displayName.toLowerCase())
      ) {
        return {
          ok: false,
          message: 'Please enter your real full name (letters only, minimum 3 characters).',
        };
      }

      // 3. Username strict format & global uniqueness check
      if (!/^[a-z0-9_]{4,20}$/.test(username)) {
        return {
          ok: false,
          message: 'Username must be 4–20 characters using only lowercase letters, numbers, or underscore (_).',
        };
      }
      const usernameInAccounts =
        username === OWNER_ADMIN_ACCOUNT.username.toLowerCase() ||
        accounts.some((a) => a.username.toLowerCase() === username);
      const usernameInDirOnly =
        !usernameInAccounts && state.adminUsers.some((u) => u.username.toLowerCase() === username);
      if (usernameInDirOnly) {
        return {
          ok: false,
          message: `Your account "@${username}" is already registered! Tap Log In to restore your password and sign in.`,
        };
      }
      if (usernameInAccounts) {
        return {
          ok: false,
          message: `Username "@${username}" is already taken by another user! Choose a different unique username.`,
        };
      }

      // 4. Mobile Number strict 11-digit validation & fake/duplicate block
      if (phoneDigits.length !== 11 || !/^03\d{9}$/.test(phoneDigits) || isFakePhonePattern(phoneDigits)) {
        blockAttempt(undefined, phoneDigits || undefined);
        return {
          ok: false,
          message:
            'Invalid mobile number! Enter your real 11-digit Pakistani mobile number starting with 03 (e.g. 03001234567). This wrong number is now blocked.',
        };
      }
      const phoneInAccounts = accounts.some((a) => normalizePhoneDigits(a.phone ?? '') === phoneDigits);
      const phoneInDirOnly =
        !phoneInAccounts &&
        state.adminUsers.some((u) => normalizePhoneDigits(u.phone ?? '') === phoneDigits);
      if (phoneInDirOnly) {
        return {
          ok: false,
          message:
            'This mobile number already has an account! Tap Log In to restore your password and access your existing account.',
        };
      }
      if (phoneInAccounts) {
        return {
          ok: false,
          message: 'An account is already registered with this 11-digit mobile number.',
        };
      }

      // 5. Email strict @gmail.com validation & fake/duplicate block
      if (!email.endsWith('@gmail.com') || !GMAIL_REGEX.test(email) || isFakeEmail(email)) {
        blockAttempt(email || undefined, undefined);
        return {
          ok: false,
          message:
            'Invalid email! Only a real, valid @gmail.com address is accepted. This invalid email is now blocked.',
        };
      }
      const emailInAccounts =
        email === OWNER_ADMIN_ACCOUNT.email.toLowerCase() ||
        accounts.some((a) => a.email.toLowerCase() === email);
      const emailInDirOnly =
        !emailInAccounts && state.adminUsers.some((u) => u.email.toLowerCase() === email);
      if (emailInDirOnly) {
        return {
          ok: false,
          message:
            'This @gmail.com email already has an account! Tap Log In to restore your password and access your existing account.',
        };
      }
      if (emailInAccounts) {
        return {
          ok: false,
          message: 'An account is already registered with this @gmail.com address.',
        };
      }

      // 6. Strong password enforcement
      const hasMinLen = password.length >= 8;
      const hasUpper = /[A-Z]/.test(password);
      const hasLower = /[a-z]/.test(password);
      const hasNumber = /\d/.test(password);
      const hasSymbol = /[^A-Za-z0-9]/.test(password);
      if (!hasMinLen || !hasUpper || !hasLower || !hasNumber || !hasSymbol) {
        return {
          ok: false,
          message:
            'Weak password! Use at least 8 characters with uppercase (A-Z), lowercase (a-z), a number (0-9), and a symbol (@#$%!).',
        };
      }

      const joinedDate = formatTodayLabel();
      const newAccount: LocalAccount = {
        username,
        displayName,
        email,
        phone: phoneDigits,
        passwordHash: encodeLocalPass(password),
        referredBy,
        joinedDate,
      };

      const signupNow = Date.now();
      const signupTs = formatNowTimestamp();
      const newAdminUserEntry: AdminDirectoryUser = {
        id: `usr-${username}-${signupNow}`,
        username,
        displayName,
        email,
        phone: phoneDigits,
        joinedDate,
        referredBy,
        hens: 0,
        eggsCollected: 0,
        eggsSold: 0,
        walletBalance: 0,
        totalDeposits: 0,
        totalWithdrawn: 0,
        status: 'Active',
      };
      const newUserAlert: AdminLiveAlert = {
        id: `alert-usr-${signupNow}`,
        kind: 'new_user',
        title: 'New Verified User Joined',
        detail: `${displayName} (@${username}) · ${phoneDigits} · ${email} · Ref @${referredBy}`,
        username,
        targetPage: 'users',
        read: false,
        timestamp: signupTs,
      };

      pendingLocalAccountsRef.current = [
        newAccount,
        ...pendingLocalAccountsRef.current.filter((a) => a.username.toLowerCase() !== username),
      ];
      pendingLocalUsersRef.current = [
        newAdminUserEntry,
        ...pendingLocalUsersRef.current.filter((u) => u.username.toLowerCase() !== username),
      ];
      pendingLocalAlertsRef.current = [
        newUserAlert,
        ...pendingLocalAlertsRef.current.filter((a) => a.id !== newUserAlert.id),
      ];

      setAccounts((prev) => mergeAccountLists([newAccount], prev));

      // Welcome the new farmer, immediately register them in Admin Directory, and push a live alert!
      setState((prev) => {
        const nextAccounts = mergeAccountLists([newAccount], accountsRef.current);
        const mergedUsers = mergeAdminUsers(
          [newAdminUserEntry, ...prev.adminUsers],
          pendingLocalUsersRef.current,
          nextAccounts
        );
        return {
          ...prev,
          profile: {
            username,
            displayName,
            email,
            phone: phoneDigits,
            referredBy,
            joinedDate,
          },
          walletBalance: 0,
          totalWithdrawn: 0,
          pendingHens: 0,
          pendingEggs: 0,
          eggsSold: 0,
          plans: [],
          payoutAccounts: [],
          depositRequests: [],
          withdrawalRequests: [],
          transactions: [],
          lastEggAccrualAt: signupNow,
          referrals: {
            totalReferrals: 0,
            activeReferrals: 0,
            referralRewardsEggs: 0,
            claimedEggsCount: 0,
            farmiHenClaimed: false,
            desiHenClaimed: false,
            inviteUrl: buildReferralInviteUrl(username),
          },
          adminUsers: mergedUsers,
          adminLiveAlerts: [newUserAlert, ...(prev.adminLiveAlerts ?? [])].slice(0, 50),
          notifications: [
            {
              id: `notif-welcome-${signupNow}`,
              title: `Welcome to EggBazaar, ${displayName}!`,
              body: `Your farm @${username} is verified & ready. Make a deposit first to buy Farmi or Desi hens.`,
              time: 'Just now',
              read: false,
              targetScreen: 'deposit',
            },
          ],
        };
      });

      // Immediately persist signup & referral into Firestore without waiting for debounce or cloudReadyRef
      void persistNewSignupToCloud(newAccount, newAdminUserEntry, newUserAlert);

      setSessionUsername(username);
      setHasCompletedOnboarding(true);
      setAuthPrompt(null);
      clearPendingReferralCode();
      try {
        if (typeof window !== 'undefined' && (window.location.search || window.location.pathname.startsWith('/ref/'))) {
          window.history.replaceState({}, '', '/');
        }
      } catch {
        // Ignore history restriction
      }
      setAuthStage('app');
      showToast(`Account created! Welcome to EggBazaar, ${displayName}!`, 'success');
      return { ok: true, message: 'Account created.' };
    },
    [accounts, clearPendingReferralCode, pendingReferralCode, persistNewSignupToCloud, showToast, state.adminUsers]
  );

  const logout = useCallback(() => {
    setSessionUsername(null);
    setAuthPrompt(null);
    setAuthStage('app');
    showToast('You have been logged out. Browse freely or log in anytime.', 'info');
  }, [showToast]);

  const buyHens = useCallback(
    (
      quantity: number,
      _method: PaymentMethodId = 'wallet',
      breed: HenBreed = 'farmi'
    ): PurchaseResult => {
      const cleanQty = Math.max(1, Math.min(999, Math.floor(quantity)));
      const isDesi = breed === 'desi';
      const unitPrice = isDesi ? state.desiHenUnitPrice : state.henUnitPrice;
      const activeEggRate = isDesi ? state.desiEggRate : state.eggRate;
      const breedLabel = isDesi ? 'DESI HEN' : 'FARMI HEN';
      const breedPlural = isDesi ? 'DESI HENS' : 'FARMI HENS';
      const totalCost = cleanQty * unitPrice;

      if (!sessionUsername) {
        const msg = 'Please log in or sign up first to buy hens.';
        openAuthPrompt('buy hens');
        showToast(msg, 'info');
        return { ok: false, message: msg };
      }

      const activeKey = sessionUsername.trim().toLowerCase();
      const activeUserRow = !isOwnerUsername(activeKey)
        ? state.adminUsers.find((u) => u.username.trim().toLowerCase() === activeKey)
        : undefined;
      const approvedDeposits = Math.max(
        activeUserRow?.totalDeposits ?? 0,
        state.depositRequests
          .filter((d) => {
            if (d.status !== 'Approved') return false;
            if (isOwnerUsername(activeKey)) return true;
            return (
              resolveDepositOwner(d, state.adminUsers, state.profile).username.trim().toLowerCase() ===
              activeKey
            );
          })
          .reduce((sum, d) => sum + d.amount, 0)
      );
      if (approvedDeposits <= 0) {
        const msg = 'Deposit required first! Please deposit funds and wait for approval before buying hens.';
        showToast(msg, 'error');
        return { ok: false, message: msg };
      }

      // Always require sufficient EggBazaar Wallet balance for the active user before buying hens
      const activeBalance = getActiveWalletBalance(state, sessionUsername);
      if (totalCost > activeBalance) {
        const shortfall = totalCost - activeBalance;
        const msg = `Insufficient wallet balance. Please deposit at least ${formatRupees(shortfall)} first.`;
        showToast(msg, 'error');
        return { ok: false, message: msg };
      }

      const methodLabel = 'EggBazaar Wallet';

      const now = Date.now();
      const timestamp = formatNowTimestamp();
      const ownedPlansBefore = state.plans.filter((p) => isPlanOwnedBy(p, sessionUsername));
      const breedCount =
        ownedPlansBefore.filter((p) => (p.breed ?? 'farmi') === breed).length + 1;
      const planName = `${breedLabel} #${breedCount}`;
      const durationDays = 300;
      const currentActiveHens = ownedPlansBefore
        .filter((p) => p.status === 'Active')
        .reduce((sum, p) => sum + p.quantity, 0);
      const remainingWalletBalance = activeBalance - totalCost;

      const receipt: BuyHenReceipt = {
        refId: `EB-${isDesi ? 'DESI' : 'FRMI'}-${String(now).slice(-6)}`,
        planName,
        breed,
        breedLabel,
        quantity: cleanQty,
        unitPrice,
        eggRate: activeEggRate,
        totalCost,
        dailyEggs: cleanQty,
        durationDays,
        totalExpectedEggs: cleanQty * durationDays,
        estimatedTotalValue: cleanQty * durationDays * activeEggRate,
        methodLabel,
        newTotalHens: currentActiveHens + cleanQty,
        remainingWalletBalance,
        timestamp,
      };

      const newPlan: HenPlan = {
        id: `plan-${now}`,
        name: planName,
        breed,
        ownerUsername: sessionUsername,
        purchasedDate: formatTodayLabel(),
        quantity: cleanQty,
        dailyEggRate: 1,
        collectedEggs: cleanQty,
        availableToSell: cleanQty,
        eggsSold: 0,
        totalDays: durationDays,
        remainingDays: durationDays,
        unitPrice,
        status: 'Active',
        lastAccrualAt: now,
        lastMorningDropKey: getPktDateKey(getLastMorningDropMs(now)),
        purchasedAt: now,
      };

      const tx: FarmTransaction = {
        id: `tx-${now}`,
        type: 'purchase',
        title: `Bought ${cleanQty} ${cleanQty === 1 ? breedLabel : breedPlural}`,
        detail: `${newPlan.name} · Instant activation + ${cleanQty} starter ${cleanQty === 1 ? 'egg' : 'eggs'}`,
        amountLabel: `-${formatRupees(totalCost)}`,
        positive: false,
        timestamp,
        method: methodLabel,
      };

      const notif: FarmNotification = {
        id: `notif-${now}`,
        title: `New ${breedLabel} Activated!`,
        body: `${cleanQty} ${cleanQty === 1 ? 'hen is' : 'hens are'} now active in ${isDesi ? 'Desi Farm' : 'Farmi Farm'} with ${cleanQty} instant starter ${cleanQty === 1 ? 'egg' : 'eggs'}.`,
        time: 'Just now',
        read: false,
        targetScreen: 'my-farm',
      };

      pendingLocalPlansRef.current = [newPlan, ...pendingLocalPlansRef.current];
      pendingLocalTransactionsRef.current = [tx, ...pendingLocalTransactionsRef.current];

      setState((prev) => {
        const hadActive = prev.plans.some(
          (p) => isPlanOwnedBy(p, sessionUsername) && p.status === 'Active' && p.quantity > 0
        );
        const walletPatch = updateActiveWalletBalance(
          prev,
          sessionUsername,
          getActiveWalletBalance(prev, sessionUsername) - totalCost
        );
        const nextUsers = !isOwnerUsername(sessionUsername)
          ? walletPatch.adminUsers.map((u) =>
              u.username.trim().toLowerCase() === activeKey
                ? { ...u, hens: (u.hens ?? 0) + cleanQty, walletUpdatedAt: now }
                : u
            )
          : walletPatch.adminUsers;
        return {
          ...prev,
          ...walletPatch,
          adminUsers: nextUsers,
          coopSecondsRemaining: getSecondsUntilNextMorning(now),
          plans: [newPlan, ...prev.plans],
          transactions: [tx, ...prev.transactions],
          notifications: [notif, ...prev.notifications],
        };
      });

      void persistHenPurchaseToCloud([newPlan], sessionUsername, totalCost, tx, notif, cleanQty);

      const msg = `Purchased ${cleanQty} ${cleanQty === 1 ? breedLabel : breedPlural}! Active instantly in My Farm.`;
      showToast(msg, 'success');
      return { ok: true, message: msg, receipt };
    },
    [openAuthPrompt, persistHenPurchaseToCloud, sessionUsername, showToast, state]
  );

  const buyBothHens = useCallback(
    (farmiQty: number, desiQty: number): PurchaseResult => {
      const fQty = Math.max(0, Math.min(999, Math.floor(farmiQty)));
      const dQty = Math.max(0, Math.min(999, Math.floor(desiQty)));
      if (fQty === 0 && dQty === 0) {
        return { ok: false, message: 'Select at least 1 Farmi Hen or 1 Desi Hen.' };
      }

      const fCost = fQty * state.henUnitPrice;
      const dCost = dQty * state.desiHenUnitPrice;
      const totalCost = fCost + dCost;

      if (!sessionUsername) {
        const msg = 'Please log in or sign up first to buy hens.';
        openAuthPrompt('buy hens');
        showToast(msg, 'info');
        return { ok: false, message: msg };
      }

      const activeKey = sessionUsername.trim().toLowerCase();
      const activeUserRow = !isOwnerUsername(activeKey)
        ? state.adminUsers.find((u) => u.username.trim().toLowerCase() === activeKey)
        : undefined;
      const approvedDeposits = Math.max(
        activeUserRow?.totalDeposits ?? 0,
        state.depositRequests
          .filter((d) => {
            if (d.status !== 'Approved') return false;
            if (isOwnerUsername(activeKey)) return true;
            return (
              resolveDepositOwner(d, state.adminUsers, state.profile).username.trim().toLowerCase() ===
              activeKey
            );
          })
          .reduce((sum, d) => sum + d.amount, 0)
      );
      if (approvedDeposits <= 0) {
        const msg = 'Deposit required first! Please deposit funds and wait for approval before buying hens.';
        showToast(msg, 'error');
        return { ok: false, message: msg };
      }

      const activeBalance = getActiveWalletBalance(state, sessionUsername);
      if (totalCost > activeBalance) {
        const msg = `Insufficient wallet balance. Need ${formatRupees(totalCost)}, available ${formatRupees(activeBalance)}.`;
        showToast(msg, 'error');
        return { ok: false, message: msg };
      }

      const now = Date.now();
      const todayLabel = formatTodayLabel();
      const timestamp = formatNowTimestamp();
      const durationDays = 300;
      const parts: string[] = [];
      if (fQty > 0) parts.push(`${fQty} Farmi ${fQty === 1 ? 'Hen' : 'Hens'}`);
      if (dQty > 0) parts.push(`${dQty} Desi ${dQty === 1 ? 'Hen' : 'Hens'}`);
      const comboLabel = parts.join(' + ');

      const ownedPlansBefore = state.plans.filter((p) => isPlanOwnedBy(p, sessionUsername));
      const newPlans: HenPlan[] = [];
      if (dQty > 0) {
        const desiPlanCount = ownedPlansBefore.filter((p) => p.breed === 'desi').length + 1;
        newPlans.push({
          id: `plan-desi-${now}`,
          name: `DESI HEN #${desiPlanCount}`,
          breed: 'desi',
          ownerUsername: sessionUsername,
          purchasedDate: todayLabel,
          quantity: dQty,
          dailyEggRate: 1,
          collectedEggs: dQty,
          availableToSell: dQty,
          eggsSold: 0,
          totalDays: durationDays,
          remainingDays: durationDays,
          unitPrice: state.desiHenUnitPrice,
          status: 'Active',
          lastAccrualAt: now,
          lastMorningDropKey: getPktDateKey(getLastMorningDropMs(now)),
          purchasedAt: now,
        });
      }
      if (fQty > 0) {
        const farmiPlanCount =
          ownedPlansBefore.filter((p) => (p.breed ?? 'farmi') === 'farmi').length + 1;
        newPlans.push({
          id: `plan-farmi-${now + 1}`,
          name: `FARMI HEN #${farmiPlanCount}`,
          breed: 'farmi',
          ownerUsername: sessionUsername,
          purchasedDate: todayLabel,
          quantity: fQty,
          dailyEggRate: 1,
          collectedEggs: fQty,
          availableToSell: fQty,
          eggsSold: 0,
          totalDays: durationDays,
          remainingDays: durationDays,
          unitPrice: state.henUnitPrice,
          status: 'Active',
          lastAccrualAt: now,
          lastMorningDropKey: getPktDateKey(getLastMorningDropMs(now)),
          purchasedAt: now,
        });
      }

      const tx: FarmTransaction = {
        id: `tx-combo-${now}`,
        type: 'purchase',
        title: `Bought ${comboLabel}`,
        detail: `Instant activation in My Farm · ${durationDays}-day plans`,
        amountLabel: `-${formatRupees(totalCost)}`,
        positive: false,
        timestamp,
        method: 'EggBazaar Wallet',
      };

      const notif: FarmNotification = {
        id: `notif-combo-${now}`,
        title: 'Hens Activated Instantly!',
        body: `${comboLabel} are now active in your Farmi Farm & Desi Farm sections.`,
        time: 'Just now',
        read: false,
        targetScreen: 'my-farm',
      };

      pendingLocalPlansRef.current = [...newPlans, ...pendingLocalPlansRef.current];
      pendingLocalTransactionsRef.current = [tx, ...pendingLocalTransactionsRef.current];

      setState((prev) => {
        const hadActive = prev.plans.some(
          (p) => isPlanOwnedBy(p, sessionUsername) && p.status === 'Active' && p.quantity > 0
        );
        const walletPatch = updateActiveWalletBalance(
          prev,
          sessionUsername,
          getActiveWalletBalance(prev, sessionUsername) - totalCost
        );
        const nextUsers = !isOwnerUsername(sessionUsername)
          ? walletPatch.adminUsers.map((u) =>
              u.username.trim().toLowerCase() === activeKey
                ? { ...u, hens: (u.hens ?? 0) + fQty + dQty, walletUpdatedAt: now }
                : u
            )
          : walletPatch.adminUsers;
        return {
          ...prev,
          ...walletPatch,
          adminUsers: nextUsers,
          coopSecondsRemaining: getSecondsUntilNextMorning(now),
          plans: [...newPlans, ...prev.plans],
          transactions: [tx, ...prev.transactions],
          notifications: [notif, ...prev.notifications],
        };
      });

      void persistHenPurchaseToCloud(
        newPlans,
        sessionUsername,
        totalCost,
        tx,
        notif,
        fQty + dQty
      );

      const msg = `Purchased ${comboLabel}! Active instantly in My Farm.`;
      showToast(msg, 'success');
      return { ok: true, message: msg };
    },
    [openAuthPrompt, persistHenPurchaseToCloud, sessionUsername, showToast, state]
  );

  const addPayoutAccount = useCallback(
    (input: AddPayoutInput): AddPayoutResult => {
      const accountTitle = input.accountTitle.trim();
      const accountNumber = input.accountNumber.trim();
      const bankName = input.bankName?.trim();

      if (accountTitle.length < 2) {
        return { ok: false, message: 'Please enter the account holder name.' };
      }
      if (input.provider === 'bank' && (!bankName || bankName.length < 2)) {
        return { ok: false, message: 'Please enter your bank name.' };
      }
      if (accountNumber.replace(/[^0-9a-zA-Z]/g, '').length < 8) {
        return { ok: false, message: 'Please enter a valid account number or IBAN.' };
      }

      const meta = PAYOUT_PROVIDERS.find((p) => p.id === input.provider);
      const providerLabel =
        input.provider === 'bank' && bankName ? bankName : meta?.label ?? 'Account';

      const newAccount: PayoutAccount = {
        id: `acct-${Date.now()}`,
        provider: input.provider,
        providerLabel,
        accountTitle,
        accountNumber,
        bankName: input.provider === 'bank' ? bankName : undefined,
        createdAt: formatTodayLabel(),
      };

      setState((prev) => ({
        ...prev,
        payoutAccounts: [newAccount, ...prev.payoutAccounts],
      }));

      showToast(`${providerLabel} account added!`, 'success');
      return { ok: true, message: 'Payout account saved.', account: newAccount };
    },
    [showToast]
  );

  const deletePayoutAccount = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        payoutAccounts: prev.payoutAccounts.filter((a) => a.id !== id),
      }));
      showToast('Payout account removed.', 'info');
    },
    [showToast]
  );

  const sellEggs = useCallback(
    (quantity: number, payoutDestinationId = 'wallet', breed: HenBreed = 'farmi'): SellResult => {
      if (!sessionUsername) {
        const msg = 'Please log in or sign up first to sell eggs.';
        openAuthPrompt('sell eggs');
        showToast(msg, 'info');
        return { ok: false, message: msg };
      }
      const isDesi = breed === 'desi';
      const breedLabel = isDesi ? 'Desi Eggs' : 'Farmi Eggs';
      const activeEggRate = isDesi ? state.desiEggRate : state.eggRate;

      const bonusEggsBefore = !isDesi ? getActiveBonusEggs(state, sessionUsername) : 0;
      const ownedPlans = state.plans.filter((p) => isPlanOwnedBy(p, sessionUsername));
      const planBreedEggs = ownedPlans
        .filter((p) => (p.breed ?? 'farmi') === breed)
        .reduce((sum, p) => sum + p.availableToSell, 0);
      const totalBreedEggsBefore = planBreedEggs + bonusEggsBefore;
      const totalEggsBefore =
        ownedPlans.reduce((sum, p) => sum + p.availableToSell, 0) +
        getActiveBonusEggs(state, sessionUsername);

      if (totalBreedEggsBefore <= 0) {
        const msg = `You have no ${breedLabel.toLowerCase()} available to sell right now.`;
        showToast(msg, 'error');
        return { ok: false, message: msg };
      }

      const cleanQty = Math.floor(quantity);
      const minSell = Math.max(1, state.adminSettings.minEggSellQty ?? 1);
      if (cleanQty <= 0 || cleanQty > totalBreedEggsBefore) {
        const msg = `Enter between 1 and ${totalBreedEggsBefore} ${breedLabel.toLowerCase()}.`;
        showToast(msg, 'error');
        return { ok: false, message: msg };
      }
      if (cleanQty < minSell && totalBreedEggsBefore >= minSell) {
        const msg = `Minimum egg sell quantity is ${minSell} eggs.`;
        showToast(msg, 'error');
        return { ok: false, message: msg };
      }

      const now = Date.now();
      const timestamp = formatNowTimestamp();
      const payout = cleanQty * activeEggRate;
      const selectedAccount =
        payoutDestinationId !== 'wallet'
          ? state.payoutAccounts.find((a) => a.id === payoutDestinationId)
          : undefined;
      const isWallet = !selectedAccount;
      const destLabel = isWallet
        ? 'EggBazaar Wallet'
        : `${selectedAccount.providerLabel} · ${selectedAccount.accountNumber}`;

      const remainingTotalEggs = Math.max(0, totalEggsBefore - cleanQty);
      const currentBal = getActiveWalletBalance(state, sessionUsername);
      const newWalletBalance = isWallet ? currentBal + payout : currentBal;
      const reqId = `wd-egg-${now}`;

      const receipt: SellEggsReceipt = {
        refId: `EB-${isDesi ? 'DEGG' : 'FEGG'}-${String(now).slice(-6)}`,
        breed,
        breedLabel,
        eggsSold: cleanQty,
        eggRate: activeEggRate,
        payout,
        destinationType: isWallet ? 'wallet' : 'external',
        destinationTitle: isWallet ? 'EggBazaar Wallet' : selectedAccount.providerLabel,
        destinationDetail: isWallet
          ? 'Instant credit to your wallet'
          : `${selectedAccount.accountTitle} · ${selectedAccount.accountNumber}`,
        payoutStatus: isWallet ? 'Instant Credit' : 'Pending Admin Approval',
        remainingTotalEggs,
        newWalletBalance,
        timestamp,
      };

      const tx: FarmTransaction = {
        id: isWallet ? `tx-${now}` : `tx-${reqId}`,
        type: 'sale',
        title: isWallet
          ? `Sold ${breedLabel} in Market`
          : `Sold ${breedLabel} · Payout Pending`,
        detail: isWallet
          ? `${cleanQty} ${breedLabel} sold at ${formatRupees(activeEggRate)}/Egg to EggBazaar Wallet`
          : `${cleanQty} ${breedLabel} to ${selectedAccount.accountTitle} (${destLabel}) · Waiting for admin approval`,
        amountLabel: `+${formatRupees(payout)}`,
        positive: true,
        timestamp,
        method: isWallet ? 'EggBazaar Wallet' : 'Pending Approval',
      };

      const notif: FarmNotification = {
        id: `notif-${now}`,
        title: isWallet
          ? `Sold ${cleanQty} ${breedLabel}!`
          : `${breedLabel} Payout Queued (${formatRupees(payout)})`,
        body: isWallet
          ? `${formatRupees(payout)} has been credited instantly to your EggBazaar Wallet.`
          : `${formatRupees(payout)} to ${selectedAccount.accountTitle} (${destLabel}) will be sent shortly after admin approval.`,
        time: 'Just now',
        read: false,
        targetScreen: isWallet ? 'transactions' : 'withdraw',
      };

      const withdrawalReq: WithdrawalRequest | undefined = isWallet
        ? undefined
        : {
            id: reqId,
            username: sessionUsername,
            amount: payout,
            provider: selectedAccount.provider,
            providerLabel: selectedAccount.providerLabel,
            accountTitle: selectedAccount.accountTitle,
            accountNumber: selectedAccount.accountNumber,
            bankName: selectedAccount.bankName,
            source: 'egg-sale',
            eggsSold: cleanQty,
            status: 'Pending',
            createdAt: timestamp,
          };

      const alertEntry: AdminLiveAlert | undefined = isWallet
        ? undefined
        : {
            id: `alert-wd-${now}`,
            kind: 'new_withdrawal' as const,
            title: 'New Egg-Sale Payout Request',
            detail: `${state.profile.displayName} (@${sessionUsername}) · ${formatRupees(payout)} to ${selectedAccount.providerLabel}`,
            amount: payout,
            username: sessionUsername,
            targetPage: 'withdrawals' as const,
            read: false,
            timestamp,
          };

      if (withdrawalReq) {
        pendingLocalWithdrawalsRef.current = [withdrawalReq, ...pendingLocalWithdrawalsRef.current];
      }
      pendingLocalTransactionsRef.current = [tx, ...pendingLocalTransactionsRef.current];

      setState((prev) => {
        // Deduct eggs FIFO strictly from owned matching breed plans without needing a plan picker
        let toDeduct = cleanQty;
        const updatedPlans = prev.plans.map((p) => {
          if (!isPlanOwnedBy(p, sessionUsername)) return p;
          if (toDeduct <= 0 || p.availableToSell <= 0) return p;
          if ((p.breed ?? 'farmi') !== breed) return p;
          const take = Math.min(p.availableToSell, toDeduct);
          toDeduct -= take;
          const nextSold = getEffectivePlanEggsSold(p) + take;
          return {
            ...p,
            eggsSold: nextSold,
            availableToSell: Math.max(0, (p.collectedEggs ?? 0) - nextSold),
          };
        });

        const nextWithdrawalRequests: WithdrawalRequest[] = withdrawalReq
          ? [withdrawalReq, ...prev.withdrawalRequests]
          : prev.withdrawalRequests;

        const nextLiveAlerts: AdminLiveAlert[] = alertEntry
          ? [alertEntry, ...(prev.adminLiveAlerts ?? [])].slice(0, 50)
          : prev.adminLiveAlerts ?? [];

        const bonusPatch =
          !isDesi && toDeduct > 0
            ? deductActiveBonusEggs(prev, sessionUsername, toDeduct)
            : { referrals: prev.referrals, adminUsers: prev.adminUsers };
        const walletPatch = isWallet
          ? updateActiveWalletBalance(
              { ...prev, adminUsers: bonusPatch.adminUsers },
              sessionUsername,
              getActiveWalletBalance(prev, sessionUsername) + payout
            )
          : {
              walletBalance: prev.walletBalance,
              adminUsers: bonusPatch.adminUsers,
              totalWithdrawn: prev.totalWithdrawn,
            };
        const nextAdminUsers = !isOwnerUsername(sessionUsername)
          ? walletPatch.adminUsers.map((u) =>
              u.username.trim().toLowerCase() === sessionUsername.trim().toLowerCase()
                ? { ...u, eggsSold: (u.eggsSold ?? 0) + cleanQty }
                : u
            )
          : walletPatch.adminUsers;
        return {
          ...prev,
          ...walletPatch,
          adminUsers: nextAdminUsers,
          referrals: bonusPatch.referrals,
          eggsSold: prev.eggsSold + cleanQty,
          plans: updatedPlans,
          withdrawalRequests: nextWithdrawalRequests,
          transactions: [tx, ...prev.transactions],
          notifications: [notif, ...prev.notifications],
          adminLiveAlerts: nextLiveAlerts,
        };
      });

      void persistEggSaleToCloud({
        sellerUsername: sessionUsername,
        breed,
        quantity: cleanQty,
        payout,
        isWallet,
        txEntry: tx,
        notifEntry: notif,
        withdrawalReq,
        alertEntry,
      });

      const msg = isWallet
        ? `Sold ${cleanQty} ${breedLabel} for ${formatRupees(payout)} to EggBazaar Wallet!`
        : `Sold ${cleanQty} ${breedLabel}! ${formatRupees(payout)} queued to ${selectedAccount.providerLabel} for admin approval.`;
      showToast(msg, 'success');
      return { ok: true, message: msg, payout, receipt };
    },
    [openAuthPrompt, persistEggSaleToCloud, sessionUsername, showToast, state]
  );

  const collectPendingEggs = useCallback(() => {
    if (!sessionUsername) {
      openAuthPrompt('collect eggs');
      showToast('Please log in or sign up first to collect eggs.', 'info');
      return;
    }
    if (state.pendingEggs <= 0) {
      showToast('All fresh eggs have already been collected.', 'info');
      return;
    }

    const harvested = state.pendingEggs;

    setState((prev) => {
      const targetIdx = prev.plans.findIndex((p) => isPlanOwnedBy(p, sessionUsername));
      if (targetIdx < 0) return prev;
      const updatedPlans = prev.plans.map((plan, index) => {
        if (index !== targetIdx) return plan;
        return {
          ...plan,
          collectedEggs: plan.collectedEggs + harvested,
          availableToSell: plan.availableToSell + harvested,
        };
      });

      const tx: FarmTransaction = {
        id: `tx-${Date.now()}`,
        type: 'harvest',
        title: 'Collected Daily Eggs',
        detail: `${harvested} fresh ${harvested === 1 ? 'egg' : 'eggs'} moved into your Egg Balance`,
        amountLabel: `+${harvested} Eggs`,
        positive: true,
        timestamp: formatNowTimestamp(),
      };

      return {
        ...prev,
        pendingEggs: 0,
        plans: updatedPlans,
        transactions: [tx, ...prev.transactions],
      };
    });

    showToast(`Collected ${harvested} fresh ${harvested === 1 ? 'egg' : 'eggs'}!`, 'success');
  }, [openAuthPrompt, sessionUsername, showToast, state.pendingEggs]);

  const claimReferralRewards = useCallback(
    (kind: 'eggs' | 'farmi' | 'desi' | 'all' = 'all'): PurchaseResult => {
      if (!sessionUsername) {
        const msg = 'Please log in or sign up first to claim referral rewards.';
        openAuthPrompt('claim referral rewards');
        showToast(msg, 'info');
        return { ok: false, message: msg };
      }
      const eggsPerRef = state.adminSettings.eggsPerReferral ?? 1;
      const refsForFarmi = state.adminSettings.refsForFarmiHen ?? 30;
      const refsForDesi = state.adminSettings.refsForDesiHen ?? 50;

      const meLower = sessionUsername.trim().toLowerCase();
      const isMeOwner = isOwnerUsername(meLower);
      const myRefs = state.adminUsers.filter(
        (u) => normalizeReferralCode(u.referredBy) === meLower
      );
      const unrewardedDepositedRefs = myRefs.filter(
        (u) => ((u.totalDeposits ?? 0) > 0 || u.hens > 0) && !u.referralBonusAwardedToReferrer
      );
      const totalRefs = isMeOwner
        ? Math.max(state.referrals.totalReferrals, myRefs.length)
        : myRefs.length;
      const claimableEggs = unrewardedDepositedRefs.length * eggsPerRef;
      const canClaimFarmi = totalRefs >= refsForFarmi && !state.referrals.farmiHenClaimed;
      const canClaimDesi = totalRefs >= refsForDesi && !state.referrals.desiHenClaimed;

      const takeEggs = (kind === 'all' || kind === 'eggs') && claimableEggs > 0 ? claimableEggs : 0;
      const takeFarmi = (kind === 'all' || kind === 'farmi') && canClaimFarmi;
      const takeDesi = (kind === 'all' || kind === 'desi') && canClaimDesi;

      if (takeEggs === 0 && !takeFarmi && !takeDesi) {
        const msg =
          kind === 'farmi' && state.referrals.farmiHenClaimed
            ? 'Free Farmi Hen reward is already claimed and active in My Farm.'
            : kind === 'desi' && state.referrals.desiHenClaimed
              ? 'Free Desi Hen reward is already claimed and active in My Farm.'
              : kind === 'farmi'
                ? `Need ${Math.max(0, refsForFarmi - totalRefs)} more referrals to unlock Free Farmi Hen.`
                : kind === 'desi'
                  ? `Need ${Math.max(0, refsForDesi - totalRefs)} more referrals to unlock Free Desi Hen.`
                  : 'Har naye user ke deposit par 1 free egg sirf ek bar auto-credit hota hai. Abhi koi naya reward pending nahi hai.';
        showToast(msg, 'info');
        return { ok: false, message: msg };
      }

      const now = Date.now();
      const todayLabel = formatTodayLabel();
      const ts = formatNowTimestamp();

      const parts: string[] = [];
      if (takeEggs > 0) parts.push(`${takeEggs} Free ${takeEggs === 1 ? 'Egg' : 'Eggs'}`);
      if (takeFarmi) parts.push('1 Free Farmi Hen');
      if (takeDesi) parts.push('1 Free Desi Hen');
      const summaryText = parts.join(' + ');

      setState((prev) => {
        const liveEggsPerRef = prev.adminSettings.eggsPerReferral ?? 1;
        const liveRefsForFarmi = prev.adminSettings.refsForFarmiHen ?? 30;
        const liveRefsForDesi = prev.adminSettings.refsForDesiHen ?? 50;
        const liveMeLower = sessionUsername.trim().toLowerCase();
        const liveIsOwner = isOwnerUsername(liveMeLower);
        const liveMyRefs = prev.adminUsers.filter(
          (u) => normalizeReferralCode(u.referredBy) === liveMeLower
        );
        const liveUnrewardedIds = new Set(
          liveMyRefs
            .filter(
              (u) =>
                ((u.totalDeposits ?? 0) > 0 || u.hens > 0) &&
                !u.referralBonusAwardedToReferrer
            )
            .map((u) => u.username.trim().toLowerCase())
        );
        const liveTotalRefs = liveIsOwner
          ? Math.max(prev.referrals.totalReferrals, liveMyRefs.length)
          : liveMyRefs.length;

        const safeEggs =
          kind === 'all' || kind === 'eggs' ? liveUnrewardedIds.size * liveEggsPerRef : 0;
        const safeFarmi =
          (kind === 'all' || kind === 'farmi') &&
          liveTotalRefs >= liveRefsForFarmi &&
          !prev.referrals.farmiHenClaimed;
        const safeDesi =
          (kind === 'all' || kind === 'desi') &&
          liveTotalRefs >= liveRefsForDesi &&
          !prev.referrals.desiHenClaimed;

        if (safeEggs === 0 && !safeFarmi && !safeDesi) return prev;

        const newPlans: HenPlan[] = [];
        if (safeDesi) {
          newPlans.push({
            id: `plan-ref-desi-${now}`,
            name: 'DESI HEN (Referral Reward)',
            breed: 'desi',
            ownerUsername: sessionUsername,
            purchasedDate: todayLabel,
            quantity: 1,
            dailyEggRate: 1,
            collectedEggs: 0,
            availableToSell: 0,
            eggsSold: 0,
            totalDays: 300,
            remainingDays: 300,
            unitPrice: 0,
            status: 'Active',
            lastAccrualAt: now,
            lastMorningDropKey: getPktDateKey(getLastMorningDropMs(now)),
            purchasedAt: now,
          });
        }
        if (safeFarmi) {
          newPlans.push({
            id: `plan-ref-farmi-${now}`,
            name: 'FARMI HEN (Referral Reward)',
            breed: 'farmi',
            ownerUsername: sessionUsername,
            purchasedDate: todayLabel,
            quantity: 1,
            dailyEggRate: 1,
            collectedEggs: 0,
            availableToSell: 0,
            eggsSold: 0,
            totalDays: 300,
            remainingDays: 300,
            unitPrice: 0,
            status: 'Active',
            lastAccrualAt: now,
            lastMorningDropKey: getPktDateKey(getLastMorningDropMs(now)),
            purchasedAt: now,
          });
        }

        const updatedPlans = [...newPlans, ...prev.plans];

        const safeParts: string[] = [];
        if (safeEggs > 0) safeParts.push(`${safeEggs} Free ${safeEggs === 1 ? 'Egg' : 'Eggs'}`);
        if (safeFarmi) safeParts.push('1 Free Farmi Hen');
        if (safeDesi) safeParts.push('1 Free Desi Hen');
        const label = safeParts.join(' + ');

        const tx: FarmTransaction = {
          id: `tx-ref-claim-${now}`,
          type: 'referral',
          title: 'Referral Rewards Claimed',
          detail: `${label} activated once per new deposited referral (${liveTotalRefs} referrals)`,
          amountLabel:
            safeFarmi || safeDesi
              ? `+${safeEggs > 0 ? `${safeEggs} Eggs · ` : ''}${safeFarmi && safeDesi ? '2 Hens' : '1 Hen'}`
              : `+${safeEggs} Eggs`,
          positive: true,
          timestamp: ts,
        };

        const notif: FarmNotification = {
          id: `notif-ref-claim-${now}`,
          title: 'Referral Rewards Activated!',
          body: `${label} added directly to your EggBazaar account.`,
          time: 'Just now',
          read: false,
          targetScreen: safeFarmi || safeDesi ? 'my-farm' : 'sell-eggs',
        };

        const updatedAdminUsers = prev.adminUsers.map((u) => {
          const uLower = u.username.trim().toLowerCase();
          let nextUser = u;
          if (safeEggs > 0 && liveUnrewardedIds.has(uLower)) {
            nextUser = { ...nextUser, referralBonusAwardedToReferrer: true, walletUpdatedAt: now };
          }
          if (uLower === liveMeLower) {
            nextUser = {
              ...nextUser,
              hens: nextUser.hens + (safeFarmi ? 1 : 0) + (safeDesi ? 1 : 0),
              bonusEggs: !liveIsOwner
                ? (nextUser.bonusEggs ?? 0) + safeEggs
                : nextUser.bonusEggs,
              freeEggsClaimed: !liveIsOwner
                ? (nextUser.freeEggsClaimed ?? 0) + safeEggs
                : nextUser.freeEggsClaimed,
              lastClaimDate: ts,
              walletUpdatedAt: now,
            };
          }
          return nextUser;
        });

        const nextReferrals = liveIsOwner
          ? {
              ...prev.referrals,
              referralRewardsEggs: (prev.referrals.referralRewardsEggs ?? 0) + safeEggs,
              claimedEggsCount: (prev.referrals.claimedEggsCount ?? 0) + safeEggs,
              availableBonusEggs: (prev.referrals.availableBonusEggs ?? 0) + safeEggs,
              farmiHenClaimed: prev.referrals.farmiHenClaimed || safeFarmi,
              desiHenClaimed: prev.referrals.desiHenClaimed || safeDesi,
              lastClaimAt: ts,
            }
          : {
              ...prev.referrals,
              farmiHenClaimed: prev.referrals.farmiHenClaimed || safeFarmi,
              desiHenClaimed: prev.referrals.desiHenClaimed || safeDesi,
              lastClaimAt: ts,
            };

        return {
          ...prev,
          plans: updatedPlans,
          referrals: nextReferrals,
          transactions: [tx, ...prev.transactions],
          notifications: [notif, ...prev.notifications],
          adminUsers: updatedAdminUsers,
        };
      });

      const okMsg = `Claimed ${summaryText}! Active in your account now.`;
      showToast(okMsg, 'success');
      return { ok: true, message: okMsg };
    },
    [
      openAuthPrompt,
      sessionUsername,
      showToast,
      state.adminSettings.eggsPerReferral,
      state.adminSettings.refsForDesiHen,
      state.adminSettings.refsForFarmiHen,
      state.adminUsers,
      state.referrals.claimedEggsCount,
      state.referrals.desiHenClaimed,
      state.referrals.farmiHenClaimed,
      state.referrals.totalReferrals,
    ]
  );

  const submitDepositRequest = useCallback(
    (input: {
      amount: number;
      provider: string;
      tid: string;
      senderName?: string;
      senderNumber?: string;
      receivingAccount?: string;
    }): PurchaseResult => {
      if (!sessionUsername) {
        const msg = 'Please log in or sign up first to submit a deposit.';
        openAuthPrompt('deposit funds');
        showToast(msg, 'info');
        return { ok: false, message: msg };
      }
      if (state.adminSettings.depositsEnabled === false) {
        return { ok: false, message: 'Deposits are temporarily paused by admin.' };
      }
      const method = state.depositAccounts.find((a) => a.id === input.provider);
      if (!method || method.enabled === false) {
        return {
          ok: false,
          message: 'Selected payment method is unavailable. Please choose another enabled method.',
        };
      }

      const cleanAmt = Math.floor(input.amount);
      const minDep = method.minAmount ?? state.adminSettings.minDeposit ?? 700;
      const maxDep = method.maxAmount ?? state.adminSettings.maxDeposit ?? 0;
      const cleanTid = input.tid.trim();
      const cleanSenderName = input.senderName?.trim() || undefined;
      if (cleanAmt < minDep) {
        return {
          ok: false,
          message: `Minimum deposit for ${method.label} is ${formatRupees(minDep)}.`,
        };
      }
      if (maxDep > 0 && cleanAmt > maxDep) {
        return {
          ok: false,
          message: `Maximum deposit for ${method.label} is ${formatRupees(maxDep)}.`,
        };
      }
      if (cleanTid.length < 5) {
        return { ok: false, message: 'Please enter a valid Transaction / TID number (min 5 characters).' };
      }

      const providerLabel = method.label;
      const now = Date.now();
      const ts = formatNowTimestamp();
      const reqId = `dep-${now}`;
      const newReq: DepositRequest = {
        id: reqId,
        username: state.profile.username,
        amount: cleanAmt,
        provider: method.id,
        providerLabel,
        tid: cleanTid,
        senderName: cleanSenderName,
        senderNumber: input.senderNumber?.trim() || undefined,
        receivingAccount:
          input.receivingAccount?.trim() ||
          `${method.accountTitle} · ${method.accountNumber}`,
        status: 'Pending',
        createdAt: ts,
      };
      const depAlert: AdminLiveAlert = {
        id: `alert-dep-${now}`,
        kind: 'new_deposit',
        title: 'New Deposit Request',
        detail: `${state.profile.displayName} (@${state.profile.username}) · ${formatRupees(cleanAmt)} via ${providerLabel} · TID ${cleanTid}`,
        amount: cleanAmt,
        username: state.profile.username,
        targetPage: 'deposits',
        read: false,
        timestamp: ts,
      };
      const txEntry: FarmTransaction = {
        id: `tx-${reqId}`,
        type: 'deposit',
        title: `Deposit Request (${providerLabel})`,
        detail: `${cleanSenderName ? `${cleanSenderName} · ` : ''}TID: ${cleanTid} · Waiting for admin approval`,
        amountLabel: `+${formatRupees(cleanAmt)}`,
        positive: true,
        timestamp: ts,
        method: 'Pending Approval',
      };
      const notifEntry: FarmNotification = {
        id: `notif-${reqId}`,
        title: 'Deposit Request Submitted',
        body: `${formatRupees(cleanAmt)} via ${providerLabel} (TID: ${cleanTid}) is pending admin approval.`,
        time: 'Just now',
        read: false,
        targetScreen: 'deposit',
      };

      pendingLocalDepositsRef.current = [
        newReq,
        ...pendingLocalDepositsRef.current.filter((d) => d.id !== reqId),
      ];

      setState((prev) => ({
        ...prev,
        depositRequests: [newReq, ...prev.depositRequests],
        adminLiveAlerts: [depAlert, ...(prev.adminLiveAlerts ?? [])].slice(0, 50),
        transactions: [txEntry, ...prev.transactions],
        notifications: [notifEntry, ...prev.notifications],
      }));

      void persistNewDepositToCloud(newReq, depAlert, txEntry, notifEntry);

      const msg = `Deposit request submitted! Waiting for admin approval.`;
      showToast(msg, 'info');
      return { ok: true, message: msg };
    },
    [
      persistNewDepositToCloud,
      showToast,
      openAuthPrompt,
      sessionUsername,
      state.adminSettings.depositsEnabled,
      state.adminSettings.maxDeposit,
      state.adminSettings.minDeposit,
      state.depositAccounts,
      state.profile.displayName,
      state.profile.username,
    ]
  );

  const approveDepositRequest = useCallback(
    (id: string) => {
      const target = state.depositRequests.find((r) => r.id === id);
      if (!target || target.status !== 'Pending') return;
      const now = formatNowTimestamp();
      const owner = resolveDepositOwner(target, state.adminUsers, state.profile);
      const isRootProfileOwner =
        owner.username.trim().toLowerCase() === state.profile.username.trim().toLowerCase();

      pendingDepositDecisionsRef.current.set(id, {
        status: 'Approved',
        reviewedAt: now,
        username: owner.username,
      });

      setState((prev) => {
        const current = prev.depositRequests.find((r) => r.id === id);
        if (!current || current.status !== 'Pending') return prev;
        const ownerKey = owner.username.trim().toLowerCase();
        const shouldCreditRoot = isRootProfileOwner || !owner.matchedAdminUser;
        return {
          ...prev,
          walletBalance: shouldCreditRoot ? prev.walletBalance + current.amount : prev.walletBalance,
          depositRequests: prev.depositRequests.map((r) =>
            r.id === id
              ? { ...r, username: owner.username, status: 'Approved', reviewedAt: now }
              : r
          ),
          adminUsers: prev.adminUsers.map((u) =>
            u.username.trim().toLowerCase() === ownerKey
              ? {
                  ...u,
                  walletBalance: (u.walletBalance ?? 0) + current.amount,
                  totalDeposits: (u.totalDeposits ?? 0) + current.amount,
                  walletUpdatedAt: Date.now(),
                }
              : u
          ),
          transactions: prev.transactions.map((tx) =>
            tx.id === `tx-${id}`
              ? {
                  ...tx,
                  title: `Deposit Approved (${current.providerLabel})`,
                  detail: `TID: ${current.tid} · Added to EggBazaar Wallet`,
                  method: current.providerLabel,
                }
              : tx
          ),
          notifications: [
            {
              id: `notif-app-${Date.now()}`,
              title: 'Deposit Approved!',
              body: `${formatRupees(current.amount)} from ${current.providerLabel} has been added to @${owner.username}'s EggBazaar Wallet.`,
              time: 'Just now',
              read: false,
              targetScreen: 'deposit',
            },
            ...prev.notifications,
          ],
        };
      });

      void persistDepositDecisionToCloud(id, 'Approved', {
        reason: 'Approved by admin',
        reviewedAt: now,
        adminEmail: state.profile.email || OWNER_ADMIN_ACCOUNT.email,
      });

      showToast(
        `Approved! ${formatRupees(target.amount)} (${target.providerLabel}) added to @${owner.username}'s wallet.`,
        'success'
      );
    },
    [
      persistDepositDecisionToCloud,
      showToast,
      state.adminUsers,
      state.depositRequests,
      state.profile,
    ]
  );

  const rejectDepositRequest = useCallback(
    (id: string) => {
      const target = state.depositRequests.find((r) => r.id === id);
      if (!target || target.status !== 'Pending') return;
      const now = formatNowTimestamp();
      const owner = resolveDepositOwner(target, state.adminUsers, state.profile);

      pendingDepositDecisionsRef.current.set(id, {
        status: 'Rejected',
        reviewedAt: now,
        rejectReason: 'Rejected by admin',
        username: owner.username,
      });

      setState((prev) => {
        const current = prev.depositRequests.find((r) => r.id === id);
        if (!current || current.status !== 'Pending') return prev;
        return {
          ...prev,
          depositRequests: prev.depositRequests.map((r) =>
            r.id === id
              ? {
                  ...r,
                  username: owner.username,
                  status: 'Rejected',
                  rejectReason: 'Rejected by admin',
                  reviewedAt: now,
                }
              : r
          ),
          transactions: prev.transactions.map((tx) =>
            tx.id === `tx-${id}`
              ? {
                  ...tx,
                  title: `Deposit Rejected (${current.providerLabel})`,
                  detail: `TID: ${current.tid} · Rejected by admin`,
                  method: 'Rejected',
                }
              : tx
          ),
        };
      });

      void persistDepositDecisionToCloud(id, 'Rejected', {
        reason: 'Rejected by admin',
        reviewedAt: now,
        adminEmail: state.profile.email || OWNER_ADMIN_ACCOUNT.email,
      });

      showToast('Deposit request rejected.', 'error');
    },
    [
      persistDepositDecisionToCloud,
      showToast,
      state.adminUsers,
      state.depositRequests,
      state.profile,
    ]
  );

  const submitWithdrawalRequest = useCallback(
    (input: {
      amount: number;
      provider: PayoutProvider;
      accountTitle: string;
      accountNumber: string;
      bankName?: string;
      saveAccount?: boolean;
    }): PurchaseResult => {
      if (!sessionUsername) {
        const msg = 'Please log in or sign up first to request a withdrawal.';
        openAuthPrompt('withdraw earnings');
        showToast(msg, 'info');
        return { ok: false, message: msg };
      }
      if (state.adminSettings.withdrawalsEnabled === false) {
        return { ok: false, message: 'Withdrawals are temporarily paused by admin.' };
      }
      const cleanAmt = Math.floor(input.amount);
      const minWd = state.adminSettings.minWithdraw ?? 100;
      const maxWd = state.adminSettings.maxWithdraw ?? 500000;
      const accountTitle = input.accountTitle.trim();
      const accountNumber = input.accountNumber.trim();
      const bankName = input.bankName?.trim();

      if (cleanAmt < minWd) {
        return { ok: false, message: `Minimum withdrawal amount is ${formatRupees(minWd)}.` };
      }
      if (maxWd > 0 && cleanAmt > maxWd) {
        return { ok: false, message: `Maximum withdrawal amount is ${formatRupees(maxWd)}.` };
      }
      if (cleanAmt > getActiveWalletBalance(state, sessionUsername)) {
        return { ok: false, message: 'Amount exceeds your available EggBazaar Wallet balance.' };
      }
      if (accountTitle.length < 2) {
        return { ok: false, message: 'Please enter the account holder name.' };
      }
      if (input.provider === 'bank' && (!bankName || bankName.length < 2)) {
        return { ok: false, message: 'Please enter your bank name.' };
      }
      if (accountNumber.replace(/[^0-9a-zA-Z]/g, '').length < 8) {
        return { ok: false, message: 'Please enter a valid account number or IBAN.' };
      }

      const meta = PAYOUT_PROVIDERS.find((p) => p.id === input.provider);
      const providerLabel =
        input.provider === 'bank' && bankName ? bankName : meta?.label ?? 'Account';

      const feePct = state.adminSettings.withdrawFeePercent ?? 0;
      const fee = Math.round((cleanAmt * feePct) / 100);
      const netAmount = Math.max(0, cleanAmt - fee);

      const now = Date.now();
      const ts = formatNowTimestamp();
      const reqId = `wd-${now}`;
      const newReq: WithdrawalRequest = {
        id: reqId,
        username: sessionUsername,
        amount: cleanAmt,
        fee,
        netAmount,
        provider: input.provider,
        providerLabel,
        accountTitle,
        accountNumber,
        bankName: input.provider === 'bank' ? bankName : undefined,
        source: 'wallet',
        status: 'Pending',
        createdAt: ts,
      };

      const wdAlert: AdminLiveAlert = {
        id: `alert-wd-${now}`,
        kind: 'new_withdrawal',
        title: 'New Withdrawal Request',
        detail: `${state.profile.displayName} (@${sessionUsername}) · ${formatRupees(cleanAmt)} to ${providerLabel} (${accountNumber})`,
        amount: cleanAmt,
        username: sessionUsername,
        targetPage: 'withdrawals',
        read: false,
        timestamp: ts,
      };

      const txEntry: FarmTransaction = {
        id: `tx-${reqId}`,
        type: 'withdrawal',
        title: `Withdrawal Request (${providerLabel})`,
        detail: `${accountTitle} · ${accountNumber} · Waiting for admin approval`,
        amountLabel: `-${formatRupees(cleanAmt)}`,
        positive: false,
        timestamp: ts,
        method: 'Pending Approval',
      };

      const notifEntry: FarmNotification = {
        id: `notif-${reqId}`,
        title: 'Withdrawal Request Submitted',
        body: `${formatRupees(cleanAmt)} to ${providerLabel} (${accountNumber}) is pending admin approval.`,
        time: 'Just now',
        read: false,
        targetScreen: 'withdraw',
      };

      pendingLocalWithdrawalsRef.current = [newReq, ...pendingLocalWithdrawalsRef.current];
      pendingLocalTransactionsRef.current = [txEntry, ...pendingLocalTransactionsRef.current];
      pendingLocalAlertsRef.current = [wdAlert, ...pendingLocalAlertsRef.current].slice(0, 50);

      setState((prev) => {
        const alreadySaved = prev.payoutAccounts.some(
          (a) =>
            a.provider === input.provider &&
            a.accountNumber.toLowerCase() === accountNumber.toLowerCase()
        );
        const nextAccounts =
          input.saveAccount && !alreadySaved
            ? [
                {
                  id: `acct-${now}`,
                  provider: input.provider,
                  providerLabel,
                  accountTitle,
                  accountNumber,
                  bankName: input.provider === 'bank' ? bankName : undefined,
                  createdAt: formatTodayLabel(),
                },
                ...prev.payoutAccounts,
              ]
            : prev.payoutAccounts;

        const walletPatch = updateActiveWalletBalance(
          prev,
          sessionUsername,
          getActiveWalletBalance(prev, sessionUsername) - cleanAmt
        );
        return {
          ...prev,
          ...walletPatch,
          payoutAccounts: nextAccounts,
          withdrawalRequests: [newReq, ...prev.withdrawalRequests],
          adminLiveAlerts: [wdAlert, ...(prev.adminLiveAlerts ?? [])].slice(0, 50),
          transactions: [txEntry, ...prev.transactions],
          notifications: [notifEntry, ...prev.notifications],
        };
      });

      void persistNewWithdrawalToCloud(
        newReq,
        wdAlert,
        txEntry,
        notifEntry,
        sessionUsername,
        cleanAmt
      );

      const msg = 'Withdrawal request submitted! Waiting for admin approval.';
      showToast(msg, 'info');
      return { ok: true, message: msg };
    },
    [openAuthPrompt, persistNewWithdrawalToCloud, sessionUsername, showToast, state]
  );

  const approveWithdrawalRequest = useCallback(
    (id: string) => {
      const targetOuter = state.withdrawalRequests.find((r) => r.id === id);
      if (!targetOuter || targetOuter.status !== 'Pending') return;
      const reviewedAt = formatNowTimestamp();
      const ownerInfo = resolveWithdrawalOwner(
        {
          username: targetOuter.username,
          accountNumber: targetOuter.accountNumber,
          accountTitle: targetOuter.accountTitle,
        },
        state.adminUsers,
        state.profile
      );
      pendingWithdrawalDecisionsRef.current.set(id, {
        status: 'Approved',
        reviewedAt,
        username: ownerInfo.username,
      });

      setState((prev) => {
        const target = prev.withdrawalRequests.find((r) => r.id === id);
        if (!target || target.status !== 'Pending') return prev;
        const owner = resolveWithdrawalOwner(
          {
            username: target.username,
            accountNumber: target.accountNumber,
            accountTitle: target.accountTitle,
          },
          prev.adminUsers,
          prev.profile
        );
        const nowMs = Date.now();
        return {
          ...prev,
          totalWithdrawn: owner.isOwner ? prev.totalWithdrawn + target.amount : prev.totalWithdrawn,
          adminUsers: owner.isOwner
            ? prev.adminUsers
            : prev.adminUsers.map((u) =>
                u.username.trim().toLowerCase() === owner.username.trim().toLowerCase()
                  ? {
                      ...u,
                      totalWithdrawn: (u.totalWithdrawn ?? 0) + target.amount,
                      walletUpdatedAt: nowMs,
                    }
                  : u
              ),
          withdrawalRequests: prev.withdrawalRequests.map((r) =>
            r.id === id
              ? { ...r, status: 'Approved', reviewedAt, username: owner.username }
              : r
          ),
          transactions: prev.transactions.map((tx) =>
            tx.id === `tx-${id}`
              ? {
                  ...tx,
                  title: `Withdrawal Paid (${target.providerLabel})`,
                  detail: `Sent to ${target.accountTitle} · ${target.accountNumber}`,
                  method: target.providerLabel,
                }
              : tx
          ),
          notifications: [
            {
              id: `notif-wd-approved-${id}`,
              title: 'Withdrawal Approved & Sent!',
              body: `${formatRupees(target.amount)} has been paid to ${target.providerLabel} (${target.accountNumber}).`,
              time: 'Just now',
              read: false,
              targetScreen: 'withdraw',
            },
            ...prev.notifications,
          ],
        };
      });

      void persistWithdrawalDecisionToCloud(id, 'Approved', {
        reviewedAt,
        adminEmail: state.profile.email || OWNER_ADMIN_ACCOUNT.email,
      });

      showToast(
        `Approved! ${formatRupees(targetOuter.amount)} payout marked paid to ${targetOuter.providerLabel}.`,
        'success'
      );
    },
    [
      persistWithdrawalDecisionToCloud,
      showToast,
      state.adminUsers,
      state.profile,
      state.withdrawalRequests,
    ]
  );

  const rejectWithdrawalRequest = useCallback(
    (id: string) => {
      const targetOuter = state.withdrawalRequests.find((r) => r.id === id);
      if (!targetOuter || targetOuter.status !== 'Pending') return;
      const reviewedAt = formatNowTimestamp();
      const ownerInfo = resolveWithdrawalOwner(
        {
          username: targetOuter.username,
          accountNumber: targetOuter.accountNumber,
          accountTitle: targetOuter.accountTitle,
        },
        state.adminUsers,
        state.profile
      );
      const shouldRefundOuter = targetOuter.source !== 'egg-sale';
      pendingWithdrawalDecisionsRef.current.set(id, {
        status: 'Rejected',
        reviewedAt,
        username: ownerInfo.username,
      });

      setState((prev) => {
        const target = prev.withdrawalRequests.find((r) => r.id === id);
        if (!target || target.status !== 'Pending') return prev;
        const owner = resolveWithdrawalOwner(
          {
            username: target.username,
            accountNumber: target.accountNumber,
            accountTitle: target.accountTitle,
          },
          prev.adminUsers,
          prev.profile
        );
        const shouldRefund = target.source !== 'egg-sale';
        const nowMs = Date.now();
        return {
          ...prev,
          walletBalance: owner.isOwner && shouldRefund ? prev.walletBalance + target.amount : prev.walletBalance,
          adminUsers: !owner.isOwner && shouldRefund
            ? prev.adminUsers.map((u) =>
                u.username.trim().toLowerCase() === owner.username.trim().toLowerCase()
                  ? {
                      ...u,
                      walletBalance: (u.walletBalance ?? 0) + target.amount,
                      walletUpdatedAt: nowMs,
                    }
                  : u
              )
            : prev.adminUsers,
          withdrawalRequests: prev.withdrawalRequests.map((r) =>
            r.id === id
              ? { ...r, status: 'Rejected', reviewedAt, username: owner.username }
              : r
          ),
          transactions: prev.transactions.map((tx) =>
            tx.id === `tx-${id}`
              ? {
                  ...tx,
                  title: `Withdrawal Rejected (${target.providerLabel})`,
                  detail: shouldRefund
                    ? `Refunded back to EggBazaar Wallet`
                    : `Rejected by admin`,
                  method: shouldRefund ? 'Refunded' : 'Rejected',
                }
              : tx
          ),
        };
      });

      void persistWithdrawalDecisionToCloud(id, 'Rejected', {
        reason: 'Rejected by admin',
        reviewedAt,
        adminEmail: state.profile.email || OWNER_ADMIN_ACCOUNT.email,
      });

      showToast(
        shouldRefundOuter
          ? `Request rejected. ${formatRupees(targetOuter.amount)} refunded to @${ownerInfo.username} wallet.`
          : `Request rejected for @${ownerInfo.username}.`,
        'info'
      );
    },
    [
      persistWithdrawalDecisionToCloud,
      showToast,
      state.adminUsers,
      state.profile,
      state.withdrawalRequests,
    ]
  );

  const requestWithdrawal = useCallback(
    (amount: number, methodLabel: string): PurchaseResult => {
      const cleanAmt = Math.floor(amount);
      if (cleanAmt < 100) {
        const msg = 'Minimum withdrawal is Rs. 100.';
        showToast(msg, 'error');
        return { ok: false, message: msg };
      }
      if (cleanAmt > state.walletBalance) {
        const msg = 'Amount exceeds your available wallet balance.';
        showToast(msg, 'error');
        return { ok: false, message: msg };
      }

      setState((prev) => {
        const tx: FarmTransaction = {
          id: `tx-${Date.now()}`,
          type: 'withdrawal',
          title: 'Wallet Withdrawal',
          detail: `Payout requested to ${methodLabel}`,
          amountLabel: `-${formatRupees(cleanAmt)}`,
          positive: false,
          timestamp: formatNowTimestamp(),
          method: methodLabel,
        };

        return {
          ...prev,
          walletBalance: prev.walletBalance - cleanAmt,
          totalWithdrawn: prev.totalWithdrawn + cleanAmt,
          transactions: [tx, ...prev.transactions],
        };
      });

      const msg = `Withdrew ${formatRupees(cleanAmt)} to ${methodLabel}.`;
      showToast(msg, 'success');
      return { ok: true, message: msg };
    },
    [showToast, state.walletBalance]
  );

  const topUpWallet = useCallback(
    (amount: number) => {
      const cleanAmt = Math.max(100, Math.floor(amount));
      setState((prev) => {
        const tx: FarmTransaction = {
          id: `tx-${Date.now()}`,
          type: 'deposit',
          title: 'Wallet Top-Up',
          detail: 'Added funds to EggBazaar Wallet',
          amountLabel: `+${formatRupees(cleanAmt)}`,
          positive: true,
          timestamp: formatNowTimestamp(),
          method: 'EasyPaisa / JazzCash',
        };

        return {
          ...prev,
          walletBalance: prev.walletBalance + cleanAmt,
          transactions: [tx, ...prev.transactions],
        };
      });
      showToast(`Added ${formatRupees(cleanAmt)} to your EggBazaar Wallet.`, 'success');
    },
    [showToast]
  );

  const markAllNotificationsRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  }, []);

  const markNotificationRead = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
  }, []);

  const updateProfile = useCallback(
    (input: { displayName: string; email?: string; phone?: string; bio?: string }): AuthResult => {
      const displayName = input.displayName.trim();
      const email = input.email?.trim().toLowerCase() ?? '';
      const phone = input.phone?.trim() ?? '';
      const bio = input.bio?.trim() ?? '';

      if (displayName.length < 2) {
        return { ok: false, message: 'Display name must be at least 2 characters.' };
      }
      if (email && (!email.includes('@') || !email.includes('.'))) {
        return { ok: false, message: 'Please enter a valid email address.' };
      }

      setState((prev) => ({
        ...prev,
        profile: {
          ...prev.profile,
          displayName,
          email: email || prev.profile.email,
          phone,
          bio,
        },
      }));

      setAccounts((prev) =>
        prev.map((acc) =>
          acc.username === (sessionUsername ?? state.profile.username)
            ? {
                ...acc,
                displayName,
                email: email || acc.email,
              }
            : acc
        )
      );

      showToast('Profile details updated!', 'success');
      return { ok: true, message: 'Profile saved successfully.' };
    },
    [sessionUsername, showToast, state.profile.username]
  );

  const changePassword = useCallback(
    (input: {
      currentPassword: string;
      newPassword: string;
      confirmPassword: string;
    }): AuthResult => {
      const targetUsername = sessionUsername ?? state.profile.username;
      const account = accounts.find((a) => a.username === targetUsername);
      if (!account) {
        return { ok: false, message: 'Account not found. Please sign in again.' };
      }
      if (!input.currentPassword) {
        return { ok: false, message: 'Please enter your current password.' };
      }
      if (account.passwordHash !== encodeLocalPass(input.currentPassword)) {
        return { ok: false, message: 'Your current password is incorrect.' };
      }
      if (input.newPassword.length < 6) {
        return { ok: false, message: 'New password must be at least 6 characters.' };
      }
      if (input.newPassword !== input.confirmPassword) {
        return { ok: false, message: 'New password and confirmation do not match.' };
      }

      const nextHash = encodeLocalPass(input.newPassword);
      setAccounts((prev) =>
        prev.map((a) => (a.username === targetUsername ? { ...a, passwordHash: nextHash } : a))
      );

      showToast('Password updated securely!', 'success');
      return { ok: true, message: 'Password updated successfully.' };
    },
    [accounts, sessionUsername, showToast, state.profile.username]
  );

  const updatePreferences = useCallback(
    (patch: Partial<AccountPreferences>) => {
      setState((prev) => ({
        ...prev,
        preferences: {
          ...prev.preferences,
          ...patch,
        },
      }));
      showToast('Account preference saved.', 'info');
    },
    [showToast]
  );

  const updateMarketPricing = useCallback(
    (input: {
      henUnitPrice: number;
      eggRate: number;
      desiHenUnitPrice?: number;
      desiEggRate?: number;
      referralBonusEggs: number;
    }): AuthResult => {
      const henPrice = Math.floor(input.henUnitPrice);
      const eggRate = Math.floor(input.eggRate);
      const desiHenPrice = Math.floor(input.desiHenUnitPrice ?? state.desiHenUnitPrice);
      const desiEggRate = Math.floor(input.desiEggRate ?? state.desiEggRate);
      const bonus = Math.floor(input.referralBonusEggs);

      if (henPrice < 50 || desiHenPrice < 50) {
        return { ok: false, message: 'Hen prices must be at least Rs. 50.' };
      }
      if (eggRate < 1 || desiEggRate < 1) {
        return { ok: false, message: 'Egg rates must be at least Rs. 1.' };
      }
      if (bonus < 0) {
        return { ok: false, message: 'Referral bonus cannot be negative.' };
      }

      setState((prev) => ({
        ...prev,
        henUnitPrice: henPrice,
        eggRate,
        desiHenUnitPrice: desiHenPrice,
        desiEggRate,
        pricingVersion: PRICING_VERSION,
        adminSettings: {
          ...prev.adminSettings,
          referralBonusEggs: bonus,
        },
      }));
      showToast(
        `Rates updated: Farmi ${formatRupees(henPrice)}/${formatRupees(eggRate)} · Desi ${formatRupees(desiHenPrice)}/${formatRupees(desiEggRate)}.`,
        'success'
      );
      return { ok: true, message: 'Live Farmi & Desi market rates updated across EggBazaar.' };
    },
    [showToast, state.desiEggRate, state.desiHenUnitPrice]
  );

  const updateDepositAccount = useCallback(
    (account: DepositAccountConfig): AuthResult => {
      if (account.label.trim().length < 2) {
        return { ok: false, message: 'Method name is required.' };
      }
      if (account.accountTitle.trim().length < 2) {
        return { ok: false, message: 'Account holder name is required.' };
      }
      if (account.accountNumber.trim().length < 5) {
        return { ok: false, message: 'Please enter a valid account or mobile number.' };
      }
      const cleanMin = Math.max(1, Math.floor(account.minAmount ?? 700));
      const rawMax = Math.floor(account.maxAmount ?? 0);
      const cleanMax = rawMax > 0 ? Math.max(cleanMin, rawMax) : 0;

      setState((prev) => {
        const old = prev.depositAccounts.find((a) => a.id === account.id);
        const updatedMethod: DepositAccountConfig = {
          ...account,
          label: account.label.trim(),
          accountTitle: account.accountTitle.trim(),
          accountNumber: account.accountNumber.trim(),
          bankName: account.bankName?.trim() || undefined,
          tillLabel: account.tillLabel.trim() || 'Till ID / IBAN',
          tillValue: account.tillValue.trim() || account.accountNumber.trim(),
          instructions: account.instructions.trim() || 'Send payment and submit your TID.',
          minAmount: cleanMin,
          maxAmount: cleanMax,
          enabled: account.enabled ?? true,
        };
        const actor =
          prev.adminAccounts.find((a) => a.id === activeAdminId) ??
          prev.adminAccounts[0] ??
          INITIAL_FARM_STATE.adminAccounts[0];
        return {
          ...prev,
          depositAccounts: prev.depositAccounts.map((a) =>
            a.id === account.id ? updatedMethod : a
          ),
          auditLogs: [
            {
              id: `aud-${Date.now()}-${Math.floor(Math.random() * 99)}`,
              actorName: actor.name,
              actorEmail: actor.email,
              actorRole: actor.role,
              timestamp: formatNowTimestamp(),
              action: 'UPDATE_PAYMENT_METHOD',
              targetType: 'payment_method',
              targetId: account.id,
              targetLabel: updatedMethod.label,
              oldValue: old ? `${old.label} (${old.accountNumber}) · ${old.enabled === false ? 'Disabled' : 'Enabled'}` : '—',
              newValue: `${updatedMethod.label} (${updatedMethod.accountNumber}) · ${updatedMethod.enabled === false ? 'Disabled' : 'Enabled'}`,
              reason: 'Updated payment method live on Deposit page',
            },
            ...prev.auditLogs,
          ],
        };
      });
      showToast(`${account.label} updated & live on Deposit page!`, 'success');
      return { ok: true, message: `${account.label} details are now live on Deposit page.` };
    },
    [activeAdminId, showToast]
  );

  const updateAdminSettings = useCallback(
    (patch: Partial<AdminSettings>) => {
      setState((prev) => ({
        ...prev,
        adminSettings: {
          ...prev.adminSettings,
          ...patch,
        },
      }));
      showToast('Admin setting saved.', 'info');
    },
    [showToast]
  );

  const adminAdjustUserWallet = useCallback(
    (input: {
      targetId: string;
      isCurrentUser: boolean;
      delta: number;
      reason: string;
    }): AuthResult => {
      const cleanDelta = Math.trunc(input.delta);
      if (!cleanDelta || cleanDelta === 0) {
        return { ok: false, message: 'Enter a non-zero PKR amount to credit or debit.' };
      }
      const cleanReason = input.reason.trim() || 'Admin balance adjustment';

      if (input.isCurrentUser) {
        if (state.walletBalance + cleanDelta < 0) {
          return { ok: false, message: 'Wallet balance cannot go below Rs. 0.' };
        }
        setState((prev) => ({
          ...prev,
          walletBalance: Math.max(0, prev.walletBalance + cleanDelta),
          transactions: [
            {
              id: `tx-adm-${Date.now()}`,
              type: cleanDelta > 0 ? 'deposit' : 'withdrawal',
              title: cleanDelta > 0 ? 'Admin Wallet Credit' : 'Admin Wallet Debit',
              detail: cleanReason,
              amountLabel: `${cleanDelta > 0 ? '+' : '-'}${formatRupees(Math.abs(cleanDelta))}`,
              positive: cleanDelta > 0,
              timestamp: formatNowTimestamp(),
              method: 'Admin Panel',
            },
            ...prev.transactions,
          ],
          notifications: [
            {
              id: `notif-adm-${Date.now()}`,
              title: cleanDelta > 0 ? 'Wallet Credited by Admin' : 'Wallet Adjusted by Admin',
              body: `${cleanDelta > 0 ? '+' : '-'}${formatRupees(Math.abs(cleanDelta))} · ${cleanReason}`,
              time: 'Just now',
              read: false,
              targetScreen: 'transactions',
            },
            ...prev.notifications,
          ],
        }));
      } else {
        setState((prev) => ({
          ...prev,
          adminUsers: prev.adminUsers.map((u) =>
            u.id === input.targetId
              ? {
                  ...u,
                  walletBalance: Math.max(0, u.walletBalance + cleanDelta),
                  walletUpdatedAt: Date.now(),
                }
              : u
          ),
        }));
      }

      showToast(
        `Wallet ${cleanDelta > 0 ? 'credited' : 'debited'} ${formatRupees(Math.abs(cleanDelta))}.`,
        'success'
      );
      return { ok: true, message: 'Wallet balance updated.' };
    },
    [showToast, state.walletBalance]
  );

  const adminGiftEggs = useCallback(
    (input: { targetId: string; isCurrentUser: boolean; eggs: number }): AuthResult => {
      const qty = Math.floor(input.eggs);
      if (qty < 1) {
        return { ok: false, message: 'Enter at least 1 egg to add.' };
      }

      if (input.isCurrentUser) {
        setState((prev) => ({
          ...prev,
          pendingEggs: prev.pendingEggs + qty,
          transactions: [
            {
              id: `tx-egg-adm-${Date.now()}`,
              type: 'harvest',
              title: 'Admin Bonus Eggs',
              detail: `+${qty} bonus ${qty === 1 ? 'egg' : 'eggs'} gifted by Admin`,
              amountLabel: `+${qty} Eggs`,
              positive: true,
              timestamp: formatNowTimestamp(),
              method: 'Admin Panel',
            },
            ...prev.transactions,
          ],
        }));
      } else {
        setState((prev) => ({
          ...prev,
          adminUsers: prev.adminUsers.map((u) =>
            u.id === input.targetId ? { ...u, eggsCollected: u.eggsCollected + qty } : u
          ),
        }));
      }

      showToast(`Added ${qty} bonus ${qty === 1 ? 'egg' : 'eggs'}!`, 'success');
      return { ok: true, message: 'Eggs added successfully.' };
    },
    [showToast]
  );

  const adminToggleUserStatus = useCallback(
    (userId: string) => {
      setState((prev) => ({
        ...prev,
        adminUsers: prev.adminUsers.map((u) =>
          u.id === userId
            ? { ...u, status: u.status === 'Active' ? 'Suspended' : 'Active' }
            : u
        ),
      }));
      showToast('User account status updated.', 'info');
    },
    [showToast]
  );

  const adminApproveDeposit = useCallback(
    (id: string, isCurrentUser: boolean) => {
      if (isCurrentUser) {
        approveDepositRequest(id);
        return;
      }
      setState((prev) => {
        const target = prev.adminDeposits.find((d) => d.id === id);
        if (!target || target.status !== 'Pending') return prev;
        return {
          ...prev,
          adminDeposits: prev.adminDeposits.map((d) =>
            d.id === id ? { ...d, status: 'Approved', reviewedAt: formatNowTimestamp() } : d
          ),
          adminUsers: prev.adminUsers.map((u) =>
            u.username === target.username
              ? { ...u, walletBalance: u.walletBalance + target.amount }
              : u
          ),
        };
      });
      showToast('Deposit approved and credited to user wallet!', 'success');
    },
    [approveDepositRequest, showToast]
  );

  const adminRejectDeposit = useCallback(
    (id: string, isCurrentUser: boolean) => {
      if (isCurrentUser) {
        rejectDepositRequest(id);
        return;
      }
      setState((prev) => ({
        ...prev,
        adminDeposits: prev.adminDeposits.map((d) =>
          d.id === id && d.status === 'Pending'
            ? { ...d, status: 'Rejected', reviewedAt: formatNowTimestamp() }
            : d
        ),
      }));
      showToast('Deposit request rejected.', 'error');
    },
    [rejectDepositRequest, showToast]
  );

  const adminApproveWithdrawal = useCallback(
    (id: string, isCurrentUser: boolean) => {
      if (isCurrentUser) {
        approveWithdrawalRequest(id);
        return;
      }
      setState((prev) => {
        const target = prev.adminWithdrawals.find((w) => w.id === id);
        if (!target || target.status !== 'Pending') return prev;
        return {
          ...prev,
          adminWithdrawals: prev.adminWithdrawals.map((w) =>
            w.id === id ? { ...w, status: 'Approved', reviewedAt: formatNowTimestamp() } : w
          ),
          adminUsers: prev.adminUsers.map((u) =>
            u.username === target.username
              ? { ...u, totalWithdrawn: u.totalWithdrawn + target.amount }
              : u
          ),
        };
      });
      showToast('Withdrawal marked as paid!', 'success');
    },
    [approveWithdrawalRequest, showToast]
  );

  const adminRejectWithdrawal = useCallback(
    (id: string, isCurrentUser: boolean) => {
      if (isCurrentUser) {
        rejectWithdrawalRequest(id);
        return;
      }
      setState((prev) => {
        const target = prev.adminWithdrawals.find((w) => w.id === id);
        if (!target || target.status !== 'Pending') return prev;
        return {
          ...prev,
          adminWithdrawals: prev.adminWithdrawals.map((w) =>
            w.id === id ? { ...w, status: 'Rejected', reviewedAt: formatNowTimestamp() } : w
          ),
          adminUsers: prev.adminUsers.map((u) =>
            u.username === target.username
              ? { ...u, walletBalance: u.walletBalance + target.amount }
              : u
          ),
        };
      });
      showToast('Withdrawal rejected & refunded to user wallet.', 'info');
    },
    [rejectWithdrawalRequest, showToast]
  );

  const activeAdmin = useMemo<AdminAccount>(() => {
    return (
      state.adminAccounts.find((a) => a.id === activeAdminId) ??
      state.adminAccounts[0] ??
      INITIAL_FARM_STATE.adminAccounts[0]
    );
  }, [activeAdminId, state.adminAccounts]);

  const makeAudit = useCallback(
    (
      entry: Omit<AuditLogEntry, 'id' | 'timestamp' | 'actorName' | 'actorEmail' | 'actorRole'>
    ): AuditLogEntry => ({
      ...entry,
      id: `aud-${Date.now()}-${Math.floor(Math.random() * 99)}`,
      actorName: activeAdmin.name,
      actorEmail: activeAdmin.email,
      actorRole: activeAdmin.role,
      timestamp: formatNowTimestamp(),
    }),
    [activeAdmin]
  );

  const logAdminAction = useCallback(
    (entry: Omit<AuditLogEntry, 'id' | 'timestamp' | 'actorName' | 'actorEmail' | 'actorRole'>) => {
      setState((prev) => ({
        ...prev,
        auditLogs: [makeAudit(entry), ...prev.auditLogs],
      }));
    },
    [makeAudit]
  );

  const addDepositAccount = useCallback(
    (account: Omit<DepositAccountConfig, 'id'>): AuthResult => {
      if (account.label.trim().length < 2 || account.accountTitle.trim().length < 2) {
        return { ok: false, message: 'Method name and account title are required.' };
      }
      if (account.accountNumber.trim().length < 5) {
        return { ok: false, message: 'Enter a valid account or mobile number.' };
      }
      const cleanMin = Math.max(1, Math.floor(account.minAmount ?? 700));
      const rawMax = Math.floor(account.maxAmount ?? 0);
      const cleanMax = rawMax > 0 ? Math.max(cleanMin, rawMax) : 0;
      const newId = `pm-${Date.now()}`;
      const newMethod: DepositAccountConfig = {
        ...account,
        id: newId,
        label: account.label.trim(),
        accountTitle: account.accountTitle.trim(),
        accountNumber: account.accountNumber.trim(),
        bankName: account.bankName?.trim() || undefined,
        tillLabel: account.tillLabel.trim() || 'Till ID / IBAN',
        tillValue: account.tillValue.trim() || account.accountNumber.trim(),
        instructions: account.instructions.trim() || 'Send payment and submit your TID.',
        minAmount: cleanMin,
        maxAmount: cleanMax,
        enabled: account.enabled ?? true,
      };
      setState((prev) => ({
        ...prev,
        depositAccounts: [...prev.depositAccounts, newMethod],
        auditLogs: [
          makeAudit({
            action: 'ADD_PAYMENT_METHOD',
            targetType: 'payment_method',
            targetId: newId,
            targetLabel: newMethod.label,
            oldValue: '—',
            newValue: `${newMethod.label} (${newMethod.accountNumber})`,
            reason: 'Added new payment method',
          }),
          ...prev.auditLogs,
        ],
      }));
      showToast(`${newMethod.label} added & live on Deposit page!`, 'success');
      return { ok: true, message: 'Payment method added.' };
    },
    [makeAudit, showToast]
  );

  const deleteDepositAccount = useCallback(
    (id: string) => {
      setState((prev) => {
        const target = prev.depositAccounts.find((a) => a.id === id);
        if (!target) return prev;
        return {
          ...prev,
          depositAccounts: prev.depositAccounts.filter((a) => a.id !== id),
          auditLogs: [
            makeAudit({
              action: 'DELETE_PAYMENT_METHOD',
              targetType: 'payment_method',
              targetId: id,
              targetLabel: target.label,
              oldValue: `${target.label} (${target.accountNumber})`,
              newValue: 'Deleted',
              reason: 'Removed payment method from admin panel',
            }),
            ...prev.auditLogs,
          ],
        };
      });
      showToast('Payment method removed.', 'info');
    },
    [makeAudit, showToast]
  );

  const adminBanUser = useCallback(
    (input: {
      targetId: string;
      isCurrentUser: boolean;
      reason: string;
      instructions: string;
    }): AuthResult => {
      const reason = input.reason.trim();
      if (reason.length < 4) {
        return { ok: false, message: 'Please enter a ban reason (at least 4 characters).' };
      }
      const instructions =
        input.instructions.trim() ||
        'Submit a ban appeal ticket below or contact official EggBazaar support with your account details.';
      const nowStr = formatNowTimestamp();

      setState((prev) => {
        if (input.isCurrentUser) {
          return {
            ...prev,
            currentUserBan: {
              banned: true,
              reason,
              instructions,
              bannedAt: nowStr,
              bannedBy: activeAdmin.email,
            },
            auditLogs: [
              makeAudit({
                action: 'BAN_USER',
                targetType: 'user',
                targetId: input.targetId,
                targetLabel: prev.profile.username,
                oldValue: 'Active',
                newValue: 'Banned',
                reason,
              }),
              ...prev.auditLogs,
            ],
          };
        }
        const target = prev.adminUsers.find((u) => u.id === input.targetId);
        return {
          ...prev,
          adminUsers: prev.adminUsers.map((u) =>
            u.id === input.targetId
              ? { ...u, status: 'Banned', banReason: reason, banInstructions: instructions }
              : u
          ),
          auditLogs: [
            makeAudit({
              action: 'BAN_USER',
              targetType: 'user',
              targetId: input.targetId,
              targetLabel: target?.username ?? input.targetId,
              oldValue: target?.status ?? 'Active',
              newValue: 'Banned',
              reason,
            }),
            ...prev.auditLogs,
          ],
        };
      });
      showToast('User banned with instructions displayed.', 'error');
      return { ok: true, message: 'User banned.' };
    },
    [activeAdmin.email, makeAudit, showToast]
  );

  const adminUnbanUser = useCallback(
    (input: { targetId: string; isCurrentUser: boolean; reason: string }): AuthResult => {
      const reason = input.reason.trim() || 'Account restored after review';
      setState((prev) => {
        if (input.isCurrentUser) {
          return {
            ...prev,
            currentUserBan: { banned: false, reason: '', instructions: '' },
            auditLogs: [
              makeAudit({
                action: 'UNBAN_USER',
                targetType: 'user',
                targetId: input.targetId,
                targetLabel: prev.profile.username,
                oldValue: 'Banned',
                newValue: 'Active',
                reason,
              }),
              ...prev.auditLogs,
            ],
          };
        }
        const target = prev.adminUsers.find((u) => u.id === input.targetId);
        return {
          ...prev,
          adminUsers: prev.adminUsers.map((u) =>
            u.id === input.targetId
              ? { ...u, status: 'Active', banReason: undefined, banInstructions: undefined }
              : u
          ),
          auditLogs: [
            makeAudit({
              action: 'UNBAN_USER',
              targetType: 'user',
              targetId: input.targetId,
              targetLabel: target?.username ?? input.targetId,
              oldValue: target?.status ?? 'Banned',
              newValue: 'Active',
              reason,
            }),
            ...prev.auditLogs,
          ],
        };
      });
      showToast('User account unbanned and restored!', 'success');
      return { ok: true, message: 'User unbanned.' };
    },
    [makeAudit, showToast]
  );

  const adminUpdateUserNote = useCallback(
    (input: { targetId: string; isCurrentUser: boolean; note: string }) => {
      setState((prev) => {
        if (input.isCurrentUser) {
          return { ...prev, currentUserNotes: input.note };
        }
        return {
          ...prev,
          adminUsers: prev.adminUsers.map((u) =>
            u.id === input.targetId ? { ...u, notes: input.note } : u
          ),
        };
      });
      showToast('Admin note saved.', 'info');
    },
    [showToast]
  );

  const adminSendPersonalNotification = useCallback(
    (input: { username: string; isCurrentUser: boolean; title: string; body: string }) => {
      setState((prev) => ({
        ...prev,
        notifications: input.isCurrentUser
          ? [
              {
                id: `notif-pers-${Date.now()}`,
                title: input.title,
                body: input.body,
                time: 'Just now',
                read: false,
              },
              ...prev.notifications,
            ]
          : prev.notifications,
        auditLogs: [
          makeAudit({
            action: 'SEND_NOTIFICATION',
            targetType: 'user',
            targetId: input.username,
            targetLabel: `@${input.username}`,
            oldValue: '—',
            newValue: input.title,
            reason: input.body.slice(0, 80),
          }),
          ...prev.auditLogs,
        ],
      }));
      showToast(`Notification sent to @${input.username}.`, 'success');
    },
    [makeAudit, showToast]
  );

  const adminSendPasswordReset = useCallback(
    (email: string, username: string) => {
      logAdminAction({
        action: 'SEND_PASSWORD_RESET',
        targetType: 'user',
        targetId: username,
        targetLabel: `@${username} (${email})`,
        oldValue: '—',
        newValue: 'Reset link triggered',
        reason: 'Requested by admin (password never viewed or stored)',
      });
      showToast(`Password reset email queued for ${email}.`, 'info');
    },
    [logAdminAction, showToast]
  );

  const adminApproveDepositWithAudit = useCallback(
    (id: string, _isCurrentUser: boolean, note = 'Verified payment reference') => {
      const cleanNote = note.trim() || 'Verified payment reference';
      const now = formatNowTimestamp();

      // Lookup in either list so a mismatched flag never blocks confirmation
      const currentTarget = state.depositRequests.find((r) => r.id === id);
      const adminTarget = state.adminDeposits.find((d) => d.id === id);
      const isInDepositRequests = Boolean(currentTarget);
      const existing = currentTarget ?? adminTarget;

      if (!existing) {
        showToast('Deposit request not found.', 'error');
        return;
      }
      if (existing.status !== 'Pending') {
        showToast(`Deposit is already ${existing.status}.`, 'info');
        return;
      }

      const owner = currentTarget
        ? resolveDepositOwner(currentTarget, state.adminUsers, state.profile)
        : {
            username: adminTarget!.username,
            displayName:
              state.adminUsers.find(
                (u) => u.username.toLowerCase() === adminTarget!.username.toLowerCase()
              )?.displayName ?? adminTarget!.username,
            phone: '',
            matchedAdminUser:
              state.adminUsers.find(
                (u) => u.username.toLowerCase() === adminTarget!.username.toLowerCase()
              ) ?? null,
          };

      const targetUsername = owner.username;
      const targetKey = targetUsername.trim().toLowerCase();
      const auditLog = makeAudit({
        action: 'APPROVE_DEPOSIT',
        targetType: 'deposit',
        targetId: id,
        targetLabel: `@${targetUsername} · ${formatRupees(existing.amount)}`,
        oldValue: 'Pending',
        newValue: 'Approved',
        reason: cleanNote,
      });

      pendingDepositDecisionsRef.current.set(id, {
        status: 'Approved',
        reviewedAt: now,
        username: targetUsername,
      });

      setState((prev) => {
        if (isInDepositRequests) {
          const target = prev.depositRequests.find((r) => r.id === id);
          if (!target || target.status !== 'Pending') return prev;
          const isRootOwner =
            targetKey === prev.profile.username.trim().toLowerCase();
          const matchedUser = prev.adminUsers.find(
            (u) => u.username.trim().toLowerCase() === targetKey
          );
          const beforeBal = matchedUser ? matchedUser.walletBalance ?? 0 : prev.walletBalance;
          const shouldCreditRoot = isRootOwner || !matchedUser;
          const ledger: LedgerEntry = {
            id: `ldg-${Date.now()}`,
            username: targetUsername,
            type: 'deposit',
            amount: target.amount,
            balanceBefore: beforeBal,
            balanceAfter: beforeBal + target.amount,
            refId: target.tid,
            note: `${target.providerLabel} deposit approved (${cleanNote})`,
            createdBy: activeAdmin.email,
            timestamp: now,
          };
          const nextOptimistic: FarmState = {
            ...prev,
            walletBalance: shouldCreditRoot ? prev.walletBalance + target.amount : prev.walletBalance,
            depositRequests: prev.depositRequests.map((r) =>
              r.id === id
                ? { ...r, username: targetUsername, status: 'Approved', reviewedAt: now }
                : r
            ),
            adminUsers: prev.adminUsers.map((u) =>
              u.username.trim().toLowerCase() === targetKey
                ? {
                    ...u,
                    walletBalance: (u.walletBalance ?? 0) + target.amount,
                    totalDeposits: (u.totalDeposits ?? 0) + target.amount,
                    walletUpdatedAt: Date.now(),
                  }
                : u
            ),
            transactions: prev.transactions.map((tx) =>
              tx.id === `tx-${id}`
                ? {
                    ...tx,
                    title: `Deposit Approved (${target.providerLabel})`,
                    detail: `${target.senderName ? `${target.senderName} · ` : ''}TID: ${target.tid} · Added to EggBazaar Wallet`,
                    method: target.providerLabel,
                  }
                : tx
            ),
            notifications: [
              {
                id: `notif-depdec-approved-${id}`,
                title: 'Deposit Approved!',
                body: `${formatRupees(target.amount)} via ${target.providerLabel} (TID: ${target.tid}) added to @${targetUsername}'s wallet.`,
                time: 'Just now',
                read: false,
                targetScreen: 'deposit',
              },
              ...prev.notifications,
            ],
            ledgerEntries: [ledger, ...prev.ledgerEntries],
            auditLogs: [auditLog, ...prev.auditLogs],
          };
          return reconcileDepositAndReferralBonusEggs(nextOptimistic).state;
        }

        const target = prev.adminDeposits.find((d) => d.id === id);
        if (!target || target.status !== 'Pending') return prev;
        const user = prev.adminUsers.find((u) => u.username.trim().toLowerCase() === targetKey);
        const before = user?.walletBalance ?? 0;
        const ledger: LedgerEntry = {
          id: `ldg-${Date.now()}`,
          username: target.username,
          type: 'deposit',
          amount: target.amount,
          balanceBefore: before,
          balanceAfter: before + target.amount,
          refId: target.tid,
          note: `${target.providerLabel} deposit approved (${cleanNote})`,
          createdBy: activeAdmin.email,
          timestamp: now,
        };
        return {
          ...prev,
          adminDeposits: prev.adminDeposits.map((d) =>
            d.id === id ? { ...d, status: 'Approved', reviewedAt: now } : d
          ),
          adminUsers: prev.adminUsers.map((u) =>
            u.username.trim().toLowerCase() === targetKey
              ? {
                  ...u,
                  walletBalance: (u.walletBalance ?? 0) + target.amount,
                  totalDeposits: (u.totalDeposits ?? 0) + target.amount,
                }
              : u
          ),
          ledgerEntries: [ledger, ...prev.ledgerEntries],
          auditLogs: [auditLog, ...prev.auditLogs],
        };
      });

      void persistDepositDecisionToCloud(id, 'Approved', {
        reason: cleanNote,
        reviewedAt: now,
        adminEmail: activeAdmin.email,
        auditLog,
      }).then((res) => {
        if (!res.ok) {
          showToast(
            `Approval could not save to cloud: ${res.error ?? 'Network error'}. Please tap Refresh and retry.`,
            'error'
          );
        }
      });

      showToast(
        `Deposit approved! ${formatRupees(existing.amount)} credited to @${targetUsername}.`,
        'success'
      );
    },
    [
      activeAdmin.email,
      makeAudit,
      persistDepositDecisionToCloud,
      showToast,
      state.adminDeposits,
      state.adminUsers,
      state.depositRequests,
      state.profile,
    ]
  );

  const adminRejectDepositWithReason = useCallback(
    (id: string, _isCurrentUser: boolean, reason: string) => {
      const cleanReason = reason.trim() || 'Could not verify transaction ID';
      const now = formatNowTimestamp();

      const currentTarget = state.depositRequests.find((r) => r.id === id);
      const adminTarget = state.adminDeposits.find((d) => d.id === id);
      const isInDepositRequests = Boolean(currentTarget);
      const existing = currentTarget ?? adminTarget;

      if (!existing) {
        showToast('Deposit request not found.', 'error');
        return;
      }
      if (existing.status !== 'Pending') {
        showToast(`Deposit is already ${existing.status}.`, 'info');
        return;
      }

      const owner = currentTarget
        ? resolveDepositOwner(currentTarget, state.adminUsers, state.profile)
        : {
            username: adminTarget!.username,
            displayName: adminTarget!.username,
            phone: '',
            matchedAdminUser: null,
          };
      const targetUsername = owner.username;
      const auditLog = makeAudit({
        action: 'REJECT_DEPOSIT',
        targetType: 'deposit',
        targetId: id,
        targetLabel: `@${targetUsername} · ${formatRupees(existing.amount)}`,
        oldValue: 'Pending',
        newValue: 'Rejected',
        reason: cleanReason,
      });

      pendingDepositDecisionsRef.current.set(id, {
        status: 'Rejected',
        reviewedAt: now,
        rejectReason: cleanReason,
        username: targetUsername,
      });

      setState((prev) => {
        if (isInDepositRequests) {
          const target = prev.depositRequests.find((r) => r.id === id);
          if (!target || target.status !== 'Pending') return prev;
          return {
            ...prev,
            depositRequests: prev.depositRequests.map((r) =>
              r.id === id
                ? {
                    ...r,
                    username: targetUsername,
                    status: 'Rejected',
                    rejectReason: cleanReason,
                    reviewedAt: now,
                  }
                : r
            ),
            transactions: prev.transactions.map((tx) =>
              tx.id === `tx-${id}`
                ? {
                    ...tx,
                    title: `Deposit Rejected (${target.providerLabel})`,
                    detail: `TID: ${target.tid} · Reason: ${cleanReason}`,
                    method: 'Rejected',
                  }
                : tx
            ),
            notifications: [
              {
                id: `notif-depdec-rejected-${id}`,
                title: `Deposit Rejected (${formatRupees(target.amount)})`,
                body: `Reason: ${cleanReason}`,
                time: 'Just now',
                read: false,
                targetScreen: 'deposit',
              },
              ...prev.notifications,
            ],
            auditLogs: [auditLog, ...prev.auditLogs],
          };
        }

        const target = prev.adminDeposits.find((d) => d.id === id);
        if (!target || target.status !== 'Pending') return prev;
        return {
          ...prev,
          adminDeposits: prev.adminDeposits.map((d) =>
            d.id === id
              ? {
                  ...d,
                  status: 'Rejected',
                  rejectReason: cleanReason,
                  reviewedAt: now,
                }
              : d
          ),
          auditLogs: [auditLog, ...prev.auditLogs],
        };
      });

      void persistDepositDecisionToCloud(id, 'Rejected', {
        reason: cleanReason,
        reviewedAt: now,
        adminEmail: activeAdmin.email,
        auditLog,
      }).then((res) => {
        if (!res.ok) {
          showToast(
            `Rejection could not save to cloud: ${res.error ?? 'Network error'}. Please tap Refresh and retry.`,
            'error'
          );
        }
      });

      showToast(`Deposit rejected for @${targetUsername}.`, 'error');
    },
    [
      activeAdmin.email,
      makeAudit,
      persistDepositDecisionToCloud,
      showToast,
      state.adminDeposits,
      state.adminUsers,
      state.depositRequests,
      state.profile,
    ]
  );

  const adminApproveWithdrawalWithRef = useCallback(
    (id: string, isCurrentUser: boolean, payoutRef: string) => {
      const cleanRef = payoutRef.trim() || `PAY-${String(Date.now()).slice(-6)}`;
      const now = formatNowTimestamp();

      const currentTarget = state.withdrawalRequests.find((r) => r.id === id);
      const adminTarget = state.adminWithdrawals.find((w) => w.id === id);
      const resolvedCurrent = currentTarget
        ? true
        : adminTarget
          ? false
          : isCurrentUser;
      const existing = resolvedCurrent ? currentTarget : adminTarget;

      if (!existing) {
        showToast('Withdrawal request not found.', 'error');
        return;
      }
      if (existing.status !== 'Pending') {
        showToast(`Withdrawal is already ${existing.status}.`, 'info');
        return;
      }

      const ownerInfo = resolveWithdrawalOwner(
        {
          username: existing.username || adminTarget?.username,
          accountNumber: existing.accountNumber,
          accountTitle: existing.accountTitle,
        },
        state.adminUsers,
        state.profile
      );
      const targetUsername = ownerInfo.username;
      const auditEntry = makeAudit({
        action: 'APPROVE_WITHDRAWAL',
        targetType: 'withdrawal',
        targetId: id,
        targetLabel: `@${targetUsername} · ${formatRupees(existing.amount)}`,
        oldValue: 'Pending',
        newValue: `Paid (${cleanRef})`,
        reason: `Released to ${existing.accountTitle} (${existing.accountNumber})`,
      });

      pendingWithdrawalDecisionsRef.current.set(id, {
        status: 'Approved',
        reviewedAt: now,
        payoutRef: cleanRef,
        username: targetUsername,
      });

      setState((prev) => {
        const target = resolvedCurrent
          ? prev.withdrawalRequests.find((r) => r.id === id)
          : prev.adminWithdrawals.find((w) => w.id === id);
        if (!target || target.status !== 'Pending') return prev;
        const owner = resolveWithdrawalOwner(
          {
            username: target.username || adminTarget?.username,
            accountNumber: target.accountNumber,
            accountTitle: target.accountTitle,
          },
          prev.adminUsers,
          prev.profile
        );
        const nowMs = Date.now();
        const bal = owner.isOwner ? prev.walletBalance : owner.user?.walletBalance ?? 0;
        const ledger: LedgerEntry = {
          id: `ldg-${nowMs}`,
          username: owner.username,
          type: 'withdrawal',
          amount: -target.amount,
          balanceBefore: bal + (target.source === 'egg-sale' ? 0 : target.amount),
          balanceAfter: bal,
          refId: cleanRef,
          note: `${target.providerLabel} payout paid to ${target.accountNumber}`,
          createdBy: activeAdmin.email,
          timestamp: now,
        };
        return {
          ...prev,
          totalWithdrawn: owner.isOwner ? prev.totalWithdrawn + target.amount : prev.totalWithdrawn,
          adminUsers: owner.isOwner
            ? prev.adminUsers
            : prev.adminUsers.map((u) =>
                u.username.trim().toLowerCase() === owner.username.trim().toLowerCase()
                  ? {
                      ...u,
                      totalWithdrawn: (u.totalWithdrawn ?? 0) + target.amount,
                      walletUpdatedAt: nowMs,
                    }
                  : u
              ),
          withdrawalRequests: prev.withdrawalRequests.map((r) =>
            r.id === id
              ? { ...r, status: 'Approved', payoutRef: cleanRef, reviewedAt: now, username: owner.username }
              : r
          ),
          adminWithdrawals: prev.adminWithdrawals.map((w) =>
            w.id === id
              ? { ...w, status: 'Approved', payoutRef: cleanRef, reviewedAt: now }
              : w
          ),
          transactions: prev.transactions.map((tx) =>
            tx.id === `tx-${id}`
              ? {
                  ...tx,
                  title: `Withdrawal Paid (${target.providerLabel})`,
                  detail: `Sent to ${target.accountTitle} · ${target.accountNumber} · Ref: ${cleanRef}`,
                  method: target.providerLabel,
                }
              : tx
          ),
          notifications: [
            {
              id: `notif-wd-approved-${id}`,
              title: 'Withdrawal Paid!',
              body: `${formatRupees(target.amount)} sent to ${target.providerLabel} (${target.accountNumber}) · Ref: ${cleanRef}.`,
              time: 'Just now',
              read: false,
              targetScreen: 'withdraw',
            },
            ...prev.notifications,
          ],
          ledgerEntries: [ledger, ...prev.ledgerEntries],
          auditLogs: [auditEntry, ...prev.auditLogs],
        };
      });

      void persistWithdrawalDecisionToCloud(id, 'Approved', {
        payoutRef: cleanRef,
        reviewedAt: now,
        adminEmail: activeAdmin.email,
        auditLog: auditEntry,
      }).then((res) => {
        if (!res.ok) {
          showToast(`Cloud sync retry needed: ${res.error ?? 'Connection issue'}`, 'error');
        }
      });

      showToast(
        `Withdrawal marked Paid for @${targetUsername} (Ref: ${cleanRef}).`,
        'success'
      );
    },
    [
      activeAdmin.email,
      makeAudit,
      persistWithdrawalDecisionToCloud,
      showToast,
      state.adminUsers,
      state.adminWithdrawals,
      state.profile,
      state.withdrawalRequests,
    ]
  );

  const adminRejectWithdrawalWithReason = useCallback(
    (id: string, isCurrentUser: boolean, reason: string) => {
      const cleanReason = reason.trim() || 'Account title mismatch';
      const now = formatNowTimestamp();

      const currentTarget = state.withdrawalRequests.find((r) => r.id === id);
      const adminTarget = state.adminWithdrawals.find((w) => w.id === id);
      const resolvedCurrent = currentTarget
        ? true
        : adminTarget
          ? false
          : isCurrentUser;
      const existing = resolvedCurrent ? currentTarget : adminTarget;

      if (!existing) {
        showToast('Withdrawal request not found.', 'error');
        return;
      }
      if (existing.status !== 'Pending') {
        showToast(`Withdrawal is already ${existing.status}.`, 'info');
        return;
      }

      const ownerInfo = resolveWithdrawalOwner(
        {
          username: existing.username || adminTarget?.username,
          accountNumber: existing.accountNumber,
          accountTitle: existing.accountTitle,
        },
        state.adminUsers,
        state.profile
      );
      const targetUsername = ownerInfo.username;
      const shouldRefundOuter = existing.source !== 'egg-sale';
      const auditEntry = makeAudit({
        action: 'REJECT_WITHDRAWAL',
        targetType: 'withdrawal',
        targetId: id,
        targetLabel: `@${targetUsername} · ${formatRupees(existing.amount)}`,
        oldValue: 'Pending',
        newValue: shouldRefundOuter ? 'Rejected & Refunded' : 'Rejected',
        reason: cleanReason,
      });

      pendingWithdrawalDecisionsRef.current.set(id, {
        status: 'Rejected',
        reviewedAt: now,
        rejectReason: cleanReason,
        username: targetUsername,
      });

      setState((prev) => {
        const target = resolvedCurrent
          ? prev.withdrawalRequests.find((r) => r.id === id)
          : prev.adminWithdrawals.find((w) => w.id === id);
        if (!target || target.status !== 'Pending') return prev;
        const owner = resolveWithdrawalOwner(
          {
            username: target.username || adminTarget?.username,
            accountNumber: target.accountNumber,
            accountTitle: target.accountTitle,
          },
          prev.adminUsers,
          prev.profile
        );
        const shouldRefund = target.source !== 'egg-sale';
        const nowMs = Date.now();
        const before = owner.isOwner ? prev.walletBalance : owner.user?.walletBalance ?? 0;
        const ledger: LedgerEntry = {
          id: `ldg-${nowMs}`,
          username: owner.username,
          type: 'refund',
          amount: shouldRefund ? target.amount : 0,
          balanceBefore: before,
          balanceAfter: before + (shouldRefund ? target.amount : 0),
          refId: id,
          note: `Withdrawal rejected (${cleanReason})`,
          createdBy: activeAdmin.email,
          timestamp: now,
        };
        return {
          ...prev,
          walletBalance: owner.isOwner && shouldRefund ? prev.walletBalance + target.amount : prev.walletBalance,
          adminUsers: !owner.isOwner && shouldRefund
            ? prev.adminUsers.map((u) =>
                u.username.trim().toLowerCase() === owner.username.trim().toLowerCase()
                  ? {
                      ...u,
                      walletBalance: (u.walletBalance ?? 0) + target.amount,
                      walletUpdatedAt: nowMs,
                    }
                  : u
              )
            : prev.adminUsers,
          withdrawalRequests: prev.withdrawalRequests.map((r) =>
            r.id === id
              ? {
                  ...r,
                  status: 'Rejected',
                  rejectReason: cleanReason,
                  reviewedAt: now,
                  username: owner.username,
                }
              : r
          ),
          adminWithdrawals: prev.adminWithdrawals.map((w) =>
            w.id === id
              ? {
                  ...w,
                  status: 'Rejected',
                  rejectReason: cleanReason,
                  reviewedAt: now,
                }
              : w
          ),
          transactions: prev.transactions.map((tx) =>
            tx.id === `tx-${id}`
              ? {
                  ...tx,
                  title: `Withdrawal Rejected (${target.providerLabel})`,
                  detail: `${shouldRefund ? 'Refunded to wallet · ' : ''}Reason: ${cleanReason}`,
                  method: shouldRefund ? 'Refunded' : 'Rejected',
                }
              : tx
          ),
          notifications: [
            {
              id: `notif-wd-rejected-${id}`,
              title: `Withdrawal Rejected (${formatRupees(target.amount)})`,
              body: `Reason: ${cleanReason}. ${shouldRefund ? 'Refunded to wallet.' : 'Please contact support.'}`,
              time: 'Just now',
              read: false,
              targetScreen: 'withdraw',
            },
            ...prev.notifications,
          ],
          ledgerEntries: [ledger, ...prev.ledgerEntries],
          auditLogs: [auditEntry, ...prev.auditLogs],
        };
      });

      void persistWithdrawalDecisionToCloud(id, 'Rejected', {
        reason: cleanReason,
        reviewedAt: now,
        adminEmail: activeAdmin.email,
        auditLog: auditEntry,
      }).then((res) => {
        if (!res.ok) {
          showToast(`Cloud sync retry needed: ${res.error ?? 'Connection issue'}`, 'error');
        }
      });

      showToast(
        `Withdrawal rejected${shouldRefundOuter ? ' & refunded' : ''} for @${targetUsername}.`,
        'info'
      );
    },
    [
      activeAdmin.email,
      makeAudit,
      persistWithdrawalDecisionToCloud,
      showToast,
      state.adminUsers,
      state.adminWithdrawals,
      state.profile,
      state.withdrawalRequests,
    ]
  );

  const adminSaveHenCatalogItem = useCallback(
    (item: HenCatalogItem) => {
      setState((prev) => {
        const exists = prev.henCatalog.some((c) => c.id === item.id);
        const nextCatalog = exists
          ? prev.henCatalog.map((c) => (c.id === item.id ? item : c))
          : [...prev.henCatalog, item];
        return {
          ...prev,
          henCatalog: nextCatalog,
          henUnitPrice: item.breed === 'farmi' && item.id === 'cat-farmi' ? item.price : prev.henUnitPrice,
          desiHenUnitPrice:
            item.breed === 'desi' && item.id === 'cat-desi' ? item.price : prev.desiHenUnitPrice,
          auditLogs: [
            makeAudit({
              action: exists ? 'UPDATE_HEN_PLAN' : 'CREATE_HEN_PLAN',
              targetType: 'hen_plan',
              targetId: item.id,
              targetLabel: item.name,
              oldValue: exists ? 'Previous plan' : '—',
              newValue: `${formatRupees(item.price)} · ${item.dailyEggRate}/day · ${item.durationDays}d`,
              reason: 'Updated via Hens catalog manager',
            }),
            ...prev.auditLogs,
          ],
        };
      });
      showToast(`${item.name} saved!`, 'success');
    },
    [makeAudit, showToast]
  );

  const adminToggleHenCatalogItem = useCallback(
    (id: string) => {
      setState((prev) => {
        const target = prev.henCatalog.find((c) => c.id === id);
        if (!target) return prev;
        const nextEnabled = !target.enabled;
        return {
          ...prev,
          henCatalog: prev.henCatalog.map((c) =>
            c.id === id ? { ...c, enabled: nextEnabled } : c
          ),
          auditLogs: [
            makeAudit({
              action: nextEnabled ? 'ENABLE_HEN_PLAN' : 'DISABLE_HEN_PLAN',
              targetType: 'hen_plan',
              targetId: id,
              targetLabel: target.name,
              oldValue: target.enabled ? 'Enabled' : 'Disabled',
              newValue: nextEnabled ? 'Enabled' : 'Disabled',
              reason: 'Toggled availability',
            }),
            ...prev.auditLogs,
          ],
        };
      });
      showToast('Hen plan availability updated.', 'info');
    },
    [makeAudit, showToast]
  );

  const adminSaveReferralLevels = useCallback(
    (levels: ReferralLevelConfig[], reason: string) => {
      setState((prev) => ({
        ...prev,
        referralLevels: levels,
        auditLogs: [
          makeAudit({
            action: 'UPDATE_REFERRAL_LEVELS',
            targetType: 'referral',
            targetId: 'levels',
            targetLabel: `${levels.length} Referral Levels`,
            oldValue: `${prev.referralLevels.length} levels`,
            newValue: levels.map((l) => `L${l.level}:${l.commissionPercent}%/${l.freeEggs}e`).join(', '),
            reason: reason || 'Updated multi-level reward config',
          }),
          ...prev.auditLogs,
        ],
      }));
      showToast('Referral levels & rewards updated!', 'success');
    },
    [makeAudit, showToast]
  );

  const adminCreateAnnouncement = useCallback(
    (input: Omit<AnnouncementItem, 'id' | 'createdAt' | 'createdBy'>) => {
      const nowStr = formatNowTimestamp();
      const item: AnnouncementItem = {
        ...input,
        id: `ann-${Date.now()}`,
        createdAt: nowStr,
        createdBy: activeAdmin.email,
      };
      setState((prev) => ({
        ...prev,
        announcements: [item, ...prev.announcements],
        notifications:
          input.targetUsernames === 'all' || input.targetUsernames.includes(prev.profile.username)
            ? [
                {
                  id: `notif-ann-${Date.now()}`,
                  title: input.title,
                  body: input.message,
                  time: 'Just now',
                  read: false,
                },
                ...prev.notifications,
              ]
            : prev.notifications,
        auditLogs: [
          makeAudit({
            action: 'PUBLISH_ANNOUNCEMENT',
            targetType: 'announcement',
            targetId: item.id,
            targetLabel: item.title,
            oldValue: '—',
            newValue: `${item.kind} (${item.targetUsernames === 'all' ? 'All users' : `${item.targetUsernames.length} selected`})`,
            reason: item.message.slice(0, 80),
          }),
          ...prev.auditLogs,
        ],
      }));
      showToast('Announcement sent!', 'success');
    },
    [activeAdmin.email, makeAudit, showToast]
  );

  const adminToggleAnnouncement = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      announcements: prev.announcements.map((a) =>
        a.id === id ? { ...a, active: !a.active } : a
      ),
    }));
  }, []);

  const adminDeleteAnnouncement = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        announcements: prev.announcements.filter((a) => a.id !== id),
      }));
      showToast('Announcement deleted.', 'info');
    },
    [showToast]
  );

  const adminReplyTicket = useCallback(
    (ticketId: string, text: string, status?: TicketStatus) => {
      const clean = text.trim();
      if (!clean) return;
      const nowStr = formatNowTimestamp();
      setState((prev) => ({
        ...prev,
        supportTickets: prev.supportTickets.map((t) =>
          t.id === ticketId
            ? {
                ...t,
                status: status ?? (t.status === 'Open' ? 'In Progress' : t.status),
                updatedAt: nowStr,
                messages: [
                  ...t.messages,
                  {
                    id: `msg-${Date.now()}`,
                    senderRole: 'admin',
                    senderName: activeAdmin.name,
                    text: clean,
                    timestamp: nowStr,
                  },
                ],
              }
            : t
        ),
        auditLogs: [
          makeAudit({
            action: 'REPLY_TICKET',
            targetType: 'ticket',
            targetId: ticketId,
            targetLabel: ticketId,
            oldValue: '—',
            newValue: status ?? 'Replied',
            reason: clean.slice(0, 80),
          }),
          ...prev.auditLogs,
        ],
      }));
      showToast('Reply sent to user ticket!', 'success');
    },
    [activeAdmin.name, makeAudit, showToast]
  );

  const adminUpdateTicketStatus = useCallback(
    (ticketId: string, status: TicketStatus) => {
      setState((prev) => ({
        ...prev,
        supportTickets: prev.supportTickets.map((t) =>
          t.id === ticketId ? { ...t, status, updatedAt: formatNowTimestamp() } : t
        ),
      }));
      showToast(`Ticket marked ${status}.`, 'info');
    },
    [showToast]
  );

  const markAllAdminAlertsRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      adminLiveAlerts: (prev.adminLiveAlerts ?? []).map((a) => ({ ...a, read: true })),
    }));
  }, []);

  const markAdminAlertRead = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      adminLiveAlerts: (prev.adminLiveAlerts ?? []).map((a) =>
        a.id === id ? { ...a, read: true } : a
      ),
    }));
  }, []);

  const submitSupportTicket = useCallback(
    (input: { subject: string; category: SupportTicket['category']; message: string }) => {
      const now = Date.now();
      const nowStr = formatNowTimestamp();
      const ticket: SupportTicket = {
        id: `tkt-${String(now).slice(-4)}`,
        username: state.profile.username,
        subject: input.subject.trim() || 'Support Request',
        category: input.category,
        status: 'Open',
        createdAt: nowStr,
        updatedAt: nowStr,
        messages: [
          {
            id: `msg-${now}`,
            senderRole: 'user',
            senderName: state.profile.displayName,
            text: input.message.trim(),
            timestamp: nowStr,
          },
        ],
      };
      const tktAlert: AdminLiveAlert = {
        id: `alert-tkt-${now}`,
        kind: 'new_ticket',
        title: input.category === 'ban_appeal' ? 'New Ban Appeal Ticket' : 'New Support Ticket',
        detail: `${state.profile.displayName} (@${state.profile.username}) · ${ticket.subject}`,
        username: state.profile.username,
        targetPage: 'tickets',
        read: false,
        timestamp: nowStr,
      };
      setState((prev) => ({
        ...prev,
        supportTickets: [ticket, ...prev.supportTickets],
        adminLiveAlerts: [tktAlert, ...(prev.adminLiveAlerts ?? [])].slice(0, 50),
      }));
      showToast('Your ticket has been submitted to EggBazaar Support!', 'success');
    },
    [showToast, state.profile.displayName, state.profile.username]
  );

  const adminSetMaintenance = useCallback(
    (input: { enabled: boolean; message: string; endTime: string }) => {
      const nowStr = formatNowTimestamp();
      setState((prev) => ({
        ...prev,
        adminSettings: {
          ...prev.adminSettings,
          maintenancePreview: input.enabled,
          maintenance: {
            enabled: input.enabled,
            message: input.message.trim() || 'EggBazaar is under maintenance. Back soon!',
            endTime: input.endTime,
            updatedBy: activeAdmin.email,
            updatedAt: nowStr,
          },
        },
        auditLogs: [
          makeAudit({
            action: input.enabled ? 'ENABLE_MAINTENANCE' : 'DISABLE_MAINTENANCE',
            targetType: 'maintenance',
            targetId: 'global',
            targetLabel: 'Platform Maintenance Mode',
            oldValue: prev.adminSettings.maintenance?.enabled ? 'ON' : 'OFF',
            newValue: input.enabled ? 'ON' : 'OFF',
            reason: input.message.trim() || 'Scheduled maintenance toggle',
          }),
          ...prev.auditLogs,
        ],
      }));
      showToast(
        input.enabled ? 'Maintenance Mode enabled for all users.' : 'Maintenance Mode turned OFF.',
        input.enabled ? 'error' : 'success'
      );
    },
    [activeAdmin.email, makeAudit, showToast]
  );

  const adminAddOrUpdateAccount = useCallback(
    (account: AdminAccount) => {
      setState((prev) => {
        const exists = prev.adminAccounts.some((a) => a.id === account.id);
        return {
          ...prev,
          adminAccounts: exists
            ? prev.adminAccounts.map((a) => (a.id === account.id ? account : a))
            : [...prev.adminAccounts, account],
          auditLogs: [
            makeAudit({
              action: exists ? 'UPDATE_ADMIN_ROLE' : 'ADD_ADMIN_ACCOUNT',
              targetType: 'admin_account',
              targetId: account.id,
              targetLabel: account.email,
              oldValue: exists ? 'Previous role' : '—',
              newValue: `${account.role} (2FA: ${account.twoFactorEnabled ? 'ON' : 'OFF'})`,
              reason: 'Updated admin RBAC access',
            }),
            ...prev.auditLogs,
          ],
        };
      });
      showToast(`Admin account ${account.email} saved.`, 'success');
    },
    [makeAudit, showToast]
  );

  const adminToggleAccountActive = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        adminAccounts: prev.adminAccounts.map((a) =>
          a.id === id ? { ...a, active: !a.active } : a
        ),
      }));
      showToast('Admin account status updated.', 'info');
    },
    [showToast]
  );

  const metrics = useMemo(() => {
    const ownedPlans = state.plans.filter((p) => isPlanOwnedBy(p, sessionUsername));
    const activePlans = ownedPlans.filter((p) => p.status === 'Active');
    const totalActiveHens = activePlans.reduce((sum, p) => sum + p.quantity, 0);
    const farmiHensCount = activePlans
      .filter((p) => (p.breed ?? 'farmi') === 'farmi')
      .reduce((sum, p) => sum + p.quantity, 0);
    const desiHensCount = activePlans
      .filter((p) => p.breed === 'desi')
      .reduce((sum, p) => sum + p.quantity, 0);
    const farmiDailyEggs = activePlans
      .filter((p) => (p.breed ?? 'farmi') === 'farmi')
      .reduce((sum, p) => sum + p.quantity * p.dailyEggRate, 0);
    const desiDailyEggs = activePlans
      .filter((p) => p.breed === 'desi')
      .reduce((sum, p) => sum + p.quantity * p.dailyEggRate, 0);
    const farmiDailyEggValue = farmiDailyEggs * state.eggRate;
    const desiDailyEggValue = desiDailyEggs * state.desiEggRate;
    const dailyEggValueTotal = farmiDailyEggValue + desiDailyEggValue;
    const dailyEggsTotal = farmiDailyEggs + desiDailyEggs;
    const activeBonusEggs = getActiveBonusEggs(state, sessionUsername);
    const totalEggsBalance =
      ownedPlans.reduce((sum, p) => sum + p.availableToSell, 0) + activeBonusEggs;
    const farmiEggsBalance =
      ownedPlans
        .filter((p) => (p.breed ?? 'farmi') === 'farmi')
        .reduce((sum, p) => sum + p.availableToSell, 0) + activeBonusEggs;
    const desiEggsBalance = ownedPlans
      .filter((p) => p.breed === 'desi')
      .reduce((sum, p) => sum + p.availableToSell, 0);
    const totalEggsCollected = ownedPlans.reduce((sum, p) => sum + p.collectedEggs, 0);
    const totalHenInvestment = ownedPlans.reduce((sum, p) => sum + p.quantity * p.unitPrice, 0);
    const activeKey = sessionUsername?.trim().toLowerCase() ?? '';
    const isOwnerSession = !activeKey || isOwnerUsername(activeKey);
    const matchingUserRow = !isOwnerSession
      ? state.adminUsers.find((u) => u.username.trim().toLowerCase() === activeKey)
      : undefined;
    const lifetimeRefEggs = isOwnerSession
      ? state.referrals.referralRewardsEggs
      : matchingUserRow?.freeEggsClaimed ?? 0;
    const totalProfitEggs = totalEggsCollected + lifetimeRefEggs;
    const scopedDeposits = isOwnerSession
      ? state.depositRequests
      : state.depositRequests.filter((d) => {
          const owner = resolveDepositOwner(d, state.adminUsers, state.profile);
          return owner.username.trim().toLowerCase() === activeKey;
        });
    const totalApprovedDeposits = Math.max(
      matchingUserRow?.totalDeposits ?? 0,
      scopedDeposits
        .filter((d) => d.status === 'Approved')
        .reduce((sum, d) => sum + d.amount, 0)
    );
    const pendingDepositAmount = scopedDeposits
      .filter((d) => d.status === 'Pending')
      .reduce((sum, d) => sum + d.amount, 0);
    const hasApprovedDeposit = totalApprovedDeposits > 0;
    const unreadCount = state.notifications.filter((n) => !n.read).length;
    const unreadAdminAlerts = (state.adminLiveAlerts ?? []).filter((a) => !a.read).length;
    const coopCyclePercent =
      sessionUsername && totalActiveHens > 0
        ? Math.min(
            99,
            Math.max(1, Math.round(((86400 - state.coopSecondsRemaining) / 86400) * 100))
          )
        : 0;

    return {
      totalActiveHens,
      farmiHensCount,
      desiHensCount,
      farmiDailyEggs,
      desiDailyEggs,
      farmiDailyEggValue,
      desiDailyEggValue,
      dailyEggValueTotal,
      dailyEggsTotal,
      totalEggsBalance,
      farmiEggsBalance,
      desiEggsBalance,
      totalEggsCollected,
      totalHenInvestment,
      totalProfitEggs,
      totalApprovedDeposits,
      pendingDepositAmount,
      hasApprovedDeposit,
      unreadCount,
      unreadAdminAlerts,
      coopCyclePercent,
    };
  }, [state, sessionUsername]);

  const effectiveState = useMemo<FarmState>(() => {
    const ownedPlans = state.plans.filter((p) => isPlanOwnedBy(p, sessionUsername));
    if (!sessionUsername || isOwnerUsername(sessionUsername)) {
      return {
        ...state,
        plans: ownedPlans,
      };
    }
    const activeBalance = getActiveWalletBalance(state, sessionUsername);
    const key = sessionUsername.trim().toLowerCase();
    const userRow = state.adminUsers.find((u) => u.username.trim().toLowerCase() === key);
    const userRefEggs = userRow?.freeEggsClaimed ?? 0;
    const realTeamRefs = state.adminUsers.filter((u) => cleanRefKey(u.referredBy) === key);
    const ownedDeposits = state.depositRequests.filter(
      (d) =>
        resolveDepositOwner(d, state.adminUsers, state.profile).username.trim().toLowerCase() ===
        key
    );
    const ownedWithdrawals = state.withdrawalRequests.filter(
      (w) =>
        resolveWithdrawalOwner(
          { username: w.username, accountNumber: w.accountNumber, accountTitle: w.accountTitle },
          state.adminUsers,
          state.profile
        ).username.trim().toLowerCase() === key
    );
    return {
      ...state,
      plans: ownedPlans,
      depositRequests: ownedDeposits,
      withdrawalRequests: ownedWithdrawals,
      walletBalance: activeBalance,
      totalWithdrawn: userRow?.totalWithdrawn ?? 0,
      eggsSold: userRow?.eggsSold ?? 0,
      referrals: {
        ...state.referrals,
        totalReferrals: realTeamRefs.length,
        activeReferrals: realTeamRefs.filter((u) => (u.totalDeposits ?? 0) > 0 || u.hens > 0).length,
        referralRewardsEggs: userRefEggs,
        claimedEggsCount: userRefEggs,
        availableBonusEggs: userRow?.bonusEggs ?? 0,
      },
    };
  }, [sessionUsername, state]);

  const isAdmin = useMemo(() => {
    if (!sessionUsername) return false;
    const activeAccount = accounts.find(
      (a) => a.username.toLowerCase() === sessionUsername.toLowerCase()
    );
    const activeEmail = (activeAccount?.email ?? state.profile.email ?? '').trim().toLowerCase();
    if (!activeEmail) return false;
    return state.adminAccounts.some(
      (adm) => adm.active && adm.email.trim().toLowerCase() === activeEmail
    );
  }, [accounts, sessionUsername, state.adminAccounts, state.profile.email]);

  const value = useMemo<FarmContextValue>(
    () => ({
      state: effectiveState,
      authStage,
      hasCompletedOnboarding,
      isAuthenticated: Boolean(sessionUsername),
      isAdmin,
      adminRedirectPending,
      clearAdminRedirect,
      authPrompt,
      openAuthPrompt,
      closeAuthPrompt,
      setAuthStage,
      finishSplash,
      completeOnboarding,
      replayIntro,
      login,
      restoreMissingAccountLogin,
      signUp,
      pendingReferralCode,
      clearPendingReferralCode,
      refreshCloudData,
      isUsernameTaken,
      logout,
      ...metrics,
      toast,
      showToast,
      dismissToast,
      buyHens,
      buyBothHens,
      sellEggs,
      addPayoutAccount,
      deletePayoutAccount,
      submitDepositRequest,
      approveDepositRequest,
      rejectDepositRequest,
      submitWithdrawalRequest,
      approveWithdrawalRequest,
      rejectWithdrawalRequest,
      collectPendingEggs,
      claimReferralRewards,
      requestWithdrawal,
      topUpWallet,
      markAllNotificationsRead,
      markNotificationRead,
      markAllAdminAlertsRead,
      markAdminAlertRead,
      updateProfile,
      changePassword,
      updatePreferences,
      updateMarketPricing,
      updateDepositAccount,
      addDepositAccount,
      deleteDepositAccount,
      updateAdminSettings,
      adminAdjustUserWallet,
      adminGiftEggs,
      adminToggleUserStatus,
      adminApproveDeposit,
      adminRejectDeposit,
      adminApproveWithdrawal,
      adminRejectWithdrawal,
      activeAdmin,
      setActiveAdminId,
      viewAsUser,
      setViewAsUser,
      logAdminAction,
      adminBanUser,
      adminUnbanUser,
      adminUpdateUserNote,
      adminSendPersonalNotification,
      adminSendPasswordReset,
      adminApproveDepositWithAudit,
      adminRejectDepositWithReason,
      adminApproveWithdrawalWithRef,
      adminRejectWithdrawalWithReason,
      adminSaveHenCatalogItem,
      adminToggleHenCatalogItem,
      adminSaveReferralLevels,
      adminCreateAnnouncement,
      adminToggleAnnouncement,
      adminDeleteAnnouncement,
      adminReplyTicket,
      adminUpdateTicketStatus,
      submitSupportTicket,
      adminSetMaintenance,
      adminAddOrUpdateAccount,
      adminToggleAccountActive,
    }),
    [
      effectiveState,
      authStage,
      hasCompletedOnboarding,
      sessionUsername,
      isAdmin,
      adminRedirectPending,
      clearAdminRedirect,
      authPrompt,
      openAuthPrompt,
      closeAuthPrompt,
      finishSplash,
      completeOnboarding,
      replayIntro,
      login,
      restoreMissingAccountLogin,
      signUp,
      pendingReferralCode,
      clearPendingReferralCode,
      refreshCloudData,
      isUsernameTaken,
      logout,
      metrics,
      toast,
      showToast,
      dismissToast,
      buyHens,
      buyBothHens,
      sellEggs,
      addPayoutAccount,
      deletePayoutAccount,
      submitDepositRequest,
      approveDepositRequest,
      rejectDepositRequest,
      submitWithdrawalRequest,
      approveWithdrawalRequest,
      rejectWithdrawalRequest,
      collectPendingEggs,
      claimReferralRewards,
      requestWithdrawal,
      topUpWallet,
      markAllNotificationsRead,
      markNotificationRead,
      markAllAdminAlertsRead,
      markAdminAlertRead,
      updateProfile,
      changePassword,
      updatePreferences,
      updateMarketPricing,
      updateDepositAccount,
      addDepositAccount,
      deleteDepositAccount,
      updateAdminSettings,
      adminAdjustUserWallet,
      adminGiftEggs,
      adminToggleUserStatus,
      adminApproveDeposit,
      adminRejectDeposit,
      adminApproveWithdrawal,
      adminRejectWithdrawal,
      activeAdmin,
      viewAsUser,
      logAdminAction,
      adminBanUser,
      adminUnbanUser,
      adminUpdateUserNote,
      adminSendPersonalNotification,
      adminSendPasswordReset,
      adminApproveDepositWithAudit,
      adminRejectDepositWithReason,
      adminApproveWithdrawalWithRef,
      adminRejectWithdrawalWithReason,
      adminSaveHenCatalogItem,
      adminToggleHenCatalogItem,
      adminSaveReferralLevels,
      adminCreateAnnouncement,
      adminToggleAnnouncement,
      adminDeleteAnnouncement,
      adminReplyTicket,
      adminUpdateTicketStatus,
      submitSupportTicket,
      adminSetMaintenance,
      adminAddOrUpdateAccount,
      adminToggleAccountActive,
    ]
  );

  return <FarmContext.Provider value={value}>{children}</FarmContext.Provider>;
}

export function useFarm() {
  const ctx = useContext(FarmContext);
  if (!ctx) throw new Error('useFarm must be used inside FarmProvider');
  return ctx;
}
