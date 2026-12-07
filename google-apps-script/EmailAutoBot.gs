/**
 * EmailAutoBot.gs - ITC SMAN 1 Rengasdengklok
 * Bot Pembalas Otomatis Email 2-Lapis & Otak FAQ Dinamis
 * Akun Gmail: itclub.smansar@gmail.com
 *
 * FITUR UTAMA:
 * 1. Scanning Berkala (Trigger 5 Menit) untuk pesan belum terbaca di Inbox.
 * 2. Anti-Loop Guard: Blacklist pengirim otomatis (no-reply, mailer-daemon, google, firebase, github, dll).
 * 3. Cache Cooldown 6 Jam: Mencegah spam balasan berulang ke pengirim yang sama.
 * 4. Quota Safety Guard: Berhenti jika sisa kuota harian Gmail <= 15 email.
 * 5. Dynamic FAQ Scoring: Mencocokkan isi email pengirim dengan keyword di tab Galeri_dan_FAQ.
 * 6. Intent Detection Khusus:
 *    - Ralat Data / Pindah Divisi: Beri label Gmail "Perlu-Cek-Pengurus".
 *    - Siswa Terdaftar: Personalisasi balasan (Nama, NIS, Kelas, Divisi) + CTA WhatsApp.
 *    - Pengirim Belum Terdaftar: Respon ramah + tautan status pendaftaran terbuka/tutup.
 * 7. Labeling Gmail: Menandai thread dengan label "Bot-ITC-Replied" agar tidak diproses ganda.
 */

/**
 * Fungsi utama bot yang dipasang pada Time-driven Trigger (setiap 5 atau 10 menit).
 */
function jalankanBotInboxPendaftar() {
  var lock = LockService.getScriptLock();
  try {
    var successLock = lock.tryLock(15000);
    if (!successLock) {
      Logger.log("Bot dibatalkan: Instance bot lain sedang berjalan.");
      return;
    }

    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheetKonten = ss.getSheetByName("Konten_Web");
    var sheetPendaftar = ss.getSheetByName("Data_Pendaftar");
    var sheetFAQ = ss.getSheetByName("Galeri_dan_FAQ");

    // 1. Cek Saklar Master Bot dari tab Konten_Web
    var isBotActive = true;
    var botCooldownHours = 6;
    if (sheetKonten) {
      var kontenRows = sheetKonten.getDataRange().getValues();
      for (var k = 1; k < kontenRows.length; k++) {
        var section = String(kontenRows[k][0] || "").trim();
        var key = String(kontenRows[k][1] || "").trim();
        var val = String(kontenRows[k][2] || "").trim();

        if (section === "email_automation" && key === "inbox_bot_enabled") {
          isBotActive = (val.toLowerCase() === "true" || val === "1");
        }
        if (section === "email_automation" && key === "bot_cooldown_hours") {
          var hoursParsed = parseFloat(val);
          if (!isNaN(hoursParsed) && hoursParsed > 0) botCooldownHours = hoursParsed;
        }
      }
    }

    if (!isBotActive) {
      Logger.log("Bot dinonaktifkan via saklar inbox_bot_enabled di Konten_Web.");
      return;
    }

    // 2. Cek Kuota Harian Gmail
    var remainingQuota = MailApp.getRemainingDailyQuota();
    var SAFE_QUOTA_RESERVE = 15;
    if (remainingQuota <= SAFE_QUOTA_RESERVE) {
      Logger.log("Bot dihentikan sementara: Sisa kuota Gmail (" + remainingQuota + ") mencapai batas reservasi form (" + SAFE_QUOTA_RESERVE + ").");
      return;
    }

    // 3. Pastikan Label Gmail Tersedia
    var labelReplied = dapatkanAtauBuatLabelGmail("Bot-ITC-Replied");
    var labelPerluCek = dapatkanAtauBuatLabelGmail("Perlu-Cek-Pengurus");

    // 4. Muat Database Pendaftar untuk Personalisasi
    var pendaftarIndex = muatIndexPendaftar(sheetPendaftar);

    // 5. Muat Database FAQ Dinamis
    var faqList = muatDaftarFAQ(sheetFAQ);

    // 6. Muat Tautan Grup WhatsApp dari Konten_Web
    var linkWA = muatTautanGrupWA(sheetKonten);

    // 7. Ambil Thread Email Belum Dibaca di Inbox
    // Kueri: is:unread in:inbox -label:Bot-ITC-Replied -label:Perlu-Cek-Pengurus
    var query = "is:unread in:inbox -label:Bot-ITC-Replied -label:Perlu-Cek-Pengurus";
    var threads = GmailApp.search(query, 0, 10); // Ambil maks 10 thread per eksekusi

    if (!threads || threads.length === 0) {
      Logger.log("Tidak ada pesan baru yang memerlukan respon bot.");
      return;
    }

    var cache = CacheService.getScriptCache();
    var blacklistDomains = [
      "no-reply", "noreply", "mailer-daemon", "postmaster",
      "google.com", "firebase", "github.com", "instagram.com",
      "facebookmail.com", "accounts.google.com", "itclub.smansar@gmail.com"
    ];

    for (var t = 0; t < threads.length; t++) {
      // Re-check kuota di setiap iterasi
      if (MailApp.getRemainingDailyQuota() <= SAFE_QUOTA_RESERVE) {
        Logger.log("Sisa kuota mendekati batas kritis saat memproses thread. Iterasi dihentikan.");
        break;
      }

      var thread = threads[t];
      var messages = thread.getMessages();
      if (!messages || messages.length === 0) continue;

      var lastMsg = messages[messages.length - 1];
      var rawSender = lastMsg.getFrom();
      var senderEmail = ekstrakEmailBersih(rawSender);
      var subject = lastMsg.getSubject();
      var body = lastMsg.getPlainBody();

      // Cek Blacklist Domain
      if (apakahEmailBlacklist(senderEmail, blacklistDomains)) {
        Logger.log("Abaikan email sistem/blacklist: " + senderEmail);
        thread.addLabel(labelReplied);
        thread.markRead();
        continue;
      }

      // Cek Cache Cooldown (misal 6 jam)
      var cacheKey = "COOLDOWN_BOT_" + senderEmail.toLowerCase().replace(/[^a-z0-9]/g, "_");
      if (cache.get(cacheKey)) {
        Logger.log("Abaikan karena masih dalam masa cooldown: " + senderEmail);
        thread.markRead();
        continue;
      }

      // Deteksi Intent & Profil Siswa
      var profilSiswa = pendaftarIndex[senderEmail.toLowerCase()];
      var intentPindahAtauRalat = deteksiIntentRalat(subject + " " + body);

      if (intentPindahAtauRalat) {
        // Tandai thread untuk pengurus manusia
        thread.addLabel(labelPerluCek);
        thread.addLabel(labelReplied);
        thread.markRead();

        // Balas email pemberitahuan eskalasi ke pengurus
        var pesanRalat = "Halo " + (profilSiswa ? escapeHtml(profilSiswa.nama) : "Rekan Siswa") + ",\n\n" +
          "Kami telah menerima permohonan ralat data / mutasi divisi pendaftaran Anda. " +
          "Permintaan ini telah kami teruskan langsung ke Dewan Pengurus ITC SMAN 1 Rengasdengklok untuk diverifikasi secara manual.\n\n" +
          "Pengurus akan menghubungi Anda melalui email atau WhatsApp dalam 1x24 jam kerja.\n\n" +
          "Salam hangat,\nDewan Pengurus ITC SMAN 1 Rengasdengklok";

        kirimBalasanThread(thread, pesanRalat, profilSiswa);
        cache.put(cacheKey, "ACTIVE", botCooldownHours * 3600);
        continue;
      }

      // Cocokkan dengan FAQ Dinamis
      var faqMatch = cariFAQTerbaik(subject + " " + body, faqList);

      if (faqMatch && faqMatch.score >= 2) {
        // Ada kecocokan pertanyaan resmi
        var responseText = susunJawabanFAQ(faqMatch.item, profilSiswa, linkWA);
        kirimBalasanThread(thread, responseText, profilSiswa);
        thread.addLabel(labelReplied);
        thread.markRead();
        cache.put(cacheKey, "ACTIVE", botCooldownHours * 3600);
      } else {
        // Respon umum pendaftar / non-pendaftar
        var responseUmum = susunJawabanUmum(profilSiswa, linkWA);
        kirimBalasanThread(thread, responseUmum, profilSiswa);
        thread.addLabel(labelReplied);
        thread.markRead();
        cache.put(cacheKey, "ACTIVE", botCooldownHours * 3600);
      }

      Utilities.sleep(400); // Rate limiting antar thread
    }

  } catch (err) {
    Logger.log("Error pada jalankanBotInboxPendaftar: " + err.message);
  } finally {
    lock.releaseLock();
  }
}

/**
 * Menyusun balasan thread email dengan template resmi.
 */
function kirimBalasanThread(thread, isiPesanTeks, profilSiswa) {
  var namaSapaan = profilSiswa ? profilSiswa.nama : "Rekan Siswa";
  var headerStatus = profilSiswa ? "Terdaftar Resmi (" + profilSiswa.divisi + ")" : "Pusat Layanan Informasi ITC";

  var htmlContent = "<div style='font-family: Arial, sans-serif; font-size: 14px; line-height: 1.6; color: #1e293b; max-width: 600px; padding: 20px; border: 1px solid #e2e8f0; border-radius: 12px;'>" +
    "<div style='border-bottom: 2px solid #6366f1; padding-bottom: 12px; margin-bottom: 16px;'>" +
    "<span style='background: #eef2ff; color: #4338ca; font-size: 11px; font-weight: bold; padding: 4px 10px; border-radius: 9999px; text-transform: uppercase; letter-spacing: 0.5px;'>" + escapeHtml(headerStatus) + "</span>" +
    "<h2 style='margin: 8px 0 0; color: #0f172a; font-size: 18px;'>ITC SMAN 1 RENGASDENGKLOK</h2>" +
    "</div>" +
    "<p style='margin: 0 0 12px;'>Halo <strong>" + escapeHtml(namaSapaan) + "</strong>,</p>" +
    "<div style='background: #f8fafc; border-left: 4px solid #6366f1; padding: 14px; margin: 16px 0; border-radius: 0 8px 8px 0; white-space: pre-line;'>" +
    escapeHtml(isiPesanTeks) +
    "</div>";

  if (profilSiswa) {
    htmlContent += "<div style='background: #f1f5f9; padding: 12px; border-radius: 8px; font-size: 12px; color: #475569; margin: 16px 0;'>" +
      "<strong>Data Akun Pendaftaran Anda:</strong><br/>" +
      "ID Pendaftaran: <strong>" + escapeHtml(profilSiswa.idPendaftar) + "</strong> | NIS: <strong>" + escapeHtml(profilSiswa.nis) + "</strong><br/>" +
      "Kelas: " + escapeHtml(profilSiswa.kelas) + " | Divisi: <strong>" + escapeHtml(profilSiswa.divisi) + "</strong>" +
      "</div>";
  }

  htmlContent += "<p style='font-size: 12px; color: #94a3b8; margin-top: 20px; border-top: 1px solid #f1f5f9; padding-top: 12px;'>" +
    "Pesan ini dikirimkan otomatis oleh Asisten Digital ITC SMAN 1 Rengasdengklok (" + escapeHtml("itclub.smansar@gmail.com") + "). " +
    "Kunjungi situs resmi: <a href='https://itc-sman1-rengasdengklok.web.app/' style='color: #6366f1;'>itc-sman1-rengasdengklok.web.app</a>" +
    "</p></div>";

  thread.reply("", {
    htmlBody: htmlContent,
    name: "ITC SMAN 1 Rengasdengklok",
    replyTo: "itclub.smansar@gmail.com"
  });
}

/**
 * Mencari kecocokan terbaik pertanyaan dengan FAQ yang ada di tab Galeri_dan_FAQ.
 */
function cariFAQTerbaik(teks, faqList) {
  if (!faqList || faqList.length === 0) return null;

  var teksBersih = teks.toLowerCase().replace(/[^a-z0-9\s]/g, " ");
  var kataUser = teksBersih.split(/\s+/).filter(function(w) { return w.length > 2; });

  var bestScore = 0;
  var bestItem = null;

  for (var i = 0; i < faqList.length; i++) {
    var item = faqList[i];
    if (!item.botEnabled) continue;

    var score = 0;

    // Periksa kecocokan keyword spesifik (bobot 3)
    if (item.keywords && item.keywords.length > 0) {
      for (var k = 0; k < item.keywords.length; k++) {
        var kw = item.keywords[k].trim().toLowerCase();
        if (kw && teksBersih.indexOf(kw) !== -1) {
          score += 3;
        }
      }
    }

    // Periksa kemunculan kata di pertanyaan FAQ (bobot 1)
    var kataTanya = item.q.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/);
    for (var u = 0; u < kataUser.length; u++) {
      if (kataTanya.indexOf(kataUser[u]) !== -1) {
        score += 1;
      }
    }

    if (score > bestScore) {
      bestScore = score;
      bestItem = item;
    }
  }

  return { item: bestItem, score: bestScore };
}

/**
 * Menyusun respon FAQ resmi dengan link WhatsApp pendaftar.
 */
function susunJawabanFAQ(faqItem, profilSiswa, linkWA) {
  var res = "Mengenai pertanyaan Anda: \"" + faqItem.q + "\"\n\n" + faqItem.a + "\n\n";

  if (profilSiswa) {
    var divKey = profilSiswa.divisi.toLowerCase();
    var waUrl = linkWA[divKey] || "https://chat.whatsapp.com/";
    res += "Bagi Anda yang sudah mendaftar di Divisi " + profilSiswa.divisi + ", pastikan sudah bergabung ke Grup WhatsApp resmi berikut:\n" + waUrl + "\n\n";
  } else {
    res += "Jika Anda ingin mendaftar ke ekstrakurikuler ITC, silakan akses form pendaftaran resmi di https://itc-sman1-rengasdengklok.web.app/#pendaftaran\n\n";
  }

  res += "Apabila masih ada pertanyaan lain yang belum terjawab, Anda dapat membalas email ini dan pengurus kami akan segera membantu.";
  return res;
}

/**
 * Menyusun respon default/umum jika kata kunci tidak cocok dengan FAQ.
 */
function susunJawabanUmum(profilSiswa, linkWA) {
  var res = "";
  if (profilSiswa) {
    var divKey = profilSiswa.divisi.toLowerCase();
    var waUrl = linkWA[divKey] || "https://chat.whatsapp.com/";
    res = "Terima kasih telah menghubungi ITC SMAN 1 Rengasdengklok.\n\n" +
      "Data Anda telah tercatat dengan ID Pendaftaran " + profilSiswa.idPendaftar + " di Divisi " + profilSiswa.divisi + ".\n\n" +
      "Informasi kegiatan, jadwal seleksi/rapat, dan materi perdana akan dikoordinasikan langsung melalui WhatsApp Group Divisi:\n" +
      waUrl + "\n\n" +
      "Jika Anda memiliki kendala teknis atau permohonan khusus, pengurus ITC akan meninjau email Anda.";
  } else {
    res = "Terima kasih telah menghubungi Information & Technology Club (ITC) SMAN 1 Rengasdengklok.\n\n" +
      "Alamat email Anda saat ini belum tercatat dalam sistem pendaftaran aktif tahun ajaran ini.\n\n" +
      "Untuk bergabung menjadi anggota resmi ITC SMAN 1 Rengasdengklok, silakan kunjungi website resmi dan isi formulir pendaftaran di:\n" +
      "https://itc-sman1-rengasdengklok.web.app/#pendaftaran\n\n" +
      "Untuk informasi kurikulum dan profil ekstrakurikuler, Anda dapat mengakses halaman Beranda dan FAQ.";
  }
  return res;
}

/**
 * Deteksi intent ralat atau ganti divisi dari teks email.
 */
function deteksiIntentRalat(text) {
  var t = text.toLowerCase();
  var triggerWords = [
    "ralat", "ganti divisi", "pindah divisi", "ubah divisi",
    "salah isi", "salah divisi", "salah data", "ubah nama", "salah nis",
    "batalkan pendaftaran", "edit pendaftaran"
  ];
  for (var i = 0; i < triggerWords.length; i++) {
    if (t.indexOf(triggerWords[i]) !== -1) return true;
  }
  return false;
}

/**
 * Helper untuk memuat data pendaftar ke map index memory.
 */
function muatIndexPendaftar(sheetPendaftar) {
  var map = {};
  if (!sheetPendaftar) return map;

  var lastRow = sheetPendaftar.getLastRow();
  if (lastRow < 2) return map;

  var headers = sheetPendaftar.getRange(1, 1, 1, sheetPendaftar.getLastColumn()).getValues()[0];
  var colMap = {};
  for (var h = 0; h < headers.length; h++) colMap[String(headers[h]).trim()] = h;

  var data = sheetPendaftar.getRange(2, 1, lastRow - 1, sheetPendaftar.getLastColumn()).getValues();
  for (var i = 0; i < data.length; i++) {
    var email = String(data[i][colMap["Email_Siswa"]] || "").trim().toLowerCase();
    if (email) {
      map[email] = {
        idPendaftar: String(data[i][colMap["ID_Pendaftaran"]] || "").trim(),
        nama: String(data[i][colMap["Nama_Lengkap"]] || "").trim(),
        nis: String(data[i][colMap["NIS"]] || "").replace(/^'/, "").trim(),
        kelas: String(data[i][colMap["Kelas"]] || "").trim(),
        divisi: String(data[i][colMap["Pilihan_Divisi"]] || "").trim()
      };
    }
  }
  return map;
}

/**
 * Helper untuk memuat FAQ dinamis dari tab Galeri_dan_FAQ.
 */
function muatDaftarFAQ(sheetFAQ) {
  var list = [];
  if (!sheetFAQ) return list;

  var lastRow = sheetFAQ.getLastRow();
  if (lastRow < 2) return list;

  var values = sheetFAQ.getRange(2, 1, lastRow - 1, sheetFAQ.getLastColumn()).getValues();
  for (var i = 0; i < values.length; i++) {
    var tipe = String(values[i][1] || "").trim().toUpperCase();
    if (tipe === "FAQ") {
      var itemJsonStr = String(values[i][2] || "").trim();
      try {
        var parsed = JSON.parse(itemJsonStr);
        list.push({
          id: parsed.id || ("FAQ-" + (i + 1)),
          q: parsed.q || "",
          a: parsed.a || "",
          keywords: parsed.bot_keywords ? parsed.bot_keywords.split(",") : [],
          botEnabled: parsed.bot_enabled !== false
        });
      } catch (e) {
        // Abaikan parse JSON jika format plain text
      }
    }
  }
  return list;
}

/**
 * Helper untuk memuat link WhatsApp divisi dari tab Konten_Web.
 */
function muatTautanGrupWA(sheetKonten) {
  var map = {
    "programming": "https://chat.whatsapp.com/",
    "office professional": "https://chat.whatsapp.com/",
    "desain grafis & ui/ux": "https://chat.whatsapp.com/"
  };
  if (!sheetKonten) return map;

  var values = sheetKonten.getDataRange().getValues();
  for (var i = 1; i < values.length; i++) {
    var sec = String(values[i][0] || "").trim().toLowerCase();
    var k = String(values[i][1] || "").trim().toLowerCase();
    var v = String(values[i][2] || "").trim();

    if (sec === "divisi" && k.indexOf("wa_link") !== -1) {
      if (k.indexOf("prog") !== -1) map["programming"] = v;
      if (k.indexOf("office") !== -1) map["office professional"] = v;
      if (k.indexOf("desain") !== -1) map["desain grafis & ui/ux"] = v;
    }
  }
  return map;
}

/**
 * Ambil atau buat Label di Gmail.
 */
function dapatkanAtauBuatLabelGmail(namaLabel) {
  var label = GmailApp.getUserLabelByName(namaLabel);
  if (!label) {
    label = GmailApp.createLabel(namaLabel);
  }
  return label;
}

/**
 * Ekstrak alamat email bersih dari string header pengirim (mis: "Budi <budi@gmail.com>").
 */
function ekstrakEmailBersih(rawSender) {
  var match = rawSender.match(/<([^>]+)>/);
  if (match && match[1]) {
    return match[1].trim();
  }
  return rawSender.trim();
}

/**
 * Cek apakah domain email pengirim masuk dalam blacklist bot.
 */
function apakahEmailBlacklist(email, blacklistDomains) {
  var lower = email.toLowerCase();
  for (var i = 0; i < blacklistDomains.length; i++) {
    if (lower.indexOf(blacklistDomains[i].toLowerCase()) !== -1) {
      return true;
    }
  }
  return false;
}

