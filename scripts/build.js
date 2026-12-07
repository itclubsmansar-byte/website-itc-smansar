/**
 * Cross-platform build script untuk ITC SMAN 1 Rengasdengklok
 * Kompatibel dengan Windows, macOS, dan Linux tanpa dependensi PowerShell
 */
const fs = require('fs');
const path = require('path');

const rootDir = path.join(__dirname, '..');
const distDir = path.join(rootDir, 'dist');

// 1. Jalankan pembaruan sitemap
try {
  require('./update-sitemap.js');
} catch (e) {
  console.warn('[Build] Catatan sitemap:', e.message);
}

// 2. Bersihkan dan siapkan direktori dist/
if (fs.existsSync(distDir)) {
  fs.rmSync(distDir, { recursive: true, force: true });
}
fs.mkdirSync(distDir, { recursive: true });

// 3. Salin berkas statis dan seluruh halaman HTML ke dist/
const rootFiles = fs.readdirSync(rootDir);
rootFiles.forEach(file => {
  if (file.endsWith('.html') || file.endsWith('.xml') || file.endsWith('.txt') || file.endsWith('.css') || file.endsWith('.js') || file.endsWith('.ico') || file.endsWith('.png') || file.endsWith('.jpeg')) {
    const src = path.join(rootDir, file);
    const dest = path.join(distDir, file);
    if (fs.statSync(src).isFile()) {
      fs.copyFileSync(src, dest);
    }
  }
});

// 4. Salin direktori assets/, css/, dan js/ ke dist/
const dirsToCopy = ['assets', 'css', 'js'];
dirsToCopy.forEach(dir => {
  const src = path.join(rootDir, dir);
  const dest = path.join(distDir, dir);
  if (fs.existsSync(src)) {
    fs.cpSync(src, dest, { recursive: true });
  }
});

console.log('[Build] ✅ Berhasil mengompilasi distribusi ke folder dist/ secara lintas platform.');
