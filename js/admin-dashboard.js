/**
 * js/admin-dashboard.js
 * Controller lengkap Dashboard Admin ITC SMAN 1 Rengasdengklok:
 * - Autentikasi Firebase Auth + Verifikasi Custom Claims (`admin: true`)
 * - CRUD Kepengurusan Dinamis + Pihak Sekolah (Kepala Sekolah & Pembina)
 * - Arsip Periode Kepengurusan (`organization_periods/{periodId}`)
 * - Upload & Manajemen Foto Firebase Storage (dengan penghapusan file lama yang aman)
 * - Pengaturan Identitas Web, Galeri, FAQ Dinamis, Otomasi Email, & Audit Log
 */

import { APP_CONFIG, isAppsScriptConfigured, isFirebaseConfigured } from './app-config.js';
import { buildDefaultState, getFirebaseInstances, sanitizeSafeUrl } from './firebase-service.js';

const MAX_LOGO_BYTES = 2 * 1024 * 1024;
const MAX_PHOTO_BYTES = 3 * 1024 * 1024;
const ALLOWED_MIME_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'];

const adminState = {
  fb: null,
  user: null,
  claims: {},
  cms: buildDefaultState(),
  periods: [],
  auditLogs: [],
  storageFiles: [],
  activeTab: 'dashboard',
  unsubscribers: []
};

// ==============================================================
// UTILITAS UI, TOAST, LOADING, & KONFIRMASI
// ==============================================================
function showToast(message, type = 'info') {
  const container = document.getElementById('toastContainer');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `admin-toast admin-toast-${type}`;
  toast.textContent = message;
  container.appendChild(toast);

  setTimeout(() => {
    toast.classList.add('fade-out');
    setTimeout(() => toast.remove(), 300);
  }, 4200);
}

function setBtnLoading(btn, loading, loadingLabel = 'Memproses...') {
  if (!btn) return;
  if (loading) {
    btn.dataset.originalText = btn.textContent;
    btn.textContent = loadingLabel;
    btn.disabled = true;
  } else {
    btn.textContent = btn.dataset.originalText || btn.textContent;
    btn.disabled = false;
  }
}

function getSafeStorageFolder(category) {
  const map = {
    'itc-logo': 'identity/itc-logo',
    'school-logo': 'identity/school-logo',
    'principal': 'profiles/principal',
    'advisor': 'profiles/advisor',
    'member': 'profiles/members',
    'gallery': 'gallery'
  };
  return map[category] || 'profiles/members';
}

function sanitizeFileName(name) {
  return String(name || 'image.png')
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, '-')
    .replace(/-+/g, '-');
}

function validateImageFile(file, maxBytes) {
  if (!file) return 'Pilih file gambar terlebih dahulu.';
  if (!ALLOWED_MIME_TYPES.includes(file.type)) {
    return 'Format file tidak didukung. Gunakan PNG, JPG, WebP, atau SVG.';
  }
  if (file.size > maxBytes) {
    const mb = (maxBytes / (1024 * 1024)).toFixed(0);
    return `Ukuran file terlalu besar (${(file.size / 1024 / 1024).toFixed(2)} MB). Maksimal ${mb} MB.`;
  }
  return null;
}

function mapFirebaseAuthError(code) {
  const map = {
    'auth/invalid-email': 'Format alamat email tidak valid.',
    'auth/user-disabled': 'Akun ini telah dinonaktifkan oleh administrator Firebase.',
    'auth/user-not-found': 'Akun admin tidak ditemukan di Firebase Authentication.',
    'auth/wrong-password': 'Password yang Anda masukkan salah.',
    'auth/invalid-credential': 'Email atau password tidak sesuai.',
    'auth/too-many-requests': 'Terlalu banyak percobaan login gagal. Coba beberapa menit lagi.',
    'auth/network-request-failed': 'Koneksi jaringan bermasalah. Periksa internet Anda.'
  };
  return map[code] || `Autentikasi gagal (${code || 'unknown'}).`;
}

// ==============================================================
// AUTHENTICATION GUARD & CUSTOM CLAIMS
// ==============================================================
function showView(viewId) {
  ['authCheckingView', 'loginView', 'configMissingView', 'dashboardView'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.hidden = (id !== viewId);
  });
}

async function initAuthFlow() {
  const themeToggle = document.getElementById('adminThemeToggle');
  if (themeToggle) {
    const saved = localStorage.getItem('theme') || 'light';
    document.documentElement.setAttribute('data-theme', saved);
    themeToggle.textContent = saved === 'dark' ? '☀️ Mode Terang' : '🌙 Mode Gelap';
    themeToggle.addEventListener('click', () => {
      const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      localStorage.setItem('theme', next);
      themeToggle.textContent = next === 'dark' ? '☀️ Mode Terang' : '🌙 Mode Gelap';
    });
  }

  if (!isFirebaseConfigured()) {
    showView('configMissingView');
    return;
  }

  showView('authCheckingView');

  try {
    adminState.fb = await getFirebaseInstances();
    const { auth, sdk } = adminState.fb;
    const { onAuthStateChanged, signOut } = sdk.authMod;

    onAuthStateChanged(auth, async (user) => {
      cleanupFirestoreListeners();

      if (!user) {
        adminState.user = null;
        adminState.claims = {};
        showView('loginView');
        return;
      }

      try {
        const tokenResult = await user.getIdTokenResult(true);
        const hasAdminClaim = tokenResult.claims?.admin === true;
        const isVerified = user.emailVerified === true;

        if (!hasAdminClaim || !isVerified) {
          const reason = !hasAdminClaim
            ? `Akun ${user.email} terautentikasi, tetapi belum memiliki Custom Claim { "admin": true }. Jalankan script scripts/set-admin-claim.js terlebih dahulu.`
            : `Email ${user.email} belum terverifikasi (emailVerified: false).`;

          await signOut(auth);
          showView('loginView');
          const errBox = document.getElementById('loginErrorBox');
          if (errBox) {
            errBox.textContent = reason;
            errBox.hidden = false;
          }
          return;
        }

        adminState.user = user;
        adminState.claims = tokenResult.claims;
        showView('dashboardView');
        populateAccountInfo();
        startAdminFirestoreSync();
        loadStorageInventory();
        checkAppsScriptQuota();
      } catch (err) {
        showView('loginView');
        showToast(`Gagal memverifikasi token admin: ${err.message}`, 'error');
      }
    });
  } catch (err) {
    showView('loginView');
    showToast(`Gagal memuat Firebase SDK: ${err.message}`, 'error');
  }
}

function cleanupFirestoreListeners() {
  adminState.unsubscribers.forEach((fn) => {
    try { fn(); } catch (_) {}
  });
  adminState.unsubscribers = [];
}

function bindLoginForm() {
  const form = document.getElementById('adminLoginForm');
  const errBox = document.getElementById('loginErrorBox');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!adminState.fb) return;

    const email = (document.getElementById('loginEmail')?.value || '').trim();
    const password = document.getElementById('loginPassword')?.value || '';
    const submitBtn = document.getElementById('loginSubmitBtn');

    if (errBox) errBox.hidden = true;
    setBtnLoading(submitBtn, true, 'Memverifikasi...');

    try {
      const { auth, sdk } = adminState.fb;
      await sdk.authMod.signInWithEmailAndPassword(auth, email, password);
    } catch (err) {
      if (errBox) {
        errBox.textContent = mapFirebaseAuthError(err.code);
        errBox.hidden = false;
      }
    } finally {
      setBtnLoading(submitBtn, false);
    }
  });
}

async function handleLogout() {
  if (!adminState.fb) return;
  if (!confirm('Apakah Anda yakin ingin keluar dari Dashboard Admin?')) return;
  try {
    await adminState.fb.sdk.authMod.signOut(adminState.fb.auth);
    showToast('Anda telah keluar dari Dashboard Admin.', 'info');
  } catch (err) {
    showToast(`Gagal logout: ${err.message}`, 'error');
  }
}

async function handleSendResetPassword() {
  if (!adminState.fb || !adminState.user?.email) return;
  if (!confirm(`Kirim email reset password ke ${adminState.user.email}?`)) return;
  try {
    await adminState.fb.sdk.authMod.sendPasswordResetEmail(adminState.fb.auth, adminState.user.email);
    showToast(`Tautan reset password telah dikirim ke ${adminState.user.email}.`, 'success');
  } catch (err) {
    showToast(`Gagal mengirim reset password: ${err.message}`, 'error');
  }
}

// ==============================================================
// FIRESTORE REAL-TIME SYNC & AUDIT LOGGER
// ==============================================================
async function writeAuditLog(actionName, detailText) {
  if (!adminState.fb || !adminState.user) return;
  try {
    const { db, sdk } = adminState.fb;
    const { collection, addDoc, serverTimestamp } = sdk.fsMod;
    await addDoc(collection(db, 'audit_logs'), {
      action: actionName,
      detail: detailText,
      actorEmail: adminState.user.email,
      actorUid: adminState.user.uid,
      createdAt: serverTimestamp(),
      timestampIso: new Date().toISOString()
    });
  } catch (err) {
    console.warn('[AuditLog] Gagal menulis log:', err.message);
  }
}

function startAdminFirestoreSync() {
  const { db, sdk } = adminState.fb;
  const { doc, collection, onSnapshot, query, orderBy, limit } = sdk.fsMod;

  adminState.unsubscribers.push(
    onSnapshot(doc(db, 'website_settings', 'identity'), (snap) => {
      if (snap.exists()) {
        adminState.cms.identity = { ...adminState.cms.identity, ...snap.data() };
      }
      renderIdentityForm();
      renderDashboardSummary();
      renderContentAutomationForms();
    })
  );

  adminState.unsubscribers.push(
    onSnapshot(doc(db, 'school_profile', 'advisor'), (snap) => {
      if (snap.exists()) {
        adminState.cms.schoolProfile.advisor = { ...adminState.cms.schoolProfile.advisor, ...snap.data() };
      }
      renderSchoolProfileForms();
    })
  );

  adminState.unsubscribers.push(
    onSnapshot(doc(db, 'school_profile', 'principal'), (snap) => {
      if (snap.exists()) {
        adminState.cms.schoolProfile.principal = { ...adminState.cms.schoolProfile.principal, ...snap.data() };
      }
      renderSchoolProfileForms();
    })
  );

  adminState.unsubscribers.push(
    onSnapshot(doc(db, 'organization_structure', 'current'), (snap) => {
      if (snap.exists() && Array.isArray(snap.data().members)) {
        adminState.cms.structure = snap.data().members;
      }
      renderStructureTable();
      renderDashboardSummary();
    })
  );

  adminState.unsubscribers.push(
    onSnapshot(doc(db, 'web_content', 'live'), (snap) => {
      if (snap.exists()) {
        adminState.cms.webContent = { ...adminState.cms.webContent, ...snap.data() };
      }
      renderGalleryManager();
      renderFaqManager();
      renderAboutContentForm();
    })
  );

  adminState.unsubscribers.push(
    onSnapshot(query(collection(db, 'organization_periods'), orderBy('createdAt', 'desc')), (snap) => {
      adminState.periods = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      renderPeriodsTable();
      renderDashboardSummary();
    }, () => {
      // Fallback jika index atau field createdAt belum ada
      onSnapshot(collection(db, 'organization_periods'), (snap) => {
        adminState.periods = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        renderPeriodsTable();
        renderDashboardSummary();
      });
    })
  );

  adminState.unsubscribers.push(
    onSnapshot(query(collection(db, 'audit_logs'), orderBy('timestampIso', 'desc'), limit(15)), (snap) => {
      adminState.auditLogs = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      renderDashboardSummary();
    }, () => {})
  );
}

// ==============================================================
// FIREBASE STORAGE UPLOAD & SAFE DELETE OLD ASSET
// ==============================================================
async function uploadFileToStorage(file, folderCategory, customMaxBytes = MAX_PHOTO_BYTES) {
  const err = validateImageFile(file, customMaxBytes);
  if (err) throw new Error(err);

  const { storage, sdk } = adminState.fb;
  const { ref, uploadBytes, getDownloadURL } = sdk.storageMod;

  const folder = getSafeStorageFolder(folderCategory);
  const safeName = `${Date.now()}-${sanitizeFileName(file.name)}`;
  const fullPath = `${folder}/${safeName}`;
  const storageRef = ref(storage, fullPath);

  await uploadBytes(storageRef, file, {
    contentType: file.type,
    cacheControl: 'public, max-age=604800'
  });

  const downloadUrl = await getDownloadURL(storageRef);
  return { downloadUrl, fullPath };
}

/**
 * Menghapus file lama di Firebase Storage HANYA setelah URL pengganti berhasil
 * disimpan ke Firestore. Mengabaikan aset statis lokal atau URL eksternal lain.
 */
async function safeDeleteReplacedStorageUrl(oldUrl) {
  if (!oldUrl || !adminState.fb) return;
  if (!oldUrl.includes('firebasestorage.googleapis.com')) return;

  try {
    const { storage, sdk } = adminState.fb;
    const { ref, deleteObject } = sdk.storageMod;
    const oldRef = ref(storage, oldUrl);
    await deleteObject(oldRef);
  } catch (err) {
    console.warn('[Storage] File lama dilewati saat hapus:', err.message);
  }
}

async function loadStorageInventory() {
  const container = document.getElementById('storageGalleryList');
  if (!container || !adminState.fb) return;

  const folders = [
    'identity/itc-logo',
    'identity/school-logo',
    'profiles/principal',
    'profiles/advisor',
    'profiles/members',
    'gallery'
  ];

  const { storage, sdk } = adminState.fb;
  const { ref, listAll, getDownloadURL } = sdk.storageMod;
  const items = [];

  for (const folder of folders) {
    try {
      const res = await listAll(ref(storage, folder));
      for (const itemRef of res.items) {
        const url = await getDownloadURL(itemRef);
        items.push({ name: itemRef.name, fullPath: itemRef.fullPath, folder, url });
      }
    } catch (_) {
      // Folder kosong atau belum ada file
    }
  }

  adminState.storageFiles = items;
  renderStorageInventory();
}

function renderStorageInventory() {
  const container = document.getElementById('storageGalleryList');
  if (!container) return;

  if (adminState.storageFiles.length === 0) {
    const p = document.createElement('p');
    p.className = 'muted-text';
    p.textContent = 'Belum ada file gambar tersimpan di Firebase Storage.';
    container.replaceChildren(p);
    return;
  }

  const frag = document.createDocumentFragment();
  adminState.storageFiles.forEach((file) => {
    const card = document.createElement('div');
    card.className = 'storage-asset-card';

    const img = document.createElement('img');
    img.src = file.url;
    img.alt = file.name;
    img.loading = 'lazy';

    const meta = document.createElement('div');
    meta.className = 'storage-asset-meta';

    const folderTag = document.createElement('span');
    folderTag.className = 'badge-pill';
    folderTag.textContent = file.folder;

    const nameEl = document.createElement('p');
    nameEl.className = 'storage-file-name';
    nameEl.textContent = file.name;

    const actions = document.createElement('div');
    actions.className = 'storage-asset-actions';

    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'btn-sm btn-secondary';
    copyBtn.textContent = 'Salin URL';
    copyBtn.addEventListener('click', async () => {
      await navigator.clipboard.writeText(file.url);
      showToast('URL gambar disalin ke clipboard.', 'success');
    });

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'btn-sm btn-danger';
    delBtn.textContent = 'Hapus';
    delBtn.addEventListener('click', async () => {
      if (!confirm(`Hapus file "${file.name}" secara permanen dari Firebase Storage? Pastikan tidak sedang dipakai di website.`)) return;
      try {
        const { storage, sdk } = adminState.fb;
        await sdk.storageMod.deleteObject(sdk.storageMod.ref(storage, file.fullPath));
        showToast('File berhasil dihapus dari Storage.', 'success');
        await writeAuditLog('DELETE_STORAGE_FILE', `Hapus file ${file.fullPath}`);
        loadStorageInventory();
      } catch (err) {
        showToast(`Gagal menghapus file: ${err.message}`, 'error');
      }
    });

    actions.append(copyBtn, delBtn);
    meta.append(folderTag, nameEl, actions);
    card.append(img, meta);
    frag.appendChild(card);
  });

  container.replaceChildren(frag);
}

// ==============================================================
// RENDER MENU 1: DASHBOARD RINGKASAN
// ==============================================================
function renderDashboardSummary() {
  const members = adminState.cms.structure || [];
  const activeCount = members.filter((m) => m.active !== false && m.name && m.name !== '-').length;

  const setText = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  };

  setText('statActiveMembers', String(activeCount));
  setText('statActivePeriod', adminState.cms.identity.activePeriod || '2026/2027');
  setText('statPeriodArchiveCount', String(adminState.periods.length));
  setText('statRecruitmentStatus', adminState.cms.identity.recruitmentOpen !== false ? 'Dibuka' : 'Ditutup');

  const logList = document.getElementById('recentAuditList');
  if (logList) {
    if (adminState.auditLogs.length === 0) {
      const p = document.createElement('p');
      p.className = 'muted-text';
      p.textContent = 'Belum ada riwayat perubahan yang tercatat di Firestore.';
      logList.replaceChildren(p);
    } else {
      const frag = document.createDocumentFragment();
      adminState.auditLogs.slice(0, 8).forEach((log) => {
        const item = document.createElement('div');
        item.className = 'audit-log-row';

        const top = document.createElement('div');
        top.className = 'audit-log-head';
        const act = document.createElement('strong');
        act.textContent = log.action || 'UPDATE';
        const time = document.createElement('span');
        time.textContent = log.timestampIso ? new Date(log.timestampIso).toLocaleString('id-ID') : '-';
        top.append(act, time);

        const desc = document.createElement('p');
        desc.textContent = `${log.detail || ''} (${log.actorEmail || '-'})`;

        item.append(top, desc);
        frag.appendChild(item);
      });
      logList.replaceChildren(frag);
    }
  }
}

// ==============================================================
// RENDER MENU 2: KEPENGURUSAN DINAMIS & PIHAK SEKOLAH
// ==============================================================
function renderStructureTable() {
  const tbody = document.getElementById('structureTableBody');
  if (!tbody) return;

  const filterDiv = document.getElementById('filterStructureGroup')?.value || 'all';
  const sorted = [...(adminState.cms.structure || [])]
    .sort((a, b) => (Number(a.order) || 999) - (Number(b.order) || 999))
    .filter((m) => filterDiv === 'all' || m.group === filterDiv);

  if (sorted.length === 0) {
    const tr = document.createElement('tr');
    const td = document.createElement('td');
    td.colSpan = 6;
    td.className = 'muted-text';
    td.textContent = 'Belum ada anggota pada kategori ini.';
    tr.appendChild(td);
    tbody.replaceChildren(tr);
    return;
  }

  const groupLabels = {
    bph: 'Pengurus Inti (BPH)',
    programming: 'Divisi Programming',
    office: 'Divisi Office',
    desain: 'Divisi Graphic Design'
  };

  const frag = document.createDocumentFragment();
  sorted.forEach((member) => {
    const tr = document.createElement('tr');

    // Urutan
    const tdOrder = document.createElement('td');
    tdOrder.textContent = String(member.order || '-');

    // Foto + Nama
    const tdName = document.createElement('td');
    const nameWrap = document.createElement('div');
    nameWrap.className = 'table-person-cell';
    const thumb = document.createElement('img');
    thumb.className = 'table-avatar';
    thumb.src = sanitizeSafeUrl(member.photoUrl, 'assets/itc_official_logo.svg');
    thumb.alt = member.name || 'Pengurus';
    const spanName = document.createElement('strong');
    spanName.textContent = member.name || '-';
    nameWrap.append(thumb, spanName);
    tdName.appendChild(nameWrap);

    // Jabatan
    const tdRole = document.createElement('td');
    tdRole.textContent = member.role || '-';

    // Divisi
    const tdGroup = document.createElement('td');
    const badge = document.createElement('span');
    badge.className = 'badge-pill';
    badge.textContent = groupLabels[member.group] || member.group;
    tdGroup.appendChild(badge);

    // Status Aktif
    const tdStatus = document.createElement('td');
    const toggleBtn = document.createElement('button');
    toggleBtn.type = 'button';
    toggleBtn.className = member.active !== false ? 'status-pill status-active' : 'status-pill status-inactive';
    toggleBtn.textContent = member.active !== false ? 'Aktif' : 'Nonaktif';
    toggleBtn.addEventListener('click', () => toggleMemberActive(member.id));
    tdStatus.appendChild(toggleBtn);

    // Aksi
    const tdActions = document.createElement('td');
    const actBox = document.createElement('div');
    actBox.className = 'table-actions';

    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'btn-sm btn-secondary';
    editBtn.textContent = 'Edit';
    editBtn.addEventListener('click', () => openMemberFormModal(member));

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'btn-sm btn-danger';
    delBtn.textContent = 'Hapus';
    delBtn.addEventListener('click', () => deleteMemberById(member.id, member.name));

    actBox.append(editBtn, delBtn);
    tdActions.appendChild(actBox);

    tr.append(tdOrder, tdName, tdRole, tdGroup, tdStatus, tdActions);
    frag.appendChild(tr);
  });

  tbody.replaceChildren(frag);
}

async function saveStructureToFirestore(updatedMembers, auditDetail) {
  const { db, sdk } = adminState.fb;
  const { doc, setDoc, serverTimestamp } = sdk.fsMod;

  await setDoc(doc(db, 'organization_structure', 'current'), {
    period: adminState.cms.identity.activePeriod || '2026/2027',
    members: updatedMembers,
    updatedAt: serverTimestamp(),
    updatedBy: adminState.user.email
  }, { merge: true });

  await writeAuditLog('UPDATE_STRUCTURE', auditDetail);
}

async function toggleMemberActive(memberId) {
  try {
    const updated = adminState.cms.structure.map((m) =>
      m.id === memberId ? { ...m, active: m.active === false } : m
    );
    await saveStructureToFirestore(updated, `Ubah status aktif anggota ID ${memberId}`);
    showToast('Status anggota diperbarui.', 'success');
  } catch (err) {
    showToast(`Gagal mengubah status: ${err.message}`, 'error');
  }
}

async function deleteMemberById(memberId, memberName) {
  if (!confirm(`Hapus pengurus "${memberName}" dari struktur aktif?`)) return;
  try {
    const target = adminState.cms.structure.find((m) => m.id === memberId);
    const updated = adminState.cms.structure.filter((m) => m.id !== memberId);
    await saveStructureToFirestore(updated, `Hapus anggota: ${memberName}`);
    if (target?.photoUrl) {
      await safeDeleteReplacedStorageUrl(target.photoUrl);
    }
    showToast(`Pengurus "${memberName}" dihapus.`, 'success');
  } catch (err) {
    showToast(`Gagal menghapus anggota: ${err.message}`, 'error');
  }
}

function openMemberFormModal(member = null) {
  const modal = document.getElementById('memberFormModal');
  if (!modal) return;

  document.getElementById('memberModalTitle').textContent = member ? 'Edit Pengurus' : 'Tambah Pengurus Baru';
  document.getElementById('memberIdField').value = member?.id || '';
  document.getElementById('memberNameField').value = member?.name || '';
  document.getElementById('memberRoleField').value = member?.role || '';
  document.getElementById('memberGroupField').value = member?.group || 'bph';
  document.getElementById('memberOrderField').value = member?.order || (adminState.cms.structure.length + 1);
  document.getElementById('memberPhotoUrlField').value = member?.photoUrl || '';
  document.getElementById('memberActiveField').checked = member ? (member.active !== false) : true;
  document.getElementById('memberPhotoFileField').value = '';

  const preview = document.getElementById('memberPhotoPreview');
  if (preview) {
    preview.src = sanitizeSafeUrl(member?.photoUrl, 'assets/itc_official_logo.svg');
  }

  modal.hidden = false;
}

function bindMemberForm() {
  const form = document.getElementById('memberCrudForm');
  const closeBtn = document.getElementById('closeMemberModalBtn');
  const cancelBtn = document.getElementById('cancelMemberModalBtn');
  const fileInput = document.getElementById('memberPhotoFileField');
  const preview = document.getElementById('memberPhotoPreview');
  const modal = document.getElementById('memberFormModal');

  const closeModal = () => { if (modal) modal.hidden = true; };
  if (closeBtn) closeBtn.addEventListener('click', closeModal);
  if (cancelBtn) cancelBtn.addEventListener('click', closeModal);

  if (fileInput && preview) {
    fileInput.addEventListener('change', () => {
      const file = fileInput.files?.[0];
      if (!file) return;
      const err = validateImageFile(file, MAX_PHOTO_BYTES);
      if (err) {
        showToast(err, 'error');
        fileInput.value = '';
        return;
      }
      preview.src = URL.createObjectURL(file);
    });
  }

  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const saveBtn = document.getElementById('saveMemberBtn');
      setBtnLoading(saveBtn, true, 'Menyimpan...');

      try {
        const existingId = document.getElementById('memberIdField').value.trim();
        const name = document.getElementById('memberNameField').value.trim();
        const role = document.getElementById('memberRoleField').value.trim();
        const group = document.getElementById('memberGroupField').value;
        const order = Number(document.getElementById('memberOrderField').value) || 99;
        const active = document.getElementById('memberActiveField').checked;
        let photoUrl = document.getElementById('memberPhotoUrlField').value.trim();
        const oldPhotoUrl = photoUrl;

        if (!name || !role) throw new Error('Nama dan jabatan wajib diisi.');

        const file = fileInput?.files?.[0];
        let uploadedNew = false;
        if (file) {
          const uploaded = await uploadFileToStorage(file, 'member', MAX_PHOTO_BYTES);
          photoUrl = uploaded.downloadUrl;
          uploadedNew = true;
        }

        const record = {
          id: existingId || `mem-${Date.now()}`,
          name,
          role,
          group,
          order,
          active,
          photoUrl
        };

        let nextMembers;
        if (existingId) {
          nextMembers = adminState.cms.structure.map((m) => (m.id === existingId ? record : m));
        } else {
          nextMembers = [...adminState.cms.structure, record];
        }

        await saveStructureToFirestore(nextMembers, `${existingId ? 'Edit' : 'Tambah'} pengurus: ${name} (${role})`);

        if (uploadedNew && oldPhotoUrl && oldPhotoUrl !== photoUrl) {
          await safeDeleteReplacedStorageUrl(oldPhotoUrl);
          loadStorageInventory();
        }

        closeModal();
        showToast('Data pengurus berhasil disimpan ke Firestore.', 'success');
      } catch (err) {
        showToast(`Gagal menyimpan pengurus: ${err.message}`, 'error');
      } finally {
        setBtnLoading(saveBtn, false);
      }
    });
  }
}

function renderSchoolProfileForms() {
  const adv = adminState.cms.schoolProfile?.advisor || {};
  const pri = adminState.cms.schoolProfile?.principal || {};

  const setVal = (id, val) => { const el = document.getElementById(id); if (el) el.value = val || ''; };
  setVal('advisorNameInput', adv.name);
  setVal('advisorRoleInput', adv.role);
  setVal('advisorPhotoUrlInput', adv.photoUrl);
  const advPreview = document.getElementById('advisorPhotoPreview');
  if (advPreview) advPreview.src = sanitizeSafeUrl(adv.photoUrl, 'assets/itc_official_logo.svg');

  setVal('principalNameInput', pri.name);
  setVal('principalRoleInput', pri.role);
  setVal('principalPhotoUrlInput', pri.photoUrl);
  const priPreview = document.getElementById('principalPhotoPreview');
  if (priPreview) priPreview.src = sanitizeSafeUrl(pri.photoUrl, 'assets/itc_official_logo.svg');
}

function bindSchoolProfileForms() {
  const bindSingle = (formId, docId, folderCat, inputPrefix, previewId, btnId) => {
    const form = document.getElementById(formId);
    const fileInput = document.getElementById(`${inputPrefix}PhotoFileInput`);
    const preview = document.getElementById(previewId);

    if (fileInput && preview) {
      fileInput.addEventListener('change', () => {
        const f = fileInput.files?.[0];
        if (!f) return;
        const err = validateImageFile(f, MAX_PHOTO_BYTES);
        if (err) { showToast(err, 'error'); fileInput.value = ''; return; }
        preview.src = URL.createObjectURL(f);
      });
    }

    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = document.getElementById(btnId);
        setBtnLoading(btn, true, 'Menyimpan...');
        try {
          const name = document.getElementById(`${inputPrefix}NameInput`).value.trim();
          const role = document.getElementById(`${inputPrefix}RoleInput`).value.trim();
          let photoUrl = document.getElementById(`${inputPrefix}PhotoUrlInput`).value.trim();
          const oldUrl = photoUrl;
          let uploadedNew = false;

          if (fileInput?.files?.[0]) {
            const up = await uploadFileToStorage(fileInput.files[0], folderCat, MAX_PHOTO_BYTES);
            photoUrl = up.downloadUrl;
            uploadedNew = true;
          }

          const { db, sdk } = adminState.fb;
          await sdk.fsMod.setDoc(sdk.fsMod.doc(db, 'school_profile', docId), {
            name,
            role,
            photoUrl,
            updatedAt: sdk.fsMod.serverTimestamp(),
            updatedBy: adminState.user.email
          }, { merge: true });

          if (uploadedNew && oldUrl && oldUrl !== photoUrl) {
            await safeDeleteReplacedStorageUrl(oldUrl);
            loadStorageInventory();
          }

          await writeAuditLog('UPDATE_SCHOOL_PROFILE', `Perbarui ${docId}: ${name}`);
          showToast(`Profil ${docId === 'advisor' ? 'Pembina' : 'Kepala Sekolah'} disimpan.`, 'success');
        } catch (err) {
          showToast(`Gagal menyimpan profil: ${err.message}`, 'error');
        } finally {
          setBtnLoading(btn, false);
        }
      });
    }
  };

  bindSingle('advisorProfileForm', 'advisor', 'advisor', 'advisor', 'advisorPhotoPreview', 'saveAdvisorBtn');
  bindSingle('principalProfileForm', 'principal', 'principal', 'principal', 'principalPhotoPreview', 'savePrincipalBtn');
}

// ==============================================================
// RENDER MENU 3: IDENTITAS WEBSITE
// ==============================================================
function renderIdentityForm() {
  const id = adminState.cms.identity || {};
  const setVal = (elId, v) => { const el = document.getElementById(elId); if (el) el.value = v || ''; };

  setVal('identOrgName', id.orgName);
  setVal('identActivePeriod', id.activePeriod);
  setVal('identHeroBadge', id.heroBadge);
  setVal('identHeroTitle1', id.heroTitleLine1);
  setVal('identHeroTitle2', id.heroTitleLine2);
  setVal('identOrgDesc', id.orgDescription);
  setVal('identItcLogoUrl', id.itcLogoUrl);
  setVal('identSchoolLogoUrl', id.schoolLogoUrl);
  setVal('identAnnText', id.announcementText);
  setVal('identAnnLink', id.announcementLink);

  const annCheck = document.getElementById('identAnnEnabled');
  if (annCheck) annCheck.checked = Boolean(id.announcementEnabled);

  const itcPrev = document.getElementById('itcLogoPreview');
  if (itcPrev) itcPrev.src = sanitizeSafeUrl(id.itcLogoUrl, 'assets/itc_official_logo.svg');

  const schPrev = document.getElementById('schoolLogoPreview');
  if (schPrev) schPrev.src = sanitizeSafeUrl(id.schoolLogoUrl, 'assets/sman1_rengasdengklok_logo.jpg');
}

function bindIdentityForm() {
  const form = document.getElementById('identityForm');
  const itcFile = document.getElementById('identItcLogoFile');
  const schFile = document.getElementById('identSchoolLogoFile');
  const itcPrev = document.getElementById('itcLogoPreview');
  const schPrev = document.getElementById('schoolLogoPreview');

  if (itcFile && itcPrev) {
    itcFile.addEventListener('change', () => {
      const f = itcFile.files?.[0];
      if (!f) return;
      const err = validateImageFile(f, MAX_LOGO_BYTES);
      if (err) { showToast(err, 'error'); itcFile.value = ''; return; }
      itcPrev.src = URL.createObjectURL(f);
    });
  }

  if (schFile && schPrev) {
    schFile.addEventListener('change', () => {
      const f = schFile.files?.[0];
      if (!f) return;
      const err = validateImageFile(f, MAX_LOGO_BYTES);
      if (err) { showToast(err, 'error'); schFile.value = ''; return; }
      schPrev.src = URL.createObjectURL(f);
    });
  }

  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const saveBtn = document.getElementById('saveIdentityBtn');
      setBtnLoading(saveBtn, true, 'Menyimpan...');

      try {
        let itcLogoUrl = document.getElementById('identItcLogoUrl').value.trim();
        let schoolLogoUrl = document.getElementById('identSchoolLogoUrl').value.trim();
        const oldItcUrl = itcLogoUrl;
        const oldSchUrl = schoolLogoUrl;
        let uploadedItc = false;
        let uploadedSch = false;

        if (itcFile?.files?.[0]) {
          const res = await uploadFileToStorage(itcFile.files[0], 'itc-logo', MAX_LOGO_BYTES);
          itcLogoUrl = res.downloadUrl;
          uploadedItc = true;
        }
        if (schFile?.files?.[0]) {
          const res = await uploadFileToStorage(schFile.files[0], 'school-logo', MAX_LOGO_BYTES);
          schoolLogoUrl = res.downloadUrl;
          uploadedSch = true;
        }

        const { db, sdk } = adminState.fb;
        const payload = {
          orgName: document.getElementById('identOrgName').value.trim(),
          activePeriod: document.getElementById('identActivePeriod').value.trim(),
          heroBadge: document.getElementById('identHeroBadge').value.trim(),
          heroTitleLine1: document.getElementById('identHeroTitle1').value.trim(),
          heroTitleLine2: document.getElementById('identHeroTitle2').value.trim(),
          orgDescription: document.getElementById('identOrgDesc').value.trim(),
          itcLogoUrl,
          schoolLogoUrl,
          announcementEnabled: document.getElementById('identAnnEnabled').checked,
          announcementText: document.getElementById('identAnnText').value.trim(),
          announcementLink: document.getElementById('identAnnLink').value.trim() || '#pendaftaran',
          updatedAt: sdk.fsMod.serverTimestamp(),
          updatedBy: adminState.user.email
        };

        await sdk.fsMod.setDoc(sdk.fsMod.doc(db, 'website_settings', 'identity'), payload, { merge: true });

        if (uploadedItc && oldItcUrl && oldItcUrl !== itcLogoUrl) {
          await safeDeleteReplacedStorageUrl(oldItcUrl);
        }
        if (uploadedSch && oldSchUrl && oldSchUrl !== schoolLogoUrl) {
          await safeDeleteReplacedStorageUrl(oldSchUrl);
        }
        if (uploadedItc || uploadedSch) loadStorageInventory();

        await writeAuditLog('UPDATE_IDENTITY', `Update identitas website & periode aktif: ${payload.activePeriod}`);
        showToast('Identitas website berhasil disimpan.', 'success');
      } catch (err) {
        showToast(`Gagal menyimpan identitas: ${err.message}`, 'error');
      } finally {
        setBtnLoading(saveBtn, false);
      }
    });
  }
}

// ==============================================================
// RENDER MENU 4: PENGELOLAAN FOTO (UPLOAD CEPAT)
// ==============================================================
function bindStorageUploadForm() {
  const form = document.getElementById('storageUploadForm');
  const fileInput = document.getElementById('storageDirectFileInput');
  const preview = document.getElementById('storageDirectPreview');

  if (fileInput && preview) {
    fileInput.addEventListener('change', () => {
      const f = fileInput.files?.[0];
      if (!f) { preview.hidden = true; return; }
      const err = validateImageFile(f, MAX_PHOTO_BYTES);
      if (err) { showToast(err, 'error'); fileInput.value = ''; preview.hidden = true; return; }
      preview.src = URL.createObjectURL(f);
      preview.hidden = false;
    });
  }

  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = document.getElementById('storageUploadBtn');
      const category = document.getElementById('storageCategorySelect').value;
      const file = fileInput?.files?.[0];
      if (!file) {
        showToast('Pilih file gambar terlebih dahulu.', 'error');
        return;
      }

      setBtnLoading(btn, true, 'Mengunggah...');
      try {
        const res = await uploadFileToStorage(file, category, MAX_PHOTO_BYTES);
        await writeAuditLog('UPLOAD_STORAGE_FILE', `Upload ke ${res.fullPath}`);
        showToast('Foto berhasil diunggah ke Firebase Storage.', 'success');
        form.reset();
        if (preview) preview.hidden = true;
        loadStorageInventory();
      } catch (err) {
        showToast(`Upload gagal: ${err.message}`, 'error');
      } finally {
        setBtnLoading(btn, false);
      }
    });
  }
}

// ==============================================================
// RENDER MENU 5: ARSIP PERIODE KEPENGURUSAN
// ==============================================================
function renderPeriodsTable() {
  const tbody = document.getElementById('periodsTableBody');
  if (!tbody) return;

  const activePeriod = adminState.cms.identity.activePeriod;
  if (adminState.periods.length === 0) {
    const tr = document.createElement('tr');
    const td = document.createElement('td');
    td.colSpan = 5;
    td.className = 'muted-text';
    td.textContent = 'Belum ada snapshot periode tersimpan. Buat arsip periode baru di atas untuk mengamankan susunan pengurus saat ini.';
    tr.appendChild(td);
    tbody.replaceChildren(tr);
    return;
  }

  const frag = document.createDocumentFragment();
  adminState.periods.forEach((p) => {
    const tr = document.createElement('tr');
    const isCurrent = p.periodName === activePeriod || p.id === activePeriod.replace('/', '-');

    const tdName = document.createElement('td');
    const strong = document.createElement('strong');
    strong.textContent = p.periodName || p.id;
    tdName.appendChild(strong);

    const tdStatus = document.createElement('td');
    const st = document.createElement('span');
    st.className = isCurrent ? 'status-pill status-active' : 'status-pill';
    st.textContent = isCurrent ? 'Periode Aktif' : 'Arsip';
    tdStatus.appendChild(st);

    const tdCount = document.createElement('td');
    tdCount.textContent = `${Array.isArray(p.members) ? p.members.length : 0} pengurus`;

    const tdDate = document.createElement('td');
    tdDate.textContent = p.archivedAtIso ? new Date(p.archivedAtIso).toLocaleDateString('id-ID') : '-';

    const tdAct = document.createElement('td');
    const box = document.createElement('div');
    box.className = 'table-actions';

    const viewBtn = document.createElement('button');
    viewBtn.type = 'button';
    viewBtn.className = 'btn-sm btn-secondary';
    viewBtn.textContent = 'Lihat Arsip';
    viewBtn.addEventListener('click', () => openArchivePreviewModal(p));

    const activateBtn = document.createElement('button');
    activateBtn.type = 'button';
    activateBtn.className = 'btn-sm btn-primary';
    activateBtn.textContent = 'Jadikan Aktif';
    activateBtn.disabled = isCurrent;
    activateBtn.addEventListener('click', () => switchActivePeriodWithArchiveCheck(p));

    box.append(viewBtn, activateBtn);
    tdAct.appendChild(box);

    tr.append(tdName, tdStatus, tdCount, tdDate, tdAct);
    frag.appendChild(tr);
  });

  tbody.replaceChildren(frag);
}

function openArchivePreviewModal(period) {
  const modal = document.getElementById('archivePreviewModal');
  const title = document.getElementById('archiveModalTitle');
  const body = document.getElementById('archiveModalBody');
  if (!modal || !title || !body) return;

  title.textContent = `Arsip Kepengurusan Periode ${period.periodName || period.id}`;
  const members = Array.isArray(period.members) ? period.members : [];
  if (members.length === 0) {
    const p = document.createElement('p');
    p.className = 'muted-text';
    p.textContent = 'Tidak ada daftar pengurus di arsip ini.';
    body.replaceChildren(p);
  } else {
    const list = document.createElement('ul');
    list.className = 'archive-roster-list';
    members.forEach((m) => {
      const li = document.createElement('li');
      li.textContent = `[${(m.group || '').toUpperCase()}] ${m.role}: ${m.name}`;
      list.appendChild(li);
    });
    body.replaceChildren(list);
  }
  modal.hidden = false;
}

async function switchActivePeriodWithArchiveCheck(targetPeriod) {
  const currentPeriod = adminState.cms.identity.activePeriod;
  const ok = confirm(
    `Anda akan mengaktifkan periode "${targetPeriod.periodName}" (menggantikan periode aktif "${currentPeriod}").\n\n` +
    `Apakah Anda ingin MEMUAT susunan pengurus arsip ini ke halaman publik? Klik OK untuk mengaktifkan periode & menyimpannya ke arsip dulu agar data saat ini tidak hilang.`
  );
  if (!ok) return;

  try {
    const { db, sdk } = adminState.fb;
    const { doc, setDoc, serverTimestamp } = sdk.fsMod;

    // 1. Amankan snapshot periode berjalan terlebih dahulu (Zero Auto-Delete / No Silent Overwrite)
    const currentSafeId = String(currentPeriod).replace(/[^a-zA-Z0-9_-]/g, '-');
    await setDoc(doc(db, 'organization_periods', currentSafeId), {
      periodName: currentPeriod,
      members: adminState.cms.structure,
      archivedAtIso: new Date().toISOString(),
      updatedAt: serverTimestamp(),
      savedBy: adminState.user.email
    }, { merge: true });

    // 2. Perbarui periode aktif di website_settings/identity
    await setDoc(doc(db, 'website_settings', 'identity'), {
      activePeriod: targetPeriod.periodName,
      updatedAt: serverTimestamp(),
      updatedBy: adminState.user.email
    }, { merge: true });

    // 3. Pulihkan struktur arsip ke current
    if (Array.isArray(targetPeriod.members)) {
      await setDoc(doc(db, 'organization_structure', 'current'), {
        period: targetPeriod.periodName,
        members: targetPeriod.members,
        updatedAt: serverTimestamp(),
        updatedBy: adminState.user.email
      }, { merge: true });
    }

    await writeAuditLog('SWITCH_PERIOD', `Pindah periode aktif dari ${currentPeriod} ke ${targetPeriod.periodName}`);
    showToast(`Periode aktif diubah ke ${targetPeriod.periodName}. Snapshot periode sebelumnya diamankan di arsip.`, 'success');
  } catch (err) {
    showToast(`Gagal mengganti periode: ${err.message}`, 'error');
  }
}

function bindPeriodForm() {
  const form = document.getElementById('createPeriodForm');
  const closeBtn = document.getElementById('closeArchiveModalBtn');
  if (closeBtn) {
    closeBtn.addEventListener('click', () => {
      document.getElementById('archivePreviewModal').hidden = true;
    });
  }

  if (!form) return;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('createPeriodBtn');
    const periodName = document.getElementById('newPeriodNameInput').value.trim();
    const snapshotCurrent = document.getElementById('snapshotCurrentCheck').checked;
    const setAsActive = document.getElementById('setNewPeriodActiveCheck').checked;

    if (!periodName) return;
    if (setAsActive && !confirm(`Amankan periode aktif saat ini lalu aktifkan periode baru "${periodName}"?`)) {
      return;
    }

    setBtnLoading(btn, true, 'Menyimpan Arsip...');
    try {
      const { db, sdk } = adminState.fb;
      const { doc, setDoc, serverTimestamp } = sdk.fsMod;

      // Selalu snapshot periode yang sedang berjalan jika membuat periode aktif baru
      if (setAsActive && adminState.cms.identity.activePeriod) {
        const curName = adminState.cms.identity.activePeriod;
        const curId = curName.replace(/[^a-zA-Z0-9_-]/g, '-');
        await setDoc(doc(db, 'organization_periods', curId), {
          periodName: curName,
          members: adminState.cms.structure,
          archivedAtIso: new Date().toISOString(),
          updatedAt: serverTimestamp(),
          savedBy: adminState.user.email
        }, { merge: true });
      }

      const periodId = periodName.replace(/[^a-zA-Z0-9_-]/g, '-');
      await setDoc(doc(db, 'organization_periods', periodId), {
        periodName,
        members: snapshotCurrent ? adminState.cms.structure : [],
        archivedAtIso: new Date().toISOString(),
        createdAt: serverTimestamp(),
        savedBy: adminState.user.email
      }, { merge: true });

      if (setAsActive) {
        await setDoc(doc(db, 'website_settings', 'identity'), {
          activePeriod: periodName,
          updatedAt: serverTimestamp(),
          updatedBy: adminState.user.email
        }, { merge: true });
      }

      await writeAuditLog('CREATE_PERIOD_ARCHIVE', `Buat arsip periode: ${periodName}`);
      form.reset();
      showToast(`Periode "${periodName}" tersimpan ke arsip tanpa menimpa data lama.`, 'success');
    } catch (err) {
      showToast(`Gagal menyimpan periode: ${err.message}`, 'error');
    } finally {
      setBtnLoading(btn, false);
    }
  });
}

// ==============================================================
// RENDER MENU 6: KONTEN (GALERI, FAQ), PENDAFTARAN, & OTOMASI EMAIL
// ==============================================================
function renderGalleryManager() {
  const list = document.getElementById('adminGalleryList');
  if (!list) return;
  const items = adminState.cms.webContent?.gallery || [];

  const frag = document.createDocumentFragment();
  items.forEach((item, idx) => {
    const row = document.createElement('div');
    row.className = 'cms-item-card';

    const info = document.createElement('div');
    const title = document.createElement('strong');
    title.textContent = `[${item.tag || item.category}] ${item.title}`;
    const desc = document.createElement('p');
    desc.className = 'muted-text';
    desc.textContent = item.description || '';
    info.append(title, desc);

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'btn-sm btn-danger';
    delBtn.textContent = 'Hapus';
    delBtn.addEventListener('click', async () => {
      if (!confirm(`Hapus item galeri "${item.title}"?`)) return;
      const nextGallery = items.filter((_, i) => i !== idx);
      await saveWebContent({ gallery: nextGallery }, `Hapus galeri: ${item.title}`);
    });

    row.append(info, delBtn);
    frag.appendChild(row);
  });
  list.replaceChildren(frag);
}

function renderFaqManager() {
  const list = document.getElementById('adminFaqList');
  if (!list) return;
  const items = adminState.cms.webContent?.faq || [];

  const frag = document.createDocumentFragment();
  items.forEach((item, idx) => {
    const row = document.createElement('div');
    row.className = 'cms-item-card';

    const info = document.createElement('div');
    const q = document.createElement('strong');
    q.textContent = item.q;
    const a = document.createElement('p');
    a.className = 'muted-text';
    a.textContent = `${item.a} (Keyword Bot: ${item.bot_keywords || '-'})`;
    info.append(q, a);

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'btn-sm btn-danger';
    delBtn.textContent = 'Hapus';
    delBtn.addEventListener('click', async () => {
      if (!confirm(`Hapus FAQ "${item.q}"?`)) return;
      const nextFaq = items.filter((_, i) => i !== idx);
      await saveWebContent({ faq: nextFaq }, `Hapus FAQ: ${item.q}`);
    });

    row.append(info, delBtn);
    frag.appendChild(row);
  });
  list.replaceChildren(frag);
}

async function saveWebContent(partial, detail) {
  try {
    const { db, sdk } = adminState.fb;
    await sdk.fsMod.setDoc(sdk.fsMod.doc(db, 'web_content', 'live'), {
      ...partial,
      updatedAt: sdk.fsMod.serverTimestamp(),
      updatedBy: adminState.user.email
    }, { merge: true });
    await writeAuditLog('UPDATE_WEB_CONTENT', detail);
    showToast('Konten publik berhasil diperbarui.', 'success');
  } catch (err) {
    showToast(`Gagal memperbarui konten: ${err.message}`, 'error');
  }
}

function renderContentAutomationForms() {
  const id = adminState.cms.identity || {};
  const recOpen = document.getElementById('recOpenCheck');
  const recBadge = document.getElementById('recBadgeInput');
  const waProg = document.getElementById('waLinkProgInput');
  const waOffice = document.getElementById('waLinkOfficeInput');
  const waDesain = document.getElementById('waLinkDesainInput');
  const botInstant = document.getElementById('autoInstantReplyCheck');
  const botInbox = document.getElementById('autoInboxBotCheck');

  if (recOpen) recOpen.checked = id.recruitmentOpen !== false;
  if (recBadge) recBadge.value = id.recruitmentBadge || 'OPEN RECRUITMENT 2026/2027';
  if (waProg) waProg.value = id.waLinks?.programming || '';
  if (waOffice) waOffice.value = id.waLinks?.office || '';
  if (waDesain) waDesain.value = id.waLinks?.desain || '';
  if (botInstant) botInstant.checked = id.emailAutomation?.instant_reply_enabled !== false;
  if (botInbox) botInbox.checked = id.emailAutomation?.inbox_bot_enabled !== false;
}

function renderAboutContentForm() {
  const wc = adminState.cms.webContent || {};
  const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = v || ''; };

  setVal('aboutSubtitleInput', wc.aboutSubtitle);
  setVal('aboutVideoUrlInput', wc.videoUrl);
  setVal('aboutDescInput', wc.aboutDescription);
  setVal('aboutVisionInput', wc.vision);
  setVal('aboutMissionsInput', Array.isArray(wc.missions) ? wc.missions.join('\n') : '');
  setVal('aboutValuesInput', Array.isArray(wc.values) ? wc.values.join('\n') : '');

  const stats = Array.isArray(wc.stats) ? wc.stats : [];
  [0, 1, 2].forEach((idx) => {
    setVal(`statLabel${idx + 1}`, stats[idx]?.label || '');
    setVal(`statVal${idx + 1}`, stats[idx]?.value ?? '');
  });
}

function bindContentAutomationForms() {
  const aboutForm = document.getElementById('aboutContentForm');
  if (aboutForm) {
    aboutForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = document.getElementById('saveAboutContentBtn');
      setBtnLoading(btn, true, 'Menyimpan...');
      try {
        const missions = document.getElementById('aboutMissionsInput').value
          .split('\n').map((s) => s.trim()).filter(Boolean);
        const values = document.getElementById('aboutValuesInput').value
          .split('\n').map((s) => s.trim()).filter(Boolean);
        const stats = [1, 2, 3].map((n) => ({
          id: `stat-${n}`,
          label: document.getElementById(`statLabel${n}`).value.trim(),
          value: Number(document.getElementById(`statVal${n}`).value) || 0
        }));

        await saveWebContent({
          aboutSubtitle: document.getElementById('aboutSubtitleInput').value.trim(),
          videoUrl: document.getElementById('aboutVideoUrlInput').value.trim(),
          aboutDescription: document.getElementById('aboutDescInput').value.trim(),
          vision: document.getElementById('aboutVisionInput').value.trim(),
          missions,
          values,
          stats
        }, 'Perbarui profil, visi-misi, video & statistik');
      } finally {
        setBtnLoading(btn, false);
      }
    });
  }

  const recForm = document.getElementById('recruitmentSettingsForm');
  if (recForm) {
    recForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = document.getElementById('saveRecruitmentBtn');
      setBtnLoading(btn, true, 'Menyimpan...');
      try {
        const { db, sdk } = adminState.fb;
        const payload = {
          recruitmentOpen: document.getElementById('recOpenCheck').checked,
          recruitmentBadge: document.getElementById('recBadgeInput').value.trim(),
          waLinks: {
            programming: document.getElementById('waLinkProgInput').value.trim(),
            office: document.getElementById('waLinkOfficeInput').value.trim(),
            desain: document.getElementById('waLinkDesainInput').value.trim()
          },
          emailAutomation: {
            instant_reply_enabled: document.getElementById('autoInstantReplyCheck').checked,
            inbox_bot_enabled: document.getElementById('autoInboxBotCheck').checked,
            bot_cooldown_hours: 6
          },
          updatedAt: sdk.fsMod.serverTimestamp(),
          updatedBy: adminState.user.email
        };

        await sdk.fsMod.setDoc(sdk.fsMod.doc(db, 'website_settings', 'identity'), payload, { merge: true });
        await writeAuditLog('UPDATE_RECRUITMENT_AUTO', `Status rekrutmen: ${payload.recruitmentOpen ? 'Buka' : 'Tutup'}`);
        showToast('Pengaturan pendaftaran & otomasi disimpan.', 'success');
      } catch (err) {
        showToast(`Gagal menyimpan pengaturan: ${err.message}`, 'error');
      } finally {
        setBtnLoading(btn, false);
      }
    });
  }

  const faqForm = document.getElementById('addFaqForm');
  if (faqForm) {
    faqForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const q = document.getElementById('newFaqQuestion').value.trim();
      const a = document.getElementById('newFaqAnswer').value.trim();
      const kw = document.getElementById('newFaqKeywords').value.trim();
      if (!q || !a) return;

      const nextFaq = [
        ...(adminState.cms.webContent?.faq || []),
        { id: `faq-${Date.now()}`, q, a, bot_keywords: kw, bot_enabled: true }
      ];
      await saveWebContent({ faq: nextFaq }, `Tambah FAQ: ${q}`);
      faqForm.reset();
    });
  }

  const galForm = document.getElementById('addGalleryForm');
  if (galForm) {
    galForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = document.getElementById('addGalleryBtn');
      const category = document.getElementById('newGalCategory').value;
      const title = document.getElementById('newGalTitle').value.trim();
      const description = document.getElementById('newGalDesc').value.trim();
      const fileInput = document.getElementById('newGalFile');
      let imageUrl = document.getElementById('newGalUrl').value.trim();

      setBtnLoading(btn, true, 'Menambah...');
      try {
        if (fileInput?.files?.[0]) {
          const up = await uploadFileToStorage(fileInput.files[0], 'gallery', MAX_PHOTO_BYTES);
          imageUrl = up.downloadUrl;
          loadStorageInventory();
        }
        if (!imageUrl) throw new Error('Unggah gambar atau isi URL HTTPS gambar terlebih dahulu.');

        const tagMap = { programming: 'Programming', office: 'Office', desain: 'Desain Grafis' };
        const nextGallery = [
          ...(adminState.cms.webContent?.gallery || []),
          {
            id: `gal-${Date.now()}`,
            category,
            tag: tagMap[category] || category,
            title,
            description,
            imageUrl,
            alt: title,
            visible: true
          }
        ];

        await saveWebContent({ gallery: nextGallery }, `Tambah galeri: ${title}`);
        galForm.reset();
      } catch (err) {
        showToast(`Gagal menambah galeri: ${err.message}`, 'error');
      } finally {
        setBtnLoading(btn, false);
      }
    });
  }
}

async function checkAppsScriptQuota() {
  const quotaEl = document.getElementById('gasQuotaBadge');
  if (!quotaEl) return;

  if (!isAppsScriptConfigured()) {
    quotaEl.textContent = 'URL Apps Script belum diisi di js/app-config.js';
    return;
  }

  try {
    const res = await fetch(`${APP_CONFIG.appsScriptUrl}?action=check_quota`);
    const data = await res.json();
    if (data.status === 'success') {
      quotaEl.textContent = `Sisa Kuota Email Harian: ${data.remaining_email_quota} / ${data.max_daily_quota}`;
    } else {
      quotaEl.textContent = 'Gagal membaca kuota Apps Script';
    }
  } catch (_) {
    quotaEl.textContent = 'Apps Script tidak terjangkau';
  }
}

// ==============================================================
// RENDER MENU 7: AKUN & NAVIGASI SIDEBAR
// ==============================================================
function populateAccountInfo() {
  const emailEl = document.getElementById('accountEmailText');
  const uidEl = document.getElementById('accountUidText');
  const claimsEl = document.getElementById('accountClaimsText');
  const topEmail = document.getElementById('topbarAdminEmail');

  if (emailEl) emailEl.textContent = adminState.user?.email || '-';
  if (uidEl) uidEl.textContent = adminState.user?.uid || '-';
  if (claimsEl) claimsEl.textContent = `admin: ${Boolean(adminState.claims?.admin)} | verified: ${Boolean(adminState.user?.emailVerified)}`;
  if (topEmail) topEmail.textContent = adminState.user?.email || 'Admin';
}

function initSidebarNavigation() {
  const navButtons = document.querySelectorAll('.admin-nav-item[data-tab]');
  const panels = document.querySelectorAll('.admin-panel[data-panel]');
  const sidebar = document.getElementById('adminSidebar');
  const drawerBtn = document.getElementById('mobileSidebarToggle');

  const switchPanel = (tabName) => {
    adminState.activeTab = tabName;
    navButtons.forEach((btn) => btn.classList.toggle('active', btn.dataset.tab === tabName));
    panels.forEach((p) => { p.hidden = (p.dataset.panel !== tabName); });
    if (sidebar) sidebar.classList.remove('open');
  };

  navButtons.forEach((btn) => {
    btn.addEventListener('click', () => switchPanel(btn.dataset.tab));
  });

  if (drawerBtn && sidebar) {
    drawerBtn.addEventListener('click', () => sidebar.classList.toggle('open'));
  }

  document.querySelectorAll('[data-jump-tab]').forEach((btn) => {
    btn.addEventListener('click', () => switchPanel(btn.dataset.jumpTab));
  });
}

// ==============================================================
// BOOTSTRAP ADMIN DASHBOARD
// ==============================================================
document.addEventListener('DOMContentLoaded', () => {
  bindLoginForm();
  initSidebarNavigation();
  bindMemberForm();
  bindSchoolProfileForms();
  bindIdentityForm();
  bindStorageUploadForm();
  bindPeriodForm();
  bindContentAutomationForms();

  document.getElementById('addMemberBtn')?.addEventListener('click', () => openMemberFormModal(null));
  document.getElementById('filterStructureGroup')?.addEventListener('change', renderStructureTable);
  document.getElementById('logoutBtnSidebar')?.addEventListener('click', handleLogout);
  document.getElementById('logoutBtnAccount')?.addEventListener('click', handleLogout);
  document.getElementById('sendResetPasswordBtn')?.addEventListener('click', handleSendResetPassword);
  document.getElementById('refreshStorageBtn')?.addEventListener('click', loadStorageInventory);

  initAuthFlow();
});
