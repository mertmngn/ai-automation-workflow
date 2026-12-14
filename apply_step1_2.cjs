const fs = require('fs');

// 1. LiveGpsView.tsx: Sahte 0.32 ve otomatik ilerlemeyi kaldır, gerçek GPS koordinatlarını ve mesafe hesabını kullan
const gpsPath = 'C:/VULQ/src/components/LiveGpsView.tsx';
let gpsCode = fs.readFileSync(gpsPath, 'utf8');

// Haversine mesafe (metre) ve gerçek rota tamamlama yardımcısı ekle
const haversineHelper = `
function haversineMeters(a: LatLngPoint, b: LatLngPoint): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

function computeRealProgressFromGps(waypoints: LatLngPoint[], pt: LatLngPoint | null): {
  progress: number;
  reachedStopIds: string[];
  nearFinish: boolean;
  distanceToFinishMeters: number | null;
} {
  if (!pt || !waypoints || waypoints.length === 0) {
    return { progress: 0, reachedStopIds: [], nearFinish: false, distanceToFinishMeters: null };
  }
  const finish = waypoints[waypoints.length - 1];
  const distFinish = haversineMeters(pt, finish);
  let bestIdx = 0;
  let bestDist = Infinity;
  waypoints.forEach((wp, idx) => {
    const d = haversineMeters(pt, wp);
    if (d < bestDist) {
      bestDist = d;
      bestIdx = idx;
    }
  });
  const denom = Math.max(1, waypoints.length - 1);
  const rawProg = bestDist <= 180 ? Math.min(1, bestIdx / denom) : 0;
  const nearFinish = distFinish <= 120;
  return {
    progress: nearFinish ? 1 : rawProg,
    reachedStopIds: [],
    nearFinish,
    distanceToFinishMeters: Math.round(distFinish),
  };
}
`;

if (!gpsCode.includes('function haversineMeters')) {
  gpsCode = gpsCode.replace('interface LiveGpsViewProps {', haversineHelper + '\ninterface LiveGpsViewProps {');
}

gpsCode = gpsCode.replace('const [progress, setProgress] = useState(0.32);', 'const [progress, setProgress] = useState(0);\n  const [realCoords, setRealCoords] = useState<LatLngPoint | null>(null);\n  const [realDistanceKm, setRealDistanceKm] = useState(0);');

// Gerçek GPS fix geldiğinde gerçek konumu ve kat edilen mesafeyi güncelle
gpsCode = gpsCode.replace(
  '      lastNativeFixRef.current = { pt: nextPt, ts: fix.timestampMs };',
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
      lastNativeFixRef.current = { pt: nextPt, ts: fix.timestampMs };`
);

// Sahte interval bloğunu kaldır
gpsCode = gpsCode.replace(
  /\/\/ Akıcı İlerleme Güncellemesi[\s\S]*?^\s*\}, \[isPaused, showSummary\]\);/m,
  '// İlerleme yalnızca gerçek cihaz GPS koordinatlarından hesaplanır'
);

// Başlangıç marker konumunu realCoords varsa oraya, yoksa başlangıç noktasına koy
gpsCode = gpsCode.replace(
  'const initPos = interpolatePolyline(route.waypoints, 0.32);',
  'const initPos = realCoords ?? route.waypoints[0];'
);

gpsCode = gpsCode.replace(
  'const myPos = interpolatePolyline(route.waypoints, progress);',
  'const myPos = realCoords ?? route.waypoints[0];'
);

// Haritada kat edilen izi yalnızca gerçek konum varsa çiz
gpsCode = gpsCode.replace(
  /const trail: L\.LatLngExpression\[\] = \[\];[\s\S]*?coveredLine\.setLatLngs\(trail\);/,
  'coveredLine.setLatLngs(realCoords ? [latLngs[0], [realCoords.lat, realCoords.lng]] : []);'
);

// Yumuşak amber/bakır renk tonu uygula
gpsCode = gpsCode.replace(/#F97316/g, '#D97706').replace(/#FB923C/g, '#F59E0B');

fs.writeFileSync(gpsPath, gpsCode, 'utf8');
console.log('UPDATED_LIVE_GPS_REAL_COORDS');

// 2. App.tsx içinde gözü yoran patlak orange-500 tonunu daha yumuşak amber-600/amber-500 yap
const appPath = 'C:/VULQ/src/App.tsx';
let appCode = fs.readFileSync(appPath, 'utf8');
appCode = appCode.replace(/bg-orange-500/g, 'bg-amber-600').replace(/text-orange-400/g, 'text-amber-400');
fs.writeFileSync(appPath, appCode, 'utf8');
console.log('SOFTENED_ORANGE_TO_AMBER');
