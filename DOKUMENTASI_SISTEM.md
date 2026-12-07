# Dokumentasi Sistem, Arsitektur, & Panduan Operasional Final
**Website Resmi Information Technology Club (ITC) SMAN 1 Rengasdengklok**

---

## 1. Ringkasan Perubahan Menyeluruh
1. **Keamanan Autentikasi Admin (Penggantian Total Auth Lama):**
   - Menghapus autentikasi berbasis hash SHA-256 frontend (`ADMIN_EMAIL_HASH`, `ADMIN_PASS_HASH`) dan `localStorage.itc_admin_auth`.
   - Mengimplementasikan **Firebase Authentication** + verifikasi **Firebase Custom Claims (`admin: true` dan `emailVerified: true`)** di `admin.html` & `js/admin-dashboard.js`.
   - Menambahkan utilitas server-side `scripts/set-admin-claim.js` untuk menetapkan Custom Claims secara aman tanpa menanamkan private key di frontend.
2. **Desain Sistem Terpadu (Minimalist Editorial Design):**
   - Menyatukan seluruh CSS ke `styles.css` (menghapus duplikasi `<style>` 1.800+ baris di `index.html` dan file usang `css/main-styles.css` serta `script.js`).
   - Tipografi `Plus Jakarta Sans` + `Outfit`, identitas warna Ungu ITC (`#2B0767` / `#4F1D9F`), Navy (`#0F172A`), putih/abu lembut, dan aksen Electric Blue (`#2563EB` / `#38BDF8`) dengan Light & Dark Mode seimbang di semua halaman (`index.html`, subhalaman divisi, `blog.html`, artikel, `404.html`, `admin.html`).
3. **Sistem Kepengurusan Dinamis, Pihak Sekolah, & Arsip Periode:**
   - Manajemen lengkap Pengurus Inti (BPH) dan 3 Divisi (Programming, Office, Graphic Design): tambah, edit, hapus, aktif/nonaktif, atur urutan, pindah divisi, dan unggah/ganti foto via Firebase Storage.
   - Dukungan data **Pihak Sekolah** (Kepala Sekolah & Pembina beserta foto) serta **Identitas Website** (Logo ITC & Logo Sekolah).
   - Manajemen **Arsip Periode** (`organization_periods/{periodId}`): simpan snapshot periode lama sebelum mengganti periode aktif agar data periode sebelumnya tidak hilang.
4. **Perbaikan Pendaftaran, Hosting 404, & Kontak Resmi:**
   - Menghapus `mode: 'no-cors'` pada form `#pendaftaran` agar membaca respons JSON nyata dari backend Google Apps Script, dengan pencegahan double-submit, validasi input, dan pesan error yang jujur bila URL belum dipasang.
   - Menghapus rewrite `** -> /index.html` di `firebase.json` agar rute tidak ditemukan menampilkan `404.html` secara benar.
   - Memperbarui seluruh kemunculan email lama ke `itclub.smansar@gmail.com`.

---

## 2. Struktur Database Firestore & Storage

### A. Cloud Firestore Collections
1. **`website_settings/identity`** *(Read: Publik | Write: Admin Claim)*
   - `orgName`, `activePeriod`, `itcLogoUrl`, `schoolLogoUrl`
   - `announcementEnabled`, `announcementText`, `announcementLink`
   - `recruitmentOpen`, `recruitmentBadge`, `waLinks: { programming, office, desain }`
   - `emailAutomation: { instant_reply_enabled, inbox_bot_enabled, bot_cooldown_hours }`
2. **`school_profile/advisor` & `school_profile/principal`** *(Read: Publik | Write: Admin Claim)*
   - `name`, `role`, `photoUrl`, `updatedAt`, `updatedBy`
3. **`organization_structure/current`** *(Read: Publik | Write: Admin Claim)*
   - `period`: string periode aktif
   - `members`: array of `{ id, group ('bph'|'programming'|'office'|'desain'), role, name, photoUrl, active, order }`
4. **`organization_periods/{periodId}`** *(Read: Publik | Write: Admin Claim)*
   - `periodName`, `members` (snapshot array), `archivedAtIso`, `savedBy`
5. **`web_content/live`** *(Read: Publik | Write: Admin Claim)*
   - `stats`, `gallery`, `faq` (dengan `bot_keywords`, `bot_enabled`)
6. **`audit_logs/{logId}`** *(Read & Create: Admin Claim | Immutable)*
   - `action`, `detail`, `actorEmail`, `actorUid`, `timestampIso`
7. **`pendaftaran/{docId}` & `kontak/{docId}`** *(Create: Publik tervalidasi Rules | Read/Manage: Admin Claim)*

### B. Firebase Storage Folders (`storage.rules`)
- `identity/itc-logo/{fileName}` (maks 2 MB, image PNG/JPG/WebP/SVG)
- `identity/school-logo/{fileName}` (maks 2 MB)
- `profiles/principal/{fileName}` (maks 3 MB)
- `profiles/advisor/{fileName}` (maks 3 MB)
- `profiles/members/{fileName}` (maks 3 MB)
- `gallery/{fileName}` (maks 4 MB)
- *Penghapusan foto lama dilakukan hanya setelah upload baru & pembaruan dokumen Firestore berhasil.*

---

## 3. Panduan Konfigurasi Firebase Auth & Hak Admin (Custom Claims)
1. Buka [Firebase Console](https://console.firebase.google.com/) &rarr; proyek **`itc-project-50691`**.
2. Aktifkan layanan berikut:
   - **Authentication** &rarr; Sign-in method &rarr; Aktifkan **Email/Password**. Tambahkan user pengurus resmi `itclub.smansar@gmail.com`.
   - **Cloud Firestore** &rarr; Create database (Production mode).
   - **Firebase Storage** &rarr; Get started.
   - **Project Settings** &rarr; Your apps &rarr; Web App &rarr; Salin objek `firebaseConfig` ke `APP_CONFIG.firebase` di file `js/app-config.js`.
3. Tetapkan **Custom Claim Admin** pada akun `itclub.smansar@gmail.com`:
   - Buka Project Settings &rarr; **Service accounts** &rarr; **Generate new private key**, simpan sebagai `serviceAccountKey.json` di folder root lokal (file ini otomatis diabaikan `.gitignore` dan tidak akan ikut ter-build).
   - Jalankan di terminal:
     ```bash
     npm install --no-save firebase-admin
     node scripts/set-admin-claim.js --email itclub.smansar@gmail.com --key ./serviceAccountKey.json
     ```
   - Hapus `serviceAccountKey.json` setelah selesai jika tidak lagi diperlukan.

---

## 4. Panduan Konfigurasi Google Apps Script
1. Buka Google Sheets target (`1bkFXH7A2DEfXgnLwPVG2m5S-ZTNOO54DIpucnX4S54Q`) dengan akun `itclub.smansar@gmail.com`.
2. Buka **Ekstensi &rarr; Apps Script** dan tempelkan 4 file dari folder `google-apps-script/` (`Code.gs`, `EmailTemplates.gs`, `BroadcastEngine.gs`, `EmailAutoBot.gs`).
3. Klik **Deploy &rarr; New deployment &rarr; Web app** (*Execute as*: `Me`, *Who has access*: `Anyone`).
4. Salin URL `/exec` yang muncul ke `APP_CONFIG.appsScriptUrl` di `js/app-config.js`.

---

## 5. Panduan Singkat Penggunaan Dashboard Admin (`/admin.html`)
1. Buka `/admin.html` dan masuk menggunakan akun `itclub.smansar@gmail.com` yang telah diberi Custom Claims.
2. **Menu 1 (Dashboard):** Lihat ringkasan jumlah pengurus aktif, periode aktif, status pendaftaran, dan riwayat audit terakhir.
3. **Menu 2 (Kepengurusan):** Tambah/edit/hapus anggota, ubah status aktif/nonaktif, ubah urutan, pindahkan divisi, unggah foto pengurus, serta atur profil **Pembina** dan **Kepala Sekolah**.
4. **Menu 3 (Identitas Website):** Perbarui nama organisasi, periode aktif, logo ITC, logo sekolah, dan banner pengumuman global.
5. **Menu 4 (Pengelolaan Foto):** Unggah foto ke folder Storage dengan preview langsung, salin URL, atau hapus file yang sudah tidak dipakai.
6. **Menu 5 (Periode & Arsip):** Buat arsip periode baru (dengan opsi menyimpan snapshot kepengurusan saat ini) serta lihat atau aktifkan periode terdahulu tanpa kehilangan arsip lama.
7. **Menu 6 (Konten & Otomasi):** Atur buka/tutup formulir pendaftaran, link WhatsApp 3 divisi, saklar email otomatis, galeri, serta FAQ.
8. **Menu 7 (Akun):** Cek status token klaim admin, kirim email reset password, atau logout.

---

## 6. Panduan Build & Deployment
1. Pastikan `js/app-config.js` sudah terisi `firebase` config dan `appsScriptUrl`.
2. Jalankan build & validasi:
   ```bash
   npm run build
   node scripts/validate.js
   ```
3. Deploy rules Firestore & Storage:
   ```bash
   firebase deploy --only firestore:rules,storage
   ```
4. Uji terlebih dahulu di Hosting Preview Channel sebelum produksi:
   ```bash
   firebase hosting:channel:deploy preview-final
   ```
5. Setelah preview diverifikasi, deploy produksi atas persetujuan pemilik proyek:
   ```bash
   firebase deploy --only hosting
   ```

---

## 7. Status Pengujian & Daftar Tindakan Pemilik Proyek

### A. Pengujian yang Benar-Benar Dijalankan
- `npm run build`: mengompilasi halaman HTML, CSS, modul JS, dan aset ke `dist/`.
- `node scripts/validate.js`: validasi metadata SEO, tautan internal, aset lokal, dan zero forbidden insecure patterns.
- `node --check` pada seluruh file modul `js/*.js`.
- Uji render browser lokal terhadap `dist/` untuk halaman utama (`desktop` & `mobile`), `admin.html`, subhalaman divisi, dan `404.html` serta inspeksi console error JavaScript.

### B. Pengujian yang Belum Dapat Dilakukan di Lingkungan Lokal (Memerlukan Kredensial Pemilik Proyek)
- Login Firebase Authentication langsung dengan akun live `itclub.smansar@gmail.com` & Custom Claims.
- Write/Upload nyata ke instance Cloud Firestore & Firebase Storage produksi.
- Sinkronisasi lintas dua perangkat nyata terhadap Firestore produksi.
- Uji submit formulir pendaftaran live ke URL `/exec` Google Apps Script yang di-deploy akun `itclub.smansar@gmail.com`.
- Verifikasi perilaku HTTP 404 pada server Firebase Hosting live/preview channel.

### C. Daftar Tindakan Manual Pemilik Proyek
1. Mengaktifkan Firebase Authentication (Email/Password), Cloud Firestore, dan Firebase Storage pada proyek `itc-project-50691`.
2. Mengisi `APP_CONFIG.firebase` dan `APP_CONFIG.appsScriptUrl` pada `js/app-config.js`.
3. Menjalankan `scripts/set-admin-claim.js` secara lokal menggunakan Service Account key resmi.
4. Menjalankan `firebase deploy --only firestore:rules,storage` dan `firebase hosting:channel:deploy` (lalu produksi jika disetujui).
5. Mengisi nama/foto Kepala Sekolah dan mengunggah logo resmi SMAN 1 Rengasdengklok melalui Dashboard Admin setelah login.
