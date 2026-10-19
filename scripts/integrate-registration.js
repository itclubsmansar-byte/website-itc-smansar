const fs = require('fs');
const path = require('path');

const contentMdPath = 'C:\\Users\\lenovo\\.gemini\\antigravity-ide\\brain\\592c6715-082c-4fee-81dc-503fd0fd04c0\\.system_generated\\steps\\38\\content.md';
let raw = fs.readFileSync(contentMdPath, 'utf8');

// The file starts after the markdown frontmatter (line with <!DOCTYPE html>)
const docTypeIndex = raw.indexOf('<!DOCTYPE html>');
if (docTypeIndex === -1) {
    console.error('<!DOCTYPE html> not found!');
    process.exit(1);
}
let html = raw.substring(docTypeIndex).trim();

// 1. INJECT IN HEAD: Lucide Icons CDN and Outfit Font
const headInjection = `
    <!-- Lucide Icons via unpkg -->
    <script src="https://unpkg.com/lucide@latest"></script>
    <!-- Google Font: Outfit -->
    <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800;900&display=swap" rel="stylesheet">
`;
html = html.replace('</head>', `${headInjection}\n</head>`);

// 2. INJECT CSS IN STYLE: Registration styling (Dark glassmorphism with neon accents)
const cssInjection = `
        /* ============================================================== */
        /* --- SECTION FORMULIR PENDAFTARAN ONLINE (GLASSMORPHISM NEON) -- */
        /* ============================================================== */
        .registration-section {
            padding: 6.5rem 1.5rem;
            position: relative;
            background: #0a0a0f;
            color: #e2e8f0;
            overflow: hidden;
            border-top: 1px solid rgba(168, 85, 247, 0.25);
            border-bottom: 1px solid rgba(6, 182, 212, 0.25);
        }

        .registration-section::before {
            content: '';
            position: absolute;
            top: -120px;
            left: -120px;
            width: 450px;
            height: 450px;
            background: radial-gradient(circle, rgba(168, 85, 247, 0.25) 0%, transparent 70%);
            border-radius: 50%;
            filter: blur(80px);
            pointer-events: none;
            animation: pulse-ring 6s infinite alternate ease-in-out;
        }

        .registration-section::after {
            content: '';
            position: absolute;
            bottom: -120px;
            right: -120px;
            width: 450px;
            height: 450px;
            background: radial-gradient(circle, rgba(6, 182, 212, 0.22) 0%, transparent 70%);
            border-radius: 50%;
            filter: blur(80px);
            pointer-events: none;
            animation: pulse-ring 7s infinite alternate-reverse ease-in-out;
        }

        .reg-container {
            max-width: 1200px;
            margin: 0 auto;
            display: grid;
            grid-template-columns: 1fr 1.15fr;
            gap: 4rem;
            align-items: center;
            position: relative;
            z-index: 2;
        }

        .reg-info-col {
            display: flex;
            flex-direction: column;
            gap: 1.5rem;
        }

        .reg-badge {
            display: inline-flex;
            align-items: center;
            gap: 8px;
            padding: 0.45rem 1.1rem;
            background: rgba(168, 85, 247, 0.12);
            color: #c084fc;
            border: 1px solid rgba(168, 85, 247, 0.35);
            border-radius: 50px;
            font-size: 0.85rem;
            font-weight: 700;
            letter-spacing: 0.5px;
            width: fit-content;
        }

        .reg-badge-dot {
            width: 8px;
            height: 8px;
            border-radius: 50%;
            background-color: #ec4899;
            box-shadow: 0 0 10px #ec4899;
        }

        .reg-info-col h2 {
            font-size: 2.8rem;
            font-weight: 800;
            line-height: 1.15;
            color: #ffffff;
            font-family: 'Outfit', sans-serif;
        }

        .reg-info-col p.reg-lead {
            font-size: 1.05rem;
            color: #94a3b8;
            line-height: 1.7;
        }

        .reg-features {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 1rem;
            margin-top: 0.5rem;
        }

        .reg-feature-item {
            background: rgba(18, 18, 28, 0.7);
            border: 1px solid rgba(255, 255, 255, 0.08);
            border-radius: 16px;
            padding: 1rem 1.2rem;
            display: flex;
            align-items: center;
            gap: 12px;
            transition: all 0.3s ease;
        }

        .reg-feature-item:hover {
            border-color: rgba(168, 85, 247, 0.4);
            transform: translateY(-2px);
        }

        .reg-feature-icon {
            width: 36px;
            height: 36px;
            border-radius: 10px;
            display: flex;
            align-items: center;
            justify-content: center;
            flex-shrink: 0;
            background: rgba(168, 85, 247, 0.15);
            color: #c084fc;
        }

        .reg-feature-text {
            font-size: 0.88rem;
            font-weight: 600;
            color: #e2e8f0;
        }

        .reg-stats-mini {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 1rem;
            padding-top: 1.5rem;
            border-top: 1px solid rgba(255, 255, 255, 0.1);
        }

        .reg-stat-mini h4 {
            font-size: 1.8rem;
            font-weight: 800;
            color: #ffffff;
            font-family: 'Outfit', sans-serif;
        }

        .reg-stat-mini p {
            font-size: 0.8rem;
            color: #94a3b8;
            margin-top: 2px;
        }

        /* --- Kartu Formulir Glassmorphism --- */
        .reg-card {
            background: rgba(22, 18, 38, 0.78);
            backdrop-filter: blur(20px);
            -webkit-backdrop-filter: blur(20px);
            border: 1px solid rgba(255, 255, 255, 0.12);
            box-shadow: 0 25px 60px rgba(0, 0, 0, 0.6), 0 0 35px rgba(168, 85, 247, 0.18);
            border-radius: 28px;
            padding: 2.5rem;
            position: relative;
        }

        .reg-card-glow {
            position: absolute;
            inset: -4px;
            background: linear-gradient(135deg, rgba(168, 85, 247, 0.3), rgba(236, 72, 153, 0.2), rgba(6, 182, 212, 0.3));
            border-radius: 32px;
            filter: blur(20px);
            z-index: -1;
            opacity: 0.5;
            pointer-events: none;
        }

        .reg-card-header {
            margin-bottom: 1.8rem;
        }

        .reg-card-header h3 {
            font-size: 1.65rem;
            font-weight: 800;
            color: #ffffff;
            margin-bottom: 0.3rem;
            font-family: 'Outfit', sans-serif;
        }

        .reg-card-header p {
            font-size: 0.88rem;
            color: #94a3b8;
        }

        .reg-form {
            display: flex;
            flex-direction: column;
            gap: 1.15rem;
        }

        .reg-input-group {
            display: flex;
            flex-direction: column;
            gap: 0.45rem;
        }

        .reg-input-row {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 1rem;
        }

        .reg-label {
            font-size: 0.85rem;
            font-weight: 600;
            color: #cbd5e1;
        }

        .reg-req {
            color: #ec4899;
            font-weight: 700;
        }

        .reg-input-wrapper {
            position: relative;
            display: flex;
            align-items: center;
        }

        .reg-input-icon {
            position: absolute;
            left: 1rem;
            color: #64748b;
            width: 18px;
            height: 18px;
            pointer-events: none;
        }

        .reg-input {
            width: 100%;
            padding: 0.82rem 1rem 0.82rem 2.85rem;
            background-color: rgba(10, 8, 20, 0.88);
            border: 1px solid rgba(168, 85, 247, 0.28);
            border-radius: 12px;
            color: #f8fafc;
            font-size: 0.9rem;
            outline: none;
            transition: all 0.25s ease;
            font-family: inherit;
        }

        .reg-input::placeholder {
            color: #64748b;
        }

        .reg-input:focus {
            border-color: #a855f7;
            box-shadow: 0 0 0 3px rgba(168, 85, 247, 0.28);
            background-color: rgba(14, 10, 28, 0.95);
        }

        .reg-select {
            appearance: none;
            -webkit-appearance: none;
            cursor: pointer;
            background-image: url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%23a855f7' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='M6 8l4 4 4-4'/%3e%3c/svg%3e");
            background-position: right 1rem center;
            background-repeat: no-repeat;
            background-size: 1.4em 1.4em;
            padding-right: 2.5rem;
        }

        .reg-select option {
            background-color: #121020;
            color: #f1f5f9;
        }

        .reg-textarea {
            width: 100%;
            padding: 0.85rem 1rem;
            background-color: rgba(10, 8, 20, 0.88);
            border: 1px solid rgba(168, 85, 247, 0.28);
            border-radius: 12px;
            color: #f8fafc;
            font-size: 0.9rem;
            outline: none;
            transition: all 0.25s ease;
            resize: none;
            font-family: inherit;
        }

        .reg-textarea::placeholder {
            color: #64748b;
        }

        .reg-textarea:focus {
            border-color: #a855f7;
            box-shadow: 0 0 0 3px rgba(168, 85, 247, 0.28);
            background-color: rgba(14, 10, 28, 0.95);
        }

        .reg-btn-submit {
            margin-top: 0.5rem;
            width: 100%;
            padding: 1rem 1.5rem;
            background: linear-gradient(135deg, #a855f7, #ec4899);
            border: none;
            border-radius: 14px;
            color: #ffffff;
            font-weight: 700;
            font-size: 1rem;
            cursor: pointer;
            box-shadow: 0 10px 25px rgba(168, 85, 247, 0.35);
            transition: all 0.3s ease;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 10px;
            font-family: inherit;
        }

        .reg-btn-submit:hover:not(:disabled) {
            transform: translateY(-2px);
            box-shadow: 0 14px 30px rgba(236, 72, 153, 0.45);
        }

        .reg-btn-submit:disabled {
            opacity: 0.75;
            cursor: not-allowed;
        }

        .spin-icon {
            animation: spin 1s linear infinite;
        }

        @keyframes spin {
            100% { transform: rotate(360deg); }
        }

        .reg-alert {
            margin-top: 1.3rem;
            padding: 1.1rem 1.3rem;
            border-radius: 14px;
            display: none;
            align-items: flex-start;
            gap: 12px;
            font-size: 0.9rem;
            line-height: 1.5;
            animation: fadeIn 0.4s ease;
        }

        .reg-alert-success {
            background: rgba(16, 185, 129, 0.12);
            border: 1px solid rgba(16, 185, 129, 0.4);
            color: #34d399;
        }

        .reg-alert-error {
            background: rgba(244, 63, 94, 0.12);
            border: 1px solid rgba(244, 63, 94, 0.4);
            color: #fb7185;
        }

        @media (max-width: 992px) {
            .reg-container {
                grid-template-columns: 1fr;
                gap: 3rem;
            }
            .reg-info-col {
                text-align: center;
                align-items: center;
            }
            .reg-info-col h2 {
                font-size: 2.2rem;
            }
            .reg-features {
                width: 100%;
                max-width: 480px;
            }
            .reg-stats-mini {
                width: 100%;
                max-width: 480px;
            }
        }

        @media (max-width: 640px) {
            .reg-input-row {
                grid-template-columns: 1fr;
                gap: 1.15rem;
            }
            .reg-features {
                grid-template-columns: 1fr;
            }
            .reg-card {
                padding: 1.8rem 1.4rem;
            }
        }
`;
html = html.replace('</style>', `${cssInjection}\n    </style>`);

// 3. INJECT IN NAVBAR: Add "Pendaftaran" link and button
const navLinkOld = '<li><a href="#program">Program & Divisi</a></li>';
const navLinkNew = `<li><a href="#program">Program & Divisi</a></li>\n                <li><a href="#pendaftaran" style="color: #00f0ff; font-weight: 700;">📝 Pendaftaran</a></li>`;
html = html.replace(navLinkOld, navLinkNew);

// Replace header CTA button
const headerCtaOld = '<li><a href="#kontak" class="btn btn-primary" style="color: #fff; padding: 0.6rem 1.5rem;">Hubungi Kami</a></li>';
const headerCtaNew = `<li><a href="#pendaftaran" class="btn btn-primary" style="background: linear-gradient(135deg, #a855f7, #ec4899); border:none; color: #fff; padding: 0.6rem 1.4rem; border-radius: 50px; font-weight: 600; box-shadow: 0 4px 15px rgba(168, 85, 247, 0.4);">Daftar Online 🚀</a></li>`;
html = html.replace(headerCtaOld, headerCtaNew);

// 4. INJECT IN HERO SECTION: Add "Daftar Sekarang" button
const heroActionsOld = `<div class="hero-actions">
                    <a href="#kontak" class="btn btn-primary">Hubungi Kami 💬</a>
                    <a href="#tentang" class="btn btn-secondary">Pelajari Lebih Lanjut</a>
                </div>`;
const heroActionsNew = `<div class="hero-actions">
                    <a href="#pendaftaran" class="btn btn-primary" style="background: linear-gradient(135deg, #a855f7, #ec4899); border:none; box-shadow: 0 4px 20px rgba(168, 85, 247, 0.45); font-weight:700;">Daftar Sekarang 🚀</a>
                    <a href="#program" class="btn btn-secondary">Lihat Divisi</a>
                    <a href="#kontak" class="btn btn-secondary" style="border-color: rgba(255,255,255,0.2);">Hubungi Kami</a>
                </div>`;
html = html.replace(heroActionsOld, heroActionsNew);

// 5. INJECT SECTION #pendaftaran: Place right after Program & Divisi section
const sectionRegistration = `
    <!-- ========================================== -->
    <!-- PENDAFTARAN ONLINE SECTION                 -->
    <!-- ========================================== -->
    <section id="pendaftaran" class="registration-section">
        <div class="reg-container">
            <!-- Kolom Kiri: Hero Info Pendaftaran -->
            <div class="reg-info-col">
                <div class="reg-badge">
                    <span class="reg-badge-dot"></span>
                    <span>OPEN RECRUITMENT 2026/2027</span>
                </div>
                <h2>
                    Wujudkan Potensi <br>
                    <span style="background: linear-gradient(135deg, #a855f7 0%, #ec4899 50%, #00f0ff 100%); -webkit-background-clip: text; -webkit-text-fill-color: transparent;">Generasi Digital</span>
                </h2>
                <p class="reg-lead">
                    Bergabunglah bersama <strong>Information Technology Club (ITC)</strong> SMA Negeri 1 Rengasdengklok. Asah keahlian koding, cyber security, dan desain grafis Anda bersama komunitas teknologi terdepan di sekolah.
                </p>

                <!-- Fitur Keunggulan -->
                <div class="reg-features">
                    <div class="reg-feature-item">
                        <div class="reg-feature-icon">
                            <i data-lucide="terminal" style="width:20px; height:20px;"></i>
                        </div>
                        <span class="reg-feature-text">Praktik Koding & Tech Pro</span>
                    </div>
                    <div class="reg-feature-item">
                        <div class="reg-feature-icon" style="background:rgba(6, 182, 212, 0.15); color:#22d3ee;">
                            <i data-lucide="award" style="width:20px; height:20px;"></i>
                        </div>
                        <span class="reg-feature-text">Persiapan Lomba & Portofolio</span>
                    </div>
                    <div class="reg-feature-item">
                        <div class="reg-feature-icon" style="background:rgba(236, 72, 153, 0.15); color:#f472b6;">
                            <i data-lucide="palette" style="width:20px; height:20px;"></i>
                        </div>
                        <span class="reg-feature-text">Kreativitas Desain & UI/UX</span>
                    </div>
                    <div class="reg-feature-item">
                        <div class="reg-feature-icon" style="background:rgba(168, 85, 247, 0.15); color:#c084fc;">
                            <i data-lucide="users" style="width:20px; height:20px;"></i>
                        </div>
                        <span class="reg-feature-text">Relasi Komunitas Positif</span>
                    </div>
                </div>

                <!-- Statistik Mini -->
                <div class="reg-stats-mini">
                    <div class="reg-stat-mini">
                        <h4>150+</h4>
                        <p>Anggota Aktif</p>
                    </div>
                    <div class="reg-stat-mini">
                        <h4 style="color:#a855f7;">3</h4>
                        <p>Divisi Spesialis</p>
                    </div>
                    <div class="reg-stat-mini">
                        <h4 style="color:#00f0ff;">20+</h4>
                        <p>Proyek & Event</p>
                    </div>
                </div>
            </div>

            <!-- Kolom Kanan: Formulir Glassmorphism -->
            <div class="reg-card">
                <div class="reg-card-glow"></div>
                <div class="reg-card-header">
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.3rem;">
                        <h3>Formulir Pendaftaran</h3>
                        <span style="font-size:0.75rem; padding:0.25rem 0.75rem; border-radius:50px; background:rgba(168,85,247,0.18); color:#c084fc; border:1px solid rgba(168,85,247,0.3); font-weight:600;">Reguler</span>
                    </div>
                    <p>Isi data diri Anda dengan lengkap dan benar.</p>
                </div>

                <form id="registrationForm" class="reg-form">
                    <!-- 1. Nama Lengkap -->
                    <div class="reg-input-group">
                        <label for="inputNama" class="reg-label">Nama Lengkap <span class="reg-req">*</span></label>
                        <div class="reg-input-wrapper">
                            <i data-lucide="user" class="reg-input-icon"></i>
                            <input type="text" id="inputNama" name="Nama" required placeholder="Contoh: Muhammad Rizky" class="reg-input">
                        </div>
                    </div>

                    <!-- 2. NIS/NISN & 3. Kelas (Grid 2 Kolom) -->
                    <div class="reg-input-row">
                        <div class="reg-input-group">
                            <label for="inputNIS" class="reg-label">NIS / NISN <span class="reg-req">*</span></label>
                            <div class="reg-input-wrapper">
                                <i data-lucide="hash" class="reg-input-icon"></i>
                                <input type="number" id="inputNIS" name="NIS" required placeholder="123456" class="reg-input">
                            </div>
                        </div>
                        <div class="reg-input-group">
                            <label for="selectKelas" class="reg-label">Kelas <span class="reg-req">*</span></label>
                            <div class="reg-input-wrapper">
                                <i data-lucide="graduation-cap" class="reg-input-icon"></i>
                                <select id="selectKelas" name="Kelas" required class="reg-input reg-select">
                                    <option value="" disabled selected>Pilih Kelas</option>
                                    <option value="Kelas X">Kelas X</option>
                                    <option value="Kelas XI">Kelas XI</option>
                                    <option value="Kelas XII">Kelas XII</option>
                                </select>
                            </div>
                        </div>
                    </div>

                    <!-- 4. Email & 5. WhatsApp (Grid 2 Kolom) -->
                    <div class="reg-input-row">
                        <div class="reg-input-group">
                            <label for="inputEmail" class="reg-label">Email Aktif <span class="reg-req">*</span></label>
                            <div class="reg-input-wrapper">
                                <i data-lucide="mail" class="reg-input-icon"></i>
                                <input type="email" id="inputEmail" name="Email" required placeholder="nama@gmail.com" class="reg-input">
                            </div>
                        </div>
                        <div class="reg-input-group">
                            <label for="inputWA" class="reg-label">Nomor WhatsApp <span class="reg-req">*</span></label>
                            <div class="reg-input-wrapper">
                                <i data-lucide="phone" class="reg-input-icon"></i>
                                <input type="number" id="inputWA" name="WA" required placeholder="0812xxxx" class="reg-input">
                            </div>
                        </div>
                    </div>

                    <!-- 6. Peminatan Divisi -->
                    <div class="reg-input-group">
                        <label for="selectDivisi" class="reg-label">Peminatan Divisi <span class="reg-req">*</span></label>
                        <div class="reg-input-wrapper">
                            <i data-lucide="layers" class="reg-input-icon"></i>
                            <select id="selectDivisi" name="Divisi" required class="reg-input reg-select">
                                <option value="" disabled selected>Pilih Peminatan Divisi...</option>
                                <option value="Programming">Programming (Software Engineering)</option>
                                <option value="Office">Office & Cyber Security</option>
                                <option value="Desain Grafis">Desain Grafis & Multimedia</option>
                            </select>
                        </div>
                    </div>

                    <!-- 7. Alasan Bergabung -->
                    <div class="reg-input-group">
                        <label for="textareaAlasan" class="reg-label">Alasan Bergabung <span class="reg-req">*</span></label>
                        <textarea id="textareaAlasan" name="Alasan" rows="3" required placeholder="Ceritakan motivasi singkat Anda bergabung dengan ITC SMAN 1 Rengasdengklok..." class="reg-textarea"></textarea>
                    </div>

                    <!-- Tombol Submit -->
                    <button type="submit" id="submitBtn" class="reg-btn-submit">
                        <span id="btnText" style="display:inline-flex; align-items:center; gap:8px;">
                            <span>Kirim Pendaftaran</span>
                            <i data-lucide="rocket" style="width:18px; height:18px;"></i>
                        </span>
                        <span id="btnLoading" style="display:none; align-items:center; gap:8px;">
                            <i data-lucide="loader-2" class="spin-icon" style="width:18px; height:18px;"></i>
                            <span>Memproses...</span>
                        </span>
                    </button>
                </form>

                <!-- Notifikasi Berhasil -->
                <div id="alertSuccess" class="reg-alert reg-alert-success">
                    <i data-lucide="check-circle-2" style="width:24px; height:24px; flex-shrink:0;"></i>
                    <div>
                        <strong style="display:block; margin-bottom:2px;">Pendaftaran Berhasil!</strong>
                        <span>Data pendaftaran Anda telah tersimpan. Silakan cek WhatsApp atau Email Anda secara berkala untuk informasi tahapan selanjutnya.</span>
                    </div>
                </div>

                <!-- Notifikasi Gagal -->
                <div id="alertError" class="reg-alert reg-alert-error">
                    <i data-lucide="alert-triangle" style="width:24px; height:24px; flex-shrink:0;"></i>
                    <div>
                        <strong style="display:block; margin-bottom:2px;">Gagal Mengirim!</strong>
                        <span>Terjadi kesalahan saat menghubungkan ke server Google Sheets. Periksa koneksi internet Anda dan coba lagi beberapa saat lagi.</span>
                    </div>
                </div>
            </div>
        </div>
    </section>
`;

const afterProgramTarget = '</section>\n\n    <!-- ========================================== -->\n    <!-- GALERI KEGIATAN & KARYA';
if (html.includes(afterProgramTarget)) {
    html = html.replace(afterProgramTarget, `</section>\n\n${sectionRegistration}\n    <!-- ========================================== -->\n    <!-- GALERI KEGIATAN & KARYA`);
} else {
    // Fallback: search for </section>\n    <!-- ========================================== -->\n    <!-- GALERI
    const altTarget = '<!-- GALERI KEGIATAN & KARYA';
    html = html.replace(altTarget, `${sectionRegistration}\n\n    <!-- GALERI KEGIATAN & KARYA`);
}

// 6. INJECT IN FOOTER: Add "Pendaftaran Online" link in Navigasi
const footerNavOld = '<li><a href="#program">Program & Divisi</a></li>';
const footerNavNew = `<li><a href="#program">Program & Divisi</a></li>\n                    <li><a href="#pendaftaran">Pendaftaran Online</a></li>`;
html = html.replace(footerNavOld, footerNavNew);

// 7. INJECT IN SCRIPT: Google Sheets Form Handler & Lucide Init
const scriptInjection = `
        // ==============================================================
        // --- 8. LOGIKA PENDAFTARAN ONLINE (GOOGLE APPS SCRIPT BACKEND) -
        // ==============================================================
        const scriptURL = 'PASTE_URL_GOOGLE_APPS_SCRIPT_DISINI';

        const regForm = document.getElementById('registrationForm');
        const regSubmitBtn = document.getElementById('submitBtn');
        const regBtnText = document.getElementById('btnText');
        const regBtnLoading = document.getElementById('btnLoading');
        const regAlertSuccess = document.getElementById('alertSuccess');
        const regAlertError = document.getElementById('alertError');

        if (regForm) {
            regForm.addEventListener('submit', function (e) {
                e.preventDefault();

                // Sembunyikan alert sebelumnya
                regAlertSuccess.style.display = 'none';
                regAlertError.style.display = 'none';

                // Tampilkan loading state pada tombol
                regSubmitBtn.disabled = true;
                regBtnText.style.display = 'none';
                regBtnLoading.style.display = 'inline-flex';

                // Siapkan data formulir
                const formData = new FormData(regForm);
                formData.append('SubmittedAt', new Date().toLocaleString('id-ID'));

                // Kirim request POST ke Web App Google Apps Script
                fetch(scriptURL, { 
                    method: 'POST', 
                    body: formData 
                })
                .then(response => {
                    regForm.reset();
                    regAlertSuccess.style.display = 'flex';
                    regAlertSuccess.scrollIntoView({ behavior: 'smooth', block: 'center' });
                })
                .catch(error => {
                    console.error('Submission error:', error);
                    regAlertError.style.display = 'flex';
                    regAlertError.scrollIntoView({ behavior: 'smooth', block: 'center' });
                })
                .finally(() => {
                    regSubmitBtn.disabled = false;
                    regBtnText.style.display = 'inline-flex';
                    regBtnLoading.style.display = 'none';
                    if (window.lucide) {
                        setTimeout(() => lucide.createIcons(), 100);
                    }
                });
            });
        }

        // Inisialisasi Lucide Icons
        if (window.lucide) {
            lucide.createIcons();
        }
`;
html = html.replace('</script>\n</body>', `${scriptInjection}\n    </script>\n</body>`);

// Write final updated index.html
const outputTarget = path.join(__dirname, '..', 'index.html');
fs.writeFileSync(outputTarget, html, 'utf8');
console.log('Successfully generated index.html with registration section integrated!');
