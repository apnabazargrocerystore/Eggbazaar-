export type AuthStage = 'splash' | 'onboarding' | 'login' | 'signup' | 'app';

export interface LocalAccount {
  username: string;
  displayName: string;
  email: string;
  phone?: string;
  passwordHash: string;
  referredBy: string;
  joinedDate: string;
}

export type ScreenId =
  | 'home'
  | 'buy-hen'
  | 'buy-hen-qty'
  | 'my-farm'
  | 'sell-eggs'
  | 'team-rewards'
  | 'transactions'
  | 'deposit'
  | 'withdraw'
  | 'my-account'
  | 'admin';

export type RequestStatus = 'Pending' | 'Approved' | 'Rejected';

export interface DepositRequest {
  id: string;
  username?: string;
  amount: number;
  provider: string;
  providerLabel: string;
  tid: string;
  senderName?: string;
  senderNumber?: string;
  receivingAccount?: string;
  screenshotUrl?: string;
  rejectReason?: string;
  status: RequestStatus;
  createdAt: string;
  reviewedAt?: string;
}

export interface WithdrawalRequest {
  id: string;
  username?: string;
  amount: number;
  fee?: number;
  netAmount?: number;
  provider: PayoutProvider;
  providerLabel: string;
  accountTitle: string;
  accountNumber: string;
  bankName?: string;
  source?: 'wallet' | 'egg-sale';
  eggsSold?: number;
  payoutRef?: string;
  rejectReason?: string;
  status: RequestStatus;
  createdAt: string;
  reviewedAt?: string;
}

export type PaymentMethodId = 'wallet' | 'mobile-money' | 'bank';

export type PayoutProvider = 'easypaisa' | 'jazzcash' | 'sadapay' | 'bank';

export interface PayoutAccount {
  id: string;
  provider: PayoutProvider;
  providerLabel: string;
  accountTitle: string;
  accountNumber: string;
  bankName?: string;
  createdAt: string;
}

export type HenBreed = 'farmi' | 'desi';

export interface HenPlan {
  id: string;
  name: string;
  breed?: HenBreed;
  ownerUsername?: string;
  purchasedDate: string;
  quantity: number;
  dailyEggRate: number;
  collectedEggs: number;
  availableToSell: number;
  totalDays: number;
  remainingDays: number;
  unitPrice: number;
  status: 'Active' | 'Completed';
  lastAccrualAt?: number;
  eggsSold?: number;
  lastMorningDropKey?: string;
  purchasedAt?: number;
}

export type TransactionType = 'purchase' | 'sale' | 'harvest' | 'referral' | 'withdrawal' | 'deposit';

export interface FarmTransaction {
  id: string;
  type: TransactionType;
  title: string;
  detail: string;
  amountLabel: string;
  positive: boolean;
  timestamp: string;
  method?: string;
}

export interface FarmNotification {
  id: string;
  title: string;
  body: string;
  time: string;
  read: boolean;
  targetScreen?: ScreenId;
}

export interface ReferralStats {
  totalReferrals: number;
  activeReferrals: number;
  referralRewardsEggs: number;
  inviteUrl: string;
  claimedEggsCount?: number;
  availableBonusEggs?: number;
  farmiHenClaimed?: boolean;
  desiHenClaimed?: boolean;
  lastClaimAt?: string;
}

export interface AccountPreferences {
  harvestAlerts: boolean;
  depositAlerts: boolean;
  referralAlerts: boolean;
  loginAlerts: boolean;
  twoFactorPreview: boolean;
}

export interface FarmMember {
  username: string;
  displayName: string;
  email?: string;
  phone?: string;
  bio?: string;
  referredBy: string;
  joinedDate: string;
}

export interface DepositAccountConfig {
  id: string;
  label: string;
  accountTitle: string;
  accountNumber: string;
  bankName?: string;
  tillLabel: string;
  tillValue: string;
  instructions: string;
  minAmount?: number;
  maxAmount?: number;
  enabled?: boolean;
  qrDataUrl?: string;
}

export interface BanInfo {
  banned: boolean;
  reason: string;
  instructions: string;
  bannedAt?: string;
  bannedBy?: string;
}

export interface AdminDirectoryUser {
  id: string;
  username: string;
  displayName: string;
  email: string;
  phone: string;
  accountNumber?: string;
  joinedDate: string;
  referredBy: string;
  hens: number;
  eggsCollected: number;
  eggsSold: number;
  walletBalance: number;
  totalDeposits?: number;
  totalWithdrawn: number;
  walletUpdatedAt?: number;
  status: 'Active' | 'Suspended' | 'Banned';
  banReason?: string;
  banInstructions?: string;
  notes?: string;
  referralJoinsL1?: number;
  referralJoinsL2?: number;
  referralJoinsL3?: number;
  commissionEarned?: number;
  freeEggsClaimed?: number;
  bonusEggs?: number;
  depositBonusEggAwarded?: boolean;
  referralBonusAwardedToReferrer?: boolean;
  lastClaimDate?: string;
}

export interface AdminDepositItem extends DepositRequest {
  username: string;
}

export interface AdminWithdrawalItem extends WithdrawalRequest {
  username: string;
}

export type AdminRole = 'super_admin' | 'finance' | 'support';

export interface AdminAccount {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  twoFactorEnabled: boolean;
  active: boolean;
  lastLogin: string;
}

export interface AuditLogEntry {
  id: string;
  actorName: string;
  actorEmail: string;
  actorRole: AdminRole;
  action: string;
  targetType:
    | 'user'
    | 'deposit'
    | 'withdrawal'
    | 'hen_plan'
    | 'egg_market'
    | 'payment_method'
    | 'referral'
    | 'announcement'
    | 'ticket'
    | 'settings'
    | 'maintenance'
    | 'admin_account';
  targetId: string;
  targetLabel: string;
  oldValue: string;
  newValue: string;
  reason: string;
  timestamp: string;
}

export interface LedgerEntry {
  id: string;
  username: string;
  type: 'deposit' | 'withdrawal' | 'refund' | 'adjustment_credit' | 'adjustment_debit' | 'hen_purchase' | 'egg_sale' | 'referral_commission';
  amount: number;
  balanceBefore: number;
  balanceAfter: number;
  refId: string;
  note: string;
  createdBy: string;
  timestamp: string;
}

export interface HenCatalogItem {
  id: string;
  name: string;
  breed: HenBreed;
  imageUrl: string;
  price: number;
  dailyEggRate: number;
  durationDays: number;
  purchaseLimit: number;
  soldCount: number;
  revenue: number;
  enabled: boolean;
}

export interface ReferralLevelConfig {
  level: number;
  commissionPercent: number;
  requiredJoins: number;
  freeEggs: number;
}

export interface AnnouncementItem {
  id: string;
  title: string;
  message: string;
  kind: 'banner' | 'popup' | 'broadcast';
  targetUsernames: string[] | 'all';
  active: boolean;
  createdAt: string;
  createdBy: string;
}

export interface SupportTicketMessage {
  id: string;
  senderRole: 'user' | 'admin';
  senderName: string;
  text: string;
  timestamp: string;
}

export type TicketStatus = 'Open' | 'In Progress' | 'Resolved' | 'Closed';

export interface SupportTicket {
  id: string;
  username: string;
  subject: string;
  category: 'general' | 'deposit' | 'withdrawal' | 'ban_appeal';
  status: TicketStatus;
  createdAt: string;
  updatedAt: string;
  messages: SupportTicketMessage[];
}

export interface MaintenanceConfig {
  enabled: boolean;
  message: string;
  endTime: string;
  updatedBy?: string;
  updatedAt?: string;
}

export interface AdminSettings {
  depositsEnabled: boolean;
  withdrawalsEnabled: boolean;
  maintenancePreview: boolean;
  referralBonusEggs: number;
  eggsPerReferral?: number;
  refsForFarmiHen?: number;
  refsForDesiHen?: number;
  announcement: string;
  appName?: string;
  logoUrl?: string;
  minDeposit?: number;
  maxDeposit?: number;
  minWithdraw?: number;
  maxWithdraw?: number;
  withdrawFeePercent?: number;
  minEggSellQty?: number;
  withdrawTimings?: string;
  supportTelegram?: string;
  supportEmail?: string;
  supportWhatsapp?: string;
  supportFacebook?: string;
  maintenance?: MaintenanceConfig;
}

export interface AdminLiveAlert {
  id: string;
  kind: 'new_user' | 'new_deposit' | 'new_withdrawal' | 'new_ticket';
  title: string;
  detail: string;
  amount?: number;
  username: string;
  targetPage: 'users' | 'deposits' | 'withdrawals' | 'tickets';
  read: boolean;
  timestamp: string;
}

export interface FarmState {
  profile: FarmMember;
  walletBalance: number;
  totalWithdrawn: number;
  eggRate: number;
  henUnitPrice: number;
  desiEggRate: number;
  desiHenUnitPrice: number;
  pricingVersion?: number;
  pendingHens: number;
  pendingEggs: number;
  eggsSold: number;
  plans: HenPlan[];
  payoutAccounts: PayoutAccount[];
  depositAccounts: DepositAccountConfig[];
  depositRequests: DepositRequest[];
  withdrawalRequests: WithdrawalRequest[];
  referrals: ReferralStats;
  transactions: FarmTransaction[];
  notifications: FarmNotification[];
  preferences: AccountPreferences;
  adminUsers: AdminDirectoryUser[];
  adminDeposits: AdminDepositItem[];
  adminWithdrawals: AdminWithdrawalItem[];
  adminSettings: AdminSettings;
  adminAccounts: AdminAccount[];
  auditLogs: AuditLogEntry[];
  ledgerEntries: LedgerEntry[];
  henCatalog: HenCatalogItem[];
  referralLevels: ReferralLevelConfig[];
  announcements: AnnouncementItem[];
  supportTickets: SupportTicket[];
  adminLiveAlerts?: AdminLiveAlert[];
  currentUserBan?: BanInfo;
  currentUserNotes?: string;
  coopSecondsRemaining: number;
  lastEggAccrualAt?: number;
  cleanLaunchVersion?: number;
}
