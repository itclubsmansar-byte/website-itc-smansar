# ITC SMAN 1 Rengasdengklok — Official Website & Admin CMS

Website resmi **Information Technology Club (ITC)** SMA Negeri 1 Rengasdengklok dengan sistem **Dynamic CMS** berbasis **Firebase (Authentication, Cloud Firestore, Storage, Hosting)** dan integrasi formulir pendaftaran **Google Apps Script**.

## Struktur Proyek
- `index.html`, `programming.html`, `office.html`, `design.html`, `blog.html`, `panduan-belajar-web-dasar.html`, `404.html`: Halaman publik (Minimalist Editorial Design).
- `admin.html`: Dashboard Admin Terpusat (terproteksi Firebase Auth & Custom Claims).
- `styles.css` & `css/admin.css`: Sistem desain terpadu (Light/Dark Mode).
- `js/app-config.js`: Konfigurasi terpusat Firebase & Google Apps Script + fallback data.
- `js/firebase-service.js`: Inisialisasi Firebase SDK & listener real-time `onSnapshot`.
- `js/site-common.js`: Logika UI publik, form pendaftaran tervalidasi, galeri, FAQ, dan hidrasi DOM aman.
- `js/admin-dashboard.js`: Logika 7 menu Dashboard Admin (Kepengurusan, Identitas, Storage Foto, Periode & Arsip, Konten/FAQ, Akun).
- `firestore.rules` & `storage.rules`: Aturan keamanan akses publik read-only & admin write berbasis Custom Claims.
- `google-apps-script/`: Kode backend Google Sheets & Email Otomatis (`Code.gs`, `EmailTemplates.gs`, `BroadcastEngine.gs`, `EmailAutoBot.gs`).
- `scripts/`: `build.js`, `validate.js`, `update-sitemap.js`, dan `set-admin-claim.js`.

## Perintah Penting
```bash
npm run build
node scripts/validate.js
npm run serve
```

## Dokumentasi Lengkap
Lihat [DOKUMENTASI_SISTEM.md](DOKUMENTASI_SISTEM.md) dan [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md) untuk panduan konfigurasi Firebase, Custom Claims, penggunaan Dashboard Admin, serta daftar tindakan pemilik proyek sebelum deploy produksi.
