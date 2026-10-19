const fs = require('fs');
const path = require('path');

const rootDir = path.join(__dirname, '..');
const htmlFiles = ['index.html', 'programming.html', 'office.html', 'design.html', 'blog.html', 'panduan-belajar-web-dasar.html'];

let totalErrors = 0;

htmlFiles.forEach(file => {
  const filePath = path.join(rootDir, file);
  if (!fs.existsSync(filePath)) {
    console.error(`File missing: ${file}`);
    totalErrors++;
    return;
  }

  const content = fs.readFileSync(filePath, 'utf8');
  
  // 1. Check title
  const titleMatch = content.match(/<title>(.*?)<\/title>/i);
  console.log(`\n📄 [${file}]`);
  console.log(`   Title: ${titleMatch ? titleMatch[1] : 'MISSING'}`);

  // 2. Check meta description
  const descMatch = content.match(/<meta\s+name=["']description["']\s+content=["'](.*?)["']/i);
  console.log(`   Description: ${descMatch ? descMatch[1].substring(0, 70) + '...' : 'MISSING'}`);

  // 3. Check canonical
  const canonMatch = content.match(/<link\s+rel=["']canonical["']\s+href=["'](.*?)["']/i);
  console.log(`   Canonical: ${canonMatch ? canonMatch[1] : 'MISSING'}`);

  // 4. Check single H1
  const h1Matches = content.match(/<h1[^>]*>.*?<\/h1>/gis);
  console.log(`   H1 Count: ${h1Matches ? h1Matches.length : 0}`);
  if (!h1Matches || h1Matches.length !== 1) {
    console.warn(`   ⚠️ Warning: H1 count is not exactly 1 in ${file}`);
  }

  // 5. Check all internal hrefs
  const regex = /href=["']([^"']+)["']/g;
  let match;
  const invalidLinks = [];
  while ((match = regex.exec(content)) !== null) {
    const href = match[1];
    if (href.startsWith('http://') || href.startsWith('https://') || href.startsWith('#') || href.startsWith('mailto:')) {
      continue;
    }
    const [pagePath] = href.split('#');
    if (pagePath && !fs.existsSync(path.join(rootDir, pagePath))) {
      invalidLinks.push(href);
    }
  }

  if (invalidLinks.length > 0) {
    console.error(`   ❌ Dead internal links in ${file}:`, invalidLinks);
    totalErrors += invalidLinks.length;
  } else {
    console.log(`   ✅ All internal links valid!`);
  }
});

console.log(`\n==========================================`);
console.log(`Total Validation Issues: ${totalErrors}`);
console.log(`==========================================`);

process.exit(totalErrors === 0 ? 0 : 1);
