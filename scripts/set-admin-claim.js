/**
 * scripts/set-admin-claim.js
 * Utility CLI (Server-Side Only) untuk menetapkan Firebase Custom Claims `{ admin: true }`
 * pada akun resmi pengurus ITC SMAN 1 Rengasdengklok.
 *
 * CATATAN KEAMANAN:
 * - Script ini HANYA dijalankan secara lokal oleh Pemilik Proyek dengan Service Account JSON.
 * - JANGAN PERNAH mengunggah file Service Account JSON ke repository publik atau folder `dist/`.
 *
 * CARA PAKAI:
 * 1. Pasang firebase-admin sementara (di luar repo atau npx): npm install --no-save firebase-admin
 * 2. Unduh Service Account JSON dari Firebase Console -> Project Settings -> Service accounts.
 * 3. Simpan sebagai `serviceAccountKey.json` (sudah masuk .gitignore).
 * 4. Jalankan:
 *    node scripts/set-admin-claim.js --email itclub.smansar@gmail.com --key ./serviceAccountKey.json
 *    (Tambahkan `--revoke` jika ingin mencabut hak admin akun tertentu).
 */

const fs = require('fs');
const path = require('path');

function parseArgs(argv) {
  const args = {};
  for (let i = 2; i < argv.length; i++) {
    const token = argv[i];
    if (token === '--revoke') {
      args.revoke = true;
    } else if (token.startsWith('--') && i + 1 < argv.length) {
      args[token.slice(2)] = argv[++i];
    }
  }
  return args;
}

async function main() {
  const args = parseArgs(process.argv);
  const email = (args.email || 'itclub.smansar@gmail.com').trim();
  const keyPath = path.resolve(args.key || './serviceAccountKey.json');

  if (!fs.existsSync(keyPath)) {
    console.error(`[Error] File Service Account tidak ditemukan di: ${keyPath}`);
    console.error('Unduh dari Firebase Console > Project Settings > Service Accounts > Generate new private key.');
    process.exit(1);
  }

  let admin;
  try {
    admin = require('firebase-admin');
  } catch (err) {
    console.error('[Error] Paket "firebase-admin" belum terpasang.');
    console.error('Jalankan terlebih dahulu: npm install --no-save firebase-admin');
    process.exit(1);
  }

  const serviceAccount = JSON.parse(fs.readFileSync(keyPath, 'utf8'));
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
  });

  try {
    const user = await admin.auth().getUserByEmail(email);
    const claims = args.revoke ? { admin: false } : { admin: true };

    await admin.auth().setCustomUserClaims(user.uid, claims);

    // Pastikan emailVerification diperhatikan oleh Rules (`request.auth.token.email_verified == true`)
    if (!user.emailVerified && !args.revoke) {
      await admin.auth().updateUser(user.uid, { emailVerified: true });
      console.log(`[Info] Status emailVerified untuk ${email} ditandai true.`);
    }

    const updatedUser = await admin.auth().getUser(user.uid);
    console.log('======================================================');
    console.log(`[Sukses] Custom Claims diperbarui untuk: ${email}`);
    console.log(`UID    : ${updatedUser.uid}`);
    console.log(`Claims : ${JSON.stringify(updatedUser.customClaims)}`);
    console.log('Catatan: Pengguna harus logout & login ulang agar token ID ter-refresh.');
    console.log('======================================================');
  } catch (err) {
    console.error('[Error] Gagal menetapkan Custom Claims:', err.message);
    process.exit(1);
  }
}

main();
