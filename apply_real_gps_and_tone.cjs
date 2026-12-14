const fs = require('fs');

// 1. LiveGpsView.tsx: Başlangıç noktasına yakınlık şartı (250m), gerçek GPS konumu ve başa dönmeyen harita
const gpsPath = 'C:/VULQ/src/components/LiveGpsView.tsx';
let gps = fs.readFileSync(gpsPath, 'utf8');

if (!gps.includes('const [isAtStartPoint')) {
  gps = gps.replace(
    'const [realDistanceKm, setRealDistanceKm] = useState(0);',
    `const [realDistanceKm, setRealDistanceKm] = useState(0);
  const [distanceToStartMeters, setDistanceToStartMeters] = useState<number | null>(null);
  const [isAtStartPoint, setIsAtStartPoint] = useState(false);
  const hasCenteredInitialGpsRef = useRef(false);`
  );
}

// GPS fix geldiğinde önce başlangıç noktasına olan mesafeyi ölç; 250m içinde değilse sürüşü başlatma
gps = gps.replace(
  `      const prevFix = lastNativeFixRef.current;
      if (prevFix) {
        const stepMeters = haversineMeters(prevFix.pt, nextPt);
        if (stepMeters >= 3 && stepMeters < 5000) {
          setRealDistanceKm((prevKm) => Number((prevKm + stepMeters / 1000).toFixed(2)));
        }
      }
      setRealCoords(nextPt);
      const gpsEval = computeRealProgressFromGps(route.waypoints, nextPt);
      setProgress(gpsEval.progress);
      setTick((tk) => tk + 1);
      lastNativeFixRef.current = { pt: nextPt, ts: fix.timestampMs };
      channel.broadcastPosition(fix.lat, fix.lng, Math.round(fix.speedKmh ?? 0));`,
  `      const startPt = route.waypoints[0];
      const distStart = startPt ? Math.round(haversineMeters(nextPt, startPt)) : 0;
      setDistanceToStartMeters(distStart);
      const reachedStart = distStart <= 250;
      if (reachedStart && !isAtStartPoint) {
        setIsAtStartPoint(true);
      }
      setRealCoords(nextPt);

      if (reachedStart || isAtStartPoint) {
        const prevFix = lastNativeFixRef.current;
        if (prevFix) {
          const stepMeters = haversineMeters(prevFix.pt, nextPt);
          if (stepMeters >= 3 && stepMeters < 5000) {
            setRealDistanceKm((prevKm) => Number((prevKm + stepMeters / 1000).toFixed(2)));
          }
        }
        const gpsEval = computeRealProgressFromGps(route.waypoints, nextPt);
        setProgress(gpsEval.progress);
        channel.broadcastPosition(fix.lat, fix.lng, Math.round(fix.speedKmh ?? 0));
      }
      setTick((tk) => tk + 1);
      lastNativeFixRef.current = { pt: nextPt, ts: fix.timestampMs };`
);

// Harita kullanıcıyı zorla başa geri döndürmesin: kullanıcı haritayı sürüklerse autoFollow kapansın
gps = gps.replace(
  '    mapRef.current = map;',
  `    mapRef.current = map;
    map.on('dragstart', () => setAutoFollow(false));`
);

// Harita güncellemesinde sadece gerçek GPS varsa marker'ı gerçek koordinata koy ve ilk kez merkezle
gps = gps.replace(
  `    const myPos = realCoords ?? route.waypoints[0];
    myMarker.setLatLng([myPos.lat, myPos.lng]);

    coveredLine.setLatLngs(realCoords ? [latLngs[0], [realCoords.lat, realCoords.lng]] : []);

    if (autoFollow) {
      map.panTo([myPos.lat, myPos.lng], { animate: true, duration: 0.4 });
    }
  }, [progress, route.waypoints, autoFollow]);`,
  `    if (!realCoords) return;
    myMarker.setLatLng([realCoords.lat, realCoords.lng]);

    if (isAtStartPoint && route.waypoints[0]) {
      coveredLine.setLatLngs([
        [route.waypoints[0].lat, route.waypoints[0].lng],
        [realCoords.lat, realCoords.lng],
      ]);
    } else {
      coveredLine.setLatLngs([]);
    }

    if (!hasCenteredInitialGpsRef.current) {
      hasCenteredInitialGpsRef.current = true;
      map.setView([realCoords.lat, realCoords.lng], 14, { animate: true });
    } else if (autoFollow) {
      map.panTo([realCoords.lat, realCoords.lng], { animate: true, duration: 0.4 });
    }
  }, [realCoords, isAtStartPoint, route.waypoints, autoFollow]);`
);

// handleCenterOnMe gerçek GPS koordinatını ortalasın
gps = gps.replace(
  `    const myPos = interpolatePolyline(route.waypoints, progress);
    map.setView([myPos.lat, myPos.lng], Math.max(map.getZoom(), 12), { animate: true });`,
  `    const myPos = realCoords ?? route.waypoints[0];
    map.setView([myPos.lat, myPos.lng], Math.max(map.getZoom(), 14), { animate: true });`
);

// Başlangıç noktası uyarısı ve durum kutusunu güncelle
gps = gps.replace(
  `          <div className="text-zinc-400">
            Mesafe: {realDistanceKm.toFixed(2)} km • Rota İlerleme: %{Math.round(progress * 100)}
          </div>`,
  `          {!isAtStartPoint ? (
            <div className="text-amber-300/90">
              {distanceToStartMeters !== null
                ? \`Başlangıç noktasına \${distanceToStartMeters >= 1000 ? (distanceToStartMeters / 1000).toFixed(1) + ' km' : distanceToStartMeters + ' m'} uzaktasın. Sürüşe katılmak için başlangıç noktasına gitmelisin.\`
                : 'Konum doğrulanıyor...'}
            </div>
          ) : (
            <div className="text-emerald-400">
              Başlangıç noktası doğrulandı • Mesafe: {realDistanceKm.toFixed(2)} km • İlerleme: %{Math.round(progress * 100)}
            </div>
          )}`
);

// Turuncu tonu biraz daha kıs
gps = gps
  .replace(/bg-orange-500/g, 'bg-amber-700')
  .replace(/hover:bg-orange-400/g, 'hover:bg-amber-600')
  .replace(/text-orange-400/g, 'text-amber-500/85')
  .replace(/#D97706/gi, '#92400E')
  .replace(/#F59E0B/gi, '#B45309');

fs.writeFileSync(gpsPath, gps, 'utf8');
console.log('UPDATED_REAL_GPS_START_CHECK');

// 2. App.tsx: Kampanya GPS başlatmada erken sahte toast yerine gerçek konum kontrolü uyarısı ve daha kısık turuncu
const appPath = 'C:/VULQ/src/App.tsx';
let app = fs.readFileSync(appPath, 'utf8');

app = app.replace(
  'showToast(`${campaign.brandName} Resmi Sürüşü GPS Anti-Cheat ile başlatıldı!`);',
  'showToast(`${campaign.brandName} rotası açıldı. Başlangıç noktasına vardığında GPS seni sürüşe alacak.`);'
);

app = app
  .replace(/bg-amber-600/g, 'bg-amber-700')
  .replace(/text-amber-400/g, 'text-amber-500/85')
  .replace(/border-amber-500\/40/g, 'border-amber-700/40');

fs.writeFileSync(appPath, app, 'utf8');
console.log('UPDATED_APP_JOIN_AND_TONE');
