import { useMemo, useState } from 'react';
import {
  BadgeCheck,
  Bell,
  BrainCircuit,
  Calendar,
  Camera,
  Check,
  CheckCircle2,
  Coffee,
  Copy,
  Crown,
  Download,
  Edit3,
  Eye,
  Fuel,
  Gift,
  Lock,
  MapPin,
  MessageSquare,
  Navigation,
  QrCode,
  Search,
  Send,
  Sparkles,
  Star,
  Ticket,
  Users,
  Utensils,
} from 'lucide-react';
import { getBikeById } from '../data/motorcycles';
import type { TranslationDictionary } from '../i18n/translations';
import { scanNativeQrCode, triggerHaptic } from '../lib/nativeDevice';
import { redeemFlashCouponQrCode } from '../services/vulqBackend';
import type {
  BrandCampaign,
  FlashCoupon,
  RideEvent,
  RouteDifficulty,
  RouteItem,
  StopAdditionRequest,
  StopCategory,
  UserProfile,
} from '../types/motorota';
import {
  canEditRoute,
  filterRoutes,
  generateQrMatrix,
  interpolatePolyline,
  scanRouteVenuesWithAi,
} from '../utils/motorotaLogic';
import { AvatarBadge } from './AvatarBadge';
import { BottomSheet } from './BottomSheet';
import { BrandArenaSection } from './BrandArenaSection';
import { RouteMiniMap } from './RouteMiniMap';
import { SafeImage } from './SafeImage';
import type { SmartStoreTab } from './SmartStorePortalModal';

interface RoutesViewProps {
  routes: RouteItem[];
  brandCampaigns: BrandCampaign[];
  events: RideEvent[];
  user: UserProfile;
  t: TranslationDictionary;
  selectedRouteId: string | null;
  onSelectRoute: (routeId: string | null) => void;
  onToggleJoin: (routeId: string) => void;
  onStartGps: (route: RouteItem) => void;
  onStartBrandCampaignGps: (campaign: BrandCampaign) => void;
  onOpenBrandPartnerPortal: () => void;
  onOpenCertificateWallet: (campaignId: string) => void;
  onGoCreateRoute: () => void;
  onDownloadOfflineMap: (routeId: string) => void;
  onOpenProModal: () => void;
  onBuyEventTicket: (event: RideEvent, quantity: number) => void;
  onOpenStorePortal: (tab?: SmartStoreTab, routeId?: string | null, storeId?: string | null) => void;
  onUpdateRouteByOwner: (
    routeId: string,
    patch: { dateTime: string; meetingPoint: string; startPoint: string }
  ) => void;
  onRequestAddStop: (routeId: string, req: StopAdditionRequest) => void;
  onDecideStopRequest: (routeId: string, requestId: string, decision: 'approved' | 'rejected') => void;
  onRateStop: (routeId: string, stopId: string, stars: number) => void;
}

type RoutesSubTab = 'routes' | 'events' | 'sponsored';

const DIFFICULTIES: Array<RouteDifficulty | 'Tümü'> = [
  'Tümü',
  'Virajlı',
  'Manzara',
  'Otoyol',
  'Off-road',
];

function stopIcon(cat: StopCategory) {
  if (cat === 'Kafe') return <Coffee className="w-4 h-4 text-amber-500/90 shrink-0" aria-hidden="true" />;
  if (cat === 'Manzara Noktası')
    return <Eye className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />;
  if (cat === 'Kahvaltıcı')
    return <Utensils className="w-4 h-4 text-amber-400/90 shrink-0" aria-hidden="true" />;
  return <Fuel className="w-4 h-4 text-zinc-300 shrink-0" aria-hidden="true" />;
}

export function RoutesView({
  routes,
  brandCampaigns,
  events,
  user,
  t,
  selectedRouteId,
  onSelectRoute,
  onToggleJoin,
  onStartGps,
  onStartBrandCampaignGps,
  onOpenBrandPartnerPortal,
  onOpenCertificateWallet,
  onGoCreateRoute,
  onDownloadOfflineMap,
  onOpenProModal,
  onBuyEventTicket,
  onOpenStorePortal,
  onUpdateRouteByOwner,
  onRequestAddStop,
  onDecideStopRequest,
  onRateStop,
}: RoutesViewProps) {
  const userBike = getBikeById(user.bikeId);
  const [subTab, setSubTab] = useState<RoutesSubTab>('routes');
  const [difficulty, setDifficulty] = useState<RouteDifficulty | 'Tümü'>('Tümü');
  const [onlyHidden, setOnlyHidden] = useState(false);
  const [query, setQuery] = useState('');

  // Event Ticket Booking Modal
  const [bookingEvent, setBookingEvent] = useState<RideEvent | null>(null);
  const [ticketQty, setTicketQty] = useState(1);

  // Flash Coupon Cashier QR Modal
  const [activeCouponQr, setActiveCouponQr] = useState<FlashCoupon | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [qrScanNotice, setQrScanNotice] = useState<string | null>(null);

  // Route Owner Inline Edit Form
  const [editingOwnerRoute, setEditingOwnerRoute] = useState(false);
  const [editDateTime, setEditDateTime] = useState('');
  const [editMeetingPoint, setEditMeetingPoint] = useState('');
  const [editStartPoint, setEditStartPoint] = useState('');

  // Stop Addition Request Form (for businesses / non-owners)
  const [stopReqOpen, setStopReqOpen] = useState(false);
  const [reqVenueName, setReqVenueName] = useState('');
  const [reqCategory, setReqCategory] = useState<StopCategory>('Kafe');
  const [reqNote, setReqNote] = useState('');
  const [reqPerk, setReqPerk] = useState('Kaskını gösterene %20 indirim');

  const filteredRoutes = useMemo(
    () => filterRoutes(routes, { difficulty, onlyHidden, query }),
    [routes, difficulty, onlyHidden, query]
  );

  const activeRoute = useMemo(
    () => routes.find((r) => r.id === selectedRouteId) ?? null,
    [routes, selectedRouteId]
  );

  const isRouteOwner = activeRoute ? canEditRoute(activeRoute, user) : false;

  const activeRouteScan = useMemo(() => {
    if (!activeRoute) return null;
    if (activeRoute.scannedVenues && activeRoute.scannedVenues.length > 0) {
      return {
        totalDetectedCount: activeRoute.scannedVenueCount ?? 12,
        venues: activeRoute.scannedVenues,
      };
    }
    return scanRouteVenuesWithAi(activeRoute);
  }, [activeRoute]);

  const sponsoredStopsDirectory = useMemo(() => {
    return routes.flatMap((route) =>
      route.stops
        .filter((s) => s.isSponsored || s.isVulqVerifiedStop)
        .map((stop) => ({ route, stop }))
    );
  }, [routes]);

  const qrMatrix = useMemo(
    () => (activeCouponQr ? generateQrMatrix(activeCouponQr.couponCode, 15) : []),
    [activeCouponQr]
  );

  function openOwnerEditForm(route: RouteItem) {
    setEditDateTime(route.dateTime);
    setEditMeetingPoint(route.meetingPoint);
    setEditStartPoint(route.startPoint);
    setEditingOwnerRoute(true);
  }

  function handleSaveOwnerEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!activeRoute || !isRouteOwner) return;
    onUpdateRouteByOwner(activeRoute.id, {
      dateTime: editDateTime.trim() || activeRoute.dateTime,
      meetingPoint: editMeetingPoint.trim() || activeRoute.meetingPoint,
      startPoint: editStartPoint.trim() || activeRoute.startPoint,
    });
    setEditingOwnerRoute(false);
  }

  function handleSubmitStopRequest(e: React.FormEvent) {
    e.preventDefault();
    if (!activeRoute || reqVenueName.trim().length < 2) return;
    const req: StopAdditionRequest = {
      id: `req-${Date.now()}`,
      routeId: activeRoute.id,
      venueName: reqVenueName.trim(),
      category: reqCategory,
      note: reqNote.trim() || 'Güzergah üzerinde motorcular için özel park ve mola alanı.',
      riderPerk: reqPerk.trim() || 'VULQ sürücülerine %15 indirim',
      coords: interpolatePolyline(activeRoute.waypoints, 0.62),
      requestedByStore: reqVenueName.trim(),
      status: 'pending',
      requestedAt: 'Az önce',
    };
    onRequestAddStop(activeRoute.id, req);
    setReqVenueName('');
    setReqNote('');
    setStopReqOpen(false);
  }

  function handleCopyCoupon(code: string) {
    triggerHaptic('success');
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedCode(true);
    window.setTimeout(() => setCopiedCode(false), 1800);
  }

  async function handleNativeScanCouponQr() {
    triggerHaptic('medium');
    const scanned = await scanNativeQrCode();
    if (scanned.ok && scanned.code) {
      const redeemed = await redeemFlashCouponQrCode(scanned.code);
      triggerHaptic(redeemed.ok ? 'success' : 'error');
      setQrScanNotice(
        redeemed.ok
          ? `Doğrulandı! ${redeemed.venueName} — ${redeemed.offerText}`
          : redeemed.error || 'QR kupon doğrulanamadı.'
      );
      return;
    }
    setQrScanNotice(
      scanned.unsupportedOnWeb
        ? 'Native kamera tarayıcısı iOS/Android cihazlarda aktiftir. Kodu kasada gösterebilirsin.'
        : scanned.error || 'Tarama iptal edildi.'
    );
  }

  return (
    <div className="space-y-6">
      {/* Header + Sub-tabs */}
      <div className="flex flex-col gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">{t.routesTitle}</h1>
          <p className="text-xs sm:text-sm text-zinc-400 mt-0.5">{t.routesSubtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="tablist"
            aria-label="Rota ve etkinlik sekmeleri"
            className="w-full grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#141619] border border-white/8"
          >
            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'routes'}
              onClick={() => setSubTab('routes')}
              className={`min-h-[36px] px-1.5 rounded-lg text-[11px] font-semibold cursor-pointer truncate ${
                subTab === 'routes' ? 'bg-amber-700 text-black' : 'text-zinc-300 hover:text-white'
              }`}
            >
              {t.routesListTab}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'events'}
              onClick={() => setSubTab('events')}
              className={`min-h-[36px] px-1.5 rounded-lg text-[11px] font-semibold cursor-pointer truncate ${
                subTab === 'events' ? 'bg-amber-700 text-black' : 'text-zinc-300 hover:text-white'
              }`}
            >
              {t.eventsTicketsTab}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'sponsored'}
              onClick={() => setSubTab('sponsored')}
              className={`min-h-[36px] px-1.5 rounded-lg text-[11px] font-semibold cursor-pointer truncate ${
                subTab === 'sponsored'
                  ? 'bg-amber-700 text-black'
                  : 'text-zinc-300 hover:text-white'
              }`}
            >
              {t.sponsoredVenuesTab}
            </button>
          </div>

          <button
            type="button"
            onClick={onGoCreateRoute}
            className="min-h-[42px] px-4 rounded-xl bg-amber-700 hover:bg-amber-600 text-black font-semibold text-xs sm:text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {t.newRouteBtn}
          </button>
        </div>
      </div>

      {/* SUB-TAB 1: ROUTES LIST */}
      {subTab === 'routes' && (
        <div className="space-y-6">
          {/* PRESTIGIOUS OFFICIAL OEM BRAND ARENA SHOWCASE AT TOP OF ROUTES */}
          <BrandArenaSection
            campaigns={brandCampaigns}
            userBike={userBike}
            completedCampaignIds={user.brandCertificates.map((c) => c.campaignId)}
            onStartBrandCampaignGps={onStartBrandCampaignGps}
            onOpenBrandPartnerPortal={onOpenBrandPartnerPortal}
            onOpenCertificateWallet={onOpenCertificateWallet}
            compactHeader
          />

          {/* Community Routes Divider & Search / Filters */}
          <div className="space-y-3 pt-1 border-t border-white/8">
            <h2 className="font-display text-lg font-bold text-white">Topluluk Rotaları</h2>
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search
                  className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  aria-label="Rota, şehir veya mekan ara"
                  placeholder="Rota, şehir, viraj veya mekan ara (Kuşadası, Şile, Stelvio, Route 66...)"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  className="w-full h-11 pl-10 pr-4 rounded-xl bg-[#141619] border border-white/10 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-amber-700/70"
                />
              </div>

              <button
                type="button"
                aria-pressed={onlyHidden}
                onClick={() => setOnlyHidden((prev) => !prev)}
                className={`min-h-[44px] px-4 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  onlyHidden
                    ? 'bg-amber-700/18 border-amber-700/70 text-amber-400/90'
                    : 'bg-[#141619] border-white/10 text-zinc-300 hover:text-white'
                }`}
              >
                <Sparkles className="w-4 h-4" aria-hidden="true" />
                <span>{t.hiddenRoutesBtn}</span>
              </button>
            </div>

            <div
              className="flex items-center gap-1.5 overflow-x-auto pb-1"
              role="group"
              aria-label="Zorluk derecesi filtresi"
            >
              {DIFFICULTIES.map((diff) => (
                <button
                  key={diff}
                  type="button"
                  onClick={() => setDifficulty(diff)}
                  className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    difficulty === diff
                      ? 'bg-amber-700 text-black'
                      : 'bg-[#141619] text-zinc-300 hover:text-white border border-white/8'
                  }`}
                >
                  {diff}
                </button>
              ))}
            </div>
          </div>

          {/* Route Cards Grid */}
          <div className="grid grid-cols-1 gap-4">
            {filteredRoutes.map((route) => {
              const isJoined = route.participants.some((p) => p.id === user.id);
              const pendingCount = (route.pendingStopRequests ?? []).filter(
                (r) => r.status === 'pending'
              ).length;
              const flashCount = (route.flashCoupons ?? []).length;
              const ownerMatch = canEditRoute(route, user);

              return (
                <article
                  key={route.id}
                  className="rounded-2xl bg-[#141619] border border-white/8 overflow-hidden flex flex-col hover:border-white/18 transition-colors"
                >
                  <div className="relative h-44 bg-[#0B0C0E]">
                    <SafeImage
                      src={route.coverImageUrl}
                      alt={route.title}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/88 via-black/35 to-transparent" />
                    <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2 text-[11px]">
                      {flashCount > 0 && (
                        <span className="px-2 py-0.5 rounded-md bg-emerald-500/90 text-black font-extrabold">
                          ⚡ {flashCount} Flaş Kupon
                        </span>
                      )}
                      {ownerMatch && pendingCount > 0 && (
                        <span className="px-2 py-0.5 rounded-md bg-amber-400 text-black font-extrabold ml-auto">
                          {pendingCount} Durak Onayı Bekliyor
                        </span>
                      )}
                    </div>
                    <div className="absolute bottom-3 left-4 right-4 space-y-1">
                      <p className="text-xs font-medium text-amber-400/90">
                        {route.isVenueSponsoredRoute
                          ? 'Mekan Sponsorlu · '
                          : route.isHiddenRoute
                            ? 'Gizli Rota · '
                            : ''}
                        {route.difficulty} · {route.region}
                      </p>
                      <h2 className="font-display text-lg font-bold text-white leading-snug line-clamp-2">
                        {route.title}
                      </h2>
                    </div>
                  </div>

                  <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                    <div className="space-y-2.5">
                      <div className="flex items-center gap-2 text-xs text-zinc-400 font-mono-num flex-wrap">
                        <span>{route.distanceKm} km</span>
                        <span aria-hidden="true">·</span>
                        <span>~{route.estimatedMinutes} dk</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-amber-400/90 font-sans inline-flex items-center gap-1">
                          <Lock className="w-3 h-3" aria-hidden="true" />@{route.creatorUsername}
                        </span>
                      </div>

                      <p className="text-sm text-zinc-300 line-clamp-2 leading-relaxed">
                        {route.description}
                      </p>

                      <div className="pt-2 border-t border-white/6 space-y-1 text-xs text-zinc-400">
                        <p className="truncate">
                          <span className="text-zinc-500">Buluşma:</span>{' '}
                          <span className="text-zinc-200">{route.meetingPoint}</span>
                        </p>
                        <p className="flex items-center justify-between">
                          <span>{route.dateTime}</span>
                          <span className="font-mono-num text-zinc-200">
                            {route.participants.length} katılımcı
                            {isJoined ? ' · Onaylı' : ''}
                          </span>
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingOwnerRoute(false);
                          setStopReqOpen(false);
                          onSelectRoute(route.id);
                        }}
                        className="min-h-[42px] px-3 rounded-xl bg-[#1F232A] hover:bg-[#282D36] text-xs font-semibold text-white transition-colors cursor-pointer"
                      >
                        {t.routeDetailBtn}
                      </button>
                      <button
                        type="button"
                        onClick={() => onStartGps(route)}
                        className="min-h-[42px] px-3 rounded-xl bg-amber-700 hover:bg-amber-600 text-black text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Navigation className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>GPS Başlat</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* SUB-TAB 2: PAID CAMPS, TRACK DAYS & TICKETS */}
      {subTab === 'events' && (
        <div className="space-y-5">
          {user.tickets.length > 0 && (
            <section className="rounded-2xl bg-[#141619] border border-emerald-500/35 p-4 space-y-3">
              <h2 className="font-display text-base font-bold text-emerald-300 flex items-center gap-2">
                <Ticket className="w-4 h-4" aria-hidden="true" />
                <span>Onaylı Biletlerim ({user.tickets.length})</span>
              </h2>
              <div className="grid grid-cols-1 gap-3">
                {user.tickets.map((tkt) => (
                  <div
                    key={tkt.id}
                    className="p-3.5 rounded-xl bg-[#0D0F12] border border-white/10 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-white truncate">{tkt.eventTitle}</p>
                      <p className="text-xs text-zinc-400">
                        {tkt.eventDate} · {tkt.quantity} Kişi
                      </p>
                    </div>
                    <span className="font-mono-num text-xs font-extrabold text-amber-400/90 shrink-0">
                      {tkt.ticketCode}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}

          <div className="grid grid-cols-1 gap-4">
            {events.map((evt) => (
              <article
                key={evt.id}
                className="rounded-2xl bg-[#141619] border border-white/8 overflow-hidden flex flex-col"
              >
                <div className="relative h-44 bg-[#0B0C0E]">
                  <SafeImage src={evt.imageUrl} alt={evt.title} className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/88 via-black/35 to-transparent" />
                  <div className="absolute bottom-3 left-4 right-4">
                    <p className="text-xs font-semibold text-amber-400/90">
                      {evt.category} · {evt.date}
                    </p>
                    <h3 className="font-display text-lg font-bold text-white mt-0.5">{evt.title}</h3>
                  </div>
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-2 text-xs text-zinc-300">
                    <p>{evt.description}</p>
                    <p className="text-zinc-400">
                      <strong className="text-zinc-200">Konum:</strong> {evt.location}
                    </p>
                    <p className="text-zinc-400">
                      <strong className="text-zinc-200">Eğitmen:</strong> {evt.instructor}
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-3 pt-3 border-t border-white/8">
                    <div>
                      <p className="font-mono-num text-lg font-extrabold text-amber-500/90">
                        {evt.priceLabel}
                      </p>
                      <p className="text-[11px] text-zinc-400 font-mono-num">
                        Son {evt.spotsLeft} kontenjan
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setTicketQty(1);
                        setBookingEvent(evt);
                      }}
                      className="min-h-[42px] px-4 rounded-xl bg-amber-700 hover:bg-amber-600 text-black font-bold text-xs cursor-pointer"
                    >
                      {t.buyTicketBtn}
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* SUB-TAB 3: SPONSORED & VULQ VERIFIED VENUES DIRECTORY */}
      {subTab === 'sponsored' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-[#161920] border border-amber-500/35 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-white">
                VULQ Motorcu Dostu & Onaylı Duraklar
              </h2>
              <p className="text-xs text-zinc-400">
                4.5★ üzeri puan alan mola yerleri otomatik olarak &quot;VULQ Onaylı Motorcu Durağı&quot; rozeti kazanır.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenStorePortal('flash_coupon')}
              className="min-h-[40px] px-4 rounded-xl bg-amber-700 hover:bg-amber-600 text-black text-xs font-extrabold cursor-pointer whitespace-nowrap shrink-0"
            >
              ⚡ Mekanlar İçin: Flaş Kupon Yayınla
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4">
            {sponsoredStopsDirectory.map(({ route, stop }) => (
              <article
                key={`${route.id}-${stop.id}`}
                className="rounded-2xl bg-[#141619] border border-amber-500/30 p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-amber-400">
                      {stop.isVulqVerifiedStop
                        ? '✓ VULQ Onaylı Motorcu Durağı'
                        : '★ VULQ Motorcu Dostu Mekan'}
                    </span>
                    {stop.rating && (
                      <span className="font-mono-num text-xs font-bold text-amber-400/90 inline-flex items-center gap-1">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        {stop.rating.toFixed(1)}
                      </span>
                    )}
                  </div>
                  <h3 className="font-display text-base font-bold text-white">{stop.name}</h3>
                  <p className="text-xs text-zinc-400">
                    {stop.category} · {route.title}
                  </p>
                  {stop.riderPerk && (
                    <p className="text-xs text-amber-400/90 bg-[#1B150E] border border-amber-700/70/25 rounded-lg p-2.5">
                      {stop.riderPerk}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSubTab('routes');
                    onSelectRoute(route.id);
                  }}
                  className="w-full min-h-[38px] rounded-xl bg-[#1F232B] hover:bg-[#2A303B] text-xs font-semibold text-white cursor-pointer"
                >
                  Rotayı ve Flaş Kuponları Gör
                </button>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* ROUTE DETAIL SWIPEABLE BOTTOM SHEET */}
      {activeRoute && (
        <BottomSheet
          ariaLabel={`Rota detayı: ${activeRoute.title}`}
          title={activeRoute.title}
          subtitle={`${activeRoute.difficulty} · ${activeRoute.distanceKm} km · ~${activeRoute.estimatedMinutes} dk · @${activeRoute.creatorUsername}`}
          onClose={() => onSelectRoute(null)}
          maxHeightClass="max-h-[94dvh]"
        >
          <div className="flex flex-col">
            {/* Creator Lock Banner */}
            <div className="px-5 pt-3 pb-2 bg-[#111317] border-b border-white/8 flex items-center gap-2 flex-wrap">
              <span
                data-testid="route-creator-lock-badge"
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-400/50 text-[11px] font-bold text-amber-400/90"
              >
                <Lock className="w-3 h-3 shrink-0" aria-hidden="true" />
                <span>
                  @{activeRoute.creatorUsername} · Rota Kurucusu (Düzenleme Yetkili)
                </span>
              </span>
              {isRouteOwner ? (
                <button
                  type="button"
                  onClick={() => openOwnerEditForm(activeRoute)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-700/18 hover:bg-amber-700/28 border border-amber-700/70/45 text-[11px] font-semibold text-orange-200 cursor-pointer"
                >
                  <Edit3 className="w-3 h-3" aria-hidden="true" />
                  <span>Rotayı Düzenle (Yetkili)</span>
                </button>
              ) : (
                <span className="text-[11px] text-zinc-400">
                  Düzenleme kilitli (Yalnızca kurucu değiştirebilir)
                </span>
              )}
            </div>

            {/* Scrollable Body */}
            <div className="p-5 space-y-5">
              {/* Interactive Dark OSM Mini Map */}
              <RouteMiniMap route={activeRoute} />

              {/* Quick Business / Merchant Actions Bar on Every Route */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onOpenStorePortal('campaign', activeRoute.id)}
                  className="min-h-[38px] px-3.5 rounded-xl bg-gradient-to-r from-amber-700/20 to-amber-500/15 hover:from-amber-700/30 hover:to-amber-500/25 border border-amber-500/45 text-xs font-bold text-amber-400/90 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Gift className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Hediyeyi İstediğin Güzergaha Ekle</span>
                </button>

                <button
                  type="button"
                  onClick={() => onOpenStorePortal('flash_coupon', activeRoute.id)}
                  className="min-h-[38px] px-3.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-xs font-bold text-emerald-300 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Flaş Kupon Yayınla</span>
                </button>

                <button
                  type="button"
                  onClick={() => setStopReqOpen((v) => !v)}
                  className="min-h-[38px] px-3.5 rounded-xl bg-[#1D2028] hover:bg-[#272C36] border border-white/12 text-xs font-semibold text-zinc-200 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5 text-amber-500/90" aria-hidden="true" />
                  <span>Durak Ekleme Talebi Gönder</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    user.isPro ? onDownloadOfflineMap(activeRoute.id) : onOpenProModal()
                  }
                  className="min-h-[38px] px-3 rounded-xl bg-[#1D2028] hover:bg-[#272C36] border border-white/12 text-xs font-semibold text-zinc-200 inline-flex items-center gap-1.5 cursor-pointer ml-auto"
                >
                  {user.downloadedOfflineRouteIds.includes(activeRoute.id) ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                      <span className="text-emerald-300">{t.offlineMapReady}</span>
                    </>
                  ) : (
                    <>
                      {user.isPro ? (
                        <Download className="w-3.5 h-3.5 text-amber-500/90" aria-hidden="true" />
                      ) : (
                        <Crown className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                      )}
                      <span>{t.offlineMapBtn}</span>
                    </>
                  )}
                </button>
              </div>

              {/* OWNER-ONLY INLINE EDIT FORM */}
              {editingOwnerRoute && isRouteOwner && (
                <form
                  onSubmit={handleSaveOwnerEdit}
                  className="p-4 rounded-xl bg-[#191510] border border-amber-700/70/45 space-y-3"
                >
                  <p className="text-xs font-bold text-amber-400/90">
                    Rota Kurucusu Düzenleme Paneli (Yalnızca @{user.username} Erişebilir)
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <input
                      type="text"
                      aria-label="Yeni tarih ve saat"
                      value={editDateTime}
                      onChange={(e) => setEditDateTime(e.target.value)}
                      placeholder="Tarih / Saat"
                      className="h-10 px-3 rounded-lg bg-[#0B0C0E] border border-white/12 text-xs text-white"
                    />
                    <input
                      type="text"
                      aria-label="Yeni çıkış noktası"
                      value={editStartPoint}
                      onChange={(e) => setEditStartPoint(e.target.value)}
                      placeholder="Çıkış Noktası"
                      className="h-10 px-3 rounded-lg bg-[#0B0C0E] border border-white/12 text-xs text-white"
                    />
                    <input
                      type="text"
                      aria-label="Yeni buluşma noktası"
                      value={editMeetingPoint}
                      onChange={(e) => setEditMeetingPoint(e.target.value)}
                      placeholder="Buluşma Noktası"
                      className="h-10 px-3 rounded-lg bg-[#0B0C0E] border border-white/12 text-xs text-white"
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingOwnerRoute(false)}
                      className="h-9 px-3 rounded-lg text-xs text-zinc-400 cursor-pointer"
                    >
                      İptal
                    </button>
                    <button
                      type="submit"
                      className="h-9 px-4 rounded-lg bg-amber-700 hover:bg-amber-600 text-black text-xs font-bold cursor-pointer"
                    >
                      Değişiklikleri Kaydet
                    </button>
                  </div>
                </form>
              )}

              {/* VENUE STOP ADDITION REQUEST FORM */}
              {stopReqOpen && (
                <form
                  onSubmit={handleSubmitStopRequest}
                  className="p-4 rounded-xl bg-[#161920] border border-amber-500/40 space-y-3"
                >
                  <div>
                    <p className="text-xs font-bold text-amber-400/90">
                      Mekan Durak Ekleme Talebi (Doğrudan Değişiklik Kilitli — Kurucu Onayına Gider)
                    </p>
                    <p className="text-[11px] text-zinc-400 mt-0.5">
                      Talebin yalnızca rota kurucusu @{activeRoute.creatorUsername} ekranına onay kartı olarak düşer.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      required
                      aria-label="Durak mekan adı"
                      value={reqVenueName}
                      onChange={(e) => setReqVenueName(e.target.value)}
                      placeholder="İşletme / Kafe Adı"
                      className="h-10 px-3 rounded-lg bg-[#0B0C0E] border border-white/12 text-xs text-white"
                    />
                    <select
                      aria-label="Durak kategorisi"
                      value={reqCategory}
                      onChange={(e) => setReqCategory(e.target.value as StopCategory)}
                      className="h-10 px-3 rounded-lg bg-[#0B0C0E] border border-white/12 text-xs text-white"
                    >
                      <option value="Kafe">Kafe</option>
                      <option value="Kahvaltıcı">Kahvaltıcı</option>
                      <option value="Manzara Noktası">Manzara Noktası</option>
                      <option value="Mola & Yakıt">Mola & Yakıt</option>
                    </select>
                  </div>
                  <input
                    type="text"
                    aria-label="Motorcu indirim ikramı"
                    value={reqPerk}
                    onChange={(e) => setReqPerk(e.target.value)}
                    placeholder="Motorculara sunacağın özel indirim veya ikram"
                    className="w-full h-10 px-3 rounded-lg bg-[#0B0C0E] border border-white/12 text-xs text-white"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setStopReqOpen(false)}
                      className="h-9 px-3 rounded-lg text-xs text-zinc-400 cursor-pointer"
                    >
                      Vazgeç
                    </button>
                    <button
                      type="submit"
                      className="h-9 px-4 rounded-lg bg-amber-400 hover:bg-amber-300 text-black text-xs font-bold cursor-pointer"
                    >
                      Onay Talebi Gönder
                    </button>
                  </div>
                </form>
              )}

              {/* ROUTE OWNER APPROVAL CARD (VISIBLE ONLY TO ORIGINAL CREATOR!) */}
              {isRouteOwner &&
                (activeRoute.pendingStopRequests ?? []).some((r) => r.status === 'pending') && (
                  <section
                    data-testid="route-owner-approval-panel"
                    className="rounded-xl bg-gradient-to-r from-[#23190D] to-[#171920] border border-amber-400/60 p-4 space-y-3"
                  >
                    <div className="flex items-center gap-2 text-xs font-bold text-amber-400/90">
                      <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Rota Sahibi Onayı — Yeni Mekan Durak Talepleri</span>
                    </div>
                    {(activeRoute.pendingStopRequests ?? [])
                      .filter((req) => req.status === 'pending')
                      .map((req) => (
                        <div
                          key={req.id}
                          className="p-3.5 rounded-xl bg-[#0D0F12] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="space-y-1 min-w-0">
                            <p className="text-sm font-bold text-white">
                              {req.venueName}{' '}
                              <span className="text-xs font-normal text-amber-500/90">
                                · {req.category}
                              </span>
                            </p>
                            <p className="text-xs text-zinc-400">{req.note}</p>
                            <p className="text-xs text-emerald-300 font-medium">
                              Teklif: {req.riderPerk}
                            </p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() =>
                                onDecideStopRequest(activeRoute.id, req.id, 'rejected')
                              }
                              className="min-h-[38px] px-3.5 rounded-lg bg-red-500/15 hover:bg-red-500/25 border border-red-500/40 text-xs font-bold text-red-300 cursor-pointer"
                            >
                              Reddet
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                onDecideStopRequest(activeRoute.id, req.id, 'approved')
                              }
                              className="min-h-[38px] px-4 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-extrabold cursor-pointer"
                            >
                              Onayla
                            </button>
                          </div>
                        </div>
                      ))}
                  </section>
                )}

              {/* ACTIVE FLASH COUPONS ("Yol Üstü Fırsat Yakalandı!") */}
              {(activeRoute.flashCoupons ?? []).length > 0 && (
                <section className="rounded-xl bg-[#0F1A15] border border-emerald-500/40 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-extrabold text-emerald-300 flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-amber-400" aria-hidden="true" />
                      <span>Yol Üstü Fırsat Yakalandı! — Anlık Flaş Kuponlar</span>
                    </p>
                    <span className="text-[11px] font-mono-num text-emerald-400">
                      {(activeRoute.flashCoupons ?? []).length} Aktif Fırsat
                    </span>
                  </div>
                  <div className="space-y-2">
                    {(activeRoute.flashCoupons ?? []).map((fc) => (
                      <div
                        key={fc.id}
                        className="p-3 rounded-xl bg-[#0B0D0F] border border-emerald-500/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="space-y-0.5 min-w-0">
                          <p className="text-sm font-bold text-white">{fc.venueName}</p>
                          <p className="text-xs text-emerald-300 font-medium">{fc.offerText}</p>
                          <p className="text-[11px] text-zinc-400 font-mono-num">
                            Saat: {fc.validTimeWindow} · Kalan Kota: {fc.remainingQuota}/{fc.totalQuota}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setActiveCouponQr(fc)}
                          className="min-h-[38px] px-3.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                        >
                          <QrCode className="w-4 h-4" aria-hidden="true" />
                          <span>Kuponu Kullan</span>
                        </button>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* VULQ AI ROUTE VENUE SCANNER & DUAL-CHANNEL OUTREACH PANEL */}
              {activeRouteScan && (
                <section
                  data-testid="ai-venue-scan-panel"
                  className="rounded-xl bg-[#0E1015] border border-amber-700/70/35 p-4 space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <BrainCircuit className="w-4 h-4 text-amber-500/90 shrink-0" aria-hidden="true" />
                      <h3 className="font-display text-sm sm:text-base font-bold text-white">
                        Güzergah Üzerinde {activeRouteScan.totalDetectedCount} Mekan Tespit Edildi (≤ 2 km)
                      </h3>
                    </div>
                    <span className="text-[11px] font-semibold text-amber-400/90">
                      VULQ AI Otomatik İletişim Botu Aktif
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-2.5">
                    {activeRouteScan.venues.map((v) => (
                      <div
                        key={v.id}
                        className="p-3 rounded-xl bg-[#14171E] border border-white/8 space-y-2 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-white truncate">{v.name}</span>
                          <span className="font-mono-num text-[11px] text-zinc-400 shrink-0">
                            {v.distanceFromRouteKm} km
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 text-[11px]">
                          {v.outreachChannel === 'in_app_push' ? (
                            <span className="inline-flex items-center gap-1 text-amber-400/90 font-semibold">
                              <Bell className="w-3 h-3" aria-hidden="true" />
                              VULQ Üyesi · Uygulama İçi Anlık Bildirim
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-emerald-300 font-semibold">
                              <MessageSquare className="w-3 h-3" aria-hidden="true" />
                              AI Bot (Google Tel: {v.googlePhone} · WhatsApp/SMS)
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-zinc-300 leading-relaxed bg-[#0B0D10] p-2 rounded-lg border border-white/6">
                          &ldquo;{v.outreachMessage}&rdquo;
                        </p>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              <p className="text-sm text-zinc-300 leading-relaxed">{activeRoute.description}</p>

              {/* Meeting Logistics */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-xl bg-[#0E1013] border border-white/8 text-xs">
                <div>
                  <p className="text-zinc-500">Çıkış Noktası</p>
                  <p className="text-zinc-100 font-medium mt-1">{activeRoute.startPoint}</p>
                </div>
                <div>
                  <p className="text-zinc-500">Buluşma Noktası</p>
                  <p className="text-amber-400/90 font-medium mt-1">{activeRoute.meetingPoint}</p>
                </div>
                <div>
                  <p className="text-zinc-500">Tarih / Saat</p>
                  <p className="text-zinc-100 font-medium mt-1 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-amber-500/90" aria-hidden="true" />
                    <span>{activeRoute.dateTime}</span>
                  </p>
                </div>
              </div>

              {/* Stops + 1-5 Star Venue Rating + VULQ Verified Stop Auto-Badge */}
              <div className="space-y-2.5">
                <h3 className="font-display text-base font-bold text-white">
                  Rota Durakları & Mekan Puanlama ({activeRoute.stops.length})
                </h3>
                <div className="divide-y divide-white/8 rounded-xl bg-[#0E1013] border border-white/8">
                  {activeRoute.stops.map((stop) => {
                    const isVerified = Boolean(stop.isVulqVerifiedStop || (stop.rating ?? 0) > 4.5);
                    return (
                      <div key={stop.id} className="p-3.5 space-y-2">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-start gap-3 min-w-0">
                            <div className="w-9 h-9 rounded-lg bg-[#181B20] border border-white/8 flex items-center justify-center shrink-0 mt-0.5">
                              {stopIcon(stop.category)}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <p className="text-sm font-semibold text-white">{stop.name}</p>
                                <span className="text-xs text-amber-500/90">· {stop.category}</span>
                                {isVerified && (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-500/40 text-[10px] font-bold text-emerald-300">
                                    <BadgeCheck className="w-3 h-3" aria-hidden="true" />
                                    VULQ Onaylı Motorcu Durağı
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-zinc-400 mt-0.5 leading-relaxed">
                                {stop.note}
                              </p>
                              {stop.riderPerk && (
                                <p className="text-xs font-medium text-amber-400/90 mt-1">
                                  ★ {stop.riderPerk}
                                </p>
                              )}
                            </div>
                          </div>

                          {/* Rating & Quick Star Voting */}
                          <div className="text-right shrink-0 space-y-1">
                            <p className="font-mono-num text-xs font-bold text-amber-400/90">
                              {(stop.rating ?? 4.5).toFixed(1)}★{' '}
                              <span className="text-[10px] text-zinc-500 font-normal">
                                ({stop.ratingCount ?? 1})
                              </span>
                            </p>
                            <div className="flex items-center gap-0.5">
                              {[1, 2, 3, 4, 5].map((s) => (
                                <button
                                  key={s}
                                  type="button"
                                  aria-label={`${stop.name} mekanına ${s} yıldız ver`}
                                  onClick={() => onRateStop(activeRoute.id, stop.id, s)}
                                  className="p-0.5 cursor-pointer hover:scale-110 transition-transform"
                                >
                                  <Star
                                    className={`w-3.5 h-3.5 ${
                                      s <= Math.round(stop.rating ?? 0)
                                        ? 'fill-amber-400 text-amber-400'
                                        : 'text-zinc-600'
                                    }`}
                                  />
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Confirmed Participants */}
              <div className="space-y-2.5">
                <h3 className="font-display text-base font-bold text-white flex items-center gap-2">
                  <Users className="w-4 h-4 text-amber-500/90" aria-hidden="true" />
                  <span>Buluşmayı Onaylayanlar ({activeRoute.participants.length})</span>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {activeRoute.participants.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center gap-3 p-2.5 rounded-xl bg-[#0E1013] border border-white/8"
                    >
                      <AvatarBadge
                        avatarId={p.avatarId}
                        customAvatarUrl={p.customAvatarUrl}
                        name={p.fullName}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-white truncate">
                          {p.fullName}
                          {p.id === user.id ? ' (Sen)' : ''}
                        </p>
                        <p className="text-xs text-zinc-400 truncate">
                          @{p.username} · {p.bikeLabel}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Sticky Action Footer */}
            <div className="p-4 border-t border-white/8 bg-[#111317] grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {(() => {
                const isJoined = activeRoute.participants.some((p) => p.id === user.id);
                return (
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('medium');
                      onToggleJoin(activeRoute.id);
                    }}
                    className={`min-h-[46px] px-4 rounded-xl font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                      isJoined
                        ? 'bg-emerald-500/15 hover:bg-emerald-500/22 text-emerald-300 border border-emerald-500/40'
                        : 'bg-[#1F232A] hover:bg-[#292E38] text-white border border-white/12'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                    <span>{isJoined ? t.joinedMeetupBtn : t.joinMeetupBtn}</span>
                  </button>
                );
              })()}

              <button
                type="button"
                onClick={() => {
                  triggerHaptic('heavy');
                  onStartGps(activeRoute);
                }}
                className="min-h-[46px] px-4 rounded-xl bg-amber-700 hover:bg-amber-600 text-black font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Navigation className="w-4 h-4" aria-hidden="true" />
                <span>{t.startGpsBtn}</span>
              </button>
            </div>
          </div>
        </BottomSheet>
      )}

      {/* FLASH COUPON CASHIER QR BOTTOMSHEET */}
      {activeCouponQr && (
        <BottomSheet
          ariaLabel="Mola Yeri İndirim QR Kodu"
          title={activeCouponQr.venueName}
          subtitle="Kasada Okut · Mola Yeri Flaş Kuponu"
          onClose={() => {
            setActiveCouponQr(null);
            setQrScanNotice(null);
          }}
        >
          <div className="p-5 space-y-4 text-center">
            <p className="text-xs text-emerald-300 font-semibold">{activeCouponQr.offerText}</p>
            <div className="inline-block p-3 bg-white rounded-xl">
              <svg viewBox="0 0 150 150" className="w-40 h-40" aria-label="Mekan indirim QR kodu">
                {qrMatrix.map((row, r) =>
                  row.map(
                    (cell, c) =>
                      cell && (
                        <rect
                          key={`${r}-${c}`}
                          x={c * 10}
                          y={r * 10}
                          width={10}
                          height={10}
                          fill="#0B0C0E"
                        />
                      )
                  )
                )}
              </svg>
            </div>
            <div className="flex items-center justify-center gap-2">
              <span className="font-mono-num text-base font-extrabold text-amber-400/90">
                {activeCouponQr.couponCode}
              </span>
              <button
                type="button"
                onClick={() => handleCopyCoupon(activeCouponQr.couponCode)}
                className="px-2.5 py-1.5 rounded-lg bg-[#20242D] text-xs text-zinc-200 inline-flex items-center gap-1 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5 text-amber-500/90" />
                <span>{copiedCode ? 'Kopyalandı' : 'Kopyala'}</span>
              </button>
            </div>
            <button
              type="button"
              onClick={handleNativeScanCouponQr}
              className="w-full min-h-[44px] rounded-xl bg-emerald-500/18 border border-emerald-500/45 text-emerald-200 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Camera className="w-4 h-4" aria-hidden="true" />
              <span>Kamera ile QR Okut & Doğrula</span>
            </button>
            {qrScanNotice && (
              <p className="text-xs text-amber-200 bg-amber-500/10 border border-amber-500/30 rounded-xl p-2.5">
                {qrScanNotice}
              </p>
            )}
            <p className="text-[11px] text-zinc-400">
              Geçerlilik: {activeCouponQr.validTimeWindow} · Kalan: {activeCouponQr.remainingQuota}/
              {activeCouponQr.totalQuota}
            </p>
          </div>
        </BottomSheet>
      )}

      {/* EVENT TICKET BOOKING BOTTOMSHEET */}
      {bookingEvent && (
        <BottomSheet
          ariaLabel="Etkinlik Bileti Al"
          title={bookingEvent.title}
          subtitle={bookingEvent.category}
          onClose={() => setBookingEvent(null)}
        >
          <div className="p-5 space-y-4">
            <div className="p-3.5 rounded-xl bg-[#0D0F12] border border-white/8 text-xs space-y-1.5">
              <p className="text-zinc-300">
                <strong className="text-white">Tarih:</strong> {bookingEvent.date}
              </p>
              <p className="text-zinc-300">
                <strong className="text-white">Konum:</strong> {bookingEvent.location}
              </p>
              <p className="text-zinc-300">
                <strong className="text-white">Birim Fiyat:</strong>{' '}
                <span className="font-mono-num text-amber-500/90 font-bold">
                  {bookingEvent.priceLabel}
                </span>
              </p>
            </div>

            <div className="flex items-center justify-between">
              <label htmlFor="ticket-qty" className="text-xs font-medium text-zinc-300">
                Katılımcı / Bilet Adedi
              </label>
              <select
                id="ticket-qty"
                value={ticketQty}
                onChange={(e) => setTicketQty(Number(e.target.value))}
                className="h-10 px-3 rounded-xl bg-[#0D0F12] border border-white/12 text-xs font-mono-num text-white"
              >
                {[1, 2, 3, 4].map((n) => (
                  <option key={n} value={n}>
                    {n} Bilet
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => {
                triggerHaptic('success');
                onBuyEventTicket(bookingEvent, ticketQty);
                setBookingEvent(null);
              }}
              className="w-full min-h-[46px] rounded-xl bg-amber-700 hover:bg-amber-600 text-black font-bold text-sm cursor-pointer"
            >
              Bileti Onayla (Test Ödemesi)
            </button>
          </div>
        </BottomSheet>
      )}
    </div>
  );
}
