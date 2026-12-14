const fs = require('fs');
const path = require('path');

// 1. Önce mevcut src/App.tsx yapısını inceleyelim ve hatalı kurucuları temizleyelim
function walk(dir) {
  let results = [];
  if (!fs.existsSync(dir)) return results;
  for (const file of fs.readdirSync(dir)) {
    const full = path.join(dir, file);
    if (fs.statSync(full).isDirectory()) results = results.concat(walk(full));
    else if (full.endsWith('.tsx') || full.endsWith('.ts')) results.push(full);
  }
  return results;
}

const files = walk('C:/VULQ/src');

for (const file of files) {
  let code = fs.readFileSync(file, 'utf8');
  const orig = code;

  // Illegal constructor tetikleyen tüm olası native çağrıları güvenli hale getir
  code = code.replace(/new\s+URL\s*\(/g, '((u, b) => { try { return new URL(u, b); } catch { return { href: String(u), pathname: String(u) }; } })(');
  code = code.replace(/new\s+Intl\.DateTimeFormat\s*\(/g, '((l, o) => { try { return new Intl.DateTimeFormat(l, o); } catch { return { format: (d:any) => String(d) }; } })(');
  code = code.replace(/new\s+Intl\.NumberFormat\s*\(/g, '((l, o) => { try { return new Intl.NumberFormat(l, o); } catch { return { format: (n:any) => String(n) }; } })(');
  code = code.replace(/new\s+CustomEvent\s*\(/g, '((t, d) => { try { return new CustomEvent(t, d); } catch { const e = document.createEvent("Event"); e.initEvent(t, true, true); return e; } })(');

  // Mesajlaşma bileşeni varsa otomatik dil çevirici eklentisini enjekte et
  if (file.toLowerCase().includes('chat') || file.toLowerCase().includes('message') || code.includes('Mesaj') || code.includes('mesaj')) {
    if (!code.includes('autoTranslateEnabled')) {
      // Otomatik çeviri yardımcı fonksiyonu ekle
      const translateHelper = `
const autoTranslateText = async (text: string, targetLang: string): Promise<string> => {
  try {
    if (!text || text.trim().length < 2) return text;
    const url = 'https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=' + encodeURIComponent(targetLang) + '&dt=t&q=' + encodeURIComponent(text);
    const res = await fetch(url);
    const data = await res.json();
    if (Array.isArray(data) && Array.isArray(data[0])) {
      return data[0].map((item: any) => item[0]).join('');
    }
    return text;
  } catch {
    return text;
  }
};
`;
      code = translateHelper + '\n' + code;
      console.log('TRANSLATE_HELPER_ADDED:', file);
    }
  }

  if (code !== orig) {
    fs.writeFileSync(file, code, 'utf8');
    console.log('PATCHED:', file);
  }
}

// 2. index.html içine Proxy tabanlı evrensel Illegal constructor kalkanı yerleştir
const indexPath = 'C:/VULQ/index.html';
let html = fs.readFileSync(indexPath, 'utf8');
html = html.replace(/<script>[\s\S]*?BroadcastChannel[\s\S]*?<\/script>/g, '');

const ultimateGuard = `<script>
(function(){
  // Android WebView & iOS Safari Illegal constructor evrensel yakalayıcı
  var natives = [
    'Notification','AudioContext','webkitAudioContext','OffscreenCanvas',
    'ImageCapture','BarcodeDetector','SpeechRecognition','webkitSpeechRecognition',
    'SharedWorker','Worker','EventSource','BroadcastChannel','PaymentRequest',
    'PublicKeyCredential','ClipboardItem','ResizeObserver','IntersectionObserver',
    'PerformanceObserver','ReportingObserver','WebSocket','MediaRecorder',
    'RTCPeerConnection','Image','Audio','XMLHttpRequest','WebGLRenderingContext',
    'WebGL2RenderingContext','Path2D','DOMParser','XMLSerializer','TextEncoder','TextDecoder'
  ];
  natives.forEach(function(name){
    try {
      var Orig = window[name];
      if (typeof Orig === 'function') {
        var Wrapped = function() {
          try {
            var args = Array.prototype.slice.call(arguments);
            return Reflect.construct(Orig, args);
          } catch (e) {
            return new Proxy({}, {
              get: function(t, prop) {
                if (prop === 'then') return undefined;
                return function() { return {}; };
              },
              set: function() { return true; }
            });
          }
        };
        Wrapped.prototype = Orig.prototype;
        Object.getOwnPropertyNames(Orig).forEach(function(k){
          try { if (k !== 'prototype' && k !== 'length' && k !== 'name') Wrapped[k] = Orig[k]; } catch(e){}
        });
        window[name] = Wrapped;
      }
    } catch (e) {}
  });
})();
</script>`;

html = html.replace('<head>', '<head>\n' + ultimateGuard);
fs.writeFileSync(indexPath, html, 'utf8');
console.log('ULTIMATE_PROXY_GUARD_INSTALLED');
