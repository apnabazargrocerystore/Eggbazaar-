import { useState } from 'react';
import {
  Bell,
  CheckCheck,
  Copy,
  ExternalLink,
  Globe,
  Headset,
  LogOut,
  Mail,
  MessageCircle,
  RotateCcw,
  Send,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useFarm } from '../context/FarmContext';
import { ASSETS, OFFICIAL_CONTACT_LINKS, formatRupees } from '../data/assets';
import type { ScreenId } from '../types/farm';
import { AssetImg } from './AssetImg';

export type SupportTab = 'admin' | 'channel' | 'group' | null;

interface OverlaysProps {
  notifOpen: boolean;
  onCloseNotif: () => void;
  supportTab: SupportTab;
  onCloseSupport: () => void;
  onChangeSupportTab: (tab: Exclude<SupportTab, null>) => void;
  logoutOpen: boolean;
  onCloseLogout: () => void;
  walletModalOpen: boolean;
  walletModalMode: 'withdraw' | 'topup';
  onCloseWalletModal: () => void;
  onNavigate: (screen: ScreenId) => void;
}

export function Overlays({
  notifOpen,
  onCloseNotif,
  supportTab,
  onCloseSupport,
  onChangeSupportTab,
  logoutOpen,
  onCloseLogout,
  walletModalOpen,
  walletModalMode,
  onCloseWalletModal,
  onNavigate,
}: OverlaysProps) {
  const {
    state,
    unreadCount,
    markAllNotificationsRead,
    markNotificationRead,
    showToast,
    logout,
    requestWithdrawal,
    topUpWallet,
  } = useFarm();

  const [withdrawAmount, setWithdrawAmount] = useState('500');
  const [withdrawMethod, setWithdrawMethod] = useState('EasyPaisa');
  const [topUpAmount, setTopUpAmount] = useState('1000');

  const handleCopyText = (text: string, label: string) => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    showToast(`${label} copied!`, 'info');
  };

  return (
    <>
      {/* NOTIFICATIONS MODAL */}
      {notifOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-on-primary-container/45 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="notif-modal-title"
          onClick={onCloseNotif}
        >
          <div
            className="w-full max-w-md pinkcoop-card rounded-[28px] p-5 flex flex-col gap-4 animate-fade-up max-h-[82vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 pb-3 border-b border-outline">
              <div className="flex items-center gap-2.5">
                <span className="w-10 h-10 rounded-xl bg-surface-container-lowest pinkcoop-icon-ring flex items-center justify-center text-primary">
                  <Bell className="w-5 h-5" aria-hidden="true" />
                </span>
                <div>
                  <h2 id="notif-modal-title" className="font-headline text-xl text-on-surface">
                    Notifications
                  </h2>
                  <p className="text-xs font-bold text-on-surface-variant tabular-nums">
                    {unreadCount > 0 ? `${unreadCount} unread updates` : 'All caught up'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={markAllNotificationsRead}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-secondary-container text-on-secondary-container text-xs font-bold hover:brightness-95 transition whitespace-nowrap"
                  >
                    <CheckCheck className="w-3.5 h-3.5" aria-hidden="true" />
                    Read all
                  </button>
                )}
                <button
                  type="button"
                  onClick={onCloseNotif}
                  aria-label="Close notifications"
                  className="w-10 h-10 rounded-xl bg-surface-container-lowest text-primary border border-outline flex items-center justify-center hover:bg-surface-container-high transition"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-2.5 overflow-y-auto pr-1">
              {state.notifications.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => {
                    markNotificationRead(n.id);
                    if (n.targetScreen) {
                      onNavigate(n.targetScreen);
                      onCloseNotif();
                    }
                  }}
                  className={`w-full text-left p-3.5 rounded-2xl border transition flex items-start justify-between gap-3 ${
                    n.read
                      ? 'bg-surface-container-lowest/75 border-outline-variant hover:bg-surface-container-lowest'
                      : 'bg-surface-container-lowest border-primary/40 shadow-sm hover:bg-surface-container-low'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-title text-sm font-semibold text-on-surface truncate">
                        {n.title}
                      </p>
                      {!n.read && (
                        <span className="shrink-0 text-[11px] font-bold text-primary">New</span>
                      )}
                    </div>
                    <p className="text-xs font-semibold text-on-surface-variant mt-0.5 leading-relaxed">
                      {n.body}
                    </p>
                    <p className="text-[11px] font-bold text-primary/75 mt-1">{n.time}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SUPPORT & COMMUNITY MODAL */}
      {supportTab && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-on-primary-container/45 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="support-modal-title"
          onClick={onCloseSupport}
        >
          <div
            className="w-full max-w-md pinkcoop-card rounded-[28px] p-5 flex flex-col gap-4 animate-fade-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 pb-3 border-b border-outline">
              <h2 id="support-modal-title" className="font-headline text-xl text-on-surface">
                Support &amp; Community
              </h2>
              <button
                type="button"
                onClick={onCloseSupport}
                aria-label="Close support dialog"
                className="w-10 h-10 rounded-xl bg-surface-container-lowest text-primary border border-outline flex items-center justify-center hover:bg-surface-container-high transition"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-surface-container-lowest border border-outline">
              <button
                type="button"
                onClick={() => onChangeSupportTab('admin')}
                className={`py-2 px-2 rounded-xl text-xs font-bold transition whitespace-nowrap ${
                  supportTab === 'admin'
                    ? 'bg-secondary text-on-secondary shadow-sm'
                    : 'text-on-surface-variant hover:bg-surface-container-low'
                }`}
              >
                Admin
              </button>
              <button
                type="button"
                onClick={() => onChangeSupportTab('channel')}
                className={`py-2 px-2 rounded-xl text-xs font-bold transition whitespace-nowrap ${
                  supportTab === 'channel'
                    ? 'bg-secondary text-on-secondary shadow-sm'
                    : 'text-on-surface-variant hover:bg-surface-container-low'
                }`}
              >
                Channel
              </button>
              <button
                type="button"
                onClick={() => onChangeSupportTab('group')}
                className={`py-2 px-2 rounded-xl text-xs font-bold transition whitespace-nowrap ${
                  supportTab === 'group'
                    ? 'bg-secondary text-on-secondary shadow-sm'
                    : 'text-on-surface-variant hover:bg-surface-container-low'
                }`}
              >
                Group
              </button>
            </div>

            {supportTab === 'admin' && (
              <div className="rounded-2xl bg-surface-container-lowest p-4 border border-outline flex flex-col gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-surface-container-low border border-outline flex items-center justify-center text-primary shrink-0">
                    <Headset className="w-6 h-6" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="font-title text-base font-semibold text-on-surface">
                      Admin Support Desk
                    </h3>
                    <p className="text-xs font-bold text-on-surface-variant">
                      Direct help for orders &amp; payouts
                    </p>
                  </div>
                </div>
                <p className="text-sm font-semibold text-on-surface-variant leading-relaxed">
                  Reach the EggBazaar support team directly via Email or Telegram for deposits,
                  withdrawals, and account help.
                </p>

                {/* Email Support */}
                <div className="flex flex-col gap-1.5 p-3 rounded-xl bg-surface-container-low border border-outline">
                  <div className="flex items-center gap-2 text-xs font-bold text-primary">
                    <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Email Address</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-on-surface truncate">
                      {OFFICIAL_CONTACT_LINKS.email.display}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          handleCopyText(OFFICIAL_CONTACT_LINKS.email.display, 'Email address')
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-outline text-primary text-xs font-bold"
                      >
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        Copy
                      </button>
                      <a
                        href={OFFICIAL_CONTACT_LINKS.email.url}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-secondary text-on-secondary text-xs font-bold"
                      >
                        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                        Email
                      </a>
                    </div>
                  </div>
                </div>

                {/* Telegram */}
                <div className="flex flex-col gap-1.5 p-3 rounded-xl bg-surface-container-low border border-outline">
                  <div className="flex items-center gap-2 text-xs font-bold text-primary">
                    <Send className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Telegram Account</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-on-surface truncate">
                      {OFFICIAL_CONTACT_LINKS.telegram.display}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          handleCopyText(OFFICIAL_CONTACT_LINKS.telegram.url, 'Telegram link')
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-outline text-primary text-xs font-bold"
                      >
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        Copy
                      </button>
                      <a
                        href={OFFICIAL_CONTACT_LINKS.telegram.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-secondary text-on-secondary text-xs font-bold"
                      >
                        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                        Open
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {supportTab === 'channel' && (
              <div className="rounded-2xl bg-surface-container-lowest p-4 border border-outline flex flex-col gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-surface-container-low border border-outline flex items-center justify-center text-primary shrink-0">
                    <MessageCircle className="w-6 h-6" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="font-title text-base font-semibold text-on-surface">
                      Official Channels
                    </h3>
                    <p className="text-xs font-bold text-on-surface-variant">
                      Updates, egg rates &amp; announcements
                    </p>
                  </div>
                </div>
                <p className="text-sm font-semibold text-on-surface-variant leading-relaxed">
                  Join our official WhatsApp Channel and Telegram for daily EggBazaar market rates,
                  bonus announcements, and payout updates.
                </p>

                {/* WhatsApp Channel */}
                <div className="flex flex-col gap-1.5 p-3 rounded-xl bg-surface-container-low border border-outline">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#15803d]">
                    <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>WhatsApp Channel</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-bold text-on-surface truncate">
                      {OFFICIAL_CONTACT_LINKS.whatsapp.display}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          handleCopyText(
                            OFFICIAL_CONTACT_LINKS.whatsapp.url,
                            'WhatsApp Channel link'
                          )
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-outline text-primary text-xs font-bold"
                      >
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        Copy
                      </button>
                      <a
                        href={OFFICIAL_CONTACT_LINKS.whatsapp.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-secondary text-on-secondary text-xs font-bold"
                      >
                        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                        Join
                      </a>
                    </div>
                  </div>
                </div>

                {/* Telegram */}
                <div className="flex flex-col gap-1.5 p-3 rounded-xl bg-surface-container-low border border-outline">
                  <div className="flex items-center gap-2 text-xs font-bold text-primary">
                    <Send className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Telegram</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-on-surface truncate">
                      {OFFICIAL_CONTACT_LINKS.telegram.display}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          handleCopyText(OFFICIAL_CONTACT_LINKS.telegram.url, 'Telegram link')
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-outline text-primary text-xs font-bold"
                      >
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        Copy
                      </button>
                      <a
                        href={OFFICIAL_CONTACT_LINKS.telegram.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-secondary text-on-secondary text-xs font-bold"
                      >
                        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                        Open
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {supportTab === 'group' && (
              <div className="rounded-2xl bg-surface-container-lowest p-4 border border-outline flex flex-col gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-surface-container-low border border-outline flex items-center justify-center text-primary shrink-0">
                    <Users className="w-6 h-6" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="font-title text-base font-semibold text-on-surface">
                      Community &amp; Socials
                    </h3>
                    <p className="text-xs font-bold text-on-surface-variant">
                      Connect with EggBazaar everywhere
                    </p>
                  </div>
                </div>
                <p className="text-sm font-semibold text-on-surface-variant leading-relaxed">
                  Follow our official Facebook page and join the WhatsApp Channel to stay connected
                  with fellow EggBazaar farmers.
                </p>

                {/* Facebook */}
                <div className="flex flex-col gap-1.5 p-3 rounded-xl bg-surface-container-low border border-outline">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#1877f2]">
                    <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Facebook Page</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-bold text-on-surface truncate">
                      {OFFICIAL_CONTACT_LINKS.facebook.display}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          handleCopyText(OFFICIAL_CONTACT_LINKS.facebook.url, 'Facebook link')
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-outline text-primary text-xs font-bold"
                      >
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        Copy
                      </button>
                      <a
                        href={OFFICIAL_CONTACT_LINKS.facebook.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-secondary text-on-secondary text-xs font-bold"
                      >
                        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                        Visit
                      </a>
                    </div>
                  </div>
                </div>

                {/* WhatsApp Channel */}
                <div className="flex flex-col gap-1.5 p-3 rounded-xl bg-surface-container-low border border-outline">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#15803d]">
                    <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>WhatsApp Channel</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-bold text-on-surface truncate">
                      {OFFICIAL_CONTACT_LINKS.whatsapp.display}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          handleCopyText(
                            OFFICIAL_CONTACT_LINKS.whatsapp.url,
                            'WhatsApp Channel link'
                          )
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-outline text-primary text-xs font-bold"
                      >
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        Copy
                      </button>
                      <a
                        href={OFFICIAL_CONTACT_LINKS.whatsapp.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-secondary text-on-secondary text-xs font-bold"
                      >
                        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                        Join
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={onCloseSupport}
              className="w-full py-3 rounded-2xl pinkcoop-btn-berry font-title text-base font-semibold"
            >
              Done
            </button>
          </div>
        </div>
      )}

      {/* WALLET WITHDRAW / TOP-UP MODAL */}
      {walletModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-on-primary-container/45 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="wallet-modal-title"
          onClick={onCloseWalletModal}
        >
          <div
            className="w-full max-w-md pinkcoop-card rounded-[28px] p-5 flex flex-col gap-4 animate-fade-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 pb-3 border-b border-outline">
              <div className="flex items-center gap-2.5">
                <span className="w-10 h-10 rounded-xl bg-secondary-container text-on-secondary-container border border-secondary flex items-center justify-center">
                  <Wallet className="w-5 h-5" aria-hidden="true" />
                </span>
                <div>
                  <h2 id="wallet-modal-title" className="font-headline text-xl text-on-surface">
                    {walletModalMode === 'withdraw' ? 'Withdraw Earnings' : 'Add Wallet Funds'}
                  </h2>
                  <p className="text-xs font-bold text-on-surface-variant tabular-nums">
                    Available: {formatRupees(state.walletBalance)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onCloseWalletModal}
                aria-label="Close wallet dialog"
                className="w-10 h-10 rounded-xl bg-surface-container-lowest text-primary border border-outline flex items-center justify-center hover:bg-surface-container-high transition"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            {walletModalMode === 'withdraw' ? (
              <form
                className="flex flex-col gap-3.5"
                onSubmit={(e) => {
                  e.preventDefault();
                  const amt = parseInt(withdrawAmount, 10) || 0;
                  const res = requestWithdrawal(amt, withdrawMethod);
                  if (res.ok) onCloseWalletModal();
                }}
              >
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="withdraw-amount-input"
                    className="text-xs font-bold text-on-surface"
                  >
                    Amount (PKR)
                  </label>
                  <input
                    id="withdraw-amount-input"
                    type="number"
                    min={100}
                    max={state.walletBalance}
                    value={withdrawAmount}
                    onChange={(e) => setWithdrawAmount(e.target.value)}
                    className="w-full h-12 px-4 rounded-xl bg-surface-container-lowest text-on-surface border-2 border-outline font-mono font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {['EasyPaisa', 'JazzCash', 'Bank Transfer'].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setWithdrawMethod(m)}
                      className={`py-2.5 px-2 rounded-xl text-xs font-bold border transition whitespace-nowrap ${
                        withdrawMethod === m
                          ? 'bg-secondary-container text-on-secondary-container border-2 border-secondary'
                          : 'bg-surface-container-lowest text-on-surface border-outline hover:bg-surface-container-low'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
                <button
                  type="submit"
                  className="w-full py-3 rounded-2xl pinkcoop-btn-berry font-title text-base font-semibold mt-1"
                >
                  Confirm Withdrawal
                </button>
              </form>
            ) : (
              <form
                className="flex flex-col gap-3.5"
                onSubmit={(e) => {
                  e.preventDefault();
                  const amt = parseInt(topUpAmount, 10) || 500;
                  topUpWallet(amt);
                  onCloseWalletModal();
                }}
              >
                <div className="grid grid-cols-3 gap-2">
                  {[450, 1000, 2500].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setTopUpAmount(String(preset))}
                      className={`py-2.5 rounded-xl font-title text-sm font-semibold tabular-nums border transition ${
                        parseInt(topUpAmount, 10) === preset
                          ? 'bg-secondary text-on-secondary border-2 border-white shadow-sm'
                          : 'bg-surface-container-lowest text-on-surface border-outline hover:bg-surface-container-low'
                      }`}
                    >
                      {formatRupees(preset)}
                    </button>
                  ))}
                </div>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="topup-amount-input" className="text-xs font-bold text-on-surface">
                    Custom Amount (PKR)
                  </label>
                  <input
                    id="topup-amount-input"
                    type="number"
                    min={100}
                    max={50000}
                    value={topUpAmount}
                    onChange={(e) => setTopUpAmount(e.target.value)}
                    className="w-full h-12 px-4 rounded-xl bg-surface-container-lowest text-on-surface border-2 border-outline font-mono font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-3 rounded-2xl pinkcoop-btn-lime font-title text-base font-semibold mt-1"
                >
                  Add {formatRupees(parseInt(topUpAmount, 10) || 0)}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* LOG OUT / RESET CONFIRMATION */}
      {logoutOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-on-primary-container/45 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="logout-modal-title"
          onClick={onCloseLogout}
        >
          <div
            className="w-full max-w-sm pinkcoop-card rounded-[28px] p-6 flex flex-col items-center text-center gap-4 animate-fade-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-20 h-20 rounded-2xl overflow-hidden pinkcoop-icon-ring bg-surface-container-lowest">
              <AssetImg src={ASSETS.hen} alt="EggBazaar Hen" zoom className="w-full h-full" />
            </div>
            <div>
              <h2 id="logout-modal-title" className="font-headline text-2xl text-on-surface">
                Log Out of EggBazaar?
              </h2>
              <p className="text-sm font-semibold text-on-surface-variant mt-1 leading-relaxed">
                Signed in as{' '}
                <span className="font-bold text-on-surface">@{state.profile.username}</span>. Your
                farm data stays saved locally when you return.
              </p>
            </div>
            <div className="w-full flex flex-col gap-2">
              <button
                type="button"
                onClick={() => {
                  onCloseLogout();
                  logout();
                  onNavigate('home');
                }}
                className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-2xl pinkcoop-btn-berry font-title text-base font-semibold"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                Log Out
              </button>
              <button
                type="button"
                onClick={onCloseLogout}
                className="w-full py-2 text-xs font-bold text-on-surface-variant hover:text-on-surface"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
