const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { pathToFileURL } = require('url');

const ROOT = path.join(__dirname, '..');

test('ES Module & Config: app-config.js and firebase-service.js export expected APIs', async () => {
  const cfgMod = await import(pathToFileURL(path.join(ROOT, 'js/app-config.js')).href);
  assert.equal(cfgMod.APP_CONFIG.officialEmail, 'itclub.smansar@gmail.com');
  assert.equal(cfgMod.APP_CONFIG.firebase.projectId, 'itc-project-50691');
  assert.equal(cfgMod.DEFAULT_CMS_DATA.identity.schoolLogoUrl, 'assets/sman1_rengasdengklok_logo.jpg');
  assert.equal(cfgMod.DEFAULT_CMS_DATA.identity.itcLogoUrl, 'assets/itc_official_logo.svg');
  assert.equal(cfgMod.isFirebaseConfigured(), false);
  assert.equal(cfgMod.isAppsScriptConfigured(), false);

  const fbMod = await import(pathToFileURL(path.join(ROOT, 'js/firebase-service.js')).href);
  assert.equal(fbMod.sanitizeSafeUrl('javascript:alert(1)', 'fallback'), 'fallback');
  assert.equal(fbMod.sanitizeSafeUrl('data:text/html,<script>', 'fallback'), 'fallback');
  assert.equal(fbMod.sanitizeSafeUrl('https://itc-sman1-rengasdengklok.web.app/logo.png'), 'https://itc-sman1-rengasdengklok.web.app/logo.png');
  assert.equal(fbMod.sanitizeSafeUrl('assets/itc_official_logo.svg'), 'assets/itc_official_logo.svg');
  assert.equal(fbMod.sanitizeSafeUrl('assets/sman1_rengasdengklok_logo.jpg'), 'assets/sman1_rengasdengklok_logo.jpg');
});

test('ES Module Syntax: site-common.js and admin-dashboard.js compile cleanly as ES modules in V8', async () => {
  for (const rel of ['js/app-config.js', 'js/firebase-service.js', 'js/site-common.js', 'js/admin-dashboard.js']) {
    const code = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    // Wrap in Module parser via TypeScript/Acorn-free Node check: compile ESM body stripping import/export
    const stripped = code
      .replace(/^\s*import\s+[\s\S]*?from\s+['"][^'"]+['"];?/gm, '')
      .replace(/^\s*export\s+(async\s+)?function\s+/gm, '$1function ')
      .replace(/^\s*export\s+(const|let|var)\s+/gm, '$1 ');
    assert.doesNotThrow(() => new vm.Script(`(async () => {\n${stripped}\n})`, { filename: rel }), `${rel} has JS syntax error`);
  }
});

test('Google Apps Script: EmailTemplates.gs renders camelCase & snake_case payloads safely with XSS escaping', () => {
  const tplCode = fs.readFileSync(path.join(ROOT, 'google-apps-script/EmailTemplates.gs'), 'utf8');
  const ctx = {};
  vm.createContext(ctx);
  vm.runInContext(tplCode, ctx);

  const regHtml = ctx.renderEmailBuktiPendaftaran({
    idPendaftaran: 'ITC-2026-099',
    namaLengkap: 'Budi <script>alert(1)</script>',
    nis: '242510888',
    kelas: 'Kelas X',
    nomorWhatsApp: '6281234567890',
    divisiPilihan: 'Programming',
    tautanGrupWA: 'javascript:alert(1)'
  });
  assert.ok(regHtml.includes('ITC-2026-099'));
  assert.ok(regHtml.includes('Budi &lt;script&gt;alert(1)&lt;/script&gt;'));
  assert.ok(!regHtml.includes('<script>alert(1)</script>'));
  assert.ok(!regHtml.includes('javascript:alert(1)'));

  const broadcastHtml = ctx.renderEmailPengumumanRahasia({
    judulPengumuman: 'Hasil Seleksi',
    lencanaStatus: 'LOLOS',
    namaLengkap: 'Ani',
    nis: '12345',
    kelas: 'Kelas XI',
    idPendaftaran: 'ITC-2026-001',
    divisiPilihan: 'Desain Grafis',
    statusSeleksi: 'Lolos',
    kodeRahasia: 'ITC-SEC-999',
    pesanParagraf1: 'Selamat bergabung!',
    instruksiLangkah: ['Langkah A', 'Langkah <img src=x onerror=alert(1)>'],
    tautanAksiUtama: 'https://itc-sman1-rengasdengklok.web.app/'
  });
  assert.ok(broadcastHtml.includes('Hasil Seleksi'));
  assert.ok(broadcastHtml.includes('ITC-SEC-999'));
  assert.ok(broadcastHtml.includes('Selamat bergabung!'));
  assert.ok(!broadcastHtml.includes('<img src=x onerror=alert(1)>'));
});

test('Google Apps Script: Code.gs reads ADMIN_SECRET_TOKEN from PropertiesService (no hardcoded secret)', () => {
  const codeGs = fs.readFileSync(path.join(ROOT, 'google-apps-script/Code.gs'), 'utf8');
  assert.ok(codeGs.includes('PropertiesService.getScriptProperties().getProperty("ADMIN_SECRET_TOKEN")'));
  assert.ok(!codeGs.includes('ITC_SMANSAR_SECURE_TOKEN_2026'));
});

test('Security Rules: firestore.rules & storage.rules enforce verified Admin Custom Claims and least privilege', () => {
  const fsRules = fs.readFileSync(path.join(ROOT, 'firestore.rules'), 'utf8');
  assert.ok(fsRules.includes('request.auth.token.admin == true'));
  assert.ok(fsRules.includes('request.auth.token.email_verified == true'));
  assert.ok(!fsRules.includes('allow read, write: if true'));

  const stRules = fs.readFileSync(path.join(ROOT, 'storage.rules'), 'utf8');
  assert.ok(stRules.includes('request.auth.token.admin == true'));
  assert.ok(stRules.includes('request.resource.contentType.matches'));
});

test('Firebase Hosting Config: cleanUrls enabled and no catch-all rewrite breaking 404.html', () => {
  const fbJson = JSON.parse(fs.readFileSync(path.join(ROOT, 'firebase.json'), 'utf8'));
  const mainSite = fbJson.hosting.find((h) => h.site === 'itc-sman1-rengasdengklok');
  assert.equal(mainSite.cleanUrls, true);
  assert.equal(mainSite.rewrites, undefined);
  assert.equal(fbJson.storage.rules, 'storage.rules');
});
