/**
 * BroadcastEngine.gs - ITC SMAN 1 Rengasdengklok
 * Mesin Pengiriman Pengumuman Rahasia Massal (Confidential Mass Mailer)
 * Akun Pengirim Resmi: itclub.smansar@gmail.com
 *
 * FITUR:
 * 1. Zero Recipient Leak: Pengiriman individual murni 1-per-1 (tanpa To/CC/BCC massal).
 * 2. Idempotency Guard: Verifikasi ID_Kampanye_Terakhir & Status_Broadcast di tab Data_Pendaftar.
 * 3. Quota Safety Guard: Berhenti otomatis jika sisa kuota Gmail harian <= 15 email.
 * 4. Batching Control: Maksimal 40 email per satu sesi eksekusi untuk mencegah timeout script.
 * 5. Sanitasi Formula Injection & Template Engine dengan proteksi escapeHtml.
 */

/**
 * Mengirim broadcast pengumuman rahasia massal berdasarkan filter pendaftar.
 * @param {Object} params - Parameter payload pengiriman
 *   - secretToken: string (validasi token admin)
 *   - campaignId: string (ID unik kampanye, e.g. "CAMP-202611-01")
 *   - filterDivisi: string ("SEMUA" | "Programming" | "Office Professional" | "Desain Grafis & UI/UX")
 *   - filterStatusSeleksi: string ("SEMUA" | "Lolos" | "Cadangan" | "Tidak Lolos" | "Menunggu Review")
 *   - filterGelombang: string ("SEMUA" | "Gelombang 1" | "Gelombang 2")
 *   - judulPengumuman: string
 *   - lencanaStatus: string
 *   - headlineStatus: string
 *   - pesanParagraf1: string
 *   - pesanParagraf2: string
 *   - instruksiLangkah: Array<string>
 *   - tautanAksiUtama: string
 *   - teksTombolAksi: string
 *   - catatanPenting: string
 *   - generateKodeRahasia: boolean (jika true, auto-generate token akses personal)
 * @return {Object} Status eksekusi dan rincian ringkasan
 */
function kirimBroadcastPengumuman(params) {
  var lock = LockService.getScriptLock();
  try {
    var successLock = lock.tryLock(20000);
    if (!successLock) {
      return {
        success: false,
        message: "Server sedang memproses broadcast lain. Silakan coba 1 menit lagi."
      };
    }

    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheetPendaftar = ss.getSheetByName("Data_Pendaftar");
    var sheetAudit = ss.getSheetByName("Audit_Log");

    if (!sheetPendaftar) {
      return { success: false, message: "Tab Data_Pendaftar tidak ditemukan." };
    }

    var campaignId = String(params.campaignId || "").trim();
    if (!campaignId) {
      return { success: false, message: "ID Kampanye (campaignId) wajib diisi untuk keamanan idempotency." };
    }

    // Periksa sisa kuota email Gmail hari ini
    var remainingQuota = MailApp.getRemainingDailyQuota();
    var SAFE_QUOTA_RESERVE = 15; // Cadangan mutlak untuk pendaftar form baru
    if (remainingQuota <= SAFE_QUOTA_RESERVE) {
      return {
        success: false,
        message: "Sisa kuota harian Gmail akun (" + remainingQuota + ") berada di bawah batas aman (" + SAFE_QUOTA_RESERVE + "). Pengiriman broadcast dibatalkan."
      };
    }

    // Ambil data pendaftar (mulai baris 2)
    var lastRow = sheetPendaftar.getLastRow();
    if (lastRow < 2) {
      return { success: false, message: "Belum ada data pendaftar di tab Data_Pendaftar." };
    }

    // Dapatkan pemetaan header kolom
    var headers = sheetPendaftar.getRange(1, 1, 1, sheetPendaftar.getLastColumn()).getValues()[0];
    var colMap = {};
    for (var h = 0; h < headers.length; h++) {
      colMap[String(headers[h]).trim()] = h + 1; // 1-indexed
    }

    // Validasi kolom wajib
    var requiredCols = ["ID_Pendaftaran", "Nama_Lengkap", "NIS", "Kelas", "Email_Siswa", "Pilihan_Divisi"];
    for (var r = 0; r < requiredCols.length; r++) {
      if (!colMap[requiredCols[r]]) {
        return { success: false, message: "Kolom wajib '" + requiredCols[r] + "' tidak ditemukan di header tab Data_Pendaftar." };
      }
    }

    var dataRange = sheetPendaftar.getRange(2, 1, lastRow - 1, sheetPendaftar.getLastColumn());
    var values = dataRange.getValues();

    var targetSendList = [];
    var maxBatchSize = 40; // Batas batch per satu eksekusi
    var quotaAvailableForBroadcast = remainingQuota - SAFE_QUOTA_RESERVE;
    var maxSendAllowed = Math.min(maxBatchSize, quotaAvailableForBroadcast);

    var filterDivisi = String(params.filterDivisi || "SEMUA").trim().toLowerCase();
    var filterStatus = String(params.filterStatusSeleksi || "SEMUA").trim().toLowerCase();
    var filterGelombang = String(params.filterGelombang || "SEMUA").trim().toLowerCase();

    for (var i = 0; i < values.length; i++) {
      var rowNum = i + 2;
      var row = values[i];

      var idPendaftar = String(row[colMap["ID_Pendaftaran"] - 1] || "").trim();
      var nama = String(row[colMap["Nama_Lengkap"] - 1] || "").trim();
      var nis = String(row[colMap["NIS"] - 1] || "").replace(/^'/, "").trim();
      var kelas = String(row[colMap["Kelas"] - 1] || "").trim();
      var email = String(row[colMap["Email_Siswa"] - 1] || "").trim();
      var divisi = String(row[colMap["Pilihan_Divisi"] - 1] || "").trim();
      var statusSeleksi = colMap["Status_Seleksi"] ? String(row[colMap["Status_Seleksi"] - 1] || "").trim() : "Menunggu Review";
      var gelombang = colMap["Gelombang_Pendaftaran"] ? String(row[colMap["Gelombang_Pendaftaran"] - 1] || "").trim() : "Gelombang 1";
      var idKampanyeTerakhir = colMap["ID_Kampanye_Terakhir"] ? String(row[colMap["ID_Kampanye_Terakhir"] - 1] || "").trim() : "";
      var statusBroadcast = colMap["Status_Broadcast"] ? String(row[colMap["Status_Broadcast"] - 1] || "").trim() : "";

      if (!email || email.indexOf("@") === -1) continue;

      // 1. Idempotency Check: Jangan kirim ulang jika kampanye ini sudah berhasil dikirim ke baris ini
      if (idKampanyeTerakhir === campaignId && statusBroadcast === "TERKIRIM") {
        continue;
      }

      // 2. Filter Divisi
      if (filterDivisi !== "semua" && divisi.toLowerCase() !== filterDivisi) {
        continue;
      }

      // 3. Filter Status Seleksi
      if (filterStatus !== "semua" && statusSeleksi.toLowerCase() !== filterStatus) {
        continue;
      }

      // 4. Filter Gelombang
      if (filterGelombang !== "semua" && gelombang.toLowerCase() !== filterGelombang) {
        continue;
      }

      // Siswa memenuhi kriteria
      targetSendList.push({
        rowIndex: rowNum,
        idPendaftar: idPendaftar,
        nama: nama,
        nis: nis,
        kelas: kelas,
        email: email,
        divisi: divisi,
        statusSeleksi: statusSeleksi,
        gelombang: gelombang
      });

      if (targetSendList.length >= maxSendAllowed) {
        break; // Stop matching jika sudah mencapai limit batch
      }
    }

    if (targetSendList.length === 0) {
      return {
        success: true,
        message: "Tidak ada siswa yang perlu dikirimi email (semua kriteria sudah terkirim atau filter tidak cocok).",
        totalTerkirim: 0,
        sisaAntrean: 0
      };
    }

    // Jalankan pengiriman satu-per-satu (Strict Zero Recipient Leak)
    var successCount = 0;
    var failCount = 0;
    var sendLogs = [];

    for (var s = 0; s < targetSendList.length; s++) {
      var target = targetSendList[s];

      // Generate Kode Rahasia Verifikasi jika diminta
      var secretCode = "";
      if (params.generateKodeRahasia) {
        secretCode = "ITC-" + target.idPendaftar.replace(/[^A-Za-z0-9]/g, "") + "-" + Utilities.formatDate(new Date(), "GMT+7", "MMdd");
      } else {
        secretCode = target.idPendaftar;
      }

      // Siapkan payload perorangan
      var personalData = {
        judulPengumuman: params.judulPengumuman || "PENGUMUMAN RESMI ITC SMAN 1 RENGASDENGKLOK",
        lencanaStatus: params.lencanaStatus || "PENGUMUMAN RESMI",
        headlineStatus: params.headlineStatus || "Informasi Penting Kepengurusan & Keanggotaan",
        idPendaftaran: target.idPendaftar,
        namaLengkap: target.nama,
        nis: target.nis,
        kelas: target.kelas,
        divisiPilihan: target.divisi,
        statusSeleksi: target.statusSeleksi,
        kodeRahasia: secretCode,
        pesanParagraf1: params.pesanParagraf1 || "Berikut adalah surat keputusan dan pengumuman resmi dari Pengurus ITC SMAN 1 Rengasdengklok yang bersifat rahasia dan mengikat.",
        pesanParagraf2: params.pesanParagraf2 || "Harap membaca dan mematuhi seluruh instruksi langkah teknis di bawah ini demi kelancaran administrasi keanggotaan Anda.",
        instruksiLangkah: params.instruksiLangkah || [
          "Simpan ID Pendaftaran dan Kode Rahasia Anda sebagai bukti otentik.",
          "Gabung ke grup koordinasi resmi sebelum batas waktu yang tertera.",
          "Dilarang menyebarkan dokumen internal atau tautan grup kepada pihak luar."
        ],
        tautanAksiUtama: params.tautanAksiUtama || "https://itc-sman1-rengasdengklok.web.app/#pengumuman",
        teksTombolAksi: params.teksTombolAksi || "Buka Pengumuman & Akses",
        catatanPenting: params.catatanPenting || "Surat ini dikeluarkan secara resmi oleh Dewan Pengurus ITC SMAN 1 Rengasdengklok dan dilindungi oleh kode etik organisasi."
      };

      try {
        var htmlBody = renderEmailPengumumanRahasia(personalData);
        var subject = "[" + personalData.lencanaStatus + "] " + personalData.judulPengumuman + " - " + target.nama;

        MailApp.sendEmail({
          to: target.email,
          subject: subject,
          htmlBody: htmlBody,
          name: "ITC SMAN 1 Rengasdengklok",
          replyTo: "itclub.smansar@gmail.com"
        });

        successCount++;

        // Update status di tab Data_Pendaftar
        if (colMap["ID_Kampanye_Terakhir"]) {
          sheetPendaftar.getRange(target.rowIndex, colMap["ID_Kampanye_Terakhir"]).setValue("'" + campaignId);
        }
        if (colMap["Status_Broadcast"]) {
          sheetPendaftar.getRange(target.rowIndex, colMap["Status_Broadcast"]).setValue("TERKIRIM");
        }
        if (colMap["Waktu_Broadcast_Terakhir"]) {
          sheetPendaftar.getRange(target.rowIndex, colMap["Waktu_Broadcast_Terakhir"]).setValue(Utilities.formatDate(new Date(), "GMT+7", "yyyy-MM-dd HH:mm:ss"));
        }

        sendLogs.push({ email: target.email, status: "OK" });
      } catch (err) {
        failCount++;
        sendLogs.push({ email: target.email, status: "ERROR: " + err.message });
        if (colMap["Status_Broadcast"]) {
          sheetPendaftar.getRange(target.rowIndex, colMap["Status_Broadcast"]).setValue("GAGAL: " + err.message);
        }
      }

      // Delay 350ms antar email untuk menghormati rate limiting Google Apps Script
      Utilities.sleep(350);
    }

    // Catat ke Audit_Log jika tab tersedia
    if (sheetAudit) {
      try {
        var logId = "AUDIT-" + Utilities.formatDate(new Date(), "GMT+7", "yyyyMMdd-HHmmss");
        var logDetail = "Broadcast Kampanye: " + campaignId + " | Sukses: " + successCount + " | Gagal: " + failCount + " | Filter: " + filterDivisi + "/" + filterStatus;
        sheetAudit.appendRow([
          "'" + logId,
          Utilities.formatDate(new Date(), "GMT+7", "yyyy-MM-dd HH:mm:ss"),
          params.adminActor || "itclub.smansar@gmail.com",
          "BROADCAST_MASSAL",
          logDetail,
          successCount > 0 ? "SUCCESS" : "FAILED"
        ]);
      } catch (eAudit) {
        // Abaikan kegagalan penulisan log non-kritis
      }
    }

    return {
      success: true,
      message: "Proses broadcast selesai: " + successCount + " email berhasil dikirim, " + failCount + " gagal.",
      totalTerkirim: successCount,
      totalGagal: failCount,
      sisaKuotaHariIni: MailApp.getRemainingDailyQuota(),
      rincianLog: sendLogs
    };

  } catch (error) {
    return {
      success: false,
      message: "Terjadi kesalahan internal pada mesin broadcast: " + error.message
    };
  } finally {
    lock.releaseLock();
  }
}

/**
 * Mengirim satu email pratinjau (preview test) ke alamat email Admin untuk inspeksi visual sebelum mass mail.
 * @param {Object} params - Parameter konfigurasi broadcast
 * @param {string} emailAdmin - Alamat email pengurus penguji (default: itclub.smansar@gmail.com)
 * @return {Object} Status pengiriman
 */
function kirimPreviewBroadcastUjiCoba(params, emailAdmin) {
  var targetEmail = String(emailAdmin || "itclub.smansar@gmail.com").trim();
  if (!targetEmail || targetEmail.indexOf("@") === -1) {
    return { success: false, message: "Alamat email tujuan pratinjau tidak valid." };
  }

  try {
    var previewData = {
      judulPengumuman: params.judulPengumuman || "PRATINJAU PENGUMUMAN RESMI ITC SMAN 1 RENGASDENGKLOK",
      lencanaStatus: params.lencanaStatus || "PRATINJAU ADMIN",
      headlineStatus: params.headlineStatus || "Contoh Tampilan Pengumuman Seleksi & Rapat Rahasia",
      idPendaftaran: "ITC-REG-PREVIEW-001",
      namaLengkap: "Ahmad Siswa Pratinjau",
      nis: "242510999",
      kelas: "X-1",
      divisiPilihan: params.filterDivisi && params.filterDivisi !== "SEMUA" ? params.filterDivisi : "Programming",
      statusSeleksi: params.filterStatusSeleksi && params.filterStatusSeleksi !== "SEMUA" ? params.filterStatusSeleksi : "Lolos Seleksi Utama",
      kodeRahasia: "ITC-PREVIEW-TEST-2026",
      pesanParagraf1: params.pesanParagraf1 || "Ini adalah email simulasi pratinjau. Seluruh data di atas dirender menggunakan mesin templating resmi ITC.",
      pesanParagraf2: params.pesanParagraf2 || "Periksa keterbacaan tipografi, warna kartu status, dan responsivitas tautan tombol aksi di klien email Anda.",
      instruksiLangkah: params.instruksiLangkah || [
        "Langkah 1: Periksa tata letak di Gmail Desktop dan Gmail Mobile.",
        "Langkah 2: Pastikan logo resmi tampil tanpa peringatan blokir gambar.",
        "Langkah 3: Jalankan broadcast massal hanya jika pratinjau sudah disetujui."
      ],
      tautanAksiUtama: params.tautanAksiUtama || "https://itc-sman1-rengasdengklok.web.app/#pengumuman",
      teksTombolAksi: params.teksTombolAksi || "Konfirmasi Penerimaan",
      catatanPenting: "DOKUMEN PRATINJAU PENGURUS. Seluruh hak cipta dilindungi ITC SMAN 1 Rengasdengklok."
    };

    var htmlBody = renderEmailPengumumanRahasia(previewData);
    var subject = "[UJI COBA PREVIEW] " + previewData.judulPengumuman;

    MailApp.sendEmail({
      to: targetEmail,
      subject: subject,
      htmlBody: htmlBody,
      name: "ITC SMAN 1 Rengasdengklok (Preview Mode)",
      replyTo: "itclub.smansar@gmail.com"
    });

    return {
      success: true,
      message: "Email pratinjau berhasil dikirim ke " + targetEmail + ". Sisa kuota harian: " + MailApp.getRemainingDailyQuota()
    };
  } catch (err) {
    return {
      success: false,
      message: "Gagal mengirim email pratinjau: " + err.message
    };
  }
}

