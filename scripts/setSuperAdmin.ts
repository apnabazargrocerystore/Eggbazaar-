/**
 * One-time bootstrap script to assign the FIRST Super Admin custom claim.
 *
 * Usage:
 *   export GOOGLE_APPLICATION_CREDENTIALS="/path/to/serviceAccountKey.json"
 *   npx tsx scripts/setSuperAdmin.ts admin@eggbazaar.online
 */
import * as admin from 'firebase-admin';

const email = process.argv[2];
if (!email) {
  console.error('Usage: npx tsx scripts/setSuperAdmin.ts <admin-email>');
  process.exit(1);
}

admin.initializeApp();

async function run() {
  const user = await admin.auth().getUserByEmail(email);
  await admin.auth().setCustomUserClaims(user.uid, { role: 'super_admin' });

  await admin.firestore().collection('auditLogs').add({
    actorUid: 'bootstrap-cli',
    actorEmail: 'cli',
    actorRole: 'system',
    action: 'BOOTSTRAP_SUPER_ADMIN',
    target: email,
    oldValue: 'user',
    newValue: 'super_admin',
    reason: 'Initial Super Admin bootstrap',
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
  });

  console.log(`✅ Granted super_admin custom claim to ${email} (uid: ${user.uid})`);
  console.log('ℹ️  Ask the admin to sign out and sign back in to refresh their ID token.');
}

run().catch((err) => {
  console.error('Failed to assign super_admin:', err);
  process.exit(1);
});
