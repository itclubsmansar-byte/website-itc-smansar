/**
 * Code.gs - ITC SMAN 1 Rengasdengklok
 * Backend Google Apps Script & Integrasi 5 Tab Google Sheets
 * Spreadsheet ID: 1bkFXH7A2DEfXgnLwPVG2m5S-ZTNOO54DIpucnX4S54Q
 * Akun Pengurus Resmi: itclub.smansar@gmail.com
 *
 * FITUR:
 * 1. Router Action doPost:
 *    - 'daftar': Pendaftaran siswa baru + anti-spam honeypot + penulisan 18 kolom Data_Pendaftar + email bukti otomatis.
 *    - 'admin_sync_push': Sinkronisasi full/parsial Konten_Web, Struktur_Pengurus, Galeri_dan_FAQ dari Mode Admin.
 *    - 'admin_broadcast': Pengiriman pengumuman rahasia massal via BroadcastEngine.gs.
 *    - 'admin_preview_broadcast': Uji coba email pratinjau broadcast ke email admin.
 *    - 'bot_toggle': Pengaturan saklar On/Off bot Gmail secara real-time.
 * 2. Router Action doGet:
 *    - 'pull_content': Penarikan seluruh konten web, pengurus, FAQ, dan galeri untuk website/admin.
 *    - 'check_quota': Pengecekan sisa kuota email harian Gmail (MailApp.getRemainingDailyQuota()).
 *    - 'ping': Tes ketersediaan server Apps Script.
 * 3. LockService 10 detik & Formula Injection Sanitasi (prefix petik tunggal `'`).
 * 4. Inisialisasi otomatis skema 5 tab: Data_Pendaftar, Struktur_Pengurus, Konten_Web, Galeri_dan_FAQ, Audit_Log.
 */

// Konfigurasi Token & Email Resmi (Token diambil dari Apps Script PropertiesService)
var OFFICIAL_ADMIN_EMAIL = "itclub.smansar@gmail.com";

function getAdminSecretToken() {
  return PropertiesService.getScriptProperties().getProperty("ADMIN_SECRET_TOKEN") || "";
}

/**
 * Handle POST Requests
 */
function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    var hasLock = lock.tryLock(10000);
    if (!hasLock) {
      return jsonResponse({
        status: "error",
        message: "Server sedang sibuk memproses transaksi lain. Silakan coba lagi."
      });
    }

    if (!e || !e.postData || !e.postData.contents) {
      return jsonResponse({ status: "error", message: "Payload POST kosong." });
    }

    var payload = {};
    try {
      payload = JSON.parse(e.postData.contents);
    } catch (parseErr) {
      // Coba parse urlencoded
      if (e.parameter) payload = e.parameter;
    }

    var action = String(payload.action || e.parameter.action || "daftar").trim();

    // 1. ROUTER: PENDAFTARAN SISWA BARU
    if (action === "daftar") {
      return handlePendaftaranSiswa(payload);
    }

    // 2. ROUTER: SINKRONISASI KONTEN DARI MODE ADMIN
    if (action === "admin_sync_push") {
      if (!validasiTokenAdmin(payload.secretToken)) {
        return jsonResponse({ status: "error", message: "Akses ditolak: Token autentikasi Admin tidak valid." });
      }
      return handleAdminSyncPush(payload);
    }

    // 3. ROUTER: BROADCAST PENGUMUMAN RAHASIA MASSAL
    if (action === "admin_broadcast") {
      if (!validasiTokenAdmin(payload.secretToken)) {
        return jsonResponse({ status: "error", message: "Akses ditolak: Token autentikasi Admin tidak valid." });
      }
      var resBroadcast = kirimBroadcastPengumuman(payload);
      return jsonResponse(resBroadcast);
    }

    // 4. ROUTER: PREVIEW BROADCAST UJI COBA KE EMAIL ADMIN
    if (action === "admin_preview_broadcast") {
      if (!validasiTokenAdmin(payload.secretToken)) {
        return jsonResponse({ status: "error", message: "Akses ditolak: Token autentikasi Admin tidak valid." });
      }
      var resPreview = kirimPreviewBroadcastUjiCoba(payload, OFFICIAL_ADMIN_EMAIL);
      return jsonResponse(resPreview);
    }

    // 5. ROUTER: SAKLAR ON/OFF BOT INBOX GMAIL
    if (action === "bot_toggle") {
      if (!validasiTokenAdmin(payload.secretToken)) {
        return jsonResponse({ status: "error", message: "Akses ditolak: Token autentikasi Admin tidak valid." });
      }
      return handleBotToggle(payload);
    }

    return jsonResponse({ status: "error", message: "Aksi '" + action + "' tidak dikenali." });

  } catch (err) {
    return jsonResponse({ status: "error", message: "Kesalahan server internal: " + err.message });
  } finally {
    lock.releaseLock();
  }
}

/**
 * Handle GET Requests
 */
function doGet(e) {
  try {
    var action = e && e.parameter && e.parameter.action ? String(e.parameter.action).trim() : "pull_content";

    if (action === "ping") {
      return jsonResponse({
        status: "success",
        message: "ITC Google Apps Script Online & Siap Melayani.",
        timestamp: new Date().toISOString()
      });
    }

    if (action === "check_quota") {
      var remaining = MailApp.getRemainingDailyQuota();
      return jsonResponse({
        status: "success",
        remaining_email_quota: remaining,
        max_daily_quota: 100,
        official_email: OFFICIAL_ADMIN_EMAIL
      });
    }

    if (action === "pull_content") {
      return handlePullContent();
    }

    return jsonResponse({ status: "error", message: "Aksi GET tidak valid." });
  } catch (err) {
    return jsonResponse({ status: "error", message: "Gagal memproses GET: " + err.message });
  }
}

/**
 * Memproses pendaftaran siswa baru & verifikasi keamanan anti-spam
 */
function handlePendaftaranSiswa(data) {
  // 1. Anti-Spam Honeypot Guard
  // Form HTML memiliki field jebakan yang harus tetap kosong
  if (data.website || data.hp_address || data.website_url_confirm) {
    return jsonResponse({ status: "success", message: "Pendaftaran berhasil diterima." });
  }

  // 2. Sanitasi & Validasi Data Masukan (mendukung payload PascalCase maupun camelCase)
  var nama = String(data.nama || data.Nama || "").trim();
  var nis = String(data.nis || data.NIS || "").replace(/[^0-9]/g, "").trim();
  var kelas = String(data.kelas || data.Kelas || "").trim();
  var wa = String(data.whatsapp || data.wa || data.WA || "").replace(/[^0-9+]/g, "").trim();
  var email = String(data.email || data.Email || "").trim();
  var divisiRaw = String(data.divisi || data.Divisi || "").trim();
  var divisi = divisiRaw;
  if (divisiRaw === "Office") divisi = "Office Professional";
  if (divisiRaw === "Desain Grafis") divisi = "Desain Grafis & UI/UX";
  var motivasi = String(data.motivasi || data.Alasan || data.alasan || "").trim();
  var komitmen = String(data.komitmen || "Ya").trim();

  if (!nama || !nis || !kelas || !wa || !email || !divisi || !motivasi) {
    return jsonResponse({ status: "error", message: "Seluruh kolom bertanda bintang wajib diisi." });
  }

  // Format nomor WhatsApp standar Indonesia
  if (wa.indexOf("08") === 0) {
    wa = "628" + wa.substring(2);
  } else if (wa.indexOf("+62") === 0) {
    wa = "62" + wa.substring(3);
  }

  var ss = SpreadsheetApp.getActiveSpreadsheet();
  inisialisasiSkemaSpreadsheet(ss);

  var sheetPendaftar = ss.getSheetByName("Data_Pendaftar");
  var sheetKonten = ss.getSheetByName("Konten_Web");

  // Periksa apakah pendaftaran sedang ditutup oleh Admin
  var isPendaftaranBuka = true;
  var linkWA = {
    "Programming": "https://chat.whatsapp.com/E7uLdcaaXvP9DrygL6bOog",
    "Office Professional": "https://chat.whatsapp.com/JYUbUYHmOCMDsbPFCXxwRq",
    "Desain Grafis & UI/UX": "https://chat.whatsapp.com/E4e7mAHr1EkDv8hDcljDxx"
  };
  var instantReplyEnabled = true;

  if (sheetKonten) {
    var kontenVals = sheetKonten.getDataRange().getValues();
    for (var i = 1; i < kontenVals.length; i++) {
      var sec = String(kontenVals[i][0] || "").trim();
      var k = String(kontenVals[i][1] || "").trim();
      var v = String(kontenVals[i][2] || "").trim();

      if (sec === "recruitment" && k === "is_open") {
        isPendaftaranBuka = (v.toLowerCase() === "true" || v === "1");
      }
      if (sec === "divisi" && v) {
        if (k === "wa_link_programming") linkWA["Programming"] = v;
        if (k === "wa_link_office") linkWA["Office Professional"] = v;
        if (k === "wa_link_desain") linkWA["Desain Grafis & UI/UX"] = v;
      }
      if (sec === "email_automation" && k === "instant_reply_enabled") {
        instantReplyEnabled = (v.toLowerCase() === "true" || v === "1");
      }
    }
  }

  if (!isPendaftaranBuka) {
    return jsonResponse({
      status: "error",
      message: "Mohon maaf, periode pendaftaran ekstrakurikuler ITC saat ini sedang ditutup oleh Dewan Pengurus."
    });
  }

  // Generate ID Pendaftaran Unik (Contoh: ITC-2026-081)
  var totalRows = sheetPendaftar.getLastRow();
  var idUrut = ("000" + (totalRows)).slice(-3);
  var idPendaftaran = "ITC-2026-" + idUrut;
  var waktuDaftar = Utilities.formatDate(new Date(), "GMT+7", "yyyy-MM-dd HH:mm:ss");

  // Susun 18 Kolom Lengkap Data_Pendaftar (Sanitasi Formula Injection dengan Prefix `'`)
  var barisData = [
    "'" + idPendaftaran,                     // 1. ID_Pendaftaran
    "'" + waktuDaftar,                       // 2. Timestamp_Pendaftaran
    sanitasiFormula(nama),                  // 3. Nama_Lengkap
    "'" + nis,                              // 4. NIS (Wajib String)
    sanitasiFormula(kelas),                 // 5. Kelas
    "'" + wa,                               // 6. Nomor_WhatsApp
    sanitasiFormula(email),                 // 7. Email_Siswa
    sanitasiFormula(divisi),                // 8. Pilihan_Divisi
    sanitasiFormula(motivasi),              // 9. Motivasi_Bergabung
    sanitasiFormula(komitmen),              // 10. Komitmen_Kehadiran
    "Menunggu Review",                      // 11. Status_Seleksi
    "Belum Diverifikasi",                   // 12. Catatan_Pengurus
    "Gelombang 1",                          // 13. Gelombang_Pendaftaran
    "Pending",                              // 14. Status_Email_Konfirmasi
    "",                                     // 15. Waktu_Email_Terkirim
    "",                                     // 16. ID_Kampanye_Terakhir
    "",                                     // 17. Status_Broadcast
    ""                                      // 18. Waktu_Broadcast_Terakhir
  ];

  sheetPendaftar.appendRow(barisData);
  var rowBaruIndex = sheetPendaftar.getLastRow();

  // Pengiriman Email Bukti Registrasi Otomatis (Jika saklar On & kuota aman)
  var emailTerkirim = false;
  var pesanEmailStatus = "";
  var remainingQuota = MailApp.getRemainingDailyQuota();

  if (instantReplyEnabled && remainingQuota > 10) {
    try {
      var waGroupUrl = linkWA[divisi] || "https://chat.whatsapp.com/";
      var payloadEmail = {
        idPendaftaran: idPendaftaran,
        namaLengkap: nama,
        nis: nis,
        kelas: kelas,
        nomorWhatsApp: wa,
        divisiPilihan: divisi,
        waktuPendaftaran: waktuDaftar,
        tautanGrupWA: waGroupUrl
      };

      var emailHtml = renderEmailBuktiPendaftaran(payloadEmail);
      var subject = "[ITC SMANSAR] Bukti Registrasi Resmi - " + nama + " (" + idPendaftaran + ")";

      MailApp.sendEmail({
        to: email,
        subject: subject,
        htmlBody: emailHtml,
        name: "ITC SMAN 1 Rengasdengklok",
        replyTo: OFFICIAL_ADMIN_EMAIL
      });

      emailTerkirim = true;
      sheetPendaftar.getRange(rowBaruIndex, 14).setValue("TERKIRIM");
      sheetPendaftar.getRange(rowBaruIndex, 15).setValue(Utilities.formatDate(new Date(), "GMT+7", "yyyy-MM-dd HH:mm:ss"));
      pesanEmailStatus = "Bukti pendaftaran telah dikirimkan ke email Anda (" + email + ").";
    } catch (eMail) {
      pesanEmailStatus = "Pendaftaran tersimpan, namun email bukti otomatis tertunda: " + eMail.message;
      sheetPendaftar.getRange(rowBaruIndex, 14).setValue("GAGAL: " + eMail.message);
    }
  } else {
    pesanEmailStatus = "Pendaftaran tersimpan. (Email otomatis sedang dinonaktifkan atau kuota email harian sedang dihemat).";
  }

  return jsonResponse({
    status: "success",
    message: "Selamat! Formulir pendaftaran Anda berhasil terkirim. " + pesanEmailStatus,
    data: {
      idPendaftaran: idPendaftaran,
      nama: nama,
      divisi: divisi,
      emailTerkirim: emailTerkirim,
      grupWhatsApp: linkWA[divisi] || "https://chat.whatsapp.com/"
    }
  });
}

/**
 * Handle Sinkronisasi Konten dari Mode Admin Web ke Tab Sheets
 */
function handleAdminSyncPush(payload) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  inisialisasiSkemaSpreadsheet(ss);

  var changesLog = [];
  var targetTab = payload.targetTab || "ALL";

  // 1. Update Konten_Web
  if (targetTab === "ALL" || targetTab === "Konten_Web") {
    var sheetKonten = ss.getSheetByName("Konten_Web");
    if (payload.kontenWeb && sheetKonten) {
      sheetKonten.clearContents();
      sheetKonten.appendRow(["Section", "Key", "Value", "Tipe_Data", "Keterangan", "Terakhir_Diubah"]);

      var items = payload.kontenWeb;
      for (var k = 0; k < items.length; k++) {
        var it = items[k];
        sheetKonten.appendRow([
          sanitasiFormula(it.section),
          sanitasiFormula(it.key),
          sanitasiFormula(typeof it.value === "object" ? JSON.stringify(it.value) : String(it.value)),
          sanitasiFormula(it.type || "string"),
          sanitasiFormula(it.desc || ""),
          Utilities.formatDate(new Date(), "GMT+7", "yyyy-MM-dd HH:mm:ss")
        ]);
      }
      changesLog.push("Sinkronisasi Konten_Web (" + items.length + " item)");
    }
  }

  // 2. Update Struktur_Pengurus
  if (targetTab === "ALL" || targetTab === "Struktur_Pengurus") {
    var sheetPengurus = ss.getSheetByName("Struktur_Pengurus");
    if (payload.pengurus && sheetPengurus) {
      sheetPengurus.clearContents();
      sheetPengurus.appendRow([
        "ID_Pengurus", "Kategori", "Jabatan", "Nama_Lengkap",
        "Kelas", "URL_Foto", "Status_Aktif", "Urutan", "Terakhir_Diubah"
      ]);

      var pList = payload.pengurus;
      for (var p = 0; p < pList.length; p++) {
        var op = pList[p];
        sheetPengurus.appendRow([
          "'" + (op.id || ("PENGURUS-" + (p + 1))),
          sanitasiFormula(op.kategori || "BPH"),
          sanitasiFormula(op.jabatan || ""),
          sanitasiFormula(op.nama || ""),
          sanitasiFormula(op.kelas || ""),
          sanitasiFormula(op.fotoUrl || ""),
          op.aktif !== false ? "AKTIF" : "NONAKTIF",
          p + 1,
          Utilities.formatDate(new Date(), "GMT+7", "yyyy-MM-dd HH:mm:ss")
        ]);
      }
      changesLog.push("Sinkronisasi Struktur_Pengurus (" + pList.length + " anggota)");
    }
  }

  // 3. Update Galeri_dan_FAQ
  if (targetTab === "ALL" || targetTab === "Galeri_dan_FAQ") {
    var sheetGF = ss.getSheetByName("Galeri_dan_FAQ");
    if (payload.galeriDanFAQ && sheetGF) {
      sheetGF.clearContents();
      sheetGF.appendRow(["ID_Item", "Tipe", "Data_JSON", "Status_Tampil", "Urutan", "Terakhir_Diubah"]);

      var gfList = payload.galeriDanFAQ;
      for (var g = 0; g < gfList.length; g++) {
        var gf = gfList[g];
        sheetGF.appendRow([
          "'" + (gf.id || ("ITEM-" + (g + 1))),
          sanitasiFormula(gf.tipe || "FAQ"),
          sanitasiFormula(typeof gf.data === "object" ? JSON.stringify(gf.data) : String(gf.data)),
          gf.tampil !== false ? "TAMPIL" : "SEMBUNYI",
          g + 1,
          Utilities.formatDate(new Date(), "GMT+7", "yyyy-MM-dd HH:mm:ss")
        ]);
      }
      changesLog.push("Sinkronisasi Galeri_dan_FAQ (" + gfList.length + " item)");
    }
  }

  // Catat Audit Log
  var sheetAudit = ss.getSheetByName("Audit_Log");
  if (sheetAudit) {
    sheetAudit.appendRow([
      "'AUDIT-" + Utilities.formatDate(new Date(), "GMT+7", "yyyyMMdd-HHmmss"),
      Utilities.formatDate(new Date(), "GMT+7", "yyyy-MM-dd HH:mm:ss"),
      OFFICIAL_ADMIN_EMAIL,
      "SYNC_PUSH_ADMIN",
      changesLog.join(" | "),
      "SUCCESS"
    ]);
  }

  return jsonResponse({
    status: "success",
    message: "Sinkronisasi berhasil: " + changesLog.join(", ")
  });
}

/**
 * Handle Penarikan Konten Lengkap untuk Web Client / Mode Admin
 */
function handlePullContent() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  inisialisasiSkemaSpreadsheet(ss);

  var result = {
    status: "success",
    timestamp: new Date().toISOString(),
    remaining_email_quota: MailApp.getRemainingDailyQuota(),
    kontenWeb: {},
    pengurus: [],
    galeri: [],
    faq: []
  };

  // Baca Konten_Web
  var sheetKonten = ss.getSheetByName("Konten_Web");
  if (sheetKonten && sheetKonten.getLastRow() > 1) {
    var rows = sheetKonten.getRange(2, 1, sheetKonten.getLastRow() - 1, 4).getValues();
    for (var i = 0; i < rows.length; i++) {
      var sec = String(rows[i][0] || "").trim();
      var key = String(rows[i][1] || "").trim();
      var val = String(rows[i][2] || "").trim();
      var typ = String(rows[i][3] || "").trim();

      if (!result.kontenWeb[sec]) result.kontenWeb[sec] = {};

      if (typ === "json" || typ === "array" || typ === "object") {
        try { result.kontenWeb[sec][key] = JSON.parse(val); }
        catch (e) { result.kontenWeb[sec][key] = val; }
      } else if (typ === "boolean") {
        result.kontenWeb[sec][key] = (val.toLowerCase() === "true" || val === "1");
      } else if (typ === "number") {
        result.kontenWeb[sec][key] = Number(val);
      } else {
        result.kontenWeb[sec][key] = val;
      }
    }
  }

  // Baca Struktur_Pengurus
  var sheetPengurus = ss.getSheetByName("Struktur_Pengurus");
  if (sheetPengurus && sheetPengurus.getLastRow() > 1) {
    var pRows = sheetPengurus.getRange(2, 1, sheetPengurus.getLastRow() - 1, 8).getValues();
    for (var p = 0; p < pRows.length; p++) {
      result.pengurus.push({
        id: String(pRows[p][0] || "").replace(/^'/, ""),
        kategori: String(pRows[p][1] || ""),
        jabatan: String(pRows[p][2] || ""),
        nama: String(pRows[p][3] || ""),
        kelas: String(pRows[p][4] || ""),
        fotoUrl: String(pRows[p][5] || ""),
        status: String(pRows[p][6] || "AKTIF"),
        urutan: Number(pRows[p][7] || (p + 1))
      });
    }
  }

  // Baca Galeri_dan_FAQ
  var sheetGF = ss.getSheetByName("Galeri_dan_FAQ");
  if (sheetGF && sheetGF.getLastRow() > 1) {
    var gfRows = sheetGF.getRange(2, 1, sheetGF.getLastRow() - 1, 5).getValues();
    for (var g = 0; g < gfRows.length; g++) {
      var id = String(gfRows[g][0] || "").replace(/^'/, "");
      var tipe = String(gfRows[g][1] || "").toUpperCase();
      var jsonRaw = String(gfRows[g][2] || "");
      var status = String(gfRows[g][3] || "TAMPIL");
      var urutan = Number(gfRows[g][4] || (g + 1));

      var dataObj = {};
      try { dataObj = JSON.parse(jsonRaw); } catch(e) { dataObj = { raw: jsonRaw }; }

      if (tipe === "GALERI") {
        result.galeri.push({ id: id, data: dataObj, status: status, urutan: urutan });
      } else {
        result.faq.push({ id: id, data: dataObj, status: status, urutan: urutan });
      }
    }
  }

  return jsonResponse(result);
}

/**
 * Handle Saklar On/Off Bot Inbox
 */
function handleBotToggle(payload) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheetKonten = ss.getSheetByName("Konten_Web");
  if (!sheetKonten) return jsonResponse({ status: "error", message: "Tab Konten_Web tidak ditemukan." });

  var rows = sheetKonten.getDataRange().getValues();
  var targetRow = -1;

  for (var i = 1; i < rows.length; i++) {
    if (rows[i][0] === "email_automation" && rows[i][1] === "inbox_bot_enabled") {
      targetRow = i + 1;
      break;
    }
  }

  var newState = payload.enabled ? "true" : "false";
  if (targetRow > 0) {
    sheetKonten.getRange(targetRow, 3).setValue(newState);
    sheetKonten.getRange(targetRow, 6).setValue(Utilities.formatDate(new Date(), "GMT+7", "yyyy-MM-dd HH:mm:ss"));
  } else {
    sheetKonten.appendRow([
      "email_automation", "inbox_bot_enabled", newState, "boolean",
      "Saklar On/Off bot Gmail otomatis", Utilities.formatDate(new Date(), "GMT+7", "yyyy-MM-dd HH:mm:ss")
    ]);
  }

  return jsonResponse({
    status: "success",
    message: "Status Bot Inbox diperbarui: " + (payload.enabled ? "AKTIF" : "NONAKTIF"),
    inbox_bot_enabled: payload.enabled
  });
}

/**
 * Sanitasi Formula Injection di Google Sheets (=, +, -, @)
 */
function sanitasiFormula(val) {
  if (val === null || val === undefined) return "";
  var str = String(val).trim();
  if (str.length > 0 && (str[0] === '=' || str[0] === '+' || str[0] === '-' || str[0] === '@')) {
    return "'" + str;
  }
  return str;
}

/**
 * Validasi Token Rahasia Admin (fail-closed jika Script Property belum dikonfigurasi)
 */
function validasiTokenAdmin(token) {
  var configured = String(getAdminSecretToken() || "").trim();
  if (!configured) return false;
  return String(token || "").trim() === configured;
}

/**
 * Helper Output JSON dengan Header CORS Penuh
 */
function jsonResponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

/**
 * Inisialisasi Otomatis 5 Tab Sheets Lengkap Jika Belum Ada
 */
function inisialisasiSkemaSpreadsheet(ss) {
  if (!ss) ss = SpreadsheetApp.getActiveSpreadsheet();

  // Tab 1: Data_Pendaftar (18 Kolom Lengkap)
  var sheetPendaftar = ss.getSheetByName("Data_Pendaftar");
  if (!sheetPendaftar) {
    // Cek apakah ada tab lama bernama 'Pendaftaran'
    var oldSheet = ss.getSheetByName("Pendaftaran");
    if (oldSheet) {
      oldSheet.setName("Data_Pendaftar");
      sheetPendaftar = oldSheet;
    } else {
      sheetPendaftar = ss.insertSheet("Data_Pendaftar");
    }
  }

  if (sheetPendaftar.getLastRow() === 0) {
    sheetPendaftar.appendRow([
      "ID_Pendaftaran", "Timestamp_Pendaftaran", "Nama_Lengkap", "NIS", "Kelas",
      "Nomor_WhatsApp", "Email_Siswa", "Pilihan_Divisi", "Motivasi_Bergabung",
      "Komitmen_Kehadiran", "Status_Seleksi", "Catatan_Pengurus", "Gelombang_Pendaftaran",
      "Status_Email_Konfirmasi", "Waktu_Email_Terkirim", "ID_Kampanye_Terakhir",
      "Status_Broadcast", "Waktu_Broadcast_Terakhir"
    ]);
    sheetPendaftar.getRange("A1:R1").setFontWeight("bold").setBackground("#eef2ff");
  }

  // Tab 2: Struktur_Pengurus
  var sheetPengurus = ss.getSheetByName("Struktur_Pengurus");
  if (!sheetPengurus) {
    sheetPengurus = ss.insertSheet("Struktur_Pengurus");
    sheetPengurus.appendRow([
      "ID_Pengurus", "Kategori", "Jabatan", "Nama_Lengkap",
      "Kelas", "URL_Foto", "Status_Aktif", "Urutan", "Terakhir_Diubah"
    ]);
    sheetPengurus.getRange("A1:I1").setFontWeight("bold").setBackground("#f0fdf4");
  }

  // Tab 3: Konten_Web
  var sheetKonten = ss.getSheetByName("Konten_Web");
  if (!sheetKonten) {
    sheetKonten = ss.insertSheet("Konten_Web");
    sheetKonten.appendRow(["Section", "Key", "Value", "Tipe_Data", "Keterangan", "Terakhir_Diubah"]);
    sheetKonten.getRange("A1:F1").setFontWeight("bold").setBackground("#fef9c3");
  }

  // Tab 4: Galeri_dan_FAQ
  var sheetGF = ss.getSheetByName("Galeri_dan_FAQ");
  if (!sheetGF) {
    sheetGF = ss.insertSheet("Galeri_dan_FAQ");
    sheetGF.appendRow(["ID_Item", "Tipe", "Data_JSON", "Status_Tampil", "Urutan", "Terakhir_Diubah"]);
    sheetGF.getRange("A1:F1").setFontWeight("bold").setBackground("#e0f2fe");
  }

  // Tab 5: Audit_Log
  var sheetAudit = ss.getSheetByName("Audit_Log");
  if (!sheetAudit) {
    sheetAudit = ss.insertSheet("Audit_Log");
    sheetAudit.appendRow(["Log_ID", "Timestamp", "Admin_Email", "Aksi", "Detail_Perubahan", "Status_Eksekusi"]);
    sheetAudit.getRange("A1:F1").setFontWeight("bold").setBackground("#fee2e2");
  }
}
