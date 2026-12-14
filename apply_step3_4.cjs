const fs = require('fs');

// 1. LiveGpsView.tsx içinde gerçek GPS mesafe/durum bilgisini alt bilgi şeridinde göster ve bitişte realDistanceKm gönder
const gpsPath = 'C:/VULQ/src/components/LiveGpsView.tsx';
let gps = fs.readFileSync(gpsPath, 'utf8');

gps = gps.replace(
  'onFinishRide(coveredKm, antiCheatVerified)',
  'onFinishRide(realDistanceKm > 0 ? realDistanceKm : coveredKm, antiCheatVerified)'
);

if (!gps.includes('Gerçek GPS')) {
  gps = gps.replace(
    '        {/* Sağ Alt Tek Dokunuş Kontrolleri: Konum Ortala + Mola Kuponu Varsa Minik İkon */}',
    `        {/* Gerçek GPS Konum & Rota Durum Bilgisi */}
        <div className="absolute top-3 left-3 z-[390] rounded-xl bg-[#0D0F13]/90 border border-white/10 px-3 py-2 text-[11px] text-zinc-200 space-y-0.5 pointer-events-none">
          <div className="font-semibold text-amber-400">
            {realCoords
              ? \`Gerçek GPS: \${realCoords.lat.toFixed(5)}, \${realCoords.lng.toFixed(5)}\`
              : 'Gerçek GPS koordinatı bekleniyor...'}
          </div>
          <div className="text-zinc-400">
            Mesafe: {realDistanceKm.toFixed(2)} km • Rota İlerleme: %{Math.round(progress * 100)}
          </div>
        </div>

        {/* Sağ Alt Tek Dokunuş Kontrolleri: Konum Ortala + Mola Kuponu Varsa Minik İkon */}`
  );
}

fs.writeFileSync(gpsPath, gps, 'utf8');
console.log('UPDATED_LIVE_GPS_STATUS');

// 2. App.tsx içinde alt menüyü sade ve eksiksiz 5 tuşlu yapıya (Akış, Rotalar, Sür, Mesajlar, Garajım) güncelle
const appPath = 'C:/VULQ/src/App.tsx';
let app = fs.readFileSync(appPath, 'utf8');

const navStart = app.indexOf('{/* ALWAYS-LOCKED 5-ITEM BOTTOM NAVIGATION BAR */}');
const navEnd = app.indexOf('{/* Modals & Native Swipeable Bottom Sheets');
if (navStart !== -1 && navEnd !== -1) {
  const cleanNav = `{/* SADE VE EKSİKSİZ ALT MENÜ */}
      <nav
        aria-label="Ana Menü"
        className="fixed bottom-0 inset-x-0 z-30 max-w-md mx-auto bg-[#0D0F13]/95 backdrop-blur-md border-t border-white/10 px-2 pt-1.5 pb-[max(env(safe-area-inset-bottom),10px)] grid grid-cols-5 gap-1"
      >
        <button
          type="button"
          onClick={() => setActiveTab('discover')}
          className={'flex flex-col items-center justify-center py-1.5 rounded-xl cursor-pointer ' + (activeTab === 'discover' ? 'text-amber-400 font-bold bg-white/5' : 'text-zinc-400')}
        >
          <Compass className="w-5 h-5" />
          <span className="text-[11px] mt-0.5">Akış</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('routes')}
          className={'flex flex-col items-center justify-center py-1.5 rounded-xl cursor-pointer ' + (activeTab === 'routes' || activeTab === 'create' ? 'text-amber-400 font-bold bg-white/5' : 'text-zinc-400')}
        >
          <RouteIcon className="w-5 h-5" />
          <span className="text-[11px] mt-0.5">Rotalar</span>
        </button>

        <button
          type="button"
          onClick={() => {
            try {
              if (routes && routes[0] && typeof handleStartGps === 'function') {
                handleStartGps(routes[0].id);
              } else {
                setActiveTab('routes');
              }
            } catch {
              setActiveTab('routes');
            }
          }}
          className="flex flex-col items-center justify-center py-1.5 rounded-xl bg-amber-600 text-black font-bold shadow-md cursor-pointer"
        >
          <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><polygon points="3 11 22 2 13 21 11 13 3 11" /></svg>
          <span className="text-[11px] mt-0.5">Sür</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('chats')}
          className={'flex flex-col items-center justify-center py-1.5 rounded-xl cursor-pointer ' + (activeTab === 'chats' ? 'text-amber-400 font-bold bg-white/5' : 'text-zinc-400')}
        >
          <MessageCircle className="w-5 h-5" />
          <span className="text-[11px] mt-0.5">Mesajlar</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('garage')}
          className={'flex flex-col items-center justify-center py-1.5 rounded-xl cursor-pointer ' + (activeTab === 'garage' ? 'text-amber-400 font-bold bg-white/5' : 'text-zinc-400')}
        >
          <User className="w-5 h-5" />
          <span className="text-[11px] mt-0.5">Garajım</span>
        </button>
      </nav>

      `;
  app = app.slice(0, navStart) + cleanNav + app.slice(navEnd);
  fs.writeFileSync(appPath, app, 'utf8');
  console.log('UPDATED_CLEAN_5_TAB_NAV');
}
