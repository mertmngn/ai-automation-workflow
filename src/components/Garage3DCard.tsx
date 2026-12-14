import { useRef, useState } from 'react';
import { Palette, RotateCcw, Shield, SlidersHorizontal, Sparkles, Store } from 'lucide-react';
import type { GarageTheme, MotorcycleModel } from '../types/motorota';
import { SafeImage } from './SafeImage';

interface Garage3DCardProps {
  bike: MotorcycleModel;
  year: number;
  activeTheme: GarageTheme;
  storeButtonLabel: string;
  changeBikeLabel: string;
  onChangeBikeClick?: () => void;
  onOpenStoreClick?: () => void;
}

const BIKE_PAINT_OPTIONS = [
  { id: 'stock', label: 'Fabrika', swatch: '#9CA3AF', filter: 'none', badge: 'OEM' },
  { id: 'orange', label: 'VULQ Turuncu', swatch: '#B45309', filter: 'hue-rotate(-15deg) saturate(1.45) contrast(1.06)', badge: 'RACE' },
  { id: 'cobalt', label: 'Yarış Mavisi', swatch: '#2563EB', filter: 'hue-rotate(195deg) saturate(1.4)', badge: 'GP' },
  { id: 'emerald', label: 'Zümrüt', swatch: '#10B981', filter: 'hue-rotate(120deg) saturate(1.3)', badge: 'PRO' },
  { id: 'gold', label: 'Şampiyon Altın', swatch: '#EAB308', filter: 'hue-rotate(28deg) saturate(1.5) brightness(1.04)', badge: 'LTD' },
  { id: 'stealth', label: 'Mat Karbon', swatch: '#18181B', filter: 'grayscale(0.92) contrast(1.22) brightness(0.84)', badge: 'DARK' },
];

const BODY_KIT_OPTIONS = [
  { id: 'oem', name: 'Standart Fabrika', tag: 'OEM Stok', hpBonus: 0, weightDelta: 0 },
  { id: 'carbon-aero', name: 'Karbon Aero & Kanatçık', tag: 'Full Carbon', hpBonus: 6, weightDelta: -4 },
  { id: 'akrapovic', name: 'Titanyum Egzoz + Kısa Kuyruk', tag: 'Race Exhaust', hpBonus: 9, weightDelta: -6 },
  { id: 'touring-guard', name: 'Koruma Demiri & Sis Farı', tag: 'Adventure Kit', hpBonus: 0, weightDelta: 5 },
];

export function Garage3DCard({
  bike,
  year,
  activeTheme,
  storeButtonLabel,
  changeBikeLabel,
  onChangeBikeClick,
  onOpenStoreClick,
}: Garage3DCardProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ rx: 4, ry: -10, glareX: 35, glareY: 25 });
  const [isDragging, setIsDragging] = useState(false);
  const [manualYaw, setManualYaw] = useState(-10);
  const [selectedPaintId, setSelectedPaintId] = useState('stock');
  const [selectedKitId, setSelectedKitId] = useState('oem');

  const activePaint = BIKE_PAINT_OPTIONS.find((p) => p.id === selectedPaintId) ?? BIKE_PAINT_OPTIONS[0];
  const activeKit = BODY_KIT_OPTIONS.find((k) => k.id === selectedKitId) ?? BODY_KIT_OPTIONS[0];

  function updateFromPointer(clientX: number, clientY: number) {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const ny = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
    const ry = Number(((nx - 0.5) * 34).toFixed(1));
    const rx = Number(((0.5 - ny) * 20).toFixed(1));
    setManualYaw(Math.round(ry));
    setTilt({
      rx,
      ry,
      glareX: Math.round(nx * 100),
      glareY: Math.round(ny * 100),
    });
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (e.pointerType === 'mouse' || isDragging) {
      updateFromPointer(e.clientX, e.clientY);
    }
  }

  function handleSliderChange(val: number) {
    setManualYaw(val);
    setTilt({
      rx: 4,
      ry: val,
      glareX: Math.round(50 + val * 1.4),
      glareY: 28,
    });
  }

  function handleReset() {
    setManualYaw(-10);
    setTilt({ rx: 4, ry: -10, glareX: 35, glareY: 25 });
  }

  return (
    <section
      aria-label="3D Garaj Vitrini"
      className="rounded-2xl bg-[#141619] border border-white/8 overflow-hidden"
    >
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-4 pb-3 border-b border-white/6">
        <div className="min-w-0">
          <p className="text-xs text-amber-500/90 font-medium">
            3D Garaj · {activeTheme.name} · {year}
          </p>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-white truncate">
            {bike.brand} {bike.model}
          </h2>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {onOpenStoreClick && (
            <button
              type="button"
              onClick={onOpenStoreClick}
              className="min-h-[40px] px-3.5 rounded-xl bg-amber-700/16 hover:bg-amber-700/24 border border-amber-700/70/45 text-xs font-semibold text-amber-400/90 inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Store className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{storeButtonLabel}</span>
            </button>
          )}
          {onChangeBikeClick && (
            <button
              type="button"
              onClick={onChangeBikeClick}
              className="min-h-[40px] px-3.5 rounded-xl bg-[#1D2026] hover:bg-[#262A32] border border-white/10 text-xs font-medium text-zinc-200 inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-amber-500/90" aria-hidden="true" />
              <span>{changeBikeLabel}</span>
            </button>
          )}
        </div>
      </div>

      {/* Interactive 3D Stage */}
      <div
        ref={containerRef}
        data-testid="garage-3d-stage"
        onPointerMove={handlePointerMove}
        onPointerDown={(e) => {
          setIsDragging(true);
          updateFromPointer(e.clientX, e.clientY);
        }}
        onPointerUp={() => setIsDragging(false)}
        onPointerCancel={() => setIsDragging(false)}
        onPointerLeave={() => setIsDragging(false)}
        className="relative px-5 pt-5 pb-4 select-none touch-pan-y cursor-grab active:cursor-grabbing overflow-hidden"
        style={{ perspective: '1150px' }}
      >
        {activeTheme.backdropUrl && (
          <div className="absolute inset-0 pointer-events-none">
            <SafeImage
              src={activeTheme.backdropUrl}
              alt={activeTheme.name}
              className="w-full h-full object-cover opacity-48 scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-[#0B0C0E]/65 via-[#0B0C0E]/35 to-[#141619]" />
          </div>
        )}

        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: `radial-gradient(65% 60% at 50% 42%, ${activeTheme.ambientGlow} 0%, rgba(17, 19, 23, 0) 75%)`,
          }}
        />

        {/* 3D Tilted Showcase Frame */}
        <div
          className="relative mx-auto max-w-2xl rounded-2xl overflow-hidden border border-white/15 bg-[#0D0F12] shadow-2xl shadow-black/80"
          style={{
            transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
            transformStyle: 'preserve-3d',
            transition: isDragging ? 'none' : 'transform 220ms cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        >
          <div className="relative aspect-[16/10] sm:aspect-[16/9] w-full overflow-hidden">
            <div style={{ filter: activePaint.filter }} className="w-full h-full transition-all duration-300">
              <SafeImage
                src={bike.imageUrl}
                alt={`${bike.brand} ${bike.model} 3D garaj görünümü`}
                fallbackTitle={`${bike.brand} ${bike.model}`}
                className="w-full h-full object-cover scale-[1.04]"
              />
            </div>

            {/* Active Body Kit & Paint Badges */}
            <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5">
              <span className="px-2 py-0.5 rounded-md bg-black/75 border border-white/15 text-[10px] font-bold text-amber-400/90 inline-flex items-center gap-1">
                <Sparkles className="w-3 h-3" />
                {activeKit.tag}
              </span>
              <span className="px-2 py-0.5 rounded-md bg-black/75 border border-white/15 text-[10px] font-mono-num font-bold text-zinc-200">
                {activePaint.label}
              </span>
            </div>

            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background: `radial-gradient(circle at ${tilt.glareX}% ${tilt.glareY}%, rgba(251, 146, 60, 0.24) 0%, rgba(255, 255, 255, 0.06) 24%, transparent 62%)`,
              }}
            />

            <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/85 via-black/45 to-transparent pointer-events-none" />

            <div
              className="absolute inset-x-4 bottom-3.5 flex items-end justify-between gap-3"
              style={{ transform: 'translateZ(24px)' }}
            >
              <div>
                <p className="text-xs text-zinc-300">
                  {bike.segment} · {bike.engineType}
                </p>
                <p className="font-mono-num text-sm sm:text-base font-semibold text-white">
                  {bike.cc} cc · {bike.hp + activeKit.hpBonus} HP
                </p>
              </div>
              <p className="text-xs text-zinc-300 font-mono-num">
                3D {tilt.ry > 0 ? `+${tilt.ry}°` : `${tilt.ry}°`}
              </p>
            </div>
          </div>
        </div>

        {/* 3D Angle slider */}
        <div className="relative z-10 mt-4 mx-auto max-w-2xl flex items-center gap-3">
          <label htmlFor="garage-3d-angle" className="text-xs text-zinc-300 whitespace-nowrap">
            3D Bakış Açısı
          </label>
          <input
            id="garage-3d-angle"
            type="range"
            min={-24}
            max={24}
            value={manualYaw}
            onChange={(e) => handleSliderChange(Number(e.target.value))}
            className="flex-1 accent-orange-500 h-1.5 bg-white/15 rounded-lg cursor-pointer"
          />
          <button
            type="button"
            onClick={handleReset}
            aria-label="3D açıyı sıfırla"
            className="min-h-[36px] px-2.5 rounded-lg text-xs text-zinc-300 hover:text-white hover:bg-white/8 inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Sıfırla</span>
          </button>
        </div>
      </div>

      {/* Custom Paint & Body Kit Studio Controls */}
      <div className="px-5 py-3.5 border-t border-white/8 bg-[#101216] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-zinc-300 inline-flex items-center gap-1.5">
            <Palette className="w-3.5 h-3.5 text-amber-500/90" />
            <span>Renk & Kaplama:</span>
          </span>
          <div className="flex items-center gap-2 flex-wrap">
            {BIKE_PAINT_OPTIONS.map((opt) => {
              const selected = opt.id === selectedPaintId;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSelectedPaintId(opt.id)}
                  title={opt.label}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-all cursor-pointer ${
                    selected
                      ? 'bg-amber-700/20 border-amber-700/70 text-white'
                      : 'bg-[#181B20] border-white/10 text-zinc-400 hover:text-white'
                  }`}
                >
                  <span
                    className="w-3 h-3 rounded-full border border-white/30 shrink-0"
                    style={{ backgroundColor: opt.swatch }}
                  />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-zinc-300 inline-flex items-center gap-1.5">
            <Shield className="w-3.5 h-3.5 text-amber-500/90" />
            <span>Body Kit:</span>
          </span>
          <div className="flex items-center gap-1.5 flex-wrap">
            {BODY_KIT_OPTIONS.map((kit) => {
              const selected = kit.id === selectedKitId;
              return (
                <button
                  key={kit.id}
                  type="button"
                  onClick={() => setSelectedKitId(kit.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-all cursor-pointer ${
                    selected
                      ? 'bg-amber-700 text-black border-orange-400 font-bold'
                      : 'bg-[#181B20] border-white/10 text-zinc-300 hover:border-white/25'
                  }`}
                >
                  {kit.name}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Specs Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 border-t border-white/8 divide-y sm:divide-y-0 divide-x divide-white/6 bg-[#111317]">
        <div className="px-4 py-3">
          <p className="text-xs text-zinc-500">Motor Hacmi</p>
          <p className="font-mono-num text-base font-semibold text-white mt-0.5">{bike.cc} cc</p>
        </div>
        <div className="px-4 py-3">
          <p className="text-xs text-zinc-500">Maksimum Güç</p>
          <p className="font-mono-num text-base font-semibold text-amber-500/90 mt-0.5">
            {bike.hp + activeKit.hpBonus} HP
          </p>
        </div>
        <div className="px-4 py-3">
          <p className="text-xs text-zinc-500">Tork</p>
          <p className="font-mono-num text-base font-semibold text-white mt-0.5">
            {bike.torqueNm} Nm
          </p>
        </div>
        <div className="px-4 py-3">
          <p className="text-xs text-zinc-500">Islak Ağırlık</p>
          <p className="font-mono-num text-base font-semibold text-white mt-0.5">
            {bike.weightKg + activeKit.weightDelta} kg
          </p>
        </div>
      </div>
    </section>
  );
}
