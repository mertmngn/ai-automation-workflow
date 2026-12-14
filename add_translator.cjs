const fs = require('fs');
const appPath = 'C:/VULQ/src/App.tsx';
let appCode = fs.readFileSync(appPath, 'utf8');

// Uygulama içinde mesajlar bölümü varsa otomatik çeviri bileşeni enjekte et
if (!appCode.includes('VULQ_AUTO_TRANSLATOR')) {
  const translatorComponent = `
/* VULQ_AUTO_TRANSLATOR */
const AutoTranslateBubble: React.FC<{ text: string; targetLang?: string }> = ({ text, targetLang = 'tr' }) => {
  const [translated, setTranslated] = React.useState<string>('');
  const [active, setActive] = React.useState<boolean>(true);

  React.useEffect(() => {
    let cancelled = false;
    if (!active || !text || text.trim().length < 2) {
      setTranslated('');
      return;
    }
    fetch('https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=' + encodeURIComponent(targetLang) + '&dt=t&q=' + encodeURIComponent(text))
      .then(r => r.json())
      .then(d => {
        if (!cancelled && Array.isArray(d) && Array.isArray(d[0])) {
          const out = d[0].map((x: any) => x[0]).join('');
          if (out && out.toLowerCase().trim() !== text.toLowerCase().trim()) {
            setTranslated(out);
          }
        }
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [text, targetLang, active]);

  if (!translated) return null;
  return (
    <div className="mt-1 pt-1 border-t border-white/10 text-[11px] text-orange-300/90 flex items-center justify-between gap-2">
      <span>🌐 {translated}</span>
      <button type="button" onClick={() => setActive(false)} className="text-[9px] text-zinc-400 underline">Orijinal</button>
    </div>
  );
};
`;

  // React importunun hemen altına ekle
  appCode = appCode.replace(/(import[^\n]+react[^\n]*\n)/i, '$1\n' + translatorComponent + '\n');
  fs.writeFileSync(appPath, appCode, 'utf8');
  console.log('AUTO_TRANSLATOR_COMPONENT_ADDED');
}
