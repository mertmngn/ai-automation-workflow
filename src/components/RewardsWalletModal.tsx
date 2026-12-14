import { useMemo, useState } from 'react';
import {
  Award,
  BadgeCheck,
  Calendar,
  Camera,
  Check,
  CheckCircle2,
  Copy,
  Flag,
  QrCode,
  ShieldCheck,
} from 'lucide-react';
import { scanNativeQrCode, triggerHaptic } from '../lib/nativeDevice';
import { redeemFlashCouponQrCode } from '../services/vulqBackend';
import type { BrandRewardCertificate, RewardVoucher } from '../types/motorota';
import { generateQrMatrix } from '../utils/motorotaLogic';
import { BadgeEmblemSvg } from './BadgeEmblemSvg';
import { BottomSheet } from './BottomSheet';
import { getOemThemeClasses } from './BrandArenaSection';

interface RewardsWalletModalProps {
  vouchers: RewardVoucher[];
  brandCertificates: BrandRewardCertificate[];
  initialTab?: 'oem' | 'store';
  initialVoucherId?: string | null;
  initialCertificateId?: string | null;
  onDealerCheckIn: (qrCode: string) => { ok: boolean; message: string };
  onClose: () => void;
}

function QrCodeGraphic({ code }: { code: string }) {
  const matrix = useMemo(() => generateQrMatrix(code, 15), [code]);
  return (
    <div
      data-testid="reward-qr-code"
      aria-label={`QR Kod: ${code}`}
      className="p-3.5 rounded-2xl bg-white inline-block shadow-lg"
    >
      <svg viewBox="0 0 15 15" className="w-36 h-36" shapeRendering="crispEdges">
        <rect width="15" height="15" fill="#FFFFFF" />
        {matrix.map((row, r) =>
          row.map((cell, c) =>
            cell ? <rect key={`${r}-${c}`} x={c} y={r} width={1} height={1} fill="#0B0C0E" /> : null
          )
        )}
      </svg>
    </div>
  );
}

export function RewardsWalletModal({
  vouchers,
  brandCertificates,
  initialTab,
  initialVoucherId = null,
  initialCertificateId = null,
  onDealerCheckIn,
  onClose,
}: RewardsWalletModalProps) {
  const defaultTab: 'oem' | 'store' =
    initialTab ??
    (initialCertificateId || (brandCertificates.length > 0 && !initialVoucherId) ? 'oem' : 'store');

  const [walletTab, setWalletTab] = useState<'oem' | 'store'>(defaultTab);
  const [selectedVoucherId, setSelectedVoucherId] = useState<string | null>(
    initialVoucherId ?? vouchers[0]?.id ?? null
  );
  const [selectedCertId, setSelectedCertId] = useState<string | null>(
    initialCertificateId ?? brandCertificates[0]?.id ?? null
  );
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [scanStatus, setScanStatus] = useState<string | null>(null);

  const activeVoucher = vouchers.find((v) => v.id === selectedVoucherId) ?? vouchers[0] ?? null;
  const activeCert =
    brandCertificates.find((c) => c.id === selectedCertId) ?? brandCertificates[0] ?? null;

  const totalCount = vouchers.length + brandCertificates.length;

  function handleCopy(code: string) {
    triggerHaptic('success');
    if (navigator.clipboard) {
      navigator.clipboard.writeText(code).catch(() => {});
    }
    setCopiedCode(code);
    window.setTimeout(() => setCopiedCode(null), 2200);
  }

  async function handleNativeQrScan() {
    triggerHaptic('medium');
    setScanStatus('Kamera QR tarayıcı hazırlanıyor...');
    const res = await scanNativeQrCode();
    if (res.ok && res.code) {
      if (res.code.toUpperCase().startsWith('OEM-')) {
        const dealerRes = onDealerCheckIn(res.code);
        triggerHaptic(dealerRes.ok ? 'success' : 'error');
        setScanStatus(dealerRes.message);
        return;
      }
      const redeemed = await redeemFlashCouponQrCode(res.code);
      if (redeemed.ok) {
        triggerHaptic('success');
        setScanStatus(`Doğrulandı! ${redeemed.venueName} — ${redeemed.offerText}`);
      } else {
        triggerHaptic('error');
        setScanStatus(redeemed.error || 'QR kupon doğrulanamadı.');
      }
      return;
    }
    if (res.unsupportedOnWeb) {
      setScanStatus(
        'Native kamera tarayıcısı iOS/Android cihazlarda aktiftir. Aşağıdaki QR kodu yetkili bayide okutabilir veya doğrudan Check-in onayı yapabilirsin.'
      );
      return;
    }
    setScanStatus(res.error || 'QR okuma iptal edildi.');
  }

  function handleDirectDealerCheckIn(cert: BrandRewardCertificate) {
    const res = onDealerCheckIn(cert.certificateQrCode);
    triggerHaptic(res.ok ? 'success' : 'error');
    setScanStatus(res.message);
  }

  return (
    <BottomSheet
      ariaLabel="Ödüllerim ve Resmi Marka Sertifikaları Cüzdanı"
      title={`Ödüllerim Cüzdanı (${totalCount})`}
      subtitle="Resmi OEM Marka Sertifikaları & Mağaza QR Kuponları"
      onClose={onClose}
      headerRight={
        <button
          type="button"
          onClick={handleNativeQrScan}
          className="h-9 px-3 rounded-full bg-amber-700/18 border border-amber-700/70/40 text-amber-400/90 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Camera className="w-3.5 h-3.5" aria-hidden="true" />
          <span>QR Tara</span>
        </button>
      }
    >
      <div className="p-4 space-y-4">
        {/* Wallet Sub-Tabs */}
        <div role="tablist" aria-label="Cüzdan sekmeleri" className="grid grid-cols-2 gap-2">
          <button
            type="button"
            role="tab"
            aria-selected={walletTab === 'oem'}
            data-testid="wallet-tab-oem"
            onClick={() => {
              triggerHaptic('light');
              setWalletTab('oem');
            }}
            className={`min-h-[42px] px-3 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
              walletTab === 'oem'
                ? 'bg-amber-700 text-black'
                : 'bg-[#171A21] text-zinc-300 hover:text-white border border-white/8'
            }`}
          >
            <BadgeCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>OEM Sertifikaları ({brandCertificates.length})</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={walletTab === 'store'}
            data-testid="wallet-tab-store"
            onClick={() => {
              triggerHaptic('light');
              setWalletTab('store');
            }}
            className={`min-h-[42px] px-3 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
              walletTab === 'store'
                ? 'bg-amber-700 text-black'
                : 'bg-[#171A21] text-zinc-300 hover:text-white border border-white/8'
            }`}
          >
            <Award className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Mağaza Kuponları ({vouchers.length})</span>
          </button>
        </div>

        {scanStatus && (
          <div
            role="status"
            data-testid="wallet-status-banner"
            className="p-3.5 rounded-2xl bg-emerald-500/12 border border-emerald-500/40 text-xs text-emerald-200 font-medium"
          >
            {scanStatus}
          </div>
        )}

        {/* TAB 1: OFFICIAL BRAND REWARD CERTIFICATES (OEM) */}
        {walletTab === 'oem' && (
          <>
            {brandCertificates.length === 0 ? (
              <div className="py-10 px-4 text-center space-y-2">
                <BadgeCheck className="w-10 h-10 text-amber-500/90/60 mx-auto" aria-hidden="true" />
                <p className="text-sm font-semibold text-white">
                  Henüz Resmi Marka Ödül Sertifikan yok
                </p>
                <p className="text-xs text-zinc-400">
                  Keşfet veya Rotalar sekmesindeki Resmi Marka Sürüşleri&apos;ni GPS Anti-Cheat
                  onayıyla tamamladığında QR Ödül Sertifikan burada belirir.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Certificate Picker */}
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {brandCertificates.map((c) => {
                    const selected = activeCert?.id === c.id;
                    const theme = getOemThemeClasses(c.brandName);
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => {
                          triggerHaptic('light');
                          setSelectedCertId(c.id);
                        }}
                        className={`shrink-0 px-3.5 py-2.5 rounded-2xl border text-left cursor-pointer transition-colors ${
                          selected
                            ? `${theme.badgeBorder} text-white`
                            : 'bg-[#0E1013] border-white/10 text-zinc-300'
                        }`}
                      >
                        <p className={`text-[11px] font-bold ${theme.brandText}`}>
                          {c.brandName} · {c.dealerCheckedIn ? 'Teslim Edildi ✓' : 'Bayi Bekliyor'}
                        </p>
                        <p className="text-xs font-bold text-white truncate max-w-[180px]">
                          {c.campaignTitle}
                        </p>
                      </button>
                    );
                  })}
                </div>

                {/* Active Certificate Card */}
                {activeCert &&
                  (() => {
                    const theme = getOemThemeClasses(activeCert.brandName);
                    return (
                      <div
                        data-testid="oem-certificate-card"
                        className={`rounded-2xl bg-[#0E1013] border ${theme.border} overflow-hidden`}
                      >
                        <div className={`h-2 w-full ${theme.topBar}`} />
                        <div className="p-5 flex flex-col items-center text-center space-y-4">
                          <div className="space-y-1">
                            <p
                              className={`text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1 ${theme.brandText}`}
                            >
                              <BadgeCheck className="w-4 h-4" aria-hidden="true" />
                              <span>
                                {activeCert.brandName} RESMİ ÖDÜL SERTİFİKASI · #{activeCert.wonRank}/
                                {activeCert.totalQuota}
                              </span>
                            </p>
                            <h3 className="font-display text-lg font-extrabold text-white">
                              {activeCert.rewardTitle}
                            </h3>
                            <p className="text-xs text-zinc-400">
                              {activeCert.campaignTitle} · {activeCert.distributorName}
                            </p>
                          </div>

                          <QrCodeGraphic code={activeCert.certificateQrCode} />

                          {/* Anti-Cheat & Authorized Dealer Verification Strip */}
                          <div className="w-full p-3.5 rounded-xl bg-[#15181F] border border-white/10 text-left space-y-2">
                            <p className="text-xs text-emerald-300 font-semibold flex items-center gap-1.5">
                              <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                              <span>GPS Anti-Cheat & Rota Kontrol Noktaları Doğrulandı</span>
                            </p>
                            <p className="text-xs text-zinc-300 flex items-center gap-1.5">
                              <Flag className={`w-4 h-4 shrink-0 ${theme.brandText}`} aria-hidden="true" />
                              <span>
                                Yetkili Bayi: <strong>{activeCert.dealerName}</strong> ({activeCert.dealerCity})
                              </span>
                            </p>
                          </div>

                          {/* Rare 3D Factory Badge Preview */}
                          <div className={`w-full p-3.5 rounded-xl border flex items-center gap-3 text-left ${theme.badgeBorder}`}>
                            <BadgeEmblemSvg
                              emblem={activeCert.factoryBadgeEmblem}
                              accentHex={activeCert.corporateColor}
                              size="sm"
                            />
                            <div className="min-w-0">
                              <p className="text-[11px] font-bold text-zinc-300">
                                Bayi Check-in ile İşlenecek Nadir Fabrika Rozeti
                              </p>
                              <p className="text-xs font-extrabold text-white truncate">
                                {activeCert.factoryBadgeName}
                              </p>
                            </div>
                          </div>

                          {/* QR Code Copy Row */}
                          <div className="w-full rounded-2xl bg-[#141619] border border-white/12 p-3 flex items-center justify-between gap-3">
                            <div className="text-left min-w-0">
                              <p className="text-[11px] text-zinc-500">Resmi Bayi Sertifika Kodu</p>
                              <p className="font-mono-num text-sm font-bold text-white tracking-wider truncate">
                                {activeCert.certificateQrCode}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleCopy(activeCert.certificateQrCode)}
                              className="min-h-[38px] px-3 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                            >
                              {copiedCode === activeCert.certificateQrCode ? (
                                <>
                                  <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                                  <span>Kopyalandı</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>Kopyala</span>
                                </>
                              )}
                            </button>
                          </div>

                          {/* Authorized Dealer Check-in Button */}
                          {activeCert.dealerCheckedIn ? (
                            <div
                              data-testid="dealer-checked-in-badge"
                              className="w-full p-3.5 rounded-xl bg-emerald-500/15 border border-emerald-500/45 text-emerald-200 text-xs font-bold flex items-center justify-center gap-2"
                            >
                              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                              <span>
                                Yetkili Bayi Check-in Onaylandı ({activeCert.checkedInAt ?? 'Tamamlandı'}) ·
                                Fabrika Rozeti Profiline İşlendi!
                              </span>
                            </div>
                          ) : (
                            <button
                              type="button"
                              data-testid="dealer-checkin-btn"
                              onClick={() => handleDirectDealerCheckIn(activeCert)}
                              className={`w-full min-h-[48px] px-4 rounded-xl font-extrabold text-sm inline-flex items-center justify-center gap-2 cursor-pointer transition-colors ${theme.ctaBg}`}
                            >
                              <QrCode className="w-4 h-4" aria-hidden="true" />
                              <span>Yetkili Bayide QR Okut & Check-in Onayla</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })()}
              </div>
            )}
          </>
        )}

        {/* TAB 2: STORE VOUCHERS */}
        {walletTab === 'store' && (
          <>
            {vouchers.length === 0 ? (
              <div className="py-10 px-4 text-center space-y-2">
                <Award className="w-10 h-10 text-amber-500/90/60 mx-auto" aria-hidden="true" />
                <p className="text-sm font-semibold text-white">Henüz kazanılmış mağaza kuponun yok</p>
                <p className="text-xs text-zinc-400">
                  Başarılar &amp; Rozetler sekmesindeki sponsorlu rotaları tamamlayarak veya mekanlarda
                  QR okutarak ödül kazan!
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {vouchers.map((v) => {
                    const isSelected = activeVoucher?.id === v.id;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => {
                          triggerHaptic('light');
                          setSelectedVoucherId(v.id);
                        }}
                        className={`shrink-0 px-3.5 py-2.5 rounded-2xl border text-left cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-amber-700/16 border-amber-700/70 text-white'
                            : 'bg-[#0E1013] border-white/10 text-zinc-300'
                        }`}
                      >
                        <p className="text-[11px] font-semibold text-amber-500/90">{v.sponsorName}</p>
                        <p className="text-xs font-bold text-white truncate max-w-[160px]">
                          {v.rewardTitle}
                        </p>
                      </button>
                    );
                  })}
                </div>

                {activeVoucher && (
                  <div className="p-5 rounded-2xl bg-[#0E1013] border border-white/10 flex flex-col items-center text-center space-y-4">
                    <div className="space-y-1">
                      <p className="text-xs font-semibold text-amber-500/90">
                        {activeVoucher.sponsorName} · İlk {activeVoucher.totalQuota} İçinde{' '}
                        {activeVoucher.wonRank}. Kazanan
                      </p>
                      <h3 className="font-display text-lg font-bold text-white">
                        {activeVoucher.rewardTitle}
                      </h3>
                      <p className="text-xs text-zinc-400">Rozet: {activeVoucher.badgeTitle}</p>
                    </div>

                    <QrCodeGraphic code={activeVoucher.couponCode} />

                    <p className="text-xs text-zinc-400 flex items-center gap-1.5">
                      <QrCode className="w-3.5 h-3.5 text-amber-500/90 shrink-0" aria-hidden="true" />
                      <span>Bu QR kodu sponsor mağaza kasasında okut.</span>
                    </p>

                    <div className="w-full rounded-2xl bg-[#141619] border border-amber-700/70/35 p-3 flex items-center justify-between gap-3">
                      <div className="text-left min-w-0">
                        <p className="text-[11px] text-zinc-500">Kampanya Kodu</p>
                        <p className="font-mono-num text-sm font-bold text-amber-400/90 tracking-wider truncate">
                          {activeVoucher.couponCode}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopy(activeVoucher.couponCode)}
                        className="min-h-[40px] px-3.5 rounded-xl bg-amber-700 text-black text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                      >
                        {copiedCode === activeVoucher.couponCode ? (
                          <>
                            <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Kopyalandı</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Kopyala</span>
                          </>
                        )}
                      </button>
                    </div>

                    <div className="flex items-center gap-3 text-[11px] text-zinc-400">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-zinc-500" aria-hidden="true" />
                        Son: {activeVoucher.expiresAt}
                      </span>
                      <span>·</span>
                      <span>Kazanım: {activeVoucher.claimedAt}</span>
                    </div>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </BottomSheet>
  );
}
