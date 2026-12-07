/**
 * ==============================================================================
 * MODUL TEMPLATE EMAIL HTML RESMI - ITC SMAN 1 RENGASDENGKLOK
 * Akun Pengirim Resmi: itclub.smansar@gmail.com
 * Domain Web: https://itc-sman1-rengasdengklok.web.app/
 * ==============================================================================
 * Arsitektur Desain:
 * - 100% Table-based Layout dengan Inline CSS (kompatibel penuh Gmail HP & Desktop)
 * - Logo PNG Resmi (https://itc-sman1-rengasdengklok.web.app/favicon.png)
 * - Fungsi sanitasi XSS escapeHtml() pada setiap parameter dinamis
 * - Preheader tersembunyi untuk tampilan preview notifikasi di smartphone
 * ==============================================================================
 */

/**
 * Sanitasi karakter khusus HTML untuk mencegah Cross-Site Scripting (XSS) pada render email
 */
function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/**
 * Helper pembuat preheader tak terlihat pada badan email
 */
function buildPreheader(text) {
  return '<div style="display:none;font-size:1px;color:#ffffff;line-height:1px;max-height:0px;max-width:0px;opacity:0;overflow:hidden;mso-hide:all;">' +
    escapeHtml(text) +
    '</div>';
}

function sanitizeEmailUrl(rawUrl, fallbackUrl) {
  var val = String(rawUrl || '').trim();
  if (/^https:\/\//i.test(val)) return val;
  return fallbackUrl;
}

/**
 * ==============================================================================
 * TEMPLATE 1: BUKTI REGISTRASI PENDAFTAR BARU
 * Dikirim otomatis ke email siswa saat submit formulir pendaftaran
 * ==============================================================================
 */
function renderEmailBuktiPendaftaran(data) {
  const idPendaftaran = escapeHtml(data.idPendaftaran || data.id_pendaftaran || 'ITC-2026-REG');
  const nama = escapeHtml(data.namaLengkap || data.nama || 'Calon Anggota');
  const nis = escapeHtml(data.nis || '-');
  const kelas = escapeHtml(data.kelas || '-');
  const wa = escapeHtml(data.nomorWhatsApp || data.wa || '-');
  const divisi = escapeHtml(data.divisiPilihan || data.divisi || 'Programming');
  const waktu = escapeHtml(data.waktuPendaftaran || data.waktu || new Date().toLocaleString('id-ID'));
  const tahunAjaran = escapeHtml(data.tahunAjaran || data.tahun_ajaran || '2026/2027');
  const waGroupUrl = sanitizeEmailUrl(
    data.tautanGrupWA || data.wa_group_url,
    'https://chat.whatsapp.com/E7uLdcaaXvP9DrygL6bOog'
  );
  const logoUrl = 'https://itc-sman1-rengasdengklok.web.app/favicon.png';
  const webUrl = 'https://itc-sman1-rengasdengklok.web.app/';

  const preheader = buildPreheader('Selamat! Pendaftaran Anda di ITC SMAN 1 Rengasdengklok berhasil dicatat. Segera gabung grup WhatsApp divisi ' + divisi);

  return preheader + `
<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Bukti Pendaftaran ITC</title>
</head>
<body style="margin:0;padding:0;background-color:#0b0c16;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%;">
  <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color:#0b0c16;padding:25px 10px;">
    <tr>
      <td align="center">
        <!-- Kontainer Utama (Maks 600px) -->
        <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="max-width:600px;background-color:#131525;border-radius:20px;overflow:hidden;border:1px solid #2d006b;box-shadow:0 15px 35px rgba(0,0,0,0.6);">
          
          <!-- Header Tech Navy -->
          <tr>
            <td style="background:linear-gradient(135deg,#0f172a 0%,#1e1b4b 50%,#2d006b 100%);padding:35px 30px;text-align:center;border-bottom:2px solid #00f0ff;">
              <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0">
                <tr>
                  <td align="center">
                    <img src="${logoUrl}" alt="Logo ITC" width="64" height="64" style="display:block;border-radius:14px;border:2px solid #00f0ff;margin-bottom:15px;background-color:#2d006b;">
                  </td>
                </tr>
                <tr>
                  <td align="center">
                    <span style="display:inline-block;padding:5px 16px;background-color:rgba(0,240,255,0.12);border:1px solid #00f0ff;border-radius:30px;color:#00f0ff;font-size:12px;font-weight:700;letter-spacing:1px;text-transform:uppercase;margin-bottom:10px;">
                      ⚡ OPEN RECRUITMENT ${tahunAjaran}
                    </span>
                    <h1 style="color:#ffffff;font-size:24px;font-weight:800;margin:0 0 8px 0;letter-spacing:-0.5px;">Pendaftaran Berhasil Dicatat!</h1>
                    <p style="color:#94a3b8;font-size:14px;margin:0;line-height:1.5;">Information Technology Club • SMA Negeri 1 Rengasdengklok</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Konten Utama -->
          <tr>
            <td style="padding:32px 30px;">
              <!-- Sapaan Personal -->
              <p style="color:#e2e8f0;font-size:16px;line-height:1.6;margin:0 0 20px 0;">
                Halo <strong>${nama}</strong>,<br>
                Terima kasih telah mendaftar menjadi bagian dari keluarga besar <strong>ITC SMAN 1 Rengasdengklok</strong>. Formulir registrasi Anda telah berhasil divalidasi dan disimpan di sistem database resmi kami.
              </p>

              <!-- Kotak Status Hijau Neon -->
              <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color:rgba(16,185,129,0.1);border:1px solid #10b981;border-radius:14px;margin-bottom:25px;">
                <tr>
                  <td style="padding:16px 20px;">
                    <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0">
                      <tr>
                        <td width="30" valign="middle">
                          <span style="display:inline-block;width:24px;height:24px;background-color:#10b981;border-radius:50%;color:#ffffff;text-align:center;line-height:24px;font-weight:bold;font-size:14px;">✓</span>
                        </td>
                        <td valign="middle" style="padding-left:10px;">
                          <div style="color:#34d399;font-weight:700;font-size:14px;">STATUS: TERDAFTAR SECARA RESMI</div>
                          <div style="color:#a7f3d0;font-size:12px;margin-top:2px;">ID Registrasi: <strong style="font-family:Courier,monospace;letter-spacing:0.5px;">${idPendaftaran}</strong></div>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <!-- Tabel Ringkasan Biodata Siswa -->
              <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color:#0b0d1a;border:1px solid #1e2238;border-radius:14px;margin-bottom:25px;">
                <tr>
                  <td style="padding:18px 20px;">
                    <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0">
                      <tr>
                        <td style="color:#64748b;font-size:13px;padding:6px 0;width:40%;">Waktu Pendaftaran</td>
                        <td style="color:#f1f5f9;font-size:13px;padding:6px 0;font-weight:600;">: ${waktu}</td>
                      </tr>
                      <tr>
                        <td style="color:#64748b;font-size:13px;padding:6px 0;">NIS / NISN</td>
                        <td style="color:#f1f5f9;font-size:13px;padding:6px 0;font-weight:600;">: ${nis}</td>
                      </tr>
                      <tr>
                        <td style="color:#64748b;font-size:13px;padding:6px 0;">Kelas Saat Ini</td>
                        <td style="color:#f1f5f9;font-size:13px;padding:6px 0;font-weight:600;">: ${kelas}</td>
                      </tr>
                      <tr>
                        <td style="color:#64748b;font-size:13px;padding:6px 0;">Nomor WhatsApp</td>
                        <td style="color:#f1f5f9;font-size:13px;padding:6px 0;font-weight:600;">: ${wa}</td>
                      </tr>
                      <tr>
                        <td style="color:#64748b;font-size:13px;padding:6px 0;">Divisi Spesialisasi</td>
                        <td style="color:#00f0ff;font-size:13px;padding:6px 0;font-weight:700;">: ${divisi}</td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <!-- Langkah Selanjutnya & Tombol Gabung Grup WhatsApp Divisi -->
              <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="background:linear-gradient(135deg,#1e1b4b 0%,#2d006b 100%);border:1px solid #5e00c3;border-radius:16px;margin-bottom:25px;">
                <tr>
                  <td style="padding:24px 20px;text-align:center;">
                    <h3 style="color:#ffffff;font-size:17px;font-weight:700;margin:0 0 8px 0;">🚨 LANGKAH WAJIB BERIKUTNYA</h3>
                    <p style="color:#cbd5e1;font-size:13px;line-height:1.5;margin:0 0 20px 0;">
                      Silakan langsung bergabung ke dalam <strong>Grup WhatsApp Resmi Divisi ${divisi}</strong> untuk koordinasi pengumuman jadwal pengarahan perdana dan pembagian materi:
                    </p>
                    <table role="presentation" border="0" cellspacing="0" cellpadding="0" align="center">
                      <tr>
                        <td align="center" style="border-radius:50px;background:linear-gradient(135deg,#25D366,#128C7E);box-shadow:0 6px 20px rgba(37,211,102,0.4);">
                          <a href="${waGroupUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:14px 30px;color:#ffffff;font-size:14px;font-weight:700;text-decoration:none;border-radius:50px;letter-spacing:0.5px;">
                            💬 Gabung Grup WA Divisi ${divisi}
                          </a>
                        </td>
                      </tr>
                    </table>
                    <p style="color:#94a3b8;font-size:11px;margin:15px 0 0 0;">
                      Jika tombol di atas tidak dapat diklik, salin tautan berikut:<br>
                      <a href="${waGroupUrl}" target="_blank" style="color:#00f0ff;text-decoration:underline;word-break:break-all;">${waGroupUrl}</a>
                    </p>
                  </td>
                </tr>
              </table>

              <!-- Callout Kuning Info Jadwal Ekskul -->
              <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color:rgba(245,158,11,0.08);border:1px solid #f59e0b;border-radius:14px;margin-bottom:25px;">
                <tr>
                  <td style="padding:16px 20px;">
                    <div style="color:#fbbf24;font-weight:700;font-size:13px;margin-bottom:4px;">📅 Jadwal Kegiatan Rutin ITC:</div>
                    <div style="color:#fde68a;font-size:12px;line-height:1.6;">
                      Setiap hari <strong>Rabu & Kamis</strong> sepulang sekolah (pukul 15.30 WIB - selesai), bertempat di <strong>Lab Komputer SMAN 1 Rengasdengklok</strong>. Pastikan membawa semangat belajar!
                    </div>
                  </td>
                </tr>
              </table>

              <p style="color:#94a3b8;font-size:13px;line-height:1.6;margin:0;">
                Jika Anda memiliki kendala teknis atau pertanyaan, silakan balas email ini atau hubungi Instagram resmi kami di <a href="https://www.instagram.com/itclub_sman1rdk" target="_blank" style="color:#00f0ff;text-decoration:none;">@itclub_sman1rdk</a>.
              </p>
            </td>
          </tr>

          <!-- Footer Resmi -->
          <tr>
            <td style="background-color:#080911;padding:25px 30px;text-align:center;border-top:1px solid #1e2238;">
              <p style="color:#64748b;font-size:12px;margin:0 0 8px 0;">
                <strong>Information Technology Club (ITC)</strong> • SMA Negeri 1 Rengasdengklok<br>
                Jl. Raya Kutagandok, Kutawaluya, Kabupaten Karawang, Jawa Barat 41358
              </p>
              <p style="color:#475569;font-size:11px;margin:0 0 10px 0;">
                Pembina: <strong>Yakub, S.Kom.</strong> | NPSN: <strong>20237379</strong> | Akreditasi: <strong>A</strong>
              </p>
              <p style="color:#64748b;font-size:11px;margin:0;">
                Email: <a href="mailto:itclub.smansar@gmail.com" style="color:#00f0ff;text-decoration:none;">itclub.smansar@gmail.com</a> &bull;
                Web: <a href="${webUrl}" target="_blank" style="color:#00f0ff;text-decoration:none;">itc-sman1-rengasdengklok.web.app</a>
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `;
}

/**
 * ==============================================================================
 * TEMPLATE 2: LAPORAN AUDIT PERUBAHAN MODE ADMIN (SECURITY DIFF REPORT)
 * Dikirim otomatis ke itclub.smansar@gmail.com setiap ada aktivitas simpan / rollback
 * ==============================================================================
 */
function renderEmailLaporanAudit(data) {
  const idLog = escapeHtml(data.id_log || 'LOG-' + Date.now());
  const aksi = escapeHtml(data.tipe_aksi || 'ADMIN_UPDATE');
  const aktor = escapeHtml(data.email_admin || 'itclub.smansar@gmail.com');
  const modul = escapeHtml(data.modul || 'Konten Website');
  const waktu = escapeHtml(data.waktu || new Date().toLocaleString('id-ID'));
  const ip = escapeHtml(data.ip || 'Client Browser');
  const diffRowsHtml = data.diff_rows_html || '<tr><td colspan="3" style="padding:12px;text-align:center;color:#94a3b8;">Tidak ada perubahan data terdeteksi.</td></tr>';
  const portalUrl = 'https://itc-sman1-rengasdengklok.web.app/#admin';
  const sheetsUrl = 'https://docs.google.com/spreadsheets/d/1bkFXH7A2DEfXgnLwPVG2m5S-ZTNOO54DIpucnX4S54Q/edit';
  const logoUrl = 'https://itc-sman1-rengasdengklok.web.app/favicon.png';

  const preheader = buildPreheader(`[AUDIT ${aksi}] Perubahan pada modul ${modul} oleh ${aktor} - Status: Tersinkron`);

  return preheader + `
<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Laporan Audit Perubahan Mode Admin</title>
</head>
<body style="margin:0;padding:0;background-color:#07080f;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%;">
  <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color:#07080f;padding:25px 10px;">
    <tr>
      <td align="center">
        <!-- Kontainer Utama (Maks 640px) -->
        <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="max-width:640px;background-color:#0f111e;border-radius:18px;overflow:hidden;border:1px solid #1e293b;box-shadow:0 20px 40px rgba(0,0,0,0.7);">
          
          <!-- Header Gelap Audit -->
          <tr>
            <td style="background-color:#090a14;padding:28px 30px;border-bottom:2px solid #38bdf8;">
              <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0">
                <tr>
                  <td>
                    <span style="display:inline-block;padding:4px 12px;background-color:rgba(56,189,248,0.12);border:1px solid #38bdf8;border-radius:20px;color:#38bdf8;font-size:11px;font-weight:700;letter-spacing:1px;text-transform:uppercase;margin-bottom:8px;">
                      🛡️ SECURITY & CMS AUDIT LOG
                    </span>
                    <h2 style="color:#ffffff;font-size:20px;font-weight:800;margin:0 0 4px 0;">Laporan Perubahan Mode Admin</h2>
                    <p style="color:#94a3b8;font-size:13px;margin:0;">ITC SMAN 1 Rengasdengklok Web Management Engine</p>
                  </td>
                  <td width="60" align="right" valign="top">
                    <img src="${logoUrl}" alt="ITC Logo" width="48" height="48" style="display:block;border-radius:10px;border:1px solid #38bdf8;">
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Metadata Perubahan -->
          <tr>
            <td style="padding:28px 30px;">
              <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color:#06070d;border:1px solid #1e2238;border-radius:12px;margin-bottom:25px;">
                <tr>
                  <td style="padding:16px 20px;">
                    <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0">
                      <tr>
                        <td style="color:#64748b;font-size:12px;padding:5px 0;width:35%;">ID Audit Log</td>
                        <td style="color:#f8fafc;font-size:12px;padding:5px 0;font-weight:700;font-family:Courier,monospace;">${idLog}</td>
                      </tr>
                      <tr>
                        <td style="color:#64748b;font-size:12px;padding:5px 0;">Jenis Aktivitas</td>
                        <td style="color:#38bdf8;font-size:12px;padding:5px 0;font-weight:700;">${aksi}</td>
                      </tr>
                      <tr>
                        <td style="color:#64748b;font-size:12px;padding:5px 0;">Akun Eksekutor</td>
                        <td style="color:#f8fafc;font-size:12px;padding:5px 0;font-weight:600;">${aktor}</td>
                      </tr>
                      <tr>
                        <td style="color:#64748b;font-size:12px;padding:5px 0;">Modul / Seksi</td>
                        <td style="color:#f8fafc;font-size:12px;padding:5px 0;font-weight:600;">${modul}</td>
                      </tr>
                      <tr>
                        <td style="color:#64748b;font-size:12px;padding:5px 0;">Waktu Eksekusi</td>
                        <td style="color:#f8fafc;font-size:12px;padding:5px 0;">${waktu} WIB</td>
                      </tr>
                      <tr>
                        <td style="color:#64748b;font-size:12px;padding:5px 0;">Status Sinkronisasi</td>
                        <td style="color:#4ade80;font-size:12px;padding:5px 0;font-weight:700;">🟢 Tersinkron ke Firebase & Google Sheets</td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <!-- Tabel Komparasi Data (Before vs After) -->
              <h4 style="color:#f1f5f9;font-size:14px;margin:0 0 12px 0;letter-spacing:0.5px;text-transform:uppercase;">
                📊 Rincian Komparasi Nilai (Diff Comparison)
              </h4>
              <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="border-collapse:collapse;width:100%;background-color:#06070d;border:1px solid #1e2238;border-radius:10px;overflow:hidden;margin-bottom:25px;">
                <thead>
                  <tr style="background-color:#141729;border-bottom:1px solid #1e2238;">
                    <th style="padding:10px 14px;text-align:left;color:#94a3b8;font-size:12px;font-weight:600;width:30%;">Field / Elemen</th>
                    <th style="padding:10px 14px;text-align:left;color:#f87171;font-size:12px;font-weight:600;width:35%;">Nilai Lama (Before)</th>
                    <th style="padding:10px 14px;text-align:left;color:#4ade80;font-size:12px;font-weight:600;width:35%;">Nilai Baru (After)</th>
                  </tr>
                </thead>
                <tbody>
                  ${diffRowsHtml}
                </tbody>
              </table>

              <!-- Peringatan Keamanan & Tombol Aksi Cepat -->
              <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color:rgba(239,68,68,0.08);border:1px solid #ef4444;border-radius:12px;margin-bottom:25px;">
                <tr>
                  <td style="padding:16px 20px;">
                    <div style="color:#fca5a5;font-weight:700;font-size:13px;margin-bottom:4px;">⚠️ Peringatan Audit Keamanan:</div>
                    <div style="color:#fecaca;font-size:12px;line-height:1.6;">
                      Jika aktivitas ini tidak dilakukan oleh pengurus resmi ITC, segera buka portal admin dan jalankan fitur <strong>Rollback 1-Klik</strong> untuk mengembalikan konfigurasi ke versi sebelumnya.
                    </div>
                  </td>
                </tr>
              </table>

              <!-- Tombol Cepat Portal Admin & Google Sheets -->
              <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0">
                <tr>
                  <td align="center">
                    <table role="presentation" border="0" cellspacing="0" cellpadding="0">
                      <tr>
                        <td style="border-radius:10px;background:linear-gradient(135deg,#2563eb,#1d4ed8);padding:0 8px;">
                          <a href="${portalUrl}" target="_blank" style="display:inline-block;padding:12px 22px;color:#ffffff;font-size:13px;font-weight:700;text-decoration:none;border-radius:10px;">
                            🔒 Buka Portal Admin & Rollback
                          </a>
                        </td>
                        <td width="12"></td>
                        <td style="border-radius:10px;background-color:#1e293b;padding:0 8px;">
                          <a href="${sheetsUrl}" target="_blank" style="display:inline-block;padding:12px 22px;color:#e2e8f0;font-size:13px;font-weight:600;text-decoration:none;border-radius:10px;">
                            📊 Buka Google Sheets ITC
                          </a>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

            </td>
          </tr>

          <!-- Footer Audit -->
          <tr>
            <td style="background-color:#06070d;padding:20px 30px;text-align:center;border-top:1px solid #1e293b;">
              <p style="color:#475569;font-size:11px;margin:0;">
                Log ini otomatis digenerate oleh sistem otomasi Google Apps Script ITC SMAN 1 Rengasdengklok.<br>
                Terkoneksi dengan akun pengurus resmi: <strong>itclub.smansar@gmail.com</strong>
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `;
}

/**
 * ==============================================================================
 * TEMPLATE 3: EMAIL PENGUMUMAN RAHASIA RESMI ITC (CONFIDENTIAL BROADCAST)
 * Dikirim perorangan ke siswa target seleksi / pengumuman penting
 * ==============================================================================
 */
function renderEmailPengumumanRahasia(data) {
  const nama = escapeHtml(data.namaLengkap || data.nama_lengkap || 'Siswa Peserta');
  const nis = escapeHtml(data.nis || '-');
  const kelas = escapeHtml(data.kelas || '-');
  const idPendaftaran = escapeHtml(data.idPendaftaran || data.id_pendaftaran || '-');
  const divisi = escapeHtml(data.divisiPilihan || data.divisi_pilihan || 'Programming');
  const statusSeleksi = escapeHtml(data.statusSeleksi || data.status_seleksi || 'LOLOS');
  const badgeCustom = escapeHtml(data.lencanaStatus || '');
  const kodeRahasia = escapeHtml(data.kodeRahasia || data.kode_rahasia || 'ITC-SEC-XXXX');
  const p1 = data.pesanParagraf1 ? '<p style="margin:0 0 10px 0;">' + escapeHtml(data.pesanParagraf1) + '</p>' : '';
  const p2 = data.pesanParagraf2 ? '<p style="margin:0 0 10px 0;">' + escapeHtml(data.pesanParagraf2) + '</p>' : '';
  let stepsHtml = '';
  if (Array.isArray(data.instruksiLangkah) && data.instruksiLangkah.length > 0) {
    stepsHtml = '<ol style="margin:10px 0 0 18px;padding:0;">' +
      data.instruksiLangkah.map(function(s) { return '<li style="margin-bottom:4px;">' + escapeHtml(s) + '</li>'; }).join('') +
      '</ol>';
  }
  const pesanKhusus = (p1 || p2 || stepsHtml)
    ? (p1 + p2 + stepsHtml)
    : (data.pesan_khusus_html || escapeHtml(data.pesan_khusus || 'Selamat, Anda dinyatakan lolos seleksi berkas calon anggota ITC SMAN 1 Rengasdengklok.'));
  const judulPengumuman = escapeHtml(data.judulPengumuman || data.judul_pengumuman || 'Pengumuman Hasil Seleksi Calon Anggota ITC');
  const ctaLabel = escapeHtml(data.teksTombolAksi || data.cta_label || 'Buka Portal Informasi');
  const ctaUrl = sanitizeEmailUrl(
    data.tautanAksiUtama || data.cta_url,
    'https://itc-sman1-rengasdengklok.web.app/'
  );
  const logoUrl = 'https://itc-sman1-rengasdengklok.web.app/favicon.png';

  const preheader = buildPreheader(`[PENGUMUMAN RAHASIA] ${judulPengumuman} untuk ${nama} (${nis}) - Kode Verifikasi: ${kodeRahasia}`);

  // Status Badge Color Generator
  let badgeBg = '#10b981';
  let badgeText = '#ffffff';
  let badgeTitle = badgeCustom || 'SELAMAT: ANDA LOLOS';
  if (statusSeleksi === 'BELUM_LOLOS' || statusSeleksi.toLowerCase() === 'tidak lolos') {
    badgeBg = '#ef4444';
    badgeTitle = badgeCustom || 'MOHON MAAF: BELUM LOLOS';
  } else if (statusSeleksi.toUpperCase() === 'CADANGAN') {
    badgeBg = '#f59e0b';
    badgeTitle = badgeCustom || 'STATUS: PESERTA CADANGAN';
  } else if (statusSeleksi === 'UNDANGAN_RAPAT') {
    badgeBg = '#3b82f6';
    badgeTitle = badgeCustom || 'UNDANGAN PERTEMUAN RESMI';
  }

  return preheader + `
<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${judulPengumuman}</title>
</head>
<body style="margin:0;padding:0;background-color:#0b0c16;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%;">
  <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color:#0b0c16;padding:25px 10px;">
    <tr>
      <td align="center">
        <!-- Kontainer Utama (Maks 600px) -->
        <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="max-width:600px;background-color:#121422;border-radius:20px;overflow:hidden;border:1px solid #332a5e;box-shadow:0 15px 35px rgba(0,0,0,0.6);">
          
          <!-- Header Amber/Gold Dark Tech -->
          <tr>
            <td style="background:linear-gradient(135deg,#0a0d18 0%,#1a1532 50%,#2d1b4e 100%);padding:32px 30px;border-bottom:2px solid #f59e0b;text-align:center;">
              <img src="${logoUrl}" alt="Logo ITC" width="60" height="60" style="display:block;border-radius:14px;border:2px solid #f59e0b;margin:0 auto 14px auto;">
              <span style="display:inline-block;padding:5px 16px;background-color:rgba(245,158,11,0.14);border:1px solid #f59e0b;border-radius:30px;color:#fcd34d;font-size:11px;font-weight:700;letter-spacing:1px;text-transform:uppercase;margin-bottom:8px;">
                🔒 PENGUMUMAN RESMI & RAHASIA • PERSONAL
              </span>
              <h2 style="color:#ffffff;font-size:22px;font-weight:800;margin:0 0 4px 0;">${judulPengumuman}</h2>
              <p style="color:#cbd5e1;font-size:13px;margin:0;">ITC SMA Negeri 1 Rengasdengklok</p>
            </td>
          </tr>

          <!-- Isi Surat Pengumuman -->
          <tr>
            <td style="padding:30px;">
              <p style="color:#e2e8f0;font-size:15px;line-height:1.6;margin:0 0 18px 0;">
                Yth. Rekan <strong>${nama}</strong>,<br>
                Berdasarkan hasil evaluasi dan rapat internal panitia seleksi Information Technology Club (ITC) SMA Negeri 1 Rengasdengklok, bersama ini kami sampaikan keputusan resmi untuk Anda:
              </p>

              <!-- Banner Status Keputusan -->
              <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color:#07080f;border:1px solid ${badgeBg};border-radius:14px;margin-bottom:22px;">
                <tr>
                  <td style="padding:16px 20px;text-align:center;">
                    <div style="display:inline-block;padding:4px 14px;background-color:${badgeBg};color:${badgeText};border-radius:20px;font-size:12px;font-weight:800;letter-spacing:0.5px;margin-bottom:6px;">
                      ${badgeTitle}
                    </div>
                    <div style="color:#f8fafc;font-size:13px;margin-top:4px;">
                      Divisi: <strong style="color:#00f0ff;">${divisi}</strong> &bull; Kelas: <strong>${kelas}</strong>
                    </div>
                  </td>
                </tr>
              </table>

              <!-- Kotak Token / Kode Rahasia Anti-Bocor -->
              <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color:#070913;border:1px dashed #f59e0b;border-radius:12px;margin-bottom:22px;">
                <tr>
                  <td style="padding:15px 20px;text-align:center;">
                    <div style="color:#94a3b8;font-size:11px;text-transform:uppercase;letter-spacing:1px;margin-bottom:4px;">
                      KODE VERIFIKASI IDENTITAS ANDA (JANGAN DIBAGIKAN)
                    </div>
                    <div style="color:#fbbf24;font-size:20px;font-weight:800;font-family:Courier,monospace;letter-spacing:2px;">
                      ${kodeRahasia}
                    </div>
                    <div style="color:#64748b;font-size:11px;margin-top:4px;">
                      Nomor Induk Siswa: ${nis} &bull; ID Registrasi: ${idPendaftaran}
                    </div>
                  </td>
                </tr>
              </table>

              <!-- Kotak Pesan Khusus dari Panitia -->
              <div style="background-color:#0a0c18;border-left:4px solid #38bdf8;padding:16px 18px;border-radius:4px 12px 12px 4px;margin-bottom:25px;color:#cbd5e1;font-size:14px;line-height:1.7;">
                ${pesanKhusus}
              </div>

              <!-- Tombol Aksi / Tindak Lanjut -->
              <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="margin-bottom:20px;">
                <tr>
                  <td align="center">
                    <table role="presentation" border="0" cellspacing="0" cellpadding="0">
                      <tr>
                        <td align="center" style="border-radius:50px;background:linear-gradient(135deg,#00f0ff,#0072ff);box-shadow:0 6px 20px rgba(0,240,255,0.3);">
                          <a href="${ctaUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:13px 32px;color:#000000;font-size:14px;font-weight:800;text-decoration:none;border-radius:50px;letter-spacing:0.5px;">
                            ${ctaLabel} &rarr;
                          </a>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <p style="color:#64748b;font-size:12px;line-height:1.5;margin:0;font-style:italic;">
                *Dokumen email ini bersifat rahasia dan diterbitkan khusus untuk nama yang tertera. Dilarang meneruskan atau menyebarluaskan isi email ini tanpa izin pengurus ITC SMAN 1 Rengasdengklok.
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color:#080911;padding:22px 30px;text-align:center;border-top:1px solid #1e2238;">
              <p style="color:#64748b;font-size:11px;margin:0 0 6px 0;">
                Information Technology Club (ITC) &bull; SMA Negeri 1 Rengasdengklok
              </p>
              <p style="color:#475569;font-size:11px;margin:0;">
                Email Resmi: <a href="mailto:itclub.smansar@gmail.com" style="color:#00f0ff;text-decoration:none;">itclub.smansar@gmail.com</a>
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `;
}

