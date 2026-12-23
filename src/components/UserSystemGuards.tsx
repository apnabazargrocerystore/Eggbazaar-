import { useState } from 'react';
import {
  Ban,
  Eye,
  Mail,
  MessageCircle,
  Send,
  Shield,
  Wrench,
  X,
} from 'lucide-react';
import { useFarm } from '../context/FarmContext';
import { OFFICIAL_CONTACT_LINKS } from '../data/assets';

interface GuardProps {
  onOpenAdmin: () => void;
}

export function MaintenanceOverlay({ onOpenAdmin }: GuardProps) {
  const { state, isAdmin } = useFarm();
  const m = state.adminSettings.maintenance;
  if (!m?.enabled) return null;

  return (
    <div className="fixed inset-0 z-[110] bg-gradient-to-br from-[#fff0f7] via-white to-[#ffe0f0] flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-[32px] bg-white border-4 border-white ring-1 ring-pink-200 shadow-2xl p-6 sm:p-8 text-center flex flex-col items-center gap-4">
        <div className="w-16 h-16 rounded-2xl bg-amber-100 text-amber-700 border-2 border-white shadow flex items-center justify-center">
          <Wrench className="w-8 h-8" aria-hidden="true" />
        </div>
        <div>
          <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-amber-700">
            Scheduled Maintenance
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#790033] mt-1">
            We&apos;ll Be Right Back
          </h1>
          <p className="text-sm font-semibold text-slate-600 mt-2 leading-relaxed">
            {m.message}
          </p>
          {m.endTime && (
            <p className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-xs font-bold text-amber-800">
              Expected Return: {m.endTime}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
          <a
            href={OFFICIAL_CONTACT_LINKS.telegram.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-sky-50 text-sky-700 border border-sky-200 text-xs font-bold hover:bg-sky-100 transition"
          >
            <Send className="w-3.5 h-3.5" aria-hidden="true" />
            Telegram
          </a>
          <a
            href={OFFICIAL_CONTACT_LINKS.whatsapp.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold hover:bg-emerald-100 transition"
          >
            <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
            WhatsApp
          </a>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={onOpenAdmin}
            className="mt-2 inline-flex items-center gap-1.5 text-xs font-bold text-slate-400 hover:text-[#790033] transition"
          >
            <Shield className="w-3.5 h-3.5" aria-hidden="true" />
            Admin Access
          </button>
        )}
      </div>
    </div>
  );
}

export function BanOverlay({ onOpenAdmin }: GuardProps) {
  const { state, submitSupportTicket, isAdmin } = useFarm();
  const [appealOpen, setAppealOpen] = useState(false);
  const [appealText, setAppealText] = useState('');
  const [sent, setSent] = useState(false);

  const ban = state.currentUserBan;
  if (!ban?.banned) return null;

  const handleAppeal = (e: React.FormEvent) => {
    e.preventDefault();
    if (appealText.trim().length < 5) return;
    submitSupportTicket({
      subject: `Ban Appeal · @${state.profile.username}`,
      category: 'ban_appeal',
      message: appealText.trim(),
    });
    setSent(true);
    setAppealText('');
    setAppealOpen(false);
  };

  return (
    <div className="fixed inset-0 z-[105] bg-gradient-to-br from-rose-50 via-white to-rose-100 flex items-center justify-center p-4">
      <div className="w-full max-w-lg rounded-[32px] bg-white border-4 border-white ring-1 ring-rose-200 shadow-2xl p-6 sm:p-8 flex flex-col gap-4">
        <div className="flex flex-col items-center text-center gap-2">
          <div className="w-16 h-16 rounded-2xl bg-rose-100 text-rose-700 border-2 border-white shadow flex items-center justify-center">
            <Ban className="w-8 h-8" aria-hidden="true" />
          </div>
          <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-rose-600">
            Account Restricted
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
            Your Account Is Banned
          </h1>
        </div>

        <div className="rounded-2xl bg-rose-50 border border-rose-200 p-4 flex flex-col gap-1">
          <span className="text-[11px] font-extrabold uppercase text-rose-700 tracking-wide">
            Reason
          </span>
          <p className="text-sm font-bold text-slate-800">{ban.reason}</p>
        </div>

        <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 flex flex-col gap-1">
          <span className="text-[11px] font-extrabold uppercase text-slate-600 tracking-wide">
            How To Get Unbanned
          </span>
          <p className="text-sm font-semibold text-slate-700 leading-relaxed">
            {ban.instructions}
          </p>
        </div>

        {sent ? (
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-3 text-xs font-bold text-emerald-800 text-center">
            Appeal submitted! Our support team will review your ticket shortly.
          </div>
        ) : appealOpen ? (
          <form onSubmit={handleAppeal} className="flex flex-col gap-2">
            <textarea
              rows={3}
              value={appealText}
              onChange={(e) => setAppealText(e.target.value)}
              placeholder="Explain why your account should be reviewed..."
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500"
            />
            <div className="flex gap-2 justify-end">
              <button
                type="button"
                onClick={() => setAppealOpen(false)}
                className="px-3 py-2 rounded-xl text-xs font-bold border border-slate-300 text-slate-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 text-white hover:bg-rose-700"
              >
                Submit Appeal Ticket
              </button>
            </div>
          </form>
        ) : (
          <div className="flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              onClick={() => setAppealOpen(true)}
              className="flex-1 py-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-bold transition"
            >
              Submit Ban Appeal
            </button>
            <a
              href={OFFICIAL_CONTACT_LINKS.email.url}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-bold transition"
            >
              <Mail className="w-4 h-4" aria-hidden="true" />
              Email Support
            </a>
          </div>
        )}

        {isAdmin && (
          <button
            type="button"
            onClick={onOpenAdmin}
            className="text-center text-xs font-bold text-slate-400 hover:text-slate-700 transition"
          >
            Return to Admin Panel
          </button>
        )}
      </div>
    </div>
  );
}

export function ViewAsUserBanner({ onReturn }: { onReturn: () => void }) {
  const { viewAsUser } = useFarm();
  if (!viewAsUser) return null;

  return (
    <div className="sticky top-0 z-[80] w-full bg-slate-900 text-white px-4 py-2 flex items-center justify-between gap-3 text-xs font-semibold shadow-md">
      <div className="flex items-center gap-2 min-w-0">
        <Eye className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
        <span className="truncate">
          Read-Only Preview: Viewing account <strong className="text-amber-300">@{viewAsUser}</strong> (logged in Audit Log)
        </span>
      </div>
      <button
        type="button"
        onClick={onReturn}
        className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-amber-400 text-slate-950 font-bold hover:bg-amber-300 transition shrink-0"
      >
        <X className="w-3.5 h-3.5" aria-hidden="true" />
        Exit Preview
      </button>
    </div>
  );
}
