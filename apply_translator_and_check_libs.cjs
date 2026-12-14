const fs = require('fs');

// 1. ChatsView.tsx içine otomatik dil çeviricisini yerleştir
const chatPath = 'C:/VULQ/src/components/ChatsView.tsx';
let chatCode = fs.readFileSync(chatPath, 'utf8');

if (!chatCode.includes('AutoMessageTranslator')) {
  // Globe ikonunu importlara ekle
  chatCode = chatCode.replace(
    "import {\n  ArrowLeft,",
    "import {\n  ArrowLeft,\n  Globe,"
  );

  // Otomatik çeviri bileşenini ekle
  const translatorBlock = `
function AutoMessageTranslator({
  text,
  targetLang,
  enabled,
}: {
  text: string;
  targetLang: string;
  enabled: boolean;
}) {
  const [translated, setTranslated] = useState<string>('');

  useEffect(() => {
    let active = true;
    if (!enabled || !text || text.trim().length < 2) {
      setTranslated('');
      return;
    }
    const url =
      'https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=' +
      encodeURIComponent(targetLang) +
      '&dt=t&q=' +
      encodeURIComponent(text);

    fetch(url)
      .then((res) => res.json())
      .then((data) => {
        if (!active || !Array.isArray(data) || !Array.isArray(data[0])) return;
        const result = data[0].map((item: any) => item[0]).join('');
        if (result && result.toLowerCase().trim() !== text.toLowerCase().trim()) {
          setTranslated(result);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [text, targetLang, enabled]);

  if (!enabled || !translated) return null;

  return (
    <div className="mt-1.5 pt-1.5 border-t border-white/10 text-xs text-orange-300/95 flex items-start gap-1.5">
      <Globe className="w-3.5 h-3.5 text-orange-400 shrink-0 mt-0.5" aria-hidden="true" />
      <span className="leading-relaxed">{translated}</span>
    </div>
  );
}
`;

  chatCode = chatCode.replace(
    'function MessageStatusTicks(',
    translatorBlock + '\nfunction MessageStatusTicks('
  );

  // State ekle (varsayılan açık ve hedef dil TR)
  chatCode = chatCode.replace(
    "const [draft, setDraft] = useState('');",
    "const [draft, setDraft] = useState('');\n  const [autoTranslateEnabled, setAutoTranslateEnabled] = useState(true);\n  const [translateTargetLang, setTranslateTargetLang] = useState('tr');"
  );

  // Sohbet başlığına Otomatik Çeviri aç/kapat butonu ekle
  chatCode = chatCode.replace(
    `<span className="text-xs font-mono-num text-emerald-400 shrink-0">
                  {activeChat.online ? t.onlineLabel : 'Son görülme bugün'}
                </span>`,
    `<div className="flex items-center gap-1.5 shrink-0">
                  <select
                    aria-label="Çeviri dili"
                    value={translateTargetLang}
                    onChange={(e) => setTranslateTargetLang(e.target.value)}
                    className="h-7 px-1.5 rounded-lg bg-[#0B0C0E] border border-white/10 text-[10px] font-bold text-zinc-200 focus:outline-none focus:border-orange-500"
                  >
                    <option value="tr">TR</option>
                    <option value="en">EN</option>
                    <option value="de">DE</option>
                    <option value="ru">RU</option>
                    <option value="it">IT</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => setAutoTranslateEnabled((v) => !v)}
                    title="Otomatik Dil Çevirici"
                    className={\`h-7 px-2 rounded-lg text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors \${
                      autoTranslateEnabled
                        ? 'bg-orange-500/20 text-orange-400 border border-orange-500/40'
                        : 'bg-zinc-800 text-zinc-400 border border-white/10'
                    }\`}
                  >
                    <Globe className="w-3 h-3" />
                    <span>{autoTranslateEnabled ? 'Çeviri Açık' : 'Çeviri Kapalı'}</span>
                  </button>
                </div>`
  );

  // Gelen mesaj balonlarının altına çeviriyi ekle
  chatCode = chatCode.replace(
    '<p className="text-sm leading-relaxed">{msg.text}</p>',
    `<p className="text-sm leading-relaxed">{msg.text}</p>
                      {!msg.isMe && (
                        <AutoMessageTranslator
                          text={msg.text}
                          targetLang={translateTargetLang}
                          enabled={autoTranslateEnabled}
                        />
                      )}`
  );

  fs.writeFileSync(chatPath, chatCode, 'utf8');
  console.log('CHATSVIEW_AUTO_TRANSLATOR_ADDED');
}

// 2. vite.config.ts içinde sourcemap: true aç ki hatanın gerçek dosya adını görelim
const vitePath = 'C:/VULQ/vite.config.ts';
let viteCode = fs.readFileSync(vitePath, 'utf8');
if (!viteCode.includes('sourcemap')) {
  viteCode = viteCode.replace('plugins:', 'build: { sourcemap: true },\n  plugins:');
  fs.writeFileSync(vitePath, viteCode, 'utf8');
  console.log('SOURCEMAP_ENABLED');
}

// 3. src/lib/supabase.ts ve src/lib/nativeDevice.ts içeriğini göster (Illegal constructor şüphelileri)
console.log('=== LIB/SUPABASE.TS ===');
if (fs.existsSync('C:/VULQ/src/lib/supabase.ts')) {
  console.log(fs.readFileSync('C:/VULQ/src/lib/supabase.ts', 'utf8'));
}
console.log('=== LIB/NATIVEDEVICE.TS ===');
if (fs.existsSync('C:/VULQ/src/lib/nativeDevice.ts')) {
  console.log(fs.readFileSync('C:/VULQ/src/lib/nativeDevice.ts', 'utf8'));
}
