import { useState } from 'react';
import {
  Bell,
  Bird,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  Egg,
  Eye,
  EyeOff,
  Gift,
  LayoutTemplate,
  Link2,
  Megaphone,
  MessageSquareWarning,
  Pencil,
  Plus,
  Power,
  QrCode,
  Radio,
  Save,
  Send,
  Smartphone,
  Trash2,
  UserPlus,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useFarm } from '../../context/FarmContext';
import { formatRupees } from '../../data/assets';
import type { DepositAccountConfig } from '../../types/farm';
import type { AdminConfirmConfig } from './AdminConfirmModal';

interface Props {
  mode: 'payments' | 'referrals' | 'notifications';
  canEdit: boolean;
  onConfirm: (cfg: AdminConfirmConfig) => void;
}

function getMethodIcon(label: string) {
  const l = label.toLowerCase();
  if (l.includes('bank')) return Building2;
  if (l.includes('easy') || l.includes('jazz') || l.includes('naya') || l.includes('sada')) return Smartphone;
  return CreditCard;
}

export function AdminGrowthSection({ mode, canEdit, onConfirm }: Props) {
  const {
    state,
    showToast,
    updateDepositAccount,
    addDepositAccount,
    deleteDepositAccount,
    updateAdminSettings,
    adminCreateAnnouncement,
    adminToggleAnnouncement,
    adminDeleteAnnouncement,
  } = useFarm();

  // Payment methods state
  const [pmDraft, setPmDraft] = useState<(Omit<DepositAccountConfig, 'id'> & { id?: string }) | null>(null);
  const [pmError, setPmError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Simple Referral Milestone Rules (No levels!)
  const [eggsPerReferral, setEggsPerReferral] = useState<number>(
    state.adminSettings.eggsPerReferral ?? 1
  );
  const [refsForFarmiHen, setRefsForFarmiHen] = useState<number>(
    state.adminSettings.refsForFarmiHen ?? 30
  );
  const [refsForDesiHen, setRefsForDesiHen] = useState<number>(
    state.adminSettings.refsForDesiHen ?? 50
  );

  // Notifications state
  const [annTitle, setAnnTitle] = useState('');
  const [annMsg, setAnnMsg] = useState('');
  const [annKind, setAnnKind] = useState<'banner' | 'popup' | 'broadcast'>('banner');
  const [targetAll, setTargetAll] = useState(true);
  const [selectedUser, setSelectedUser] = useState(state.profile.username);

  const handleQrUpload = (file: File | undefined) => {
    if (!file || !pmDraft) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPmDraft({ ...pmDraft, qrDataUrl: reader.result });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCopy = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Ignore restricted clipboard error
    }
    setCopiedId(id);
    showToast('Account number copied', 'info');
    window.setTimeout(() => setCopiedId(null), 1500);
  };

  if (mode === 'payments') {
    return (
      <div className="flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-sm shrink-0">
              <CreditCard className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white leading-tight">
                Payment Methods
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Accounts, limits &amp; QR codes sync live to Deposit page
              </p>
            </div>
          </div>
          {canEdit && (
            <button
              type="button"
              onClick={() =>
                setPmDraft({
                  label: '',
                  accountTitle: 'EggBazaar Official',
                  accountNumber: '',
                  tillLabel: 'Till ID / IBAN',
                  tillValue: '',
                  instructions: 'Send payment and enter your TID.',
                  minAmount: 700,
                  maxAmount: 0,
                  enabled: true,
                })
              }
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-pink-600 hover:bg-pink-700 text-white text-xs font-bold shadow-sm min-h-[42px]"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              Add Method
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
          {state.depositAccounts.map((m) => {
            const MethodIcon = getMethodIcon(m.label);
            const isDisabled = m.enabled === false;
            return (
              <article
                key={m.id}
                className={`rounded-2xl bg-white dark:bg-slate-900 border p-4 shadow-sm flex flex-col gap-3 ${
                  isDisabled
                    ? 'border-slate-200 dark:border-slate-800 opacity-75'
                    : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 flex items-center justify-center shrink-0">
                      <MethodIcon className="w-5 h-5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="font-bold text-sm text-slate-900 dark:text-white truncate">{m.label}</h3>
                      <p className="text-[11px] text-slate-500 truncate">{m.accountTitle}</p>
                    </div>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                      isDisabled
                        ? 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                        : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                    }`}
                  >
                    <Power className="w-3 h-3" aria-hidden="true" />
                    {isDisabled ? 'Disabled' : 'Enabled'}
                  </span>
                </div>

                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3 flex flex-col gap-1.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-bold text-pink-600 break-all">{m.accountNumber}</span>
                    <button
                      type="button"
                      onClick={() => handleCopy(m.accountNumber, m.id)}
                      aria-label="Copy account number"
                      className="p-1 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 shrink-0"
                    >
                      {copiedId === m.id ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-500 inline-flex items-center gap-1">
                    <Wallet className="w-3 h-3 shrink-0" aria-hidden="true" />
                    Min {formatRupees(m.minAmount ?? 700)} · Max{' '}
                    {(m.maxAmount ?? 0) > 0 ? formatRupees(m.maxAmount!) : 'Unlimited'}
                  </p>
                </div>

                {m.qrDataUrl && (
                  <div className="flex items-center gap-3 rounded-xl border border-slate-200 dark:border-slate-700 p-2 bg-white dark:bg-slate-950">
                    <img src={m.qrDataUrl} alt={`${m.label} QR`} className="w-16 h-16 rounded-lg object-contain bg-white shrink-0" />
                    <div className="text-[11px] text-slate-500">
                      <p className="font-bold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1">
                        <QrCode className="w-3.5 h-3.5 text-pink-600" aria-hidden="true" />
                        QR Code Active
                      </p>
                      <p>Visible to users on Deposit screen.</p>
                    </div>
                  </div>
                )}

                {canEdit && (
                  <div className="flex gap-2 pt-1 mt-auto">
                    <button
                      type="button"
                      onClick={() => setPmDraft({ ...m })}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => updateDepositAccount({ ...m, enabled: m.enabled === false })}
                      className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold inline-flex items-center gap-1"
                    >
                      <Power className="w-3.5 h-3.5" aria-hidden="true" />
                      {isDisabled ? 'Enable' : 'Disable'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onConfirm({
                          title: `Delete ${m.label}?`,
                          description: 'Removes this payment method from the Deposit page immediately.',
                          confirmLabel: 'Delete',
                          tone: 'danger',
                          onConfirm: () => deleteDepositAccount(m.id),
                        })
                      }
                      aria-label={`Delete ${m.label}`}
                      className="p-2 rounded-xl text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>

        {pmDraft && (
          <div
            className="fixed inset-0 z-[115] bg-slate-950/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
            onClick={() => setPmDraft(null)}
          >
            <form
              onClick={(e) => e.stopPropagation()}
              onSubmit={(e) => {
                e.preventDefault();
                setPmError(null);
                const res = pmDraft.id
                  ? updateDepositAccount(pmDraft as DepositAccountConfig)
                  : addDepositAccount(pmDraft);
                if (!res.ok) {
                  setPmError(res.message);
                  return;
                }
                setPmDraft(null);
              }}
              className="w-full max-w-md max-h-[92dvh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-5 flex flex-col gap-3 shadow-2xl text-xs"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                  <CreditCard className="w-5 h-5 text-pink-600" aria-hidden="true" />
                  {pmDraft.id ? 'Edit Payment Method' : 'Add Payment Method'}
                </h3>
                <button type="button" onClick={() => setPmDraft(null)} className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <label className="flex flex-col gap-1">
                <span className="font-bold text-slate-600 dark:text-slate-300">Method Name</span>
                <input value={pmDraft.label} onChange={(e) => setPmDraft({ ...pmDraft, label: e.target.value })} placeholder="e.g. SadaPay" className="px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-semibold" />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-bold text-slate-600 dark:text-slate-300">Account Title</span>
                <input value={pmDraft.accountTitle} onChange={(e) => setPmDraft({ ...pmDraft, accountTitle: e.target.value })} placeholder="EggBazaar Official" className="px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-bold text-slate-600 dark:text-slate-300">Account / Mobile Number</span>
                <input value={pmDraft.accountNumber} onChange={(e) => setPmDraft({ ...pmDraft, accountNumber: e.target.value })} placeholder="0300-1234567" className="px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono" />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-bold text-slate-600 dark:text-slate-300">Till ID / IBAN</span>
                <input value={pmDraft.tillValue} onChange={(e) => setPmDraft({ ...pmDraft, tillValue: e.target.value })} placeholder="Optional IBAN or Till ID" className="px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono" />
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                <label className="flex flex-col gap-1">
                  <span className="font-bold text-slate-600 dark:text-slate-300">Min (PKR)</span>
                  <input type="number" value={pmDraft.minAmount ?? 700} onChange={(e) => setPmDraft({ ...pmDraft, minAmount: Number(e.target.value) })} className="px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-bold text-slate-600 dark:text-slate-300">Max (0 = Unlimited)</span>
                  <input type="number" min={0} value={pmDraft.maxAmount ?? 0} onChange={(e) => setPmDraft({ ...pmDraft, maxAmount: Number(e.target.value) })} className="px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                </label>
              </div>
              <label className="flex flex-col gap-1">
                <span className="font-bold text-slate-600 dark:text-slate-300">Payment Instructions</span>
                <textarea rows={2} value={pmDraft.instructions} onChange={(e) => setPmDraft({ ...pmDraft, instructions: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
              </label>
              <label className="flex items-center gap-2 font-semibold text-slate-600 dark:text-slate-300 cursor-pointer border border-dashed border-slate-300 dark:border-slate-700 rounded-xl p-3 hover:border-pink-400">
                <QrCode className="w-5 h-5 text-pink-600 shrink-0" aria-hidden="true" />
                <span className="flex-1 truncate">{pmDraft.qrDataUrl ? 'Replace QR Code Image' : 'Upload QR Code Image (optional)'}</span>
                <input type="file" accept="image/*" className="hidden" onChange={(e) => handleQrUpload(e.target.files?.[0])} />
              </label>
              {pmDraft.qrDataUrl && (
                <div className="flex items-center justify-between gap-2 bg-slate-50 dark:bg-slate-800 rounded-xl p-2">
                  <img src={pmDraft.qrDataUrl} alt="QR Preview" className="w-14 h-14 object-contain bg-white rounded-lg" />
                  <button
                    type="button"
                    onClick={() => setPmDraft({ ...pmDraft, qrDataUrl: undefined })}
                    className="text-rose-600 font-bold text-[11px] px-2.5 py-1 rounded-lg hover:bg-rose-50"
                  >
                    Remove QR
                  </button>
                </div>
              )}
              <div className="grid grid-cols-2 gap-2.5">
                <label className="flex flex-col gap-1">
                  <span className="font-bold text-slate-600 dark:text-slate-300">Bank Name (optional)</span>
                  <input value={pmDraft.bankName ?? ''} onChange={(e) => setPmDraft({ ...pmDraft, bankName: e.target.value })} placeholder="e.g. Meezan Bank" className="px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-bold text-slate-600 dark:text-slate-300">Till / IBAN Label</span>
                  <input value={pmDraft.tillLabel} onChange={(e) => setPmDraft({ ...pmDraft, tillLabel: e.target.value })} placeholder="Till ID / IBAN" className="px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                </label>
              </div>
              <label className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 dark:bg-slate-800/70 px-3 py-2.5 cursor-pointer">
                <span className="font-bold text-slate-700 dark:text-slate-200">
                  Show live on User Deposit Page
                </span>
                <input
                  type="checkbox"
                  checked={pmDraft.enabled !== false}
                  onChange={(e) => setPmDraft({ ...pmDraft, enabled: e.target.checked })}
                  className="w-4 h-4 accent-pink-600"
                />
              </label>
              {pmError && (
                <div role="alert" className="rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 px-3 py-2 text-rose-700 dark:text-rose-300 font-bold">
                  {pmError}
                </div>
              )}
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button type="button" onClick={() => { setPmError(null); setPmDraft(null); }} className="py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 font-bold">Cancel</button>
                <button type="submit" className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-pink-600 text-white font-bold">
                  <Save className="w-4 h-4" aria-hidden="true" />
                  Save Method
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    );
  }

  if (mode === 'referrals') {
    const nameMap = new Map<string, string>();
    const isAdminProfile = state.adminAccounts.some(
      (a) => a.email.toLowerCase() === (state.profile.email ?? '').toLowerCase()
    );
    const adminUsernames = new Set(state.adminUsers.map((u) => u.username.toLowerCase()));
    const includeCurrentProfile =
      state.profile.username.trim() !== '' &&
      state.profile.username !== 'amira_farm' &&
      !isAdminProfile &&
      !adminUsernames.has(state.profile.username.toLowerCase());

    if (includeCurrentProfile) {
      nameMap.set(state.profile.username.toLowerCase(), state.profile.displayName);
    }
    state.adminUsers.forEach((u) => nameMap.set(u.username.toLowerCase(), u.displayName));

    const resolveRef = (raw: string) => {
      const clean = raw.trim().replace(/^@/, '');
      if (!clean || clean.toLowerCase() === 'none' || clean.toLowerCase() === 'direct') {
        return { id: '', name: 'Direct Signup', isDirect: true };
      }
      return {
        id: clean,
        name: nameMap.get(clean.toLowerCase()) ?? clean,
        isDirect: false,
      };
    };

    const normalizeRef = (raw?: string | null) =>
      (raw ?? '').trim().replace(/^@/, '').toLowerCase();

    const ownerUser = state.profile.username.trim();
    const ownerKey = normalizeRef(ownerUser);
    const ownerRefsCount =
      isAdminProfile && ownerKey
        ? state.adminUsers.filter((x) => normalizeRef(x.referredBy) === ownerKey).length
        : 0;

    const perfRows = [
      ...(isAdminProfile && ownerUser && ownerRefsCount > 0
        ? [
            {
              username: ownerUser,
              displayName: state.profile.displayName || 'Owner Admin',
              referredBy: { id: '', name: 'Owner Account', isDirect: true },
              totalRefs: ownerRefsCount,
            },
          ]
        : []),
      ...(includeCurrentProfile
        ? [
            {
              username: state.profile.username,
              displayName: state.profile.displayName,
              referredBy: resolveRef(state.profile.referredBy),
              totalRefs: state.referrals.totalReferrals,
            },
          ]
        : []),
      ...state.adminUsers.map((u) => {
        const uname = normalizeRef(u.username);
        const directMatches = state.adminUsers.filter(
          (x) => normalizeRef(x.referredBy) === uname
        ).length;
        return {
          username: u.username,
          displayName: u.displayName,
          referredBy: resolveRef(u.referredBy),
          totalRefs: Math.max(u.referralJoinsL1 ?? 0, directMatches),
        };
      }),
    ];

    return (
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-purple-600 text-white flex items-center justify-center shadow-sm shrink-0">
            <Gift className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white leading-tight">
              Referral Rewards
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Simple milestone rewards — no levels or commission %
            </p>
          </div>
        </div>

        {/* 3 Simple Milestone Cards */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 flex flex-col gap-3.5">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Gift className="w-4 h-4 text-pink-600" aria-hidden="true" />
            Reward Rules
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 p-4 flex flex-col gap-2.5">
              <div className="flex items-center gap-2.5">
                <span className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
                  <Egg className="w-5 h-5" aria-hidden="true" />
                </span>
                <div>
                  <strong className="text-sm text-slate-900 dark:text-white block">
                    1 Referral = Free Egg
                  </strong>
                  <span className="text-[11px] text-amber-700 dark:text-amber-300">
                    Har ek new join par
                  </span>
                </div>
              </div>
              <label className="flex justify-between items-center gap-2 pt-1 border-t border-amber-200/70 dark:border-amber-800/70">
                <span className="font-semibold text-slate-600 dark:text-slate-300">
                  Eggs per Referral
                </span>
                <input
                  type="number"
                  min={1}
                  value={eggsPerReferral}
                  onChange={(e) => setEggsPerReferral(Math.max(1, Number(e.target.value)))}
                  className="w-20 px-2.5 py-1.5 rounded-lg border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-950 text-right font-extrabold tabular-nums"
                />
              </label>
            </div>

            <div className="rounded-2xl bg-pink-50 dark:bg-pink-950/40 border border-pink-200 dark:border-pink-800 p-4 flex flex-col gap-2.5">
              <div className="flex items-center gap-2.5">
                <span className="w-10 h-10 rounded-xl bg-pink-600 text-white flex items-center justify-center shrink-0">
                  <Bird className="w-5 h-5" aria-hidden="true" />
                </span>
                <div>
                  <strong className="text-sm text-slate-900 dark:text-white block">
                    Free Farmi Hen
                  </strong>
                  <span className="text-[11px] text-pink-700 dark:text-pink-300">
                    Worth Rs. 700
                  </span>
                </div>
              </div>
              <label className="flex justify-between items-center gap-2 pt-1 border-t border-pink-200/70 dark:border-pink-800/70">
                <span className="font-semibold text-slate-600 dark:text-slate-300">
                  Referrals Required
                </span>
                <input
                  type="number"
                  min={1}
                  value={refsForFarmiHen}
                  onChange={(e) => setRefsForFarmiHen(Math.max(1, Number(e.target.value)))}
                  className="w-20 px-2.5 py-1.5 rounded-lg border border-pink-300 dark:border-pink-700 bg-white dark:bg-slate-950 text-right font-extrabold tabular-nums"
                />
              </label>
            </div>

            <div className="rounded-2xl bg-orange-50 dark:bg-orange-950/40 border border-orange-200 dark:border-orange-800 p-4 flex flex-col gap-2.5">
              <div className="flex items-center gap-2.5">
                <span className="w-10 h-10 rounded-xl bg-orange-600 text-white flex items-center justify-center shrink-0">
                  <Bird className="w-5 h-5" aria-hidden="true" />
                </span>
                <div>
                  <strong className="text-sm text-slate-900 dark:text-white block">
                    Free Desi Hen
                  </strong>
                  <span className="text-[11px] text-orange-700 dark:text-orange-300">
                    Worth Rs. 1,000
                  </span>
                </div>
              </div>
              <label className="flex justify-between items-center gap-2 pt-1 border-t border-orange-200/70 dark:border-orange-800/70">
                <span className="font-semibold text-slate-600 dark:text-slate-300">
                  Referrals Required
                </span>
                <input
                  type="number"
                  min={1}
                  value={refsForDesiHen}
                  onChange={(e) => setRefsForDesiHen(Math.max(1, Number(e.target.value)))}
                  className="w-20 px-2.5 py-1.5 rounded-lg border border-orange-300 dark:border-orange-700 bg-white dark:bg-slate-950 text-right font-extrabold tabular-nums"
                />
              </label>
            </div>
          </div>

          {canEdit && (
            <button
              type="button"
              onClick={() =>
                onConfirm({
                  title: 'Save Referral Rules?',
                  description: `1 ref = ${eggsPerReferral} free egg, ${refsForFarmiHen} refs = 1 free Farmi Hen, ${refsForDesiHen} refs = 1 free Desi Hen.`,
                  confirmLabel: 'Save Rewards',
                  tone: 'success',
                  requireReason: true,
                  onConfirm: () => {
                    updateAdminSettings({
                      referralBonusEggs: eggsPerReferral,
                      eggsPerReferral,
                      refsForFarmiHen,
                      refsForDesiHen,
                    });
                    showToast('Referral reward rules updated!', 'success');
                  },
                })
              }
              className="w-full sm:w-auto self-start inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-pink-600 hover:bg-pink-700 text-white text-xs font-bold min-h-[42px]"
            >
              <Save className="w-4 h-4" aria-hidden="true" />
              Save Reward Rules
            </button>
          )}
        </div>

        {/* Per-User Milestone Progress */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-3 flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-purple-600" aria-hidden="true" />
            User Referral Progress
          </h3>

          <div className="md:hidden flex flex-col gap-2.5">
            {perfRows.map((r) => {
              const freeEggs = r.totalRefs * eggsPerReferral;
              const farmiDone = r.totalRefs >= refsForFarmiHen;
              const desiDone = r.totalRefs >= refsForDesiHen;
              return (
                <div key={r.username} className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3 flex flex-col gap-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <strong className="text-slate-900 dark:text-white">{r.displayName}</strong>
                      <span className="text-[11px] text-pink-600 font-bold ml-1.5">@{r.username}</span>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 font-bold tabular-nums">
                      {r.totalRefs} refs
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 rounded-lg bg-purple-50/70 dark:bg-purple-950/40 px-2.5 py-1.5 text-[11px]">
                    <span className="inline-flex items-center gap-1 text-purple-700 dark:text-purple-300 font-bold">
                      <Link2 className="w-3 h-3" aria-hidden="true" />
                      Joined By
                    </span>
                    {r.referredBy.isDirect ? (
                      <span className="text-slate-500 font-semibold">Direct Signup</span>
                    ) : (
                      <span className="truncate">
                        <strong className="text-slate-900 dark:text-white">{r.referredBy.name}</strong>
                        <span className="font-mono font-bold text-purple-700 dark:text-purple-300 ml-1">
                          (@{r.referredBy.id})
                        </span>
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-3 gap-1.5 text-[10px] text-center">
                    <div className="rounded-lg bg-white dark:bg-slate-900 p-1.5">
                      <span className="text-amber-600 font-bold block">{freeEggs} Eggs</span>
                      <span className="text-slate-400">Free Eggs</span>
                    </div>
                    <div className={`rounded-lg p-1.5 ${farmiDone ? 'bg-emerald-100 text-emerald-700' : 'bg-white dark:bg-slate-900 text-slate-500'}`}>
                      <span className="font-bold block">{farmiDone ? 'Unlocked' : `${r.totalRefs}/${refsForFarmiHen}`}</span>
                      <span>Farmi Hen</span>
                    </div>
                    <div className={`rounded-lg p-1.5 ${desiDone ? 'bg-emerald-100 text-emerald-700' : 'bg-white dark:bg-slate-900 text-slate-500'}`}>
                      <span className="font-bold block">{desiDone ? 'Unlocked' : `${r.totalRefs}/${refsForDesiHen}`}</span>
                      <span>Desi Hen</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-xs text-left min-w-[680px]">
              <thead className="text-[10px] uppercase text-slate-400 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="py-2">User (Own Ref ID)</th>
                  <th className="py-2">Joined By (Ref ID)</th>
                  <th className="py-2">Total Referrals</th>
                  <th className="py-2">Free Eggs Earned</th>
                  <th className="py-2">Farmi Hen ({refsForFarmiHen} Refs)</th>
                  <th className="py-2 text-right">Desi Hen ({refsForDesiHen} Refs)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {perfRows.map((r) => {
                  const freeEggs = r.totalRefs * eggsPerReferral;
                  const farmiDone = r.totalRefs >= refsForFarmiHen;
                  const desiDone = r.totalRefs >= refsForDesiHen;
                  return (
                    <tr key={r.username}>
                      <td className="py-2.5">
                        <strong className="text-slate-900 dark:text-white">{r.displayName}</strong>
                        <span className="text-pink-600 font-mono font-semibold ml-1.5">@{r.username}</span>
                      </td>
                      <td className="py-2.5">
                        {r.referredBy.isDirect ? (
                          <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 text-[10px] font-bold">
                            Direct Signup
                          </span>
                        ) : (
                          <div>
                            <strong className="text-slate-800 dark:text-slate-100 block leading-tight">
                              {r.referredBy.name}
                            </strong>
                            <span className="font-mono text-[10px] font-bold text-purple-600 dark:text-purple-400">
                              Ref ID: @{r.referredBy.id}
                            </span>
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 font-extrabold text-purple-600 tabular-nums">
                        {r.totalRefs}
                      </td>
                      <td className="py-2.5 font-bold text-amber-600 tabular-nums">
                        {freeEggs} eggs
                      </td>
                      <td className="py-2.5">
                        {farmiDone ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-bold">
                            <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                            Unlocked
                          </span>
                        ) : (
                          <span className="text-slate-500 font-semibold tabular-nums">
                            {r.totalRefs} / {refsForFarmiHen}
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 text-right">
                        {desiDone ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-bold">
                            <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                            Unlocked
                          </span>
                        ) : (
                          <span className="text-slate-500 font-semibold tabular-nums">
                            {r.totalRefs} / {refsForDesiHen}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // Notifications & Announcements
  const kindIconMap = {
    banner: LayoutTemplate,
    popup: MessageSquareWarning,
    broadcast: Radio,
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-2xl bg-pink-600 text-white flex items-center justify-center shadow-sm shrink-0">
          <Megaphone className="w-5 h-5" aria-hidden="true" />
        </div>
        <div>
          <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white leading-tight">
            Notifications &amp; Announcements
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Broadcast banners, popups, or targeted alerts in realtime
          </p>
        </div>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!annTitle.trim() || !annMsg.trim()) return;
          adminCreateAnnouncement({
            title: annTitle.trim(),
            message: annMsg.trim(),
            kind: annKind,
            targetUsernames: targetAll ? 'all' : [selectedUser],
            active: true,
          });
          setAnnTitle('');
          setAnnMsg('');
        }}
        className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 flex flex-col gap-3"
      >
        <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Bell className="w-4 h-4 text-pink-600" aria-hidden="true" />
          Publish Announcement / Push Alert
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
          <input value={annTitle} onChange={(e) => setAnnTitle(e.target.value)} placeholder="Title" className="px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-semibold" />
          <select value={annKind} onChange={(e) => setAnnKind(e.target.value as typeof annKind)} className="px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950">
            <option value="banner">Home Banner</option>
            <option value="popup">Popup Alert</option>
            <option value="broadcast">Notification Broadcast</option>
          </select>
          <select
            value={targetAll ? 'all' : selectedUser}
            onChange={(e) => {
              if (e.target.value === 'all') setTargetAll(true);
              else {
                setTargetAll(false);
                setSelectedUser(e.target.value);
              }
            }}
            className="px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
          >
            <option value="all">Target: All Users</option>
            {state.adminUsers.map((u) => (
              <option key={u.id} value={u.username}>@{u.username}</option>
            ))}
          </select>
        </div>
        <textarea rows={2} value={annMsg} onChange={(e) => setAnnMsg(e.target.value)} placeholder="Write announcement message..." className="px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs" />
        <button type="submit" className="w-full sm:w-auto self-start inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl bg-pink-600 hover:bg-pink-700 text-white text-xs font-bold min-h-[42px]">
          <Send className="w-4 h-4" aria-hidden="true" />
          Publish Now
        </button>
      </form>

      <div className="flex flex-col gap-2.5">
        {state.announcements.map((a) => {
          const KIcon = kindIconMap[a.kind];
          return (
            <div key={a.id} className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0 flex-1">
                <span className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${a.active ? 'bg-pink-50 dark:bg-pink-950/60 text-pink-600' : 'bg-slate-100 dark:bg-slate-800 text-slate-400'}`}>
                  <KIcon className="w-4 h-4" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <strong className="text-sm text-slate-900 dark:text-white">{a.title}</strong>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-pink-50 dark:bg-pink-950 text-pink-700 dark:text-pink-300 uppercase">
                      {a.kind}
                    </span>
                    <span className="text-[10px] text-slate-400 inline-flex items-center gap-1">
                      <Users className="w-3 h-3" aria-hidden="true" />
                      {a.targetUsernames === 'all' ? 'All users' : `@${a.targetUsernames.join(', ')}`}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{a.message}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                <button
                  type="button"
                  onClick={() => adminToggleAnnouncement(a.id)}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold"
                >
                  {a.active ? <EyeOff className="w-3.5 h-3.5" aria-hidden="true" /> : <Eye className="w-3.5 h-3.5" aria-hidden="true" />}
                  {a.active ? 'Hide' : 'Show'}
                </button>
                <button
                  type="button"
                  onClick={() => adminDeleteAnnouncement(a.id)}
                  aria-label="Delete announcement"
                  className="p-2 rounded-xl text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
