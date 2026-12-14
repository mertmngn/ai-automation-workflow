const fs = require('fs');
const path = require('path');

function walk(dir) {
  let results = [];
  for (const file of fs.readdirSync(dir)) {
    const full = path.join(dir, file);
    if (fs.statSync(full).isDirectory()) results = results.concat(walk(full));
    else if (full.endsWith('.tsx') || full.endsWith('.ts')) results.push(full);
  }
  return results;
}

const files = walk('C:/VULQ/src');
let patched = 0;

for (const file of files) {
  let code = fs.readFileSync(file, 'utf8');
  const orig = code;

  // 1. Web Notification API (Android WebView & iOS Safari'de new Notification() Illegal constructor verir)
  code = code.replace(/new\s+(?:window\.)?Notification\s*\(([^)]*)\)/g, '(() => { try { return typeof Notification !== "undefined" && Notification.permission === "granted" ? new Notification($1) : null; } catch { return null; } })()');

  // 2. AudioContext / webkitAudioContext güvenli sarmalayıcı
  code = code.replace(/new\s+(?:window\.)?(?:AudioContext|webkitAudioContext)\s*\(\)/g, '(() => { try { const AC = window.AudioContext || (window as any).webkitAudioContext; return AC ? new AC() : null; } catch { return null; } })()');

  // 3. OffscreenCanvas güvenli sarmalayıcı (Mobil WebView'da çökme sebebi)
  code = code.replace(/new\s+OffscreenCanvas\s*\(([^)]*)\)/g, '(() => { try { return typeof OffscreenCanvas !== "undefined" ? new OffscreenCanvas($1) : document.createElement("canvas"); } catch { return document.createElement("canvas"); } })()');

  // 4. ImageCapture / BarcodeDetector / SpeechRecognition gibi deneysel API'ler
  code = code.replace(/new\s+(?:window\.)?(ImageCapture|BarcodeDetector|SpeechRecognition|webkitSpeechRecognition)\s*\(([^)]*)\)/g, '(() => { try { return (window as any).$1 ? new (window as any).$1($2) : null; } catch { return null; } })()');

  if (code !== orig) {
    fs.writeFileSync(file, code, 'utf8');
    patched++;
    console.log('FIXED:', file);
  }
}

// 5. index.html içine global polyfill / koruma ekle (üçüncü parti kütüphanelerin içindeki Illegal constructor çağrıları için)
const indexPath = 'C:/VULQ/index.html';
let html = fs.readFileSync(indexPath, 'utf8');
const polyfill = `<script>
(function(){
  if (typeof window !== 'undefined') {
    var OrigNotif = window.Notification;
    window.Notification = function(title, opts) {
      try { return OrigNotif ? new OrigNotif(title, opts) : {}; } catch(e) { return {}; }
    };
    if (OrigNotif) {
      window.Notification.permission = OrigNotif.permission || 'default';
      window.Notification.requestPermission = OrigNotif.requestPermission ? OrigNotif.requestPermission.bind(OrigNotif) : function(){ return Promise.resolve('denied'); };
    }
  }
})();
</script>`;

if (!html.includes('OrigNotif')) {
  html = html.replace('<head>', '<head>\n' + polyfill);
  fs.writeFileSync(indexPath, html, 'utf8');
  console.log('INDEX_HTML_GUARDED');
}

console.log('PATCH_DONE_COUNT:', patched);
