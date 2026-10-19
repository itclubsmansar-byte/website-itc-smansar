# 🚀 SEO Maintenance & Permanent Indexing Guide
**ITC SMAN 1 RENGASDENGKLOK - Official Website**

Panduan ini dibuat untuk memastikan website ITC SMAN 1 Rengasdengklok selalu terindeks, mudah ditemukan di Google, dan tidak hilang (*de-indexed*) dari mesin pencari.

---

### 1. Otomatisasi Pembaruan `sitemap.xml`
Setiap kali Anda mengubah website dan ingin melakukan *deploy* ke Firebase Hosting:
1. Jalankan perintah build berikut di terminal:
   ```bash
   npm run build
   ```
2. Skrip otomatis `scripts/update-sitemap.js` akan langsung memperbarui tanggal `<lastmod>` di berkas `sitemap.xml` ke tanggal hari ini secara otomatis.
3. Lakukan deploy seperti biasa:
   ```bash
   firebase deploy
   ```

---

### 2. Checklist Penting Biar Website Terus Terindeks di Google (Anti-Drop)

#### A. Sinyal Sosial & Backlink (WAJIB DILAKUKAN)
Google memerlukan bukti bahwa website ini nyata dan terpercaya melalui link dari luar (*backlinks*).
- [ ] **Instagram Bio**: Cantumkan URL `https://itc-sman1-rengasdengklok.web.app/` pada Bio Instagram `@itclub_sman1rdk`.
- [ ] **Situs Resmi Sekolah**: Minta administrator web sekolah (`sman1rengasdengklok.sch.id`) mencantumkan link ke website ITC di halaman Ekstrakurikuler/Berita.
- [ ] **Profil GitHub / LinkedIn**: Cantumkan URL website di profil GitHub organisasi ITC atau anggota.
- [ ] **Google Maps / Business Profile**: Tautkan website di Google Maps SMAN 1 Rengasdengklok jika tersedia.

#### B. Setup Google Search Console
- **Kirimkan Sitemap XML**:
  1. Masuk ke [Google Search Console](https://search.google.com/search-console).
  2. Buka menu **Sitemaps** di bilah kiri.
  3. Masukkan `sitemap.xml` lalu klik **Submit**.
  *Dengan cara ini, Google akan merayapi website secara berkala tanpa perlu klik "Request Indexing" manual lagi.*

#### C. Penggunaan Custom Domain (Sangat Direkomendasikan)
Jika suatu saat sekolah memiliki anggaran atau subdomain sekolah:
- Gunakan domain seperti `itc.sman1rengasdengklok.sch.id` atau `itcsman1rdk.com`.
- Google memberikan kepercayaan penuh (*trust score*) pada domain kustom/resmi dibanding domain gratisan (`.web.app`).

---

### 3. Struktur SEO Internal yang Telah Dioptimasi
Website ini sudah dilengkapi dengan:
- **Googlebot & Bingbot Directives**: `<meta name="googlebot" content="...">`
- **Geographic Meta Tags**: Lokasi Karawang, Jawa Barat (`ID-JB`).
- **Structured Data (JSON-LD)**: Schema `WebSite` dan `EducationalOrganization`.
- **Robots.txt & Sitemap**: Berkas konfigurasi ramah mesin pencari.
