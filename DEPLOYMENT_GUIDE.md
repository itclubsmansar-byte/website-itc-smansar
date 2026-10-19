# 🚀 Panduan Deployment Resmi Firebase Hosting
**Information Technology Club (ITC) SMAN 1 Rengasdengklok**

Dokumen ini merupakan panduan operasional langkah demi langkah bagi pengurus dan administrator website ITC SMAN 1 Rengasdengklok untuk mempublikasikan pembaruan kode ke Firebase Hosting secara aman, teruji, dan sesuai standar web modern.

---

## ⚠️ Aturan Penting Sebelum Rilis
1. **Jangan deploy langsung ke produksi sebelum melakukan pengujian lokal dan channel preview.**
2. Pastikan seluruh berkas perubahan sudah ter-commit di Git (`git status` bersih).
3. Jalankan skrip build terlebih dahulu agar berkas di dalam folder `dist/` terisi hasil kompilasi terbaru.

---

## Langkah Operasional Deployment

### A. Memeriksa Instalasi Firebase CLI
Pastikan Firebase CLI sudah terpasang di komputer Anda. Buka terminal (PowerShell / Command Prompt / Terminal) lalu jalankan:
```bash
firebase --version
```
*Jika belum terpasang atau versi usang, pasang/perbarui menggunakan:*
```bash
npm install -g firebase-tools
```

---

### B. Login ke Akun Firebase
Masuk ke akun Google yang memiliki hak akses (*Editor* atau *Owner*) pada proyek Firebase ITC SMAN 1 Rengasdengklok:
```bash
firebase login
```
*Peramban web akan terbuka secara otomatis untuk meminta persetujuan login Google.*

---

### C. Memilih & Memverifikasi Firebase Project yang Benar
Periksa daftar project dan pastikan project aktif sesuai dengan `.firebaserc` (`itc-project-50691`):
```bash
firebase projects:list
```
Pilih target proyek ITC:
```bash
firebase use itc-project-50691
```

---

### D. Menjalankan Build Proyek
Jalankan perintah build standar proyek:
```bash
npm run build
```
Perintah ini akan secara otomatis:
1. Memperbarui tanggal `<lastmod>` pada berkas `sitemap.xml` ke tanggal hari ini (`scripts/update-sitemap.js`).
2. Membersihkan dan membuat ulang direktori `dist/`.
3. Menyalin seluruh halaman HTML (`index.html`, `programming.html`, `office.html`, `design.html`, `blog.html`, `panduan-belajar-web-dasar.html`), berkas styling (`styles.css`), skrip (`script.js`), `sitemap.xml`, `robots.txt`, dan aset gambar vektor/raster ke dalam folder `dist/`.

---

### E. Memeriksa Direktori Output Build
Sebelum memublikasikan, verifikasi bahwa direktori `dist/` terisi lengkap:
* Di Windows PowerShell:
  ```powershell
  Get-ChildItem dist
  ```
* Di Linux/macOS:
  ```bash
  ls -lh dist
  ```
Pastikan seluruh file HTML utama dan folder `dist/assets` tersedia.

---

### F. Melakukan Deployment Preview (Uji Saluran Non-Produksi)
Firebase Hosting menyediakan fitur *Preview Channels* untuk menguji tampilan di server cloud tanpa memengaruhi website publik utama:
```bash
firebase hosting:channel:deploy preview-tahap3
```
*Firebase akan memberikan URL sementara (contoh: `https://itc-sman1-rengasdengklok--preview-tahap3-xxxx.web.app`). Buka URL tersebut untuk memeriksa fungsionalitas dan tampilan sebelum rilis live.*

---

### G. Deployment ke Server Produksi (Setelah Persetujuan)
Setelah hasil preview dinyatakan sempurna dan disetujui, publikasikan ke domain live:
```bash
firebase deploy --only hosting
```
*Tunggu hingga terminal menampilkan status: `✔  Deploy complete!` beserta URL situs langsung.*

---

### H. Memeriksa Hasil Website Setelah Deployment
1. Buka peramban (gunakan *Incognito Window* / *Tab Samaran* agar cache peramban lokal bersih).
2. Akses halaman utama: `https://itc-sman1-rengasdengklok.web.app/`
3. Uji navigasi rute:
   * `https://itc-sman1-rengasdengklok.web.app/programming`
   * `https://itc-sman1-rengasdengklok.web.app/office`
   * `https://itc-sman1-rengasdengklok.web.app/design`
   * `https://itc-sman1-rengasdengklok.web.app/blog`
   * `https://itc-sman1-rengasdengklok.web.app/panduan-belajar-web-dasar`
4. Periksa fungsionalitas tombol tema (Dark/Light mode), modal video, dan pengiriman formulir pendaftaran.

---

### I. Menghubungkan Custom Domain melalui Firebase Console
Jika organisasi sekolah ingin menghubungkan domain kustom (misal: `itc.sman1rengasdengklok.sch.id` atau domain mandiri):
1. Masuk ke [Firebase Console](https://console.firebase.google.com/).
2. Buka proyek **itc-project-50691** &rarr; Masuk ke menu **Build** &rarr; **Hosting**.
3. Di tab *Dashboard*, klik tombol **Add custom domain** (Tambah domain kustom).
4. Masukkan nama domain yang diinginkan.
5. Centang opsi *Redirect to an existing site* jika ingin mengarahkan domain sekunder ke domain utama, atau biarkan kosong jika domain tersebut menjadi domain primer.

---

### J. Mengonfigurasi DNS Sesuai Nilai Resmi dari Firebase
Firebase akan menampilkan panel verifikasi kepemilikan domain dengan nilai DNS resmi. **Catatan:** Jangan mengarang angka atau alamat IP. Gunakan data presisi yang muncul di layar Firebase Console Anda:
1. **Verifikasi Kepemilikan (TXT Record):**
   * Masuk ke cPanel atau Dashboard Pengelola DNS Domain sekolah.
   * Tambahkan entri:
     * **Type:** `TXT`
     * **Host / Name:** `@` (atau subdomain Anda)
     * **Value:** *(Salin string kode verifikasi unik dari Firebase Console)*
2. **Pengalihan Alamat (A Record atau CNAME):**
   * Jika menggunakan domain utama (`apex domain`):
     * **Type:** `A`
     * **Value:** *(Salin 2 alamat IP Anycast yang diberikan Firebase Console, misal `199.36.158.100`)*
   * Jika menggunakan subdomain (misal: `itc.sman1rengasdengklok.sch.id`):
     * **Type:** `CNAME`
     * **Value:** *(Salin target CNAME dari Firebase, biasanya berformat `itc-sman1-rengasdengklok.web.app.`)*

---

### K. Verifikasi Sertifikat HTTPS & Propagasi Domain
1. Setelah entri DNS disimpan, Firebase akan otomatis memverifikasi dan menerbitkan sertifikat SSL/TLS gratis (Let's Encrypt).
2. Proses propagasi DNS dan penerbitan sertifikat SSL biasanya memakan waktu antara **15 menit hingga 24 jam**.
3. Status di dashboard Firebase Hosting akan berubah dari *Needs Setup* &rarr; *Pending* &rarr; **Connected**.

---

### L. Prosedur Rollback (Jika Terjadi Masalah pada Rilis Terbaru)
Jika versi terbaru yang dipublikasikan mengalami kendala kritis dan perlu dikembalikan ke versi sebelumnya:
1. **Cara Cepat via Firebase Console:**
   * Buka **Firebase Console** &rarr; **Hosting** &rarr; tab **Release history**.
   * Cari versi rilis stabil sebelumnya berdasarkan tanggal/jam.
   * Klik menu titik tiga (⋮) di sebelah kanan rilis tersebut &rarr; Pilih **Rollback**.
   * Website akan kembali ke versi sebelumnya secara instan tanpa perlu build ulang.
2. **Cara via Terminal (Git Rollback):**
   ```bash
   git checkout <commit-hash-stabil>
   npm run build
   firebase deploy --only hosting
   ```
