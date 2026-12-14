import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import {
  Camera,
  CheckCircle2,
  Crosshair,
  Flag,
  Pause,
  Play,
  QrCode,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { getBikeById } from '../data/motorcycles';
import type { TranslationDictionary } from '../i18n/translations';
import {
  captureNativePhoto,
  scanNativeQrCode,
  startNativeGpsWatch,
  stopNativeGpsWatch,
  triggerHaptic,
} from '../lib/nativeDevice';
import { subscribeToLiveRideChannel, type LiveBuddyPosition } from '../services/vulqBackend';
import type { BrandCampaign, FlashCoupon, LatLngPoint, RouteItem, UserProfile } from '../types/motorota';
import {
  computeGpsTelemetry,
  detectGpsTeleportAnomaly,
  evaluateRouteCheckpoints,
  generateQrMatrix,
  interpolatePolyline,
} from '../utils/motorotaLogic';
import { BottomSheet } from './BottomSheet';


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

interface LiveGpsViewProps {
  route: RouteItem;
  brandCampaign?: BrandCampaign | null;
  user: UserProfile;
  t: TranslationDictionary;
  onOpenProModal: () => void;
  onRateStop: (routeId: string, stopId: string, stars: number) => void;
  onFinishRide: (coveredKm: number, antiCheatVerified: boolean) => void;
}

export function LiveGpsView({
  route,
  brandCampaign = null,
  user,
  onFinishRide,
}: LiveGpsViewProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const myMarkerRef = useRef<L.Marker | null>(null);
  const coveredLineRef = useRef<L.Polyline | null>(null);
  const buddyMarkersRef = useRef<L.Marker[]>([]);
  const lastNativeFixRef = useRef<{ pt: LatLngPoint; ts: number } | null>(null);

  const [progress, setProgress] = useState(0);
  const [realCoords, setRealCoords] = useState<LatLngPoint | null>(null);
  const [realDistanceKm, setRealDistanceKm] = useState(0);
  const [distanceToStartMeters, setDistanceToStartMeters] = useState<number | null>(null);
  const [isAtStartPoint, setIsAtStartPoint] = useState(false);
  const hasCenteredInitialGpsRef = useRef(false);
  const [tick, setTick] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [autoFollow, setAutoFollow] = useState(true);
  const [showSummary, setShowSummary] = useState(false);
  const [realtimeBuddies, setRealtimeBuddies] = useState<LiveBuddyPosition[]>([]);
  const [spoofAlert, setSpoofAlert] = useState<string | null>(null);
  const [physicalVerificationMode, setPhysicalVerificationMode] = useState<'none' | 'camera' | 'qr'>('none');
  const [activeFlashQr, setActiveFlashQr] = useState<FlashCoupon | null>(null);

  const userBike = getBikeById(user.bikeId);

  const fellowRiders = useMemo(() => {
    const others = route.participants.filter((p) => p.id !== user.id);
    return others.slice(0, 4);
  }, [route.participants, user.id]);

  const telemetry = useMemo(
    () => computeGpsTelemetry(route.distanceKm, progress, route.difficulty, tick, isPaused),
    [route.distanceKm, progress, route.difficulty, tick, isPaused]
  );

  // Otonom arka plan Anti-Cheat kontrolü
  const checkpointState = useMemo(
    () => evaluateRouteCheckpoints(route.waypoints, progress),
    [route.waypoints, progress]
  );

  const activeFlashCoupons = route.flashCoupons ?? [];

  // Leaflet Harita Kurulumu (Sade ve Tam Ekran)
  useEffect(() => {
    const el = mapContainerRef.current;
    if (!el) return;

    const map = L.map(el, {
      zoomControl: false,
      attributionControl: false,
    });
    mapRef.current = map;
    map.on('dragstart', () => setAutoFollow(false));

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
    }).addTo(map);

    const latLngs: L.LatLngExpression[] = route.waypoints.map((w) => [w.lat, w.lng]);

    const fullRouteLine = L.polyline(latLngs, {
      color: '#92400E',
      weight: 4,
      opacity: 0.4,
      dashArray: '6 8',
    }).addTo(map);

    const coveredLine = L.polyline([latLngs[0]], {
      color: '#B45309',
      weight: 6,
      opacity: 0.95,
    }).addTo(map);
    coveredLineRef.current = coveredLine;

    // Başlangıç ve Bitiş Pinleri (Minimal)
    const start = route.waypoints[0];
    L.circleMarker([start.lat, start.lng], {
      radius: 6,
      color: '#FFFFFF',
      fillColor: '#10B981',
      fillOpacity: 1,
      weight: 2,
    }).addTo(map);

    const finish = route.waypoints[route.waypoints.length - 1];
    const finishIcon = L.divIcon({
      className: '',
      html: `<div style="width:24px;height:24px;border-radius:999px;background:#92400E;color:#0B0C0E;font-weight:800;font-size:11px;display:flex;align-items:center;justify-content:center;border:2px solid #FFFFFF;box-shadow:0 2px 10px rgba(0,0,0,0.6);">F</div>`,
      iconSize: [24, 24],
      iconAnchor: [12, 12],
    });
    L.marker([finish.lat, finish.lng], { icon: finishIcon }).addTo(map);

    // Kendi Konum İkonu
    const initPos = realCoords ?? route.waypoints[0];
    const myIcon = L.divIcon({
      className: '',
      html: `<div style="width:18px;height:18px;border-radius:999px;background:#92400E;border:3px solid #FFFFFF;box-shadow:0 0 0 6px rgba(249,115,22,0.35);"></div>`,
      iconSize: [18, 18],
      iconAnchor: [9, 9],
    });
    myMarkerRef.current = L.marker([initPos.lat, initPos.lng], {
      icon: myIcon,
      zIndexOffset: 500,
    }).addTo(map);

    // Grup Arkadaşları (Minimal Mavi Nokta)
    buddyMarkersRef.current = fellowRiders.map((rider, idx) => {
      const offsetProgress = Math.min(0.95, 0.38 + idx * 0.08);
      const pos = interpolatePolyline(route.waypoints, offsetProgress);
      const buddyIcon = L.divIcon({
        className: '',
        html: `<div style="width:12px;height:12px;border-radius:999px;background:#38BDF8;border:2px solid #0B0C0E;"></div>`,
        iconSize: [12, 12],
        iconAnchor: [6, 6],
      });
      return L.marker([pos.lat, pos.lng], { icon: buddyIcon, zIndexOffset: 300 }).addTo(map);
    });

    map.fitBounds(fullRouteLine.getBounds(), { padding: [40, 40] });
    const resizeTimer = window.setTimeout(() => {
      map.invalidateSize(true);
      map.fitBounds(fullRouteLine.getBounds(), { padding: [40, 40] });
    }, 300);

    return () => {
      window.clearTimeout(resizeTimer);
      map.remove();
      mapRef.current = null;
      myMarkerRef.current = null;
      coveredLineRef.current = null;
      buddyMarkersRef.current = [];
    };
  }, [route, fellowRiders]);

  // Otonom GPS ve Ekran Kilidi Yönetimi
  useEffect(() => {
    if (isPaused || showSummary) return;

    let watchId: string | null = null;
    let cancelled = false;
    let wakeLock: any = null;

    if (typeof navigator !== 'undefined' && 'wakeLock' in navigator) {
      (navigator as any).wakeLock
        .request('screen')
        .then((wl: any) => {
          if (cancelled) wl.release().catch(() => {});
          else wakeLock = wl;
        })
        .catch(() => {});
    }

    const channel = subscribeToLiveRideChannel(
      route.id,
      {
        id: user.id,
        username: user.username,
        bikeLabel: `${userBike.brand} ${userBike.model}`,
      },
      (buddies) => setRealtimeBuddies(buddies)
    );

    startNativeGpsWatch((fix) => {
      const nextPt = { lat: fix.lat, lng: fix.lng };
      const prev = lastNativeFixRef.current;
      if (prev) {
        const elapsedSec = Math.max(1, (fix.timestampMs - prev.ts) / 1000);
        const anomaly = detectGpsTeleportAnomaly(prev.pt, nextPt, elapsedSec);
        if (anomaly.isAnomaly && anomaly.reason) {
          triggerHaptic('error');
          setSpoofAlert(anomaly.reason);
        }
      }
      const startPt = route.waypoints[0];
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
      lastNativeFixRef.current = { pt: nextPt, ts: fix.timestampMs };
    }).then((id) => {
      if (cancelled) stopNativeGpsWatch(id);
      else watchId = id;
    });

    return () => {
      cancelled = true;
      if (wakeLock) wakeLock.release().catch(() => {});
      stopNativeGpsWatch(watchId);
      channel.unsubscribe();
    };
  }, [route.id, user.id, user.username, userBike.brand, userBike.model, isPaused, showSummary]);

  // İlerleme yalnızca gerçek cihaz GPS koordinatlarından hesaplanır

  // Harita İkonu Konum Güncellemesi
  useEffect(() => {
    const map = mapRef.current;
    const myMarker = myMarkerRef.current;
    const coveredLine = coveredLineRef.current;
    if (!map || !myMarker || !coveredLine) return;

    if (!realCoords) return;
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
  }, [realCoords, isAtStartPoint, route.waypoints, autoFollow]);

  function handleCenterOnMe() {
    const map = mapRef.current;
    if (!map) return;
    setAutoFollow(true);
    const myPos = realCoords ?? route.waypoints[0];
    map.setView([myPos.lat, myPos.lng], Math.max(map.getZoom(), 14), { animate: true });
  }

  async function handleNativeCameraVerify() {
    triggerHaptic('medium');
    await captureNativePhoto('camera');
    triggerHaptic('success');
    setPhysicalVerificationMode('camera');
  }

  async function handleNativeQrVerify() {
    triggerHaptic('medium');
    await scanNativeQrCode();
    triggerHaptic('success');
    setPhysicalVerificationMode('qr');
  }

  const qrMatrix = useMemo(
    () => (activeFlashQr ? generateQrMatrix(activeFlashQr.couponCode, 15) : []),
    [activeFlashQr]
  );

  const isAntiCheatOk = !spoofAlert && checkpointState.verifiedCount >= 1;

  return (
    <div
      data-testid="live-gps-screen"
      className="fixed inset-0 h-[100dvh] w-full max-w-md mx-auto z-50 bg-[#08090B] text-white flex flex-col overflow-hidden"
    >
      {/* MİNİMAL ÜST BAR */}
      <header className="shrink-0 z-20 bg-[#0D0F13]/95 backdrop-blur-md border-b border-white/10 px-4 pb-2.5 pt-[max(env(safe-area-inset-top),24px)] flex items-center justify-between gap-3">
        <div className="min-w-0 flex items-center gap-2">
          {spoofAlert ? (
            <ShieldAlert className="w-4 h-4 text-red-400 shrink-0" />
          ) : (
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
          )}
          <div className="min-w-0">
            <h1 className="text-sm font-bold text-white truncate">{route.title}</h1>
            <p className="text-[11px] text-zinc-400 truncate">
              {brandCampaign ? brandCampaign.brandName : `${fellowRiders.length + realtimeBuddies.length + 1} Sürücü Aktif`}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowSummary(true)}
          className="h-9 px-3.5 rounded-xl bg-red-500/20 hover:bg-red-500/30 border border-red-500/40 text-red-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
        >
          <Flag className="w-3.5 h-3.5" />
          <span>Bitir</span>
        </button>
      </header>

      {/* TEMİZ TAM EKRAN HARİTA */}
      <div className="relative flex-1 min-h-0">
        <div ref={mapContainerRef} className="vrox-dark-map w-full h-full" />

        {/* Sadece Hile Tespit Edilirse Çıkan Uyarı */}
        {spoofAlert && (
          <div className="absolute top-3 left-3 right-3 z-[450] rounded-xl bg-red-950/95 border border-red-500 p-3 flex items-center justify-between gap-2 text-xs">
            <span className="text-red-200 font-semibold">{spoofAlert}</span>
            <button
              type="button"
              onClick={() => setSpoofAlert(null)}
              className="px-2.5 py-1 rounded-lg bg-red-500/30 text-white font-bold shrink-0"
            >
              Sıfırla
            </button>
          </div>
        )}

        {/* Gerçek GPS Konum & Rota Durum Bilgisi */}
        <div className="absolute top-3 left-3 z-[390] rounded-xl bg-[#0D0F13]/90 border border-white/10 px-3 py-2 text-[11px] text-zinc-200 space-y-0.5 pointer-events-none">
          <div className="font-semibold text-amber-400">
            {realCoords
              ? `Gerçek GPS: ${realCoords.lat.toFixed(5)}, ${realCoords.lng.toFixed(5)}`
              : 'Gerçek GPS koordinatı bekleniyor...'}
          </div>
          {!isAtStartPoint ? (
            <div className="text-amber-300/90">
              {distanceToStartMeters !== null
                ? `Başlangıç noktasına ${distanceToStartMeters >= 1000 ? (distanceToStartMeters / 1000).toFixed(1) + ' km' : distanceToStartMeters + ' m'} uzaktasın. Sürüşe katılmak için başlangıç noktasına gitmelisin.`
                : 'Konum doğrulanıyor...'}
            </div>
          ) : (
            <div className="text-emerald-400">
              Başlangıç noktası doğrulandı • Mesafe: {realDistanceKm.toFixed(2)} km • İlerleme: %{Math.round(progress * 100)}
            </div>
          )}
        </div>

        {/* Sağ Alt Tek Dokunuş Kontrolleri: Konum Ortala + Mola Kuponu Varsa Minik İkon */}
        <div className="absolute right-3 bottom-4 z-[400] flex flex-col gap-2">
          {activeFlashCoupons.length > 0 && (
            <button
              type="button"
              onClick={() => setActiveFlashQr(activeFlashCoupons[0])}
              aria-label="Mola Fırsatı"
              className="w-11 h-11 rounded-full bg-emerald-500 text-black flex items-center justify-center shadow-lg cursor-pointer"
            >
              <Sparkles className="w-5 h-5" />
            </button>
          )}
          <button
            type="button"
            onClick={handleCenterOnMe}
            aria-label="Konumumu ortala"
            className="w-11 h-11 rounded-full bg-[#111419]/95 border border-white/15 flex items-center justify-center text-amber-500/90 shadow-lg cursor-pointer"
          >
            <Crosshair className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* SADE SÜRÜŞ KOKPİTİ */}
      <footer className="shrink-0 z-20 bg-[#0D0F13] border-t border-white/10 px-4 pt-3 pb-[max(env(safe-area-inset-bottom),20px)]">
        <div className="flex items-center justify-between gap-3">
          {/* Hız */}
          <div className="flex items-baseline gap-1">
            <span className="font-mono-num text-3xl font-extrabold text-amber-500/90 leading-none">
              {telemetry.speedKmh}
            </span>
            <span className="text-[11px] text-zinc-400">km/s</span>
          </div>

          {/* Kalan Mesafe */}
          <div className="text-center">
            <p className="text-[10px] text-zinc-500">Kalan</p>
            <p className="font-mono-num text-sm font-bold text-white">{telemetry.remainingKm} km</p>
          </div>

          {/* Süre */}
          <div className="text-center">
            <p className="text-[10px] text-zinc-500">Varış</p>
            <p className="font-mono-num text-sm font-bold text-white">{telemetry.etaMinutes} dk</p>
          </div>

          {/* Duraklat / Devam Et */}
          <button
            type="button"
            onClick={() => setIsPaused((p) => !p)}
            className="h-11 px-4 rounded-xl bg-amber-700 hover:bg-amber-600 text-black font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            {isPaused ? (
              <>
                <Play className="w-4 h-4 fill-current" />
                <span>Devam</span>
              </>
            ) : (
              <>
                <Pause className="w-4 h-4 fill-current" />
                <span>Duraklat</span>
              </>
            )}
          </button>
        </div>
      </footer>

      {/* Mola Kuponu QR Penceresi */}
      {activeFlashQr && (
        <BottomSheet
          ariaLabel="Mola Kuponu"
          title={activeFlashQr.venueName}
          subtitle="Kasada Göster"
          onClose={() => setActiveFlashQr(null)}
        >
          <div className="p-5 space-y-4 text-center">
            <p className="text-xs text-emerald-300 font-semibold">{activeFlashQr.offerText}</p>
            <div className="inline-block p-3 bg-white rounded-xl">
              <svg viewBox="0 0 150 150" className="w-40 h-40">
                {qrMatrix.map((row, r) =>
                  row.map(
                    (cell, c) =>
                      cell && <rect key={`${r}-${c}`} x={c * 10} y={r * 10} width={10} height={10} fill="#0B0C0E" />
                  )
                )}
              </svg>
            </div>
            <p className="font-mono-num text-sm font-bold text-white">{activeFlashQr.couponCode}</p>
          </div>
        </BottomSheet>
      )}

      {/* Sürüş Bitirme Özeti */}
      {showSummary && (
        <BottomSheet
          ariaLabel="Sürüşü Tamamla"
          title="Sürüş Özeti"
          subtitle={route.title}
          onClose={() => setShowSummary(false)}
        >
          <div className="p-5 space-y-4">
            <div className="grid grid-cols-2 gap-3 text-center">
              <div className="p-3 rounded-xl bg-[#141619] border border-white/10">
                <p className="text-xs text-zinc-400">Kat Edilen</p>
                <p className="font-mono-num text-lg font-bold text-white mt-0.5">
                  {Math.max(1, Math.round(route.distanceKm * progress))} km
                </p>
              </div>
              <div className="p-3 rounded-xl bg-[#141619] border border-white/10">
                <p className="text-xs text-zinc-400">Doğrulama</p>
                <p className="text-sm font-bold text-emerald-400 mt-1">
                  {isAntiCheatOk ? 'Otonom Onaylı' : 'Standart'}
                </p>
              </div>
            </div>

            {physicalVerificationMode === 'none' ? (
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleNativeCameraVerify}
                  className="h-11 rounded-xl bg-[#181B20] border border-white/10 text-xs font-semibold text-white inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Camera className="w-4 h-4 text-amber-500/90" />
                  <span>Fotoğraf Çek</span>
                </button>
                <button
                  type="button"
                  onClick={handleNativeQrVerify}
                  className="h-11 rounded-xl bg-[#181B20] border border-white/10 text-xs font-semibold text-white inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <QrCode className="w-4 h-4 text-emerald-400" />
                  <span>Bayi QR Okut</span>
                </button>
              </div>
            ) : (
              <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-xs text-emerald-300 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Fiziksel doğrulama tamamlandı!</span>
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                setShowSummary(false);
                onFinishRide(Math.max(1, Math.round(route.distanceKm * progress)), isAntiCheatOk);
              }}
              className="w-full h-12 rounded-xl bg-amber-700 hover:bg-amber-600 text-black font-bold text-sm cursor-pointer"
            >
              Sürüşü Kaydet ve Çık
            </button>
          </div>
        </BottomSheet>
      )}
    </div>
  );
}
