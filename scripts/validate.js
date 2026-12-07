const fs = require('fs');
const path = require('path');

const rootDir = path.join(__dirname, '..');
const publicHtmlFiles = [
  'index.html',
  'programming.html',
  'office.html',
  'design.html',
  'blog.html',
  'panduan-belajar-web-dasar.html'
];
const allHtmlFiles = [...publicHtmlFiles, '404.html', 'admin.html'];
const jsFiles = [
  'js/app-config.js',
  'js/firebase-service.js',
  'js/site-common.js',
  'js/admin-dashboard.js'
];

let totalErrors = 0;

allHtmlFiles.forEach((file) => {
  const filePath = path.join(rootDir, file);
  if (!fs.existsSync(filePath)) {
    console.error(`File missing: ${file}`);
    totalErrors++;
    return;
  }

  const content = fs.readFileSync(filePath, 'utf8');
  const titleMatch = content.match(/<title>(.*?)<\/title>/i);
  const descMatch = content.match(/<meta\s+name=["']description["']\s+content=["'](.*?)["']/i);
  const canonMatch = content.match(/<link\s+rel=["']canonical["']\s+href=["'](.*?)["']/i);
  const h1Matches = content.match(/<h1[^>]*>.*?<\/h1>/gis);

  console.log(`\n📄 [${file}]`);
  console.log(`   Title: ${titleMatch ? titleMatch[1] : 'MISSING'}`);
  if (publicHtmlFiles.includes(file)) {
    console.log(`   Description: ${descMatch ? descMatch[1].substring(0, 70) + '...' : 'MISSING'}`);
    console.log(`   Canonical: ${canonMatch ? canonMatch[1] : 'MISSING'}`);
    if (!descMatch || !canonMatch) totalErrors++;
  }
  console.log(`   H1 Count: ${h1Matches ? h1Matches.length : 0}`);

  // Cek urutan heading tidak melompat pada halaman publik
  if (publicHtmlFiles.includes(file)) {
    const headings = [...content.matchAll(/<(h[1-6])\b[^>]*>/gi)].map((m) => Number(m[1][1]));
    for (let i = 1; i < headings.length; i++) {
      if (headings[i] - headings[i - 1] > 1) {
        console.error(`   ❌ Heading skip detected in ${file}: h${headings[i - 1]} -> h${headings[i]}`);
        totalErrors++;
      }
    }
  }

  // Cek internal href & src lokal
  const linkRegex = /(?:href|src)=["']([^"']+)["']/g;
  let match;
  const invalidLinks = [];
  while ((match = linkRegex.exec(content)) !== null) {
    const ref = match[1];
    if (
      ref.startsWith('http://') ||
      ref.startsWith('https://') ||
      ref.startsWith('#') ||
      ref.startsWith('mailto:') ||
      ref.startsWith('data:')
    ) {
      continue;
    }
    const cleanRef = ref.replace(/^\//, '').split('#')[0];
    if (cleanRef && !fs.existsSync(path.join(rootDir, cleanRef))) {
      invalidLinks.push(ref);
    }
  }

  if (invalidLinks.length > 0) {
    console.error(`   ❌ Dead internal refs in ${file}:`, invalidLinks);
    totalErrors += invalidLinks.length;
  } else {
    console.log(`   ✅ All internal links & assets valid!`);
  }
});

// Pemeriksaan Keamanan & Kebersihan Kode
console.log('\n🔒 [Security & Legacy Regression Checks]');
const forbiddenPatterns = [
  { name: 'Client-side Admin Hash', regex: /ADMIN_EMAIL_HASH|ADMIN_PASS_HASH/ },
  { name: 'LocalStorage Admin Auth', regex: /itc_admin_auth/ },
  { name: 'Placeholder Apps Script URL', regex: /PASTE_URL_GOOGLE_APPS_SCRIPT_DISINI/ },
  { name: 'Unsafe Fetch no-cors', regex: /mode:\s*['"]no-cors['"]/ },
  { name: 'Old Email Address', regex: /itclub\.sman1rdk@gmail\.com/ }
];

[...allHtmlFiles, ...jsFiles].forEach((relPath) => {
  const fullPath = path.join(rootDir, relPath);
  if (!fs.existsSync(fullPath)) {
    console.error(`   ❌ Missing JS/HTML file: ${relPath}`);
    totalErrors++;
    return;
  }
  const src = fs.readFileSync(fullPath, 'utf8');
  forbiddenPatterns.forEach((pat) => {
    if (pat.regex.test(src)) {
      console.error(`   ❌ Forbidden pattern (${pat.name}) detected in ${relPath}`);
      totalErrors++;
    }
  });
});

console.log('\n==========================================');
console.log(`Total Validation Issues: ${totalErrors}`);
console.log('==========================================');

process.exit(totalErrors === 0 ? 0 : 1);
