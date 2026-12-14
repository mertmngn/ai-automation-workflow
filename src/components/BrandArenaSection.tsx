import { useMemo, useState } from 'react';
import {
  Award,
  BadgeCheck,
  Building2,
  Calendar,
  ChevronRight,
  Flag,
  Lock,
  MapPin,
  Navigation,
  ShieldCheck,
  Trophy,
} from 'lucide-react';
import { triggerHaptic } from '../lib/nativeDevice';
import type { BrandCampaign, MotorcycleModel } from '../types/motorota';
import {
  brandCampaignToRouteItem,
  checkBrandCampaignEligibility,
} from '../utils/motorotaLogic';
import { BadgeEmblemSvg } from './BadgeEmblemSvg';
import { BottomSheet } from './BottomSheet';
import { RouteMiniMap } from './RouteMiniMap';
import { SafeImage } from './SafeImage';

interface BrandArenaSectionProps {
  campaigns: BrandCampaign[];
  userBike: MotorcycleModel;
  completedCampaignIds: string[];
  onStartBrandCampaignGps: (campaign: BrandCampaign) => void;
  onOpenBrandPartnerPortal: () => void;
  onOpenCertificateWallet: (campaignId: string) => void;
  compactHeader?: boolean;
}

interface OemThemeClasses {
  border: string;
  topBar: string;
  brandText: string;
  accentBg: string;
  ctaBg: string;
  badgeBorder: string;
}

export function getOemThemeClasses(brandName: string): OemThemeClasses {
  const key = brandName.toLowerCase();
  if (key.includes('yamaha')) {
    return {
      border: 'border-[#0057FF]/55 hover:border-[#3B82F6]',
      topBar: 'bg-gradient-to-r from-[#0057FF] via-[#2563EB] to-[#38BDF8]',
      brandText: 'text-[#60A5FA]',
      accentBg: 'bg-[#0057FF]/18 border-[#0057FF]/50 text-[#93C5FD]',
      ctaBg: 'bg-[#0057FF] hover:bg-[#1D6BFF] text-white',
      badgeBorder: 'border-[#0057FF]/45 bg-[#0057FF]/10',
    };
  }
  if (key.includes('honda')) {
    return {
      border: 'border-[#E60012]/55 hover:border-[#F87171]',
      topBar: 'bg-gradient-to-r from-[#E60012] via-[#DC2626] to-[#B45309]',
      brandText: 'text-[#F87171]',
      accentBg: 'bg-[#E60012]/18 border-[#E60012]/50 text-[#FCA5A5]',
      ctaBg: 'bg-[#E60012] hover:bg-[#FF1A2B] text-white',
      badgeBorder: 'border-[#E60012]/45 bg-[#E60012]/10',
    };
  }
  if (key.includes('bmw')) {
    return {
      border: 'border-[#0066B1]/55 hover:border-[#38BDF8]',
      topBar: 'bg-gradient-to-r from-[#0066B1] via-[#38BDF8] to-[#E60012]',
      brandText: 'text-[#38BDF8]',
      accentBg: 'bg-[#0066B1]/20 border-[#0066B1]/55 text-[#BAE6FD]',
      ctaBg: 'bg-[#0066B1] hover:bg-[#0284C7] text-white',
      badgeBorder: 'border-[#0066B1]/45 bg-[#0066B1]/10',
    };
  }
  if (key.includes('ducati')) {
    return {
      border: 'border-[#CC0000]/55 hover:border-[#EF4444]',
      topBar: 'bg-gradient-to-r from-[#CC0000] via-[#EF4444] to-[#7F1D1D]',
      brandText: 'text-[#FCA5A5]',
      accentBg: 'bg-[#CC0000]/18 border-[#CC0000]/50 text-[#FECACA]',
      ctaBg: 'bg-[#CC0000] hover:bg-[#DC2626] text-white',
      badgeBorder: 'border-[#CC0000]/45 bg-[#CC0000]/10',
    };
  }
  if (key.includes('kawasaki')) {
    return {
      border: 'border-[#16A34A]/55 hover:border-[#4ADE80]',
      topBar: 'bg-gradient-to-r from-[#16A34A] via-[#22C55E] to-[#84CC16]',
      brandText: 'text-[#4ADE80]',
      accentBg: 'bg-[#16A34A]/18 border-[#16A34A]/50 text-[#BBF7D0]',
      ctaBg: 'bg-[#16A34A] hover:bg-[#22C55E] text-black',
      badgeBorder: 'border-[#16A34A]/45 bg-[#16A34A]/10',
    };
  }
  return {
    border: 'border-[#FF6600]/55 hover:border-[#D97706]',
    topBar: 'bg-gradient-to-r from-[#FF6600] via-[#B45309] to-[#FBBF24]',
    brandText: 'text-[#D97706]',
    accentBg: 'bg-[#FF6600]/18 border-[#FF6600]/50 text-[#FED7AA]',
    ctaBg: 'bg-[#FF6600] hover:bg-[#B45309] text-black',
    badgeBorder: 'border-[#FF6600]/45 bg-[#FF6600]/10',
  };
}

export function BrandArenaSection({
  campaigns,
  userBike,
  completedCampaignIds,
  onStartBrandCampaignGps,
  onOpenBrandPartnerPortal,
  onOpenCertificateWallet,
  compactHeader = false,
}: BrandArenaSectionProps) {
  const [selectedCampaignId, setSelectedCampaignId] = useState<string | null>(null);

  const selectedCampaign = useMemo(
    () => campaigns.find((c) => c.id === selectedCampaignId) ?? null,
    [campaigns, selectedCampaignId]
  );

  const selectedRoutePreview = useMemo(
    () => (selectedCampaign ? brandCampaignToRouteItem(selectedCampaign) : null),
    [selectedCampaign]
  );

  if (campaigns.length === 0) return null;

  return (
    <section
      aria-label="Resmi Marka Sürüşleri"
      data-testid="brand-arena-section"
      className="space-y-3"
    >
      {/* Prestigious Section Header */}
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-[11px] font-bold tracking-[0.14em] uppercase text-amber-500/90 flex items-center gap-1.5">
            <Trophy className="w-3.5 h-3.5" aria-hidden="true" />
            <span>OFFICIAL BRAND CHALLENGES · BRAND ARENA</span>
          </p>
          <h2
            className={`font-display font-extrabold text-white tracking-tight mt-0.5 ${
              compactHeader ? 'text-lg sm:text-xl' : 'text-xl sm:text-2xl'
            }`}
          >
            Resmi Marka Sürüşleri
          </h2>
        </div>

        <button
          type="button"
          data-testid="open-oem-partner-btn"
          onClick={() => {
            triggerHaptic('light');
            onOpenBrandPartnerPortal();
          }}
          className="min-h-[38px] px-3.5 rounded-xl bg-[#161920] hover:bg-[#1E232D] border border-white/12 text-xs font-semibold text-zinc-200 hover:text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <Building2 className="w-3.5 h-3.5 text-amber-500/90" aria-hidden="true" />
          <span>Marka Partneri Ol (OEM)</span>
          <ChevronRight className="w-3.5 h-3.5 text-zinc-400" aria-hidden="true" />
        </button>
      </div>

      {/* Cinematic OEM Cards (Horizontal snap carousel inside max-w-md shell) */}
      <div className="flex gap-3 overflow-x-auto pb-1 snap-x snap-mandatory">
        {campaigns.map((camp) => {
          const theme = getOemThemeClasses(camp.brandName);
          const elig = checkBrandCampaignEligibility(camp, userBike);
          const hasCertificate = completedCampaignIds.includes(camp.id);
          const quotaFull = camp.remainingQuota <= 0;

          return (
            <article
              key={camp.id}
              data-testid={`brand-card-${camp.id}`}
              className={`snap-start shrink-0 w-[85%] max-w-[330px] rounded-2xl bg-[#13151A] border ${theme.border} overflow-hidden flex flex-col transition-all`}
            >
              {/* Corporate Color Accent Bar */}
              <div className={`h-1.5 w-full ${theme.topBar}`} />

              {/* Hero Media with High-Contrast Scrim */}
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  setSelectedCampaignId(camp.id);
                }}
                className="relative h-44 w-full text-left overflow-hidden bg-[#0A0C0F] cursor-pointer group"
              >
                <SafeImage
                  src={camp.coverImageUrl}
                  alt={`${camp.brandName} ${camp.title}`}
                  className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#13151A] via-[#13151A]/45 to-black/35" />

                {/* Top Verified OEM Mark & Quota */}
                <div className="absolute top-3 inset-x-3 flex items-center justify-between gap-2">
                  <span
                    className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold backdrop-blur-md inline-flex items-center gap-1 ${theme.accentBg}`}
                  >
                    <BadgeCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{camp.brandName.toUpperCase()} · ONAYLI OEM</span>
                  </span>

                  <span className="px-2 py-1 rounded-lg bg-black/75 border border-white/12 text-[11px] font-mono-num font-bold text-white">
                    {camp.remainingQuota}/{camp.totalQuota}
                  </span>
                </div>

                {/* Bottom Overlay Title */}
                <div className="absolute bottom-3 inset-x-3.5 space-y-1">
                  <p className="text-[11px] font-semibold text-zinc-300 flex items-center gap-1.5">
                    {elig.eligible ? (
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" aria-hidden="true" />
                    ) : (
                      <Lock className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
                    )}
                    <span className="truncate">{camp.eligibilityLabel}</span>
                  </p>
                  <h3 className="font-display text-base sm:text-lg font-extrabold text-white leading-tight line-clamp-2">
                    {camp.title}
                  </h3>
                </div>
              </button>

              {/* Card Body */}
              <div className="p-3.5 flex-1 flex flex-col justify-between gap-3">
                <div className="space-y-2">
                  <p className="text-xs text-zinc-400 leading-relaxed line-clamp-2">
                    {camp.rewardTitle}
                  </p>

                  <div className="text-[11px] text-zinc-300 space-y-1 pt-1 border-t border-white/8">
                    <p className="flex items-center gap-1.5 truncate">
                      <Flag className={`w-3.5 h-3.5 shrink-0 ${theme.brandText}`} aria-hidden="true" />
                      <span className="truncate">Bitiş: {camp.dealerName}</span>
                    </p>
                    <p className="text-zinc-400 font-mono-num">
                      {camp.distanceKm} km · {camp.dateTime} · {camp.dealerCity}
                    </p>
                  </div>
                </div>

                {/* Card Footer Actions */}
                <div className="flex items-center gap-2">
                  {hasCertificate ? (
                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic('light');
                        onOpenCertificateWallet(camp.id);
                      }}
                      className="flex-1 min-h-[42px] px-3 rounded-xl bg-emerald-500/18 hover:bg-emerald-500/25 border border-emerald-500/45 text-emerald-300 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Award className="w-4 h-4" aria-hidden="true" />
                      <span>QR Sertifikam Hazır</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      data-testid={`brand-detail-btn-${camp.id}`}
                      onClick={() => {
                        triggerHaptic('light');
                        setSelectedCampaignId(camp.id);
                      }}
                      className={`flex-1 min-h-[42px] px-3 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                        quotaFull
                          ? 'bg-white/10 text-zinc-400'
                          : elig.eligible
                            ? theme.ctaBg
                            : 'bg-[#1D212A] hover:bg-[#262B36] text-zinc-200 border border-white/12'
                      }`}
                    >
                      {elig.eligible ? (
                        <>
                          <Navigation className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Etabı İncele & Katıl</span>
                        </>
                      ) : (
                        <>
                          <Lock className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                          <span>Koşulları Gör</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Swipeable Brand Challenge Detail BottomSheet */}
      {selectedCampaign && selectedRoutePreview && (
        <BottomSheet
          ariaLabel={`${selectedCampaign.brandName} ${selectedCampaign.title}`}
          title={`${selectedCampaign.brandName} · ${selectedCampaign.title}`}
          subtitle={`${selectedCampaign.distributorName} · Onaylı OEM Kampanyası`}
          onClose={() => setSelectedCampaignId(null)}
          maxHeightClass="max-h-[92dvh]"
        >
          {(() => {
            const theme = getOemThemeClasses(selectedCampaign.brandName);
            const elig = checkBrandCampaignEligibility(selectedCampaign, userBike);
            const hasCert = completedCampaignIds.includes(selectedCampaign.id);
            const quotaFull = selectedCampaign.remainingQuota <= 0;

            return (
              <div className="p-4 sm:p-5 space-y-4">
                <div className={`h-1.5 rounded-full ${theme.topBar}`} />

                {/* Interactive Dark OSM Route + Dealer Pin Preview */}
                <RouteMiniMap route={selectedRoutePreview} />

                {/* Key Info Strip */}
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="p-3 rounded-xl bg-[#0D0F13] border border-white/8">
                    <p className="text-[11px] text-zinc-400">Mesafe</p>
                    <p className="font-mono-num text-sm font-extrabold text-white mt-0.5">
                      {selectedCampaign.distanceKm} km
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-[#0D0F13] border border-white/8">
                    <p className="text-[11px] text-zinc-400">Kalan Kota</p>
                    <p className={`font-mono-num text-sm font-extrabold mt-0.5 ${theme.brandText}`}>
                      {selectedCampaign.remainingQuota}/{selectedCampaign.totalQuota}
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-[#0D0F13] border border-white/8">
                    <p className="text-[11px] text-zinc-400">Tarih</p>
                    <p className="text-xs font-bold text-white mt-1 truncate">
                      {selectedCampaign.dateTime}
                    </p>
                  </div>
                </div>

                {/* Official Reward & 3D Metallic Factory Badge Preview */}
                <div className={`p-4 rounded-2xl border flex items-center gap-4 ${theme.badgeBorder}`}>
                  <BadgeEmblemSvg
                    emblem={selectedCampaign.factoryBadgeEmblem}
                    accentHex={selectedCampaign.corporateColor}
                    size="md"
                  />
                  <div className="min-w-0 space-y-1">
                    <p className={`text-[11px] font-bold uppercase tracking-wider ${theme.brandText}`}>
                      Resmi OEM Ödülü + Nadir Fabrika Rozeti
                    </p>
                    <p className="text-sm font-bold text-white leading-snug">
                      {selectedCampaign.rewardTitle}
                    </p>
                    <p className="text-xs text-zinc-300">
                      Bayi Check-in Rozeti: <strong>{selectedCampaign.factoryBadgeName}</strong>
                    </p>
                  </div>
                </div>

                {/* Route Checkpoints & Authorized Dealer Finish Pin */}
                <div className="p-4 rounded-2xl bg-[#0D0F13] border border-white/8 space-y-2.5">
                  <p className="text-xs font-bold text-white flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-amber-500/90" aria-hidden="true" />
                    <span>Güzergah Kontrol Noktaları & Yetkili Bayi Finişi</span>
                  </p>
                  <ol className="space-y-1.5 text-xs text-zinc-300">
                    <li className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-white/10 text-[10px] font-mono-num font-bold flex items-center justify-center shrink-0">
                        S
                      </span>
                      <span>Başlangıç: {selectedCampaign.startPoint}</span>
                    </li>
                    {selectedCampaign.checkpoints.map((cp, i) => (
                      <li key={cp} className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-amber-700/20 text-amber-400/90 text-[10px] font-mono-num font-bold flex items-center justify-center shrink-0">
                          {i + 1}
                        </span>
                        <span>{cp}</span>
                      </li>
                    ))}
                    <li className="flex items-center gap-2 text-emerald-300 font-semibold">
                      <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-bold flex items-center justify-center shrink-0">
                        🏁
                      </span>
                      <span>
                        Yetkili Bayi Check-in: {selectedCampaign.dealerName} ({selectedCampaign.dealerCity})
                      </span>
                    </li>
                  </ol>
                </div>

                {/* Eligibility Verification Notice */}
                {elig.eligible ? (
                  <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/35 text-xs text-emerald-200 flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                    <span>
                      Garajındaki <strong>{userBike.brand} {userBike.model}</strong> bu resmi marka
                      sürüşüne katılmaya uygun! GPS Anti-Cheat doğrulamasıyla bitirince QR Ödül
                      Sertifikan cüzdanına eklenecek.
                    </span>
                  </div>
                ) : (
                  <div
                    role="alert"
                    className="p-3.5 rounded-xl bg-amber-500/12 border border-amber-500/40 text-xs text-amber-200 flex items-start gap-2.5"
                  >
                    <Lock className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                      <p className="font-bold text-amber-400/90">Katılım Koşulu Sağlanmadı</p>
                      <p className="mt-0.5 leading-relaxed">{elig.reason}</p>
                    </div>
                  </div>
                )}

                {/* Primary CTA */}
                <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                  {hasCert ? (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCampaignId(null);
                        onOpenCertificateWallet(selectedCampaign.id);
                      }}
                      className="flex-1 min-h-[48px] px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-extrabold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Award className="w-4 h-4" aria-hidden="true" />
                      <span>Resmi QR Ödül Sertifikasını Aç</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      data-testid="start-oem-gps-btn"
                      disabled={!elig.eligible || quotaFull}
                      onClick={() => {
                        triggerHaptic('heavy');
                        const target = selectedCampaign;
                        setSelectedCampaignId(null);
                        onStartBrandCampaignGps(target);
                      }}
                      className={`flex-1 min-h-[48px] px-4 rounded-xl font-extrabold text-sm inline-flex items-center justify-center gap-2 transition-colors ${
                        elig.eligible && !quotaFull
                          ? `${theme.ctaBg} cursor-pointer`
                          : 'bg-white/10 text-zinc-500 cursor-not-allowed'
                      }`}
                    >
                      <Navigation className="w-4 h-4" aria-hidden="true" />
                      <span>
                        {quotaFull
                          ? 'Ödül Kotası Doldu'
                          : elig.eligible
                            ? 'GPS ile Resmi Sürüşü Başlat'
                            : `${selectedCampaign.eligibilityLabel}`}
                      </span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setSelectedCampaignId(null)}
                    className="min-h-[48px] px-5 rounded-xl bg-[#1A1D24] hover:bg-[#232833] text-zinc-200 text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Calendar className="w-4 h-4 text-zinc-400" aria-hidden="true" />
                    <span>Kapat</span>
                  </button>
                </div>
              </div>
            );
          })()}
        </BottomSheet>
      )}
    </section>
  );
}
