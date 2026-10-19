/**
 * Backend pendaftaran ITC SMAN 1 Rengasdengklok.
 * Menerima POST dari form di index.html dan menyimpannya ke Google Sheets.
 */
const SPREADSHEET_ID = '1bkFXH7A2DEfXgnLwPVG2m5S-ZTNOO54DIpucnX4S54Q';
const SHEET_NAME = 'Pendaftaran';
const HEADERS = ['Waktu', 'Nama', 'NIS', 'Kelas', 'Email', 'WA', 'Divisi', 'Alasan'];

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    const p = e.parameter || {};
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    let sheet = ss.getSheetByName(SHEET_NAME);
    if (!sheet) sheet = ss.insertSheet(SHEET_NAME);
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(HEADERS);
      sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold');
      sheet.setFrozenRows(1);
    }
    // Awalan ' agar NIS & nomor WA tidak kehilangan angka 0 di depan
    sheet.appendRow([
      p.SubmittedAt || new Date().toLocaleString('id-ID'),
      p.Nama || '',
      "'" + (p.NIS || ''),
      p.Kelas || '',
      p.Email || '',
      "'" + (p.WA || ''),
      p.Divisi || '',
      p.Alasan || ''
    ]);
    return json({ result: 'success' });
  } catch (err) {
    return json({ result: 'error', message: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function doGet() {
  return json({ result: 'ok', message: 'Endpoint pendaftaran ITC aktif' });
}

function json(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
