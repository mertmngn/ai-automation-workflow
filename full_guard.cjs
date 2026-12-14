const fs = require('fs');
const indexPath = 'C:/VULQ/index.html';
let html = fs.readFileSync(indexPath, 'utf8');

const fullGuard = `<script>
(function(){
  var globals = [
    'Notification','AudioContext','webkitAudioContext','OffscreenCanvas',
    'ImageCapture','BarcodeDetector','SpeechRecognition','webkitSpeechRecognition',
    'SharedWorker','Worker','EventSource','BroadcastChannel','PaymentRequest',
    'PublicKeyCredential','ClipboardItem','ResizeObserver','IntersectionObserver',
    'PerformanceObserver','ReportingObserver','WebSocket','MediaRecorder','RTCPeerConnection'
  ];
  globals.forEach(function(name){
    try {
      var Orig = window[name];
      if (typeof Orig === 'function') {
        window[name] = function() {
          try {
            var args = Array.prototype.slice.call(arguments);
            return new (Function.prototype.bind.apply(Orig, [null].concat(args)))();
          } catch (e) {
            return { observe:function(){}, unobserve:function(){}, disconnect:function(){}, close:function(){}, postMessage:function(){}, addEventListener:function(){}, removeEventListener:function(){} };
          }
        };
        Object.keys(Orig).forEach(function(k){ try { window[name][k] = Orig[k]; } catch(e){} });
      }
    } catch (e) {}
  });
})();
</script>`;

html = html.replace(/<script>[\s\S]*?BroadcastChannel[\s\S]*?<\/script>/g, '');
html = html.replace('<head>', '<head>\n' + fullGuard);
fs.writeFileSync(indexPath, html, 'utf8');
console.log('FULL_GUARD_READY');
