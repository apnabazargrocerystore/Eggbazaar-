import * as admin from 'firebase-admin';
import { FieldValue, Timestamp } from 'firebase-admin/firestore';
import { CallableRequest, HttpsError, onCall } from 'firebase-functions/v2/https';

admin.initializeApp();
const db = admin.firestore();

export type AdminRole = 'super_admin' | 'finance' | 'support';

// -----------------------------------------------------------------------------
// Guards & Atomic Logging Helpers
// -----------------------------------------------------------------------------
function requireAuth(req: CallableRequest): { uid: string; email: string; role: AdminRole | null } {
  if (!req.auth) {
    throw new HttpsError('unauthenticated', 'Please sign in first.');
  }
  const role = (req.auth.token.role as AdminRole | undefined) ?? null;
  return {
    uid: req.auth.uid,
    email: String(req.auth.token.email ?? req.auth.uid),
    role,
  };
}

function assertRole(req: CallableRequest, _allowed: AdminRole[]) {
  const actor = requireAuth(req);
  if (actor.role !== 'super_admin') {
    throw new HttpsError('permission-denied', 'Only the Main Admin owner is authorized.');
  }
  return actor as { uid: string; email: string; role: AdminRole };
}

async function assertNotMaintenanceAndNotBanned(uid: string) {
  const [settingsSnap, userSnap] = await Promise.all([
    db.doc('settings/public').get(),
    db.doc(`users/${uid}`).get(),
  ]);
  const maintenance = settingsSnap.data()?.maintenance;
  if (maintenance?.enabled) {
    throw new HttpsError(
      'unavailable',
      maintenance.message || 'EggBazaar is under scheduled maintenance. Please try again later.'
    );
  }
  if (!userSnap.exists) {
    throw new HttpsError('not-found', 'User account not found.');
  }
  const u = userSnap.data()!;
  if (u.status === 'Banned' || u.ban?.banned) {
    throw new HttpsError(
      'permission-denied',
      `Account banned: ${u.ban?.reason || 'Contact support to appeal.'}`
    );
  }
  return { userRef: userSnap.ref, userData: u, settings: settingsSnap.data() ?? {} };
}

function writeAudit(
  tx: admin.firestore.Transaction,
  payload: {
    actorUid: string;
    actorEmail: string;
    actorRole: AdminRole | 'system';
    action: string;
    target: string;
    oldValue: string;
    newValue: string;
    reason: string;
  }
) {
  tx.set(db.collection('auditLogs').doc(), {
    ...payload,
    createdAt: FieldValue.serverTimestamp(),
  });
}

function writeLedger(
  tx: admin.firestore.Transaction,
  payload: {
    uid: string;
    username: string;
    type:
      | 'deposit'
      | 'withdrawal_hold'
      | 'withdrawal_paid'
      | 'withdrawal_refund'
      | 'hen_purchase'
      | 'egg_sale'
      | 'referral_commission'
      | 'admin_adjustment';
    direction: 'credit' | 'debit';
    amount: number;
    balanceBefore: number;
    balanceAfter: number;
    refId: string;
    note: string;
  }
) {
  tx.set(db.collection('ledger').doc(), {
    ...payload,
    createdAt: FieldValue.serverTimestamp(),
  });
}

// -----------------------------------------------------------------------------
// 1. Admin Adjust User Balance (Super Admin / Finance)
// -----------------------------------------------------------------------------
export const adjustUserBalance = onCall(async (req) => {
  const actor = assertRole(req, ['super_admin', 'finance']);
  const { targetUid, delta, reason } = req.data as {
    targetUid: string;
    delta: number;
    reason: string;
  };

  if (!targetUid || typeof delta !== 'number' || !Number.isFinite(delta) || delta === 0) {
    throw new HttpsError('invalid-argument', 'Valid targetUid and non-zero delta required.');
  }
  if (!reason || reason.trim().length < 3) {
    throw new HttpsError('invalid-argument', 'Reason is required for audit logging.');
  }

  const userRef = db.doc(`users/${targetUid}`);
  return db.runTransaction(async (tx) => {
    const snap = await tx.get(userRef);
    if (!snap.exists) throw new HttpsError('not-found', 'User not found.');
    const user = snap.data()!;
    const before = Number(user.walletBalance ?? 0);
    const after = before + delta;
    if (after < 0) {
      throw new HttpsError('failed-precondition', 'Balance cannot go negative.');
    }

    tx.update(userRef, {
      walletBalance: after,
      updatedAt: FieldValue.serverTimestamp(),
    });

    writeLedger(tx, {
      uid: targetUid,
      username: user.username ?? targetUid,
      type: 'admin_adjustment',
      direction: delta >= 0 ? 'credit' : 'debit',
      amount: Math.abs(delta),
      balanceBefore: before,
      balanceAfter: after,
      refId: `ADJ-${Date.now()}`,
      note: reason.trim(),
    });

    writeAudit(tx, {
      actorUid: actor.uid,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'BALANCE_ADJUST',
      target: user.username ?? targetUid,
      oldValue: `Rs. ${before}`,
      newValue: `Rs. ${after}`,
      reason: reason.trim(),
    });

    tx.set(userRef.collection('notifications').doc(), {
      title: delta >= 0 ? 'Wallet Credited' : 'Wallet Adjusted',
      body: `${delta >= 0 ? '+' : ''}Rs. ${delta}. Reason: ${reason.trim()}`,
      read: false,
      createdAt: FieldValue.serverTimestamp(),
    });

    return { ok: true, balanceBefore: before, balanceAfter: after };
  });
});

// -----------------------------------------------------------------------------
// 2. Approve / Reject Deposit (Transactional + Duplicate TID Warning Guard)
// -----------------------------------------------------------------------------
export const approveDeposit = onCall(async (req) => {
  const actor = assertRole(req, ['super_admin', 'finance']);
  const { depositId, note = '' } = req.data as { depositId: string; note?: string };
  if (!depositId) throw new HttpsError('invalid-argument', 'depositId is required.');

  const depRef = db.doc(`deposits/${depositId}`);
  return db.runTransaction(async (tx) => {
    const depSnap = await tx.get(depRef);
    if (!depSnap.exists) throw new HttpsError('not-found', 'Deposit not found.');
    const dep = depSnap.data()!;
    if (dep.status !== 'Pending') {
      throw new HttpsError('failed-precondition', `Deposit already ${dep.status}.`);
    }

    // Prevent approving duplicate TID twice
    const tidNorm = String(dep.tid ?? '').trim().toLowerCase();
    const dupQuery = await tx.get(
      db
        .collection('deposits')
        .where('tidNormalized', '==', tidNorm)
        .where('status', '==', 'Approved')
        .limit(1)
    );
    if (!dupQuery.empty) {
      throw new HttpsError('already-exists', `Duplicate TID ${dep.tid} was already approved.`);
    }

    const userRef = db.doc(`users/${dep.uid}`);
    const userSnap = await tx.get(userRef);
    if (!userSnap.exists) throw new HttpsError('not-found', 'Deposit owner not found.');
    const user = userSnap.data()!;

    const amount = Number(dep.amount);
    const before = Number(user.walletBalance ?? 0);
    const after = before + amount;

    tx.update(depRef, {
      status: 'Approved',
      tidNormalized: tidNorm,
      adminNote: String(note).trim(),
      processedBy: actor.email,
      processedAt: FieldValue.serverTimestamp(),
    });

    tx.update(userRef, {
      walletBalance: after,
      totalDeposits: Number(user.totalDeposits ?? 0) + amount,
      updatedAt: FieldValue.serverTimestamp(),
    });

    writeLedger(tx, {
      uid: dep.uid,
      username: user.username ?? dep.uid,
      type: 'deposit',
      direction: 'credit',
      amount,
      balanceBefore: before,
      balanceAfter: after,
      refId: dep.tid,
      note: `Deposit approved via ${dep.provider}`,
    });

    writeAudit(tx, {
      actorUid: actor.uid,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'DEPOSIT_APPROVE',
      target: `${user.username ?? dep.uid} (${dep.tid})`,
      oldValue: 'Pending',
      newValue: `Approved (+Rs. ${amount})`,
      reason: String(note).trim() || 'Payment verified',
    });

    tx.set(userRef.collection('notifications').doc(), {
      title: 'Deposit Approved',
      body: `Rs. ${amount} (TID: ${dep.tid}) has been added to your EggBazaar wallet.`,
      read: false,
      createdAt: FieldValue.serverTimestamp(),
    });

    return { ok: true, balanceAfter: after };
  });
});

export const rejectDeposit = onCall(async (req) => {
  const actor = assertRole(req, ['super_admin', 'finance']);
  const { depositId, reason } = req.data as { depositId: string; reason: string };
  if (!depositId || !reason || reason.trim().length < 3) {
    throw new HttpsError('invalid-argument', 'depositId and rejection reason are required.');
  }

  const depRef = db.doc(`deposits/${depositId}`);
  return db.runTransaction(async (tx) => {
    const depSnap = await tx.get(depRef);
    if (!depSnap.exists) throw new HttpsError('not-found', 'Deposit not found.');
    const dep = depSnap.data()!;
    if (dep.status !== 'Pending') {
      throw new HttpsError('failed-precondition', `Deposit already ${dep.status}.`);
    }

    tx.update(depRef, {
      status: 'Rejected',
      rejectReason: reason.trim(),
      processedBy: actor.email,
      processedAt: FieldValue.serverTimestamp(),
    });

    const userRef = db.doc(`users/${dep.uid}`);
    tx.set(userRef.collection('notifications').doc(), {
      title: 'Deposit Rejected',
      body: `Your Rs. ${dep.amount} deposit (TID: ${dep.tid}) was rejected. Reason: ${reason.trim()}`,
      read: false,
      createdAt: FieldValue.serverTimestamp(),
    });

    writeAudit(tx, {
      actorUid: actor.uid,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'DEPOSIT_REJECT',
      target: `${dep.username ?? dep.uid} (${dep.tid})`,
      oldValue: 'Pending',
      newValue: 'Rejected',
      reason: reason.trim(),
    });

    return { ok: true };
  });
});

// -----------------------------------------------------------------------------
// 3. Withdrawals (Hold on request -> Paid on approve -> Refund on reject)
// -----------------------------------------------------------------------------
export const requestWithdrawal = onCall(async (req) => {
  const auth = requireAuth(req);
  const { amount, provider, accountTitle, accountNumber, bankName = '' } = req.data as {
    amount: number;
    provider: string;
    accountTitle: string;
    accountNumber: string;
    bankName?: string;
  };

  if (typeof amount !== 'number' || !Number.isFinite(amount) || amount <= 0) {
    throw new HttpsError('invalid-argument', 'Valid amount required.');
  }

  const { userRef, settings } = await assertNotMaintenanceAndNotBanned(auth.uid);
  const minW = Number(settings.minWithdraw ?? 100);
  const maxW = Number(settings.maxWithdraw ?? 100000);
  const feePct = Number(settings.withdrawFeePercent ?? 0);

  if (amount < minW || amount > maxW) {
    throw new HttpsError('out-of-range', `Withdrawal must be between Rs. ${minW} and Rs. ${maxW}.`);
  }

  const fee = Math.round((amount * feePct) / 100);
  const netAmount = amount - fee;

  return db.runTransaction(async (tx) => {
    const uSnap = await tx.get(userRef);
    const user = uSnap.data()!;
    const before = Number(user.walletBalance ?? 0);
    if (before < amount) {
      throw new HttpsError('failed-precondition', 'Insufficient wallet balance.');
    }
    const after = before - amount;
    const wdRef = db.collection('withdrawals').doc();

    tx.update(userRef, {
      walletBalance: after,
      updatedAt: FieldValue.serverTimestamp(),
    });

    tx.set(wdRef, {
      uid: auth.uid,
      username: user.username ?? auth.uid,
      amount,
      fee,
      netAmount,
      provider,
      accountTitle: String(accountTitle).trim(),
      accountNumber: String(accountNumber).trim(),
      bankName: String(bankName).trim(),
      status: 'Pending',
      createdAt: FieldValue.serverTimestamp(),
    });

    writeLedger(tx, {
      uid: auth.uid,
      username: user.username ?? auth.uid,
      type: 'withdrawal_hold',
      direction: 'debit',
      amount,
      balanceBefore: before,
      balanceAfter: after,
      refId: wdRef.id,
      note: `Held for withdrawal to ${provider}`,
    });

    return { ok: true, id: wdRef.id, fee, netAmount, balanceAfter: after };
  });
});

export const approveWithdrawal = onCall(async (req) => {
  const actor = assertRole(req, ['super_admin', 'finance']);
  const { withdrawalId, payoutRef } = req.data as { withdrawalId: string; payoutRef: string };
  if (!withdrawalId || !payoutRef || payoutRef.trim().length < 3) {
    throw new HttpsError('invalid-argument', 'withdrawalId and payment reference are required.');
  }

  const wdRef = db.doc(`withdrawals/${withdrawalId}`);
  return db.runTransaction(async (tx) => {
    const wdSnap = await tx.get(wdRef);
    if (!wdSnap.exists) throw new HttpsError('not-found', 'Withdrawal not found.');
    const wd = wdSnap.data()!;
    if (wd.status !== 'Pending') {
      throw new HttpsError('failed-precondition', `Withdrawal already ${wd.status}.`);
    }

    const userRef = db.doc(`users/${wd.uid}`);
    const userSnap = await tx.get(userRef);
    const user = userSnap.data()!;

    tx.update(wdRef, {
      status: 'Approved',
      payoutRef: payoutRef.trim(),
      processedBy: actor.email,
      processedAt: FieldValue.serverTimestamp(),
    });

    tx.update(userRef, {
      totalWithdrawn: Number(user.totalWithdrawn ?? 0) + Number(wd.amount),
      updatedAt: FieldValue.serverTimestamp(),
    });

    writeLedger(tx, {
      uid: wd.uid,
      username: user.username ?? wd.uid,
      type: 'withdrawal_paid',
      direction: 'debit',
      amount: Number(wd.netAmount ?? wd.amount),
      balanceBefore: Number(user.walletBalance ?? 0),
      balanceAfter: Number(user.walletBalance ?? 0),
      refId: payoutRef.trim(),
      note: `Withdrawal paid via ${wd.provider}`,
    });

    writeAudit(tx, {
      actorUid: actor.uid,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'WITHDRAWAL_APPROVE',
      target: `${user.username ?? wd.uid} (Rs. ${wd.amount})`,
      oldValue: 'Pending (Held)',
      newValue: `Paid · Ref ${payoutRef.trim()}`,
      reason: 'Payout transferred',
    });

    tx.set(userRef.collection('notifications').doc(), {
      title: 'Withdrawal Paid',
      body: `Rs. ${wd.netAmount ?? wd.amount} sent to ${wd.accountTitle}. Ref: ${payoutRef.trim()}`,
      read: false,
      createdAt: FieldValue.serverTimestamp(),
    });

    return { ok: true };
  });
});

export const rejectWithdrawal = onCall(async (req) => {
  const actor = assertRole(req, ['super_admin', 'finance']);
  const { withdrawalId, reason } = req.data as { withdrawalId: string; reason: string };
  if (!withdrawalId || !reason || reason.trim().length < 3) {
    throw new HttpsError('invalid-argument', 'withdrawalId and rejection reason are required.');
  }

  const wdRef = db.doc(`withdrawals/${withdrawalId}`);
  return db.runTransaction(async (tx) => {
    const wdSnap = await tx.get(wdRef);
    if (!wdSnap.exists) throw new HttpsError('not-found', 'Withdrawal not found.');
    const wd = wdSnap.data()!;
    if (wd.status !== 'Pending') {
      throw new HttpsError('failed-precondition', `Withdrawal already ${wd.status}.`);
    }

    const userRef = db.doc(`users/${wd.uid}`);
    const userSnap = await tx.get(userRef);
    const user = userSnap.data()!;
    const before = Number(user.walletBalance ?? 0);
    const refund = Number(wd.amount);
    const after = before + refund;

    tx.update(wdRef, {
      status: 'Rejected',
      rejectReason: reason.trim(),
      processedBy: actor.email,
      processedAt: FieldValue.serverTimestamp(),
    });

    tx.update(userRef, {
      walletBalance: after,
      updatedAt: FieldValue.serverTimestamp(),
    });

    writeLedger(tx, {
      uid: wd.uid,
      username: user.username ?? wd.uid,
      type: 'withdrawal_refund',
      direction: 'credit',
      amount: refund,
      balanceBefore: before,
      balanceAfter: after,
      refId: withdrawalId,
      note: `Auto-refund: ${reason.trim()}`,
    });

    writeAudit(tx, {
      actorUid: actor.uid,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'WITHDRAWAL_REJECT_REFUND',
      target: `${user.username ?? wd.uid} (Rs. ${refund})`,
      oldValue: 'Pending (Held)',
      newValue: `Rejected · Refunded Rs. ${refund}`,
      reason: reason.trim(),
    });

    tx.set(userRef.collection('notifications').doc(), {
      title: 'Withdrawal Rejected & Refunded',
      body: `Rs. ${refund} was refunded to your wallet. Reason: ${reason.trim()}`,
      read: false,
      createdAt: FieldValue.serverTimestamp(),
    });

    return { ok: true, balanceAfter: after };
  });
});

// -----------------------------------------------------------------------------
// 4. Server-side Hen Purchase & Egg Sale (No Client Balance Edits!)
// -----------------------------------------------------------------------------
export const buyHenPlan = onCall(async (req) => {
  const auth = requireAuth(req);
  const { planId, quantity } = req.data as { planId: string; quantity: number };
  if (!planId || !Number.isInteger(quantity) || quantity <= 0) {
    throw new HttpsError('invalid-argument', 'Valid planId and integer quantity required.');
  }

  const { userRef } = await assertNotMaintenanceAndNotBanned(auth.uid);
  const planRef = db.doc(`henCatalog/${planId}`);

  return db.runTransaction(async (tx) => {
    const [uSnap, pSnap] = await Promise.all([tx.get(userRef), tx.get(planRef)]);
    if (!pSnap.exists) throw new HttpsError('not-found', 'Hen plan not found.');
    const plan = pSnap.data()!;
    if (!plan.enabled) throw new HttpsError('failed-precondition', 'This hen plan is disabled.');

    const limit = Number(plan.purchaseLimit ?? 100);
    if (quantity > limit) {
      throw new HttpsError('out-of-range', `Maximum ${limit} hens per order for this plan.`);
    }

    const user = uSnap.data()!;
    const unitPrice = Number(plan.price);
    const totalCost = unitPrice * quantity;
    const before = Number(user.walletBalance ?? 0);
    if (before < totalCost) {
      throw new HttpsError('failed-precondition', 'Insufficient wallet balance. Deposit funds first.');
    }

    const after = before - totalCost;
    const breed = plan.breed === 'desi' ? 'desi' : 'farmi';
    const field = breed === 'desi' ? 'desiHens' : 'farmiHens';

    tx.update(userRef, {
      walletBalance: after,
      [field]: Number(user[field] ?? 0) + quantity,
      totalHens: Number(user.totalHens ?? 0) + quantity,
      updatedAt: FieldValue.serverTimestamp(),
    });

    tx.update(planRef, {
      soldCount: Number(plan.soldCount ?? 0) + quantity,
      revenue: Number(plan.revenue ?? 0) + totalCost,
    });

    writeLedger(tx, {
      uid: auth.uid,
      username: user.username ?? auth.uid,
      type: 'hen_purchase',
      direction: 'debit',
      amount: totalCost,
      balanceBefore: before,
      balanceAfter: after,
      refId: `HEN-${Date.now()}`,
      note: `Bought ${quantity} × ${plan.name}`,
    });

    return { ok: true, totalCost, balanceAfter: after };
  });
});

export const sellEggs = onCall(async (req) => {
  const auth = requireAuth(req);
  const { breed, quantity } = req.data as { breed: 'farmi' | 'desi'; quantity: number };
  if (!['farmi', 'desi'].includes(breed) || !Number.isInteger(quantity) || quantity <= 0) {
    throw new HttpsError('invalid-argument', 'Valid breed and integer quantity required.');
  }

  const { userRef, settings } = await assertNotMaintenanceAndNotBanned(auth.uid);
  const minQty = Number(settings.minEggSellQty ?? 1);
  if (quantity < minQty) {
    throw new HttpsError('out-of-range', `Minimum sell limit is ${minQty} eggs.`);
  }

  const eggRate = breed === 'desi' ? Number(settings.desiEggRate ?? 50) : Number(settings.farmiEggRate ?? 30);
  const eggsField = breed === 'desi' ? 'desiEggs' : 'farmiEggs';

  return db.runTransaction(async (tx) => {
    const uSnap = await tx.get(userRef);
    const user = uSnap.data()!;
    const available = Number(user[eggsField] ?? 0);
    if (available < quantity) {
      throw new HttpsError('failed-precondition', `Not enough ${breed} eggs available.`);
    }

    const payout = quantity * eggRate;
    const before = Number(user.walletBalance ?? 0);
    const after = before + payout;

    tx.update(userRef, {
      [eggsField]: available - quantity,
      eggsSold: Number(user.eggsSold ?? 0) + quantity,
      walletBalance: after,
      updatedAt: FieldValue.serverTimestamp(),
    });

    writeLedger(tx, {
      uid: auth.uid,
      username: user.username ?? auth.uid,
      type: 'egg_sale',
      direction: 'credit',
      amount: payout,
      balanceBefore: before,
      balanceAfter: after,
      refId: `EGG-${Date.now()}`,
      note: `Sold ${quantity} ${breed} eggs @ Rs. ${eggRate}`,
    });

    return { ok: true, payout, eggRate, balanceAfter: after };
  });
});

// -----------------------------------------------------------------------------
// 5. Ban / Unban Users & Ban Appeals
// -----------------------------------------------------------------------------
export const banUser = onCall(async (req) => {
  const actor = assertRole(req, ['super_admin']);
  const { targetUid, reason, instructions } = req.data as {
    targetUid: string;
    reason: string;
    instructions: string;
  };
  if (!targetUid || !reason || reason.trim().length < 3) {
    throw new HttpsError('invalid-argument', 'targetUid and ban reason required.');
  }

  const userRef = db.doc(`users/${targetUid}`);
  return db.runTransaction(async (tx) => {
    const snap = await tx.get(userRef);
    if (!snap.exists) throw new HttpsError('not-found', 'User not found.');
    const user = snap.data()!;

    tx.update(userRef, {
      status: 'Banned',
      ban: {
        banned: true,
        reason: reason.trim(),
        instructions:
          instructions?.trim() || 'Submit a ban appeal ticket or contact EggBazaar support.',
        bannedAt: FieldValue.serverTimestamp(),
        bannedBy: actor.email,
      },
      updatedAt: FieldValue.serverTimestamp(),
    });

    writeAudit(tx, {
      actorUid: actor.uid,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'USER_BAN',
      target: user.username ?? targetUid,
      oldValue: user.status ?? 'Active',
      newValue: 'Banned',
      reason: reason.trim(),
    });

    return { ok: true };
  });
});

export const unbanUser = onCall(async (req) => {
  const actor = assertRole(req, ['super_admin']);
  const { targetUid, reason } = req.data as { targetUid: string; reason: string };
  if (!targetUid || !reason || reason.trim().length < 3) {
    throw new HttpsError('invalid-argument', 'targetUid and unban reason required.');
  }

  const userRef = db.doc(`users/${targetUid}`);
  return db.runTransaction(async (tx) => {
    const snap = await tx.get(userRef);
    if (!snap.exists) throw new HttpsError('not-found', 'User not found.');
    const user = snap.data()!;

    tx.update(userRef, {
      status: 'Active',
      ban: { banned: false, reason: '', instructions: '' },
      updatedAt: FieldValue.serverTimestamp(),
    });

    writeAudit(tx, {
      actorUid: actor.uid,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'USER_UNBAN',
      target: user.username ?? targetUid,
      oldValue: 'Banned',
      newValue: 'Active',
      reason: reason.trim(),
    });

    return { ok: true };
  });
});

// -----------------------------------------------------------------------------
// 6. Referral Claim (Blocks self-referral & duplicate claims)
// -----------------------------------------------------------------------------
export const claimReferralReward = onCall(async (req) => {
  const auth = requireAuth(req);
  const { level } = req.data as { level: number };
  if (!Number.isInteger(level) || level < 1 || level > 5) {
    throw new HttpsError('invalid-argument', 'Invalid referral level.');
  }

  const { userRef } = await assertNotMaintenanceAndNotBanned(auth.uid);
  const claimId = `L${level}`;
  const claimRef = userRef.collection('referralClaims').doc(claimId);
  const levelRef = db.doc(`referralLevels/${claimId}`);

  return db.runTransaction(async (tx) => {
    const [uSnap, lSnap, cSnap] = await Promise.all([
      tx.get(userRef),
      tx.get(levelRef),
      tx.get(claimRef),
    ]);
    if (cSnap.exists) {
      throw new HttpsError('already-exists', `Level ${level} reward already claimed.`);
    }
    if (!lSnap.exists) throw new HttpsError('not-found', 'Referral level not configured.');

    const lvl = lSnap.data()!;
    const user = uSnap.data()!;
    const joined = Number(user.referrals?.[`l${level}`] ?? 0);
    if (joined < Number(lvl.requiredJoins ?? 0)) {
      throw new HttpsError('failed-precondition', `Need ${lvl.requiredJoins} joins for Level ${level}.`);
    }

    const freeEggs = Number(lvl.freeEggs ?? 0);
    tx.set(claimRef, {
      level,
      freeEggs,
      claimedAt: Timestamp.now(),
    });
    tx.update(userRef, {
      farmiEggs: Number(user.farmiEggs ?? 0) + freeEggs,
      freeEggsClaimed: Number(user.freeEggsClaimed ?? 0) + freeEggs,
      updatedAt: FieldValue.serverTimestamp(),
    });

    return { ok: true, freeEggs };
  });
});

// -----------------------------------------------------------------------------
// 7. Maintenance Mode, RBAC Claims & Password Reset
// -----------------------------------------------------------------------------
export const toggleMaintenance = onCall(async (req) => {
  const actor = assertRole(req, ['super_admin']);
  const { enabled, message, endTime = '' } = req.data as {
    enabled: boolean;
    message: string;
    endTime?: string;
  };

  const settingsRef = db.doc('settings/public');
  return db.runTransaction(async (tx) => {
    const snap = await tx.get(settingsRef);
    const oldEnabled = Boolean(snap.data()?.maintenance?.enabled);

    tx.set(
      settingsRef,
      {
        maintenance: {
          enabled: Boolean(enabled),
          message: String(message || 'Scheduled maintenance in progress.'),
          endTime: String(endTime || ''),
          updatedAt: FieldValue.serverTimestamp(),
          updatedBy: actor.email,
        },
      },
      { merge: true }
    );

    writeAudit(tx, {
      actorUid: actor.uid,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: enabled ? 'MAINTENANCE_ON' : 'MAINTENANCE_OFF',
      target: 'Platform',
      oldValue: oldEnabled ? 'ON' : 'OFF',
      newValue: enabled ? 'ON' : 'OFF',
      reason: String(message || 'Admin toggle'),
    });

    return { ok: true };
  });
});

export const setAdminRole = onCall(async (req) => {
  const actor = assertRole(req, ['super_admin']);
  const { targetUid, role } = req.data as { targetUid: string; role: AdminRole | null };
  if (!targetUid) throw new HttpsError('invalid-argument', 'targetUid required.');

  await admin.auth().setCustomUserClaims(targetUid, role ? { role } : {});
  await db.collection('auditLogs').add({
    actorUid: actor.uid,
    actorEmail: actor.email,
    actorRole: actor.role,
    action: 'ADMIN_ROLE_CHANGE',
    target: targetUid,
    oldValue: 'previous',
    newValue: role ?? 'revoked',
    reason: 'Updated via Admin Panel Settings',
    createdAt: FieldValue.serverTimestamp(),
  });

  return { ok: true };
});

export const generatePasswordReset = onCall(async (req) => {
  const actor = assertRole(req, ['super_admin', 'support']);
  const { email } = req.data as { email: string };
  if (!email) throw new HttpsError('invalid-argument', 'User email required.');

  const resetLink = await admin.auth().generatePasswordResetLink(email);
  await db.collection('auditLogs').add({
    actorUid: actor.uid,
    actorEmail: actor.email,
    actorRole: actor.role,
    action: 'PASSWORD_RESET_LINK',
    target: email,
    oldValue: '-',
    newValue: 'Link generated (never exposes password)',
    reason: 'Sent password reset link',
    createdAt: FieldValue.serverTimestamp(),
  });

  // In production, deliver `resetLink` through your SMTP/SendGrid mailer instead of returning it.
  return { ok: true, linkCreated: true, previewOnlyLength: resetLink.length };
});
