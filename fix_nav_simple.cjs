const fs = require('fs');
const appPath = 'C:/VULQ/src/App.tsx';
let code = fs.readFileSync(appPath, 'utf8');

// 1. Garajım butonunun sekme değerini 'garage' yap
code = code.replace(
  "onClick={() => setActiveTab('profile')}\n          className={'flex flex-col items-center justify-center py-1.5 rounded-xl cursor-pointer ' + (activeTab === 'profile' ? 'text-orange-400 font-bold' : 'text-zinc-400')}",
  "onClick={() => setActiveTab('garage')}\n          className={'flex flex-col items-center justify-center py-1.5 rounded-xl cursor-pointer ' + (activeTab === 'garage' ? 'text-orange-400 font-bold' : 'text-zinc-400')}"
);

// 2. Sür butonunu her durumda güvenli çalışacak şekilde güncelle
code = code.replace(
  /onClick=\{\(\) => \{\s*if \(routes\[0\]\) handleStartGps\(routes\[0\]\.id\);\s*else setActiveTab\('routes'\);\s*\}\}/,
  `onClick={() => {
              try {
                if (routes && routes[0] && typeof handleStartGps === 'function') {
                  handleStartGps(routes[0].id);
                } else {
                  setActiveTab('routes');
                }
              } catch {
                setActiveTab('routes');
              }
            }}`
);

// 3. Hiçbir sekme eşleşmezse discover fallback ekle
code = code.replace(
  "        {activeTab === 'garage' && (",
  "        {!['discover', 'routes', 'create', 'chats', 'garage'].includes(activeTab) && setActiveTab('discover')}\n        {activeTab === 'garage' && ("
);

fs.writeFileSync(appPath, code, 'utf8');
console.log('UPDATED_NAV_AND_FALLBACK');
