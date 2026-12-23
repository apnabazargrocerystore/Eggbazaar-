# EggBazaar Firebase Admin Panel Setup & Integration Guide

This repository now includes both:
1. **The live 12-page Admin Panel UI** (`src/screens/AdminPanelScreen.tsx` & `src/components/admin/*`) wired to the app's real-time state, dark/light mode, collapsible sidebar, confirmation dialogs, role switcher, Maintenance Screen, Ban Screen (with appeal tickets), and View-as-User banner.
2. **The production Firebase backend files** ready to deploy to your Firebase project:
   - `firestore.rules` — strict RBAC rules using Firebase Auth custom claims (`super_admin`, `finance`, `support`), immutable `ledger` & `auditLogs`, locked balance/hens/eggs/status fields.
   - `storage.rules` — deposit screenshot upload/read checks + admin-only QR/catalog/branding images.
   - `firestore.indexes.json` — composite indexes for fast filtered admin queries.
   - `firebase.json` — Hosting, Firestore, Storage, and Functions wiring.
   - `functions/src/index.ts` — transactional Cloud Functions v2 (`adjustUserBalance`, `approveDeposit`, `rejectDeposit`, `requestWithdrawal`, `approveWithdrawal`, `rejectWithdrawal`, `buyHenPlan`, `sellEggs`, `banUser`, `unbanUser`, `claimReferralReward`, `toggleMaintenance`, `setAdminRole`, `generatePasswordReset`).
   - `scripts/setSuperAdmin.ts` — first Super Admin bootstrap script.

---

## 1. Firestore Data Model (Reuse Existing Collections)

| Collection | Purpose | Writable By Client? |
|---|---|---|
| `users/{uid}` | Profile, `walletBalance`, `farmiHens`, `desiHens`, `farmiEggs`, `desiEggs`, `status`, `ban` | Profile text only (`displayName`, `phone`, `bio`, `preferences`) |
| `users/{uid}/payoutAccounts/{id}` | Saved JazzCash / EasyPaisa / Bank payout accounts | Owner create/delete |
| `users/{uid}/notifications/{id}` | Personal notifications & approval/rejection reasons | Owner mark `read: true` only |
| `users/{uid}/adminNotes/{id}` | Internal notes visible only to admins | Admins only |
| `deposits/{id}` | Deposit requests (`Pending`, `Approved`, `Rejected`, `tid`, `screenshotUrl`) | Owner create `Pending` only |
| `withdrawals/{id}` | Withdrawal requests (`Pending`, `Approved`, `Rejected`, `fee`, `netAmount`, `payoutRef`) | Cloud Function only |
| `henCatalog/{id}` | Farmi / Desi / custom hen plans | Finance / Super Admin |
| `paymentMethods/{id}` | Deposit accounts + QR code URLs + min/max limits | Finance / Super Admin |
| `referralLevels/{id}` | Commission %, required joins, free eggs per level | Super Admin |
| `announcements/{id}` | Banners, popups, broadcasts | Admins |
| `supportTickets/{id}` | Support chats + `ban_appeal` tickets (`messages` subcollection) | Owner create & reply |
| `settings/public` | App name, rates, limits, fees, `maintenance` flag | Super Admin |
| `ledger/{id}` | Immutable double-entry-style money movement log | Cloud Functions only |
| `auditLogs/{id}` | Immutable admin action history (who/what/when/old/new/reason) | Cloud Functions only |

---

## 2. Minimal User Panel Integration Snippets

Add these realtime listeners once Firebase Auth is connected in your User Panel:

```ts
import { doc, collection, query, where, onSnapshot } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';

// A) Realtime user balance, eggs, hens, and ban status
onSnapshot(doc(db, 'users', uid), (snap) => {
  const user = snap.data();
  // Drive walletBalance, hens, eggs, and <BanOverlay /> from user.ban
});

// B) Realtime maintenance screen & live market rates
onSnapshot(doc(db, 'settings/public'), (snap) => {
  const settings = snap.data();
  // Drive <MaintenanceOverlay /> from settings.maintenance
  // Drive Farmi (700/30) and Desi (1000/50) live prices
});

// C) Realtime deposit payment methods & QR codes
onSnapshot(
  query(collection(db, 'paymentMethods'), where('enabled', '==', true)),
  (snap) => setPaymentMethods(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
);

// D) Realtime personal notifications (deposit/withdraw status + reasons)
onSnapshot(collection(db, 'users', uid, 'notifications'), (snap) => {
  setNotifications(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
});

// E) Move sensitive writes to Cloud Functions
const buyHen = httpsCallable(functions, 'buyHenPlan');
const sellEgg = httpsCallable(functions, 'sellEggs');
const reqWithdraw = httpsCallable(functions, 'requestWithdrawal');
const claimRef = httpsCallable(functions, 'claimReferralReward');
```

---

## 3. Enable 2-Factor Auth (MFA) for Admins
1. In **Firebase Console → Authentication → Sign-in method → Multi-factor authentication**, enable SMS or TOTP (Authenticator App).
2. Require every `super_admin`, `finance`, and `support` account to enroll TOTP MFA before granting their custom claim.

---

## 4. Deployment Steps

```bash
# 1. Login & link your existing Firebase project
npm install -g firebase-tools
firebase login
firebase use <YOUR_FIREBASE_PROJECT_ID>

# 2. Install Cloud Functions dependencies & compile
npm --prefix functions install
npm --prefix functions run build

# 3. Build frontend SPA
npm run build

# 4. Deploy rules, indexes, functions, and hosting
firebase deploy --only firestore:rules,firestore:indexes,storage:rules,functions,hosting

# 5. Grant your FIRST Super Admin account (one-time)
export GOOGLE_APPLICATION_CREDENTIALS="/path/to/serviceAccountKey.json"
npx tsx scripts/setSuperAdmin.ts your-admin@eggbazaar.online
```

---

## 5. Production Testing Checklist

- [ ] Non-admin user receives `permission-denied` trying to edit `walletBalance`, `status`, or `ban` directly in Firestore.
- [ ] `support` role cannot call `adjustUserBalance`, `approveDeposit`, `approveWithdrawal`, or `banUser`.
- [ ] Approving the same deposit twice throws `already-exists` / `failed-precondition`.
- [ ] Submitting two deposits with the same TID flags a duplicate warning and blocks double approval.
- [ ] Withdrawal request immediately holds the amount; rejecting it auto-refunds the balance and logs `withdrawal_refund` in `ledger`.
- [ ] Toggling Maintenance Mode ON displays the Maintenance screen in realtime to all users and blocks callable user actions (`buyHenPlan`, `sellEggs`, `requestWithdrawal`), while admins can still access `/admin`.
- [ ] Banning a user shows the full-screen Ban page with reason, unban instructions, and working appeal ticket submission.
- [ ] Claiming a referral level twice throws `already-exists`.
- [ ] Every admin action creates an immutable row in `auditLogs` containing actor, action, target, old value, new value, and reason.
