/**
 * js/firebase-service.js
 * Modul inisialisasi Firebase Modular SDK (v10.14.1), sanitasi URL aman,
 * serta sinkronisasi real-time (onSnapshot) untuk halaman publik.
 */

import { APP_CONFIG, DEFAULT_CMS_DATA, isFirebaseConfigured } from './app-config.js';

const FIREBASE_CDN_BASE = 'https://www.gstatic.com/firebasejs/10.14.1';

let cachedModules = null;
let cachedInstances = null;

/**
 * Validasi URL agar hanya mengizinkan protokol https://, http:// (khusus domain sekolah resmi),
 * atau path aset lokal relatif (assets/..., favicon...). Mencegah injeksi `javascript:` atau `data:text/html`.
 */
export function sanitizeSafeUrl(rawUrl, fallback = '') {
  if (!rawUrl || typeof rawUrl !== 'string') return fallback;
  const trimmed = rawUrl.trim();
  if (!trimmed) return fallback;

  if (/^(https:\/\/|http:\/\/sman1rengasdengklok\.sch\.id)/i.test(trimmed)) {
    return trimmed;
  }
  if (/^(assets\/|\/assets\/|favicon\.|LOGO%20ITC\.jpeg|#)/.test(trimmed)) {
    return trimmed;
  }
  return fallback;
}

/**
 * Clone aman untuk struktur data bawaan.
 */
export function buildDefaultState() {
  return JSON.parse(JSON.stringify(DEFAULT_CMS_DATA));
}

/**
 * Memuat modul Firebase CDN hanya saat konfigurasi Firebase telah diisi.
 */
export async function getFirebaseInstances() {
  if (!isFirebaseConfigured()) {
    return null;
  }
  if (cachedInstances) {
    return cachedInstances;
  }

  const [appMod, authMod, fsMod, storageMod] = await Promise.all([
    import(`${FIREBASE_CDN_BASE}/firebase-app.js`),
    import(`${FIREBASE_CDN_BASE}/firebase-auth.js`),
    import(`${FIREBASE_CDN_BASE}/firebase-firestore.js`),
    import(`${FIREBASE_CDN_BASE}/firebase-storage.js`)
  ]);

  const existingApps = appMod.getApps();
  const app = existingApps.length > 0
    ? existingApps[0]
    : appMod.initializeApp(APP_CONFIG.firebase);

  const auth = authMod.getAuth(app);
  const db = fsMod.getFirestore(app);
  const storage = storageMod.getStorage(app);

  cachedModules = { appMod, authMod, fsMod, storageMod };
  cachedInstances = { app, auth, db, storage, sdk: cachedModules };
  return cachedInstances;
}

/**
 * Mendengarkan perubahan real-time koleksi CMS publik melalui Firestore `onSnapshot`.
 * Mengembalikan fungsi unsubscribe. Jika Firebase belum dikonfigurasi, memanggil callback
 * sekali dengan DEFAULT_CMS_DATA.
 */
export async function subscribePublicCMS(onUpdate) {
  const state = buildDefaultState();
  state.periods = [];
  onUpdate(state, { source: 'default', connected: false });

  const fb = await getFirebaseInstances();
  if (!fb) {
    return () => {};
  }

  const { db, sdk } = fb;
  const { doc, collection, onSnapshot } = sdk.fsMod;
  const unsubscribers = [];

  const emit = (source) => {
    onUpdate(JSON.parse(JSON.stringify(state)), { source, connected: true });
  };

  try {
    // 1. Identitas & Pengaturan Situs (`website_settings/identity`)
    unsubscribers.push(
      onSnapshot(doc(db, 'website_settings', 'identity'), (snap) => {
        if (snap.exists()) {
          state.identity = { ...state.identity, ...snap.data() };
          emit('firestore:identity');
        }
      }, (err) => console.warn('[CMS] Gagal membaca website_settings/identity:', err.message))
    );

    // 2. Profil Pembina (`school_profile/advisor`)
    unsubscribers.push(
      onSnapshot(doc(db, 'school_profile', 'advisor'), (snap) => {
        if (snap.exists()) {
          state.schoolProfile.advisor = { ...state.schoolProfile.advisor, ...snap.data() };
          emit('firestore:advisor');
        }
      }, (err) => console.warn('[CMS] Gagal membaca school_profile/advisor:', err.message))
    );

    // 3. Profil Kepala Sekolah (`school_profile/principal`)
    unsubscribers.push(
      onSnapshot(doc(db, 'school_profile', 'principal'), (snap) => {
        if (snap.exists()) {
          state.schoolProfile.principal = { ...state.schoolProfile.principal, ...snap.data() };
          emit('firestore:principal');
        }
      }, (err) => console.warn('[CMS] Gagal membaca school_profile/principal:', err.message))
    );

    // 4. Struktur Kepengurusan Aktif (`organization_structure/current`)
    unsubscribers.push(
      onSnapshot(doc(db, 'organization_structure', 'current'), (snap) => {
        if (snap.exists() && Array.isArray(snap.data().members)) {
          state.structure = snap.data().members;
          if (snap.data().period) {
            state.identity.activePeriod = snap.data().period;
          }
          emit('firestore:structure');
        }
      }, (err) => console.warn('[CMS] Gagal membaca organization_structure/current:', err.message))
    );

    // 5. Konten Web Dinamis (`web_content/live`)
    unsubscribers.push(
      onSnapshot(doc(db, 'web_content', 'live'), (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          state.webContent = { ...state.webContent, ...data };
          emit('firestore:content');
        }
      }, (err) => console.warn('[CMS] Gagal membaca web_content/live:', err.message))
    );

    // 6. Daftar Arsip Periode Publik (`organization_periods`) agar pengunjung bisa melihat arsip periode
    unsubscribers.push(
      onSnapshot(collection(db, 'organization_periods'), (snap) => {
        state.periods = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort((a, b) => String(b.periodName || b.id).localeCompare(String(a.periodName || a.id)));
        emit('firestore:periods');
      }, (err) => console.warn('[CMS] Gagal membaca organization_periods:', err.message))
    );
  } catch (err) {
    console.warn('[CMS] Listener real-time tidak aktif:', err.message);
  }

  return () => {
    unsubscribers.forEach((unsub) => {
      try { unsub(); } catch (_) {}
    });
  };
}
