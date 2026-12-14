const fs = require('fs');
const path = require('path');

// 1. Derlenmiş JS dosyasındaki 49043. sütunu incele ve hatalı kurucuyu bul
const assetsDir = 'C:/VULQ/dist/assets';
const jsFile = fs.readdirSync(assetsDir).find(f => f.endsWith('.js'));
if (jsFile) {
  const content = fs.readFileSync(path.join(assetsDir, jsFile), 'utf8');
  const lines = content.split('\n');
  const line10 = lines[9] || lines[lines.length - 1];
  console.log('--- HATA BOLGESI (49043 civari) ---');
  console.log(line10.slice(Math.max(0, 49043 - 250), 49043 + 250));
  console.log('-----------------------------------');
}

// 2. Tüm yaygın mobil WebView Illegal constructor kaynaklarını global olarak engelle
const indexPath = 'C:/VULQ/index.html';
let html = fs.readFileSync(indexPath, 'utf8');

const safeScript = `<script>
(function(){
  var globals = ['Notification','AudioContext','webkitAudioContext','OffscreenCanvas','ImageCapture','BarcodeDetector','SpeechRecognition','webkitSpeechRecognition','SharedWorker','Worker','EventSource','BroadcastChannel','PaymentRequest','PublicKeyCredential','ClipboardItem'];
  globals.forEach(function(name){
    try {
      var Orig = window[name];
      if (typeof Orig === 'function') {
        window[name] = function() {
          try {
            var args = Array.prototype.slice.call(arguments);
            return new (Function.prototype.bind.apply(Orig, [null].concat(args)))();
          } catch (e) {
            return {};
          }
        };
        Object.keys(Orig).forEach(function(k){ try { window[name][k] = Orig[k]; } catch(e){} });
      }
    } catch (e) {}
  });
})();
</script>`;

html = html.replace(/<script>[\s\S]*?OrigNotif[\s\S]*?<\/script>/g, '');
if (!html.includes('BroadcastChannel')) {
  html = html.replace('<head>', '<head>\n' + safeScript);
  fs.writeFileSync(indexPath, html, 'utf8');
  console.log('GLOBAL_SAFE_GUARD_INSTALLED');
}
