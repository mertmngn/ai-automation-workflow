
import { getBikeById, MOTORCYCLE_CATALOG } from '../data/motorcycles';
import type {
  BadgePrestigeRequirement,
  BrandCampaign,
  BrandRewardCertificate,
  CartItem,
  ChatMessage,
  FactoryBadge,
  FlashCoupon,
  FriendshipStatus,
  GiftValuationTier,
  LatLngPoint,
  LeaderboardEntry,
  MarketplaceDeliveryMethod,
  MarketplaceOrder,
  MarketplacePaymentGateway,
  MarketplaceSplitSummary,
  MotorcycleModel,
  PrivacySettings,
  PurchasedTicket,
  RewardVoucher,
  RideEvent,
  RiderProfile,
  RouteDifficulty,
  RouteItem,
  RouteParticipant,
  RouteStop,
  ScannedVenueItem,
  SharedRideAlbum,
  SponsoredBadge,
  StopAdditionRequest,
  StorePaymentMethod,
  StorePayoutSplit,
  TargetedOffer,
  UserProfile,
} from '../types/motorota';

/**
 * Formats international phone numbers cleanly with country dial code.
 */
export function formatInternationalPhone(dialCode: string, localInput: string): string {
  const digits = localInput.replace(/\D/g, '').slice(0, 12);
  if (!digits) return '';
  if (dialCode === '+90') {
    const core = digits.startsWith('0') ? digits.slice(1, 11) : digits.slice(0, 10);
    const parts = [core.slice(0, 3), core.slice(3, 6), core.slice(6, 8), core.slice(8, 10)].filter(
      Boolean
    );
    return `+90 ${parts.join(' ')}`;
  }
  const grouped = digits.replace(/(\d{3})(?=\d)/g, '$1 ').trim();
  return `${dialCode} ${grouped}`;
}

/**
 * Validates international phone input (at least 7 digits, max 12 digits).
 */
export function isValidInternationalPhone(localInput: string): boolean {
  const digits = localInput.replace(/\D/g, '');
  return digits.length >= 7 && digits.length <= 12;
}

/**
 * Legacy helper kept for compatibility: normalizes Turkish phone numbers.
 */
export function normalizeTurkishPhone(input: string): string {
  const digitsOnly = input.replace(/\D/g, '');
  let core = digitsOnly;
  if (core.startsWith('90') && core.length > 10) {
    core = core.slice(2);
  } else if (core.startsWith('0') && core.length > 10) {
    core = core.slice(1);
  }
  core = core.slice(0, 10);
  if (core.length === 0) return '';
  const parts = [
    core.slice(0, 3),
    core.slice(3, 6),
    core.slice(6, 8),
    core.slice(8, 10),
  ].filter(Boolean);
  return `+90 ${parts.join(' ')}`;
}

/**
 * Validates any 6-digit numeric OTP code for demo/test login.
 */
export function isValidOtpCode(code: string): boolean {
  return /^\d{6}$/.test(code.trim());
}

/**
 * Searches motorcycle catalog by brand filter and free-text query (brand, model, segment, cc).
 */
export function filterMotorcycles(
  catalog: MotorcycleModel[],
  query: string,
  brandFilter: string | null
): MotorcycleModel[] {
  const normalizedQuery = query.trim().toLocaleLowerCase('tr-TR');
  return catalog.filter((bike) => {
    if (brandFilter && bike.brand !== brandFilter) {
      return false;
    }
    if (!normalizedQuery) return true;
    const haystack = `${bike.brand} ${bike.model} ${bike.segment} ${bike.cc}cc`.toLocaleLowerCase('tr-TR');
    return haystack.includes(normalizedQuery);
  });
}

/**
 * Generates dynamic, bike-model-targeted equipment & service partner coupons.
 */
export function getTargetedOffersForBike(bikeId: string): TargetedOffer[] {
  const bike = getBikeById(bikeId);
  const modelToken = bike.model.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 6);
  const fullName = `${bike.brand} ${bike.model}`;

  return [
    {
      id: `offer-tire-${bike.id}`,
      partner: 'Pirelli & MotoServis Partner',
      title: `${fullName} Sahiplerine Özel %20 Lastik & Bakım İndirimi`,
      subtitle: `${bike.cc} cc ${bike.segment} sınıfına uygun spor/touring lastik değişimi + ücretsiz balans.`,
      discountLabel: '%20 İndirim',
      couponCode: `VULQ-${modelToken}-20`,
      category: 'Lastik & Bakım',
      validUntil: '30 Haziran',
    },
    {
      id: `offer-gear-${bike.id}`,
      partner: 'Apex Gear Global',
      title: `${bike.segment} Sürücülerine Karbon Kask & Montta %15 İndirim`,
      subtitle: `${fullName} sürüş pozisyonuna uygun aerodinamik kask ve korumalı deri/tekstil montlarda geçerli.`,
      discountLabel: '%15 İndirim',
      couponCode: `VULQ-GEAR15`,
      category: 'Ekipman & Kask',
      validUntil: '15 Temmuz',
    },
    {
      id: `offer-service-${bike.id}`,
      partner: `${bike.brand} Yetkili Bakım Ağı`,
      title: `${fullName} Periyodik Bakım & Zincir Kiti Paketi`,
      subtitle: `Sentetik yağ, filtre ve diagnostik kontrol paketi VULQ sürücülerine özel sabit fiyatla.`,
      discountLabel: '₺1.200 / $35 Avantaj',
      couponCode: `VULQ-${bike.brand.slice(0, 3).toUpperCase()}-SRV`,
      category: 'Yetkili Servis',
      validUntil: '31 Ağustos',
    },
  ];
}

/**
 * Returns riders who ride the exact same bike model (plus dynamically generated community peers
 * if fewer than 3 static riders match, so every bike in the catalog has lively matches).
 */
export function getSameBikeRiders(
  riders: RiderProfile[],
  userBikeId: string
): { exactMatches: RiderProfile[]; brandMatches: RiderProfile[] } {
  const userBike = getBikeById(userBikeId);
  const staticExact = riders.filter((r) => r.bikeId === userBikeId);
  const exactMatches = [...staticExact];

  if (exactMatches.length < 3) {
    const dynamicPeers: RiderProfile[] = [
      {
        id: `peer-${userBikeId}-1`,
        username: `can_${userBike.model.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 7)}`,
        fullName: 'Caner Yıldız',
        city: 'İzmir, TR',
        avatarId: 'av-amber',
        bikeId: userBikeId,
        bikeYear: 2024,
        totalKm: 13400,
        routesCount: 16,
        ridingStyle: 'Hafta Sonu Viraj & Kahve',
        bio: `${userBike.brand} ${userBike.model} ile Ege sahil yolları ve sabah buluşmaları.`,
        online: true,
      },
      {
        id: `peer-${userBikeId}-2`,
        username: `elena_${userBike.brand.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 6)}`,
        fullName: 'Elena Conti',
        city: 'Bologna, IT',
        avatarId: 'av-compass',
        bikeId: userBikeId,
        bikeYear: 2023,
        totalKm: 17850,
        routesCount: 21,
        ridingStyle: 'Alpler & Manzara',
        bio: `${userBike.brand} ${userBike.model} rider. Always hunting smooth alpine tarmac.`,
        online: true,
      },
      {
        id: `peer-${userBikeId}-3`,
        username: `onur_vulq`,
        fullName: 'Onur Çelik',
        city: 'Muğla, TR',
        avatarId: 'av-wing',
        bikeId: userBikeId,
        bikeYear: 2025,
        totalKm: 8920,
        routesCount: 11,
        ridingStyle: 'Gizli Rotalar & Fotoğraf',
        bio: `${userBike.brand} ${userBike.model} ile Gökova ve Kuşadası tarafında sürüyorum.`,
        online: false,
      },
    ];

    for (const peer of dynamicPeers) {
      if (exactMatches.length >= 3) break;
      if (!exactMatches.some((r) => r.id === peer.id)) {
        exactMatches.push(peer);
      }
    }
  }

  const sameBrandIds = new Set(
    MOTORCYCLE_CATALOG.filter((b) => b.brand === userBike.brand && b.id !== userBikeId).map((b) => b.id)
  );
  const brandMatches = riders.filter((r) => sameBrandIds.has(r.bikeId));

  return { exactMatches, brandMatches };
}

/**
 * Filters routes by difficulty, hidden-route flag, and search text.
 */
export function filterRoutes(
  routes: RouteItem[],
  options: {
    difficulty?: RouteDifficulty | 'Tümü';
    onlyHidden?: boolean;
    query?: string;
  }
): RouteItem[] {
  const normalizedQuery = (options.query ?? '').trim().toLocaleLowerCase('tr-TR');
  return routes.filter((route) => {
    if (options.onlyHidden && !route.isHiddenRoute) return false;
    if (options.difficulty && options.difficulty !== 'Tümü' && route.difficulty !== options.difficulty) {
      return false;
    }
    if (!normalizedQuery) return true;
    const stopNames = route.stops.map((s) => s.name).join(' ');
    const text = `${route.title} ${route.region} ${route.startPoint} ${route.meetingPoint} ${stopNames}`.toLocaleLowerCase(
      'tr-TR'
    );
    return text.includes(normalizedQuery);
  });
}

/**
 * Toggles current user participation (RSVP) on a route without duplicates.
 */
export function toggleRouteParticipation(
  route: RouteItem,
  participant: RouteParticipant
): { updatedRoute: RouteItem; joined: boolean } {
  const exists = route.participants.some((p) => p.id === participant.id);
  if (exists) {
    return {
      updatedRoute: {
        ...route,
        participants: route.participants.filter((p) => p.id !== participant.id),
      },
      joined: false,
    };
  }
  return {
    updatedRoute: {
      ...route,
      participants: [...route.participants, participant],
    },
    joined: true,
  };
}

/**
 * Creates a deterministic simulated ticket purchase record for an event.
 */
export function createSimulatedTicket(event: RideEvent, quantity: number, nowMs = Date.now()): PurchasedTicket {
  const safeQty = Math.max(1, Math.min(5, Math.round(quantity)));
  const suffix = String(nowMs).slice(-4);
  return {
    id: `tkt-${event.id}-${nowMs}`,
    eventId: event.id,
    eventTitle: event.title,
    eventDate: event.date,
    eventLocation: event.location,
    ticketCode: `VULQ-${event.id.slice(4, 8).toUpperCase()}-${suffix}`,
    quantity: safeQty,
    purchasedAt: new Date(nowMs).toLocaleDateString('tr-TR'),
  };
}

/**
 * Haversine distance between two lat/lng coordinates in kilometers.
 */
export function haversineDistanceKm(a: LatLngPoint, b: LatLngPoint): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  return 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

/**
 * Computes total geometric length of a polyline in km.
 */
export function computePolylineLengthKm(points: LatLngPoint[]): number {
  if (points.length < 2) return 0;
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    total += haversineDistanceKm(points[i - 1], points[i]);
  }
  return total;
}

/**
 * Interpolates a point along a polyline given normalized progress in [0, 1].
 */
export function interpolatePolyline(points: LatLngPoint[], progress: number): LatLngPoint {
  if (points.length === 0) return { lat: 37.8579, lng: 27.2610 };
  if (points.length === 1) return points[0];

  const clamped = Math.max(0, Math.min(1, progress));
  if (clamped === 0) return points[0];
  if (clamped === 1) return points[points.length - 1];

  const segLengths: number[] = [];
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    const len = haversineDistanceKm(points[i - 1], points[i]);
    segLengths.push(len);
    total += len;
  }
  if (total === 0) return points[0];

  const targetDist = clamped * total;
  let accum = 0;
  for (let i = 0; i < segLengths.length; i++) {
    const segLen = segLengths[i];
    if (accum + segLen >= targetDist || i === segLengths.length - 1) {
      const localRatio = segLen > 0 ? (targetDist - accum) / segLen : 0;
      const p1 = points[i];
      const p2 = points[i + 1];
      return {
        lat: p1.lat + (p2.lat - p1.lat) * localRatio,
        lng: p1.lng + (p2.lng - p1.lng) * localRatio,
      };
    }
    accum += segLen;
  }

  return points[points.length - 1];
}

/**
 * Computes live GPS telemetry values including simulated speed, remaining km, ETA, gear, and PRO lean angle (°).
 */
export function computeGpsTelemetry(
  totalDistanceKm: number,
  progress: number,
  difficulty: RouteDifficulty,
  tick: number,
  isPaused: boolean
): {
  remainingKm: number;
  coveredKm: number;
  etaMinutes: number;
  speedKmh: number;
  gear: number;
  leanAngleDeg: number;
  gForce: number;
} {
  const clamped = Math.max(0, Math.min(1, progress));
  const coveredKm = Number((totalDistanceKm * clamped).toFixed(1));
  const remainingKm = Number(Math.max(0, totalDistanceKm - coveredKm).toFixed(1));

  const baseSpeedByDifficulty: Record<RouteDifficulty, number> = {
    Virajlı: 76,
    Manzara: 68,
    Otoyol: 112,
    'Off-road': 46,
  };
  const baseSpeed = baseSpeedByDifficulty[difficulty] ?? 72;

  const wave = Math.sin(tick * 0.45) * 11 + Math.cos(tick * 0.21) * 6;
  const speedKmh = isPaused || clamped >= 1 ? 0 : Math.max(24, Math.round(baseSpeed + wave));
  const avgSpeedForEta = Math.max(35, baseSpeed * 0.92);
  const etaMinutes = remainingKm <= 0 ? 0 : Math.max(1, Math.round((remainingKm / avgSpeedForEta) * 60));

  const maxLean = difficulty === 'Virajlı' ? 42 : difficulty === 'Manzara' ? 28 : 20;
  const leanAngleDeg =
    isPaused || clamped >= 1 ? 0 : Math.round(Math.sin(tick * 0.65) * maxLean);

  const gForce =
    isPaused || clamped >= 1
      ? 0
      : Number((0.45 + Math.abs(Math.sin(tick * 0.65)) * 0.55).toFixed(2));

  let gear = 1;
  if (speedKmh === 0) gear = 0;
  else if (speedKmh < 32) gear = 2;
  else if (speedKmh < 55) gear = 3;
  else if (speedKmh < 82) gear = 4;
  else if (speedKmh < 108) gear = 5;
  else gear = 6;

  return { remainingKm, coveredKm, etaMinutes, speedKmh, gear, leanAngleDeg, gForce };
}

/**
 * Claims a sponsored badge reward if quota remains and user hasn't claimed it yet.
 */
export function claimSponsoredBadgeReward(
  badge: SponsoredBadge,
  alreadyClaimedIds: string[],
  nowMs = Date.now()
): {
  ok: boolean;
  reason?: 'already_claimed' | 'quota_full';
  updatedBadge: SponsoredBadge;
  voucher?: RewardVoucher;
} {
  if (alreadyClaimedIds.includes(badge.id)) {
    return { ok: false, reason: 'already_claimed', updatedBadge: badge };
  }
  if (badge.remainingQuota <= 0) {
    return { ok: false, reason: 'quota_full', updatedBadge: badge };
  }

  const wonRank = badge.totalQuota - badge.remainingQuota + 1;
  const updatedBadge: SponsoredBadge = {
    ...badge,
    remainingQuota: badge.remainingQuota - 1,
  };

  const numSuffix = String(((nowMs % 899) + 100)).slice(0, 3);
  const voucher: RewardVoucher = {
    id: `rw-${badge.id}-${nowMs}`,
    badgeId: badge.id,
    badgeTitle: badge.title,
    sponsorName: badge.sponsorName,
    sponsorLogoInitials: badge.sponsorLogoInitials,
    sponsorLogoUrl: badge.sponsorLogoUrl,
    rewardTitle: badge.rewardTitle,
    couponCode: `VULQ-${badge.codePrefix}-${numSuffix}`,
    expiresAt: badge.expiresAt,
    wonRank,
    totalQuota: badge.totalQuota,
    claimedAt: new Date(nowMs).toLocaleDateString('tr-TR'),
  };

  return { ok: true, updatedBadge, voucher };
}

/**
 * Merges the current user into the global star leaderboard sorted by points descending.
 */
export function buildLeaderboardWithUser(
  entries: LeaderboardEntry[],
  user: UserProfile
): LeaderboardEntry[] {
  const bike = getBikeById(user.bikeId);
  const meEntry: LeaderboardEntry = {
    id: user.id,
    username: user.username,
    fullName: user.fullName,
    avatarId: user.avatarId,
    bikeLabel: `${bike.brand} ${bike.model}`,
    stars: user.starRating,
    points: user.leaderboardPoints,
    level: user.level,
    rankTitle: user.rankTitle,
    isCurrentUser: true,
  };

  return [...entries.filter((e) => e.id !== user.id), meEntry].sort(
    (a, b) => b.points - a.points
  );
}

/**
 * Generates a deterministic 15x15 QR-like boolean matrix with finder patterns for voucher display.
 */
export function generateQrMatrix(code: string, size = 15): boolean[][] {
  const grid: boolean[][] = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => false)
  );

  const drawFinder = (r0: number, c0: number) => {
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 5; c++) {
        const isBorder = r === 0 || r === 4 || c === 0 || c === 4;
        const isCenter = r === 2 && c === 2;
        grid[r0 + r][c0 + c] = isBorder || isCenter;
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(0, size - 5);
  drawFinder(size - 5, 0);

  let seed = 2166136261;
  for (let i = 0; i < code.length; i++) {
    seed ^= code.charCodeAt(i);
    seed = Math.imul(seed, 16777619);
  }

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const inTL = r < 6 && c < 6;
      const inTR = r < 6 && c >= size - 6;
      const inBL = r >= size - 6 && c < 6;
      if (inTL || inTR || inBL) continue;
      seed ^= seed << 13;
      seed ^= seed >>> 17;
      seed ^= seed << 5;
      grid[r][c] = (Math.abs(seed) % 100) < 48;
    }
  }

  return grid;
}

/**
 * VULQ AI Gift Valuation Engine (Instant Market Verification & Tier Assignment)
 * Tiers: < 5.000 TL = Bronz, 5.000 - 14.999 TL = Altın, 15.000 TL+ = Elit
 */
export function evaluateGiftWithAi(
  productName: string,
  estimatedValueTl: number
): {
  verifiedMarketValueTl: number;
  tier: GiftValuationTier;
  tierLabel: string;
  recommendedPrestige: BadgePrestigeRequirement;
  confidencePercent: number;
  marketNote: string;
  isPriceInflated: boolean;
} {
  const safeVal = Math.max(0, Math.round(Number(estimatedValueTl) || 0));
  const lower = productName.trim().toLocaleLowerCase('tr-TR');

  // Known motorcycle gear market reference benchmarks (TL)
  let benchmarkMin = 500;
  let benchmarkMax = 45000;
  let categoryHint = 'Motosiklet Ekipmanı';

  if (lower.includes('shoei') || lower.includes('arai') || lower.includes('agv pista') || lower.includes('karbon kask')) {
    benchmarkMin = 16000;
    benchmarkMax = 38000;
    categoryHint = 'Premium / Karbon Kask Segmenti';
  } else if (lower.includes('kask') || lower.includes('helmet')) {
    benchmarkMin = 4500;
    benchmarkMax = 28000;
    categoryHint = 'Kask Segmenti';
  } else if (lower.includes('deri mont') || lower.includes('dainese') || lower.includes('alpinestars')) {
    benchmarkMin = 9500;
    benchmarkMax = 32000;
    categoryHint = 'Korumalı Mont & Tulum Segmenti';
  } else if (lower.includes('interkom') || lower.includes('cardo') || lower.includes('sena')) {
    benchmarkMin = 4000;
    benchmarkMax = 16000;
    categoryHint = 'İnterkom & Haberleşme Segmenti';
  } else if (lower.includes('eldiven') || lower.includes('vizör')) {
    benchmarkMin = 1200;
    benchmarkMax = 6500;
    categoryHint = 'Eldiven & Vizör Aksesuar Segmenti';
  } else if (lower.includes('zincir') || lower.includes('bakım') || lower.includes('sprey') || lower.includes('yağ')) {
    benchmarkMin = 450;
    benchmarkMax = 2400;
    categoryHint = 'Bakım & Sarf Malzeme Segmenti';
  }

  const isPriceInflated = safeVal > benchmarkMax * 1.45;
  const verifiedMarketValueTl = isPriceInflated
    ? Math.round((benchmarkMin + benchmarkMax) / 2)
    : safeVal;

  let tier: GiftValuationTier = 'Bronz';
  let tierLabel = 'Bronz Seviye (Standart Rota Ödülü)';
  let recommendedPrestige: BadgePrestigeRequirement = 'single_route';

  if (verifiedMarketValueTl >= 15000) {
    tier = 'Elit';
    tierLabel = 'Elit Seviye (Yüksek Prestijli Usta Rozeti)';
    recommendedPrestige = 'master_20_routes';
  } else if (verifiedMarketValueTl >= 5000) {
    tier = 'Altın';
    tierLabel = 'Altın Seviye (İleri Rota / Konvoy Lideri Rozeti)';
    recommendedPrestige = 'convoy_leader_20';
  }

  const confidencePercent = productName.trim().length >= 4 ? (isPriceInflated ? 78 : 96) : 65;
  const marketNote = isPriceInflated
    ? `${categoryHint} ortalama piyasa bandı ${benchmarkMin.toLocaleString('tr-TR')} – ${benchmarkMax.toLocaleString('tr-TR')} TL arasındadır. AI doğrulanan değer ${verifiedMarketValueTl.toLocaleString('tr-TR')} TL olarak kalibre edildi.`
    : `${categoryHint} güncel piyasa verileriyle uyumlu (${benchmarkMin.toLocaleString('tr-TR')} – ${benchmarkMax.toLocaleString('tr-TR')} TL bandı).`;

  return {
    verifiedMarketValueTl,
    tier,
    tierLabel,
    recommendedPrestige,
    confidencePercent,
    marketNote,
    isPriceInflated,
  };
}

/**
 * Enforces VULQ prestige badge matching rules:
 * Expensive gifts (Elit/Altın) match high-prestige badges; Bronze gifts (< 5.000 TL)
 * CANNOT be attached to 20-route Master Rider or 20-rider Convoy Leader badges.
 */
export function validateBadgeTierCompatibility(
  tier: GiftValuationTier,
  prestige: BadgePrestigeRequirement
): { allowed: boolean; warning?: string } {
  const isHighPrestige = prestige === 'master_20_routes' || prestige === 'convoy_leader_20';
  if (tier === 'Bronz' && isHighPrestige) {
    return {
      allowed: false,
      warning:
        'VULQ AI Kuralı: Bronz seviye (5.000 TL altı) bir hediye "20 Rota Usta Sürücü" veya "20 Kişilik Konvoy Lideri" gibi yüksek prestijli rozetlere bağlanamaz. Lütfen standart tek rota rozetini seçin veya Altın/Elit (5.000 TL+) bir ödül tanımlayın.',
    };
  }
  return { allowed: true };
}

/**
 * Dynamic Store Showcase Quota Rule:
 * Every 1.000 TL of total gift contribution grants 3 showcase product slots.
 */
export function calculateShowcaseQuota(totalGiftContributionTl: number): number {
  const safe = Math.max(0, Number(totalGiftContributionTl) || 0);
  return Math.floor(safe / 1000) * 3;
}

/**
 * Transparent B2B Campaign Payment & Escrow Breakdown.
 */
export function calculateCampaignPaymentBreakdown(
  unitValueTl: number,
  quotaCount: number,
  paymentMethod: StorePaymentMethod
): {
  giftPoolTl: number;
  platformCommissionRate: number;
  platformCommissionTl: number;
  totalPayableTl: number;
  immediateChargeTl: number;
  escrowHoldTl: number;
} {
  const giftPoolTl = Math.max(0, Math.round(unitValueTl)) * Math.max(1, Math.round(quotaCount));
  const platformCommissionRate = paymentMethod === 'escrow_pool' ? 0.08 : 0.1;
  const platformCommissionTl = Math.round(giftPoolTl * platformCommissionRate);
  const totalPayableTl = giftPoolTl + platformCommissionTl;

  if (paymentMethod === 'escrow_pool') {
    return {
      giftPoolTl,
      platformCommissionRate,
      platformCommissionTl,
      totalPayableTl,
      immediateChargeTl: platformCommissionTl,
      escrowHoldTl: giftPoolTl,
    };
  }

  return {
    giftPoolTl,
    platformCommissionRate,
    platformCommissionTl,
    totalPayableTl,
    immediateChargeTl: totalPayableTl,
    escrowHoldTl: 0,
  };
}

/**
 * Anti-Cheat GPS Teleport & Acceleration Consistency Detector.
 * Flags abnormal location jumps (> 320 km/h implied speed) as Fake GPS spoofing.
 */
export function detectGpsTeleportAnomaly(
  prevPoint: LatLngPoint,
  nextPoint: LatLngPoint,
  elapsedSeconds: number
): {
  isAnomaly: boolean;
  impliedSpeedKmh: number;
  distanceJumpKm: number;
  reason?: string;
} {
  const safeSeconds = Math.max(0.5, elapsedSeconds);
  const distanceJumpKm = haversineDistanceKm(prevPoint, nextPoint);
  const impliedSpeedKmh = Math.round((distanceJumpKm / safeSeconds) * 3600);

  if (impliedSpeedKmh > 320) {
    return {
      isAnomaly: true,
      impliedSpeedKmh,
      distanceJumpKm: Number(distanceJumpKm.toFixed(2)),
      reason: 'Anormal Konum Sıçraması Tespit Edildi - Ödül Geçersiz',
    };
  }

  return {
    isAnomaly: false,
    impliedSpeedKmh,
    distanceJumpKm: Number(distanceJumpKm.toFixed(2)),
  };
}

/**
 * Generates 3 mandatory hidden checkpoints along a route polyline and tracks verification status.
 */
export function evaluateRouteCheckpoints(
  waypoints: LatLngPoint[],
  progress: number
): {
  checkpoints: Array<{
    id: string;
    label: string;
    threshold: number;
    coords: LatLngPoint;
    verified: boolean;
  }>;
  verifiedCount: number;
  totalCount: number;
} {
  const defs = [
    { id: 'cp-1', label: 'Gizli Ara Nokta #1 (Giriş Virajı)', threshold: 0.25 },
    { id: 'cp-2', label: 'Gizli Ara Nokta #2 (Zirve Geçidi)', threshold: 0.58 },
    { id: 'cp-3', label: 'Gizli Ara Nokta #3 (Final Etabı)', threshold: 0.88 },
  ];

  const checkpoints = defs.map((d) => ({
    ...d,
    coords: interpolatePolyline(waypoints, d.threshold),
    verified: progress >= d.threshold,
  }));

  return {
    checkpoints,
    verifiedCount: checkpoints.filter((c) => c.verified).length,
    totalCount: checkpoints.length,
  };
}

/**
 * VULQ AI Route Analysis & Venue Outreach Engine:
 * Scans cafes, restaurants, breakfast spots, and moto shops within <= 2.0 km of the route
 * and simulates dual-channel outreach (In-App Push for VULQ members + AI WhatsApp/SMS for Google Business listings).
 */
export function scanRouteVenuesWithAi(route: RouteItem): {
  totalDetectedCount: number;
  venues: ScannedVenueItem[];
} {
  const riderCount = Math.max(12, route.participants.length * 4 + 4);
  const passTime = route.dateTime || 'Pazar 10:30';
  const shortRoute = route.title.split('–')[0].trim();

  const venues: ScannedVenueItem[] = [
    {
      id: `scan-${route.id}-1`,
      name: `${shortRoute} Taş Kahve & Roastery`,
      category: 'Kafe',
      distanceFromRouteKm: 0.3,
      isVulqMember: true,
      googlePhone: '+90 256 614 22 10',
      outreachChannel: 'in_app_push',
      outreachMessage: `${shortRoute} üzerindeki kafenizden ${passTime} saatinde ${riderCount} motorcu geçecek! Hemen indirim kuponu yayınla.`,
      sentAt: 'Az önce',
      status: 'Kupon Yayınladı',
    },
    {
      id: `scan-${route.id}-2`,
      name: 'Viraj Başı Köy Kahvaltı Evi',
      category: 'Kahvaltıcı',
      distanceFromRouteKm: 0.8,
      isVulqMember: false,
      googlePhone: '+90 532 819 40 12',
      outreachChannel: 'ai_whatsapp_sms',
      outreachMessage: `Merhaba Viraj Başı Köy Kahvaltı Evi, VULQ uygulamasından ${riderCount} motorculuk bir grup ${passTime}'da mekanınızın önünden geçecek. Tek tıkla işletmenizi haritada onaylayıp onlara özel indirim sunarak dükkanınıza çekebilirsiniz: https://vulq.app/partner/${route.id.slice(-5)}`,
      sentAt: 'Az önce',
      status: 'Davet Gönderildi',
    },
    {
      id: `scan-${route.id}-3`,
      name: 'Apex Moto Ekipman & Servis',
      category: 'Motorcu Mağazası',
      distanceFromRouteKm: 1.4,
      isVulqMember: true,
      googlePhone: '+90 232 410 88 44',
      outreachChannel: 'in_app_push',
      outreachMessage: `Mağazanızın 1.4 km yakınından ${passTime}'da ${riderCount} motorculuk VULQ sürüşü geçecek! Flaş indirim veya durak talebi gönderin.`,
      sentAt: '1 dk önce',
      status: 'Bildirildi',
    },
    {
      id: `scan-${route.id}-4`,
      name: 'Çamlık Teras Restoran & Izgara',
      category: 'Restoran',
      distanceFromRouteKm: 1.9,
      isVulqMember: false,
      googlePhone: '+90 541 302 19 85',
      outreachChannel: 'ai_whatsapp_sms',
      outreachMessage: `Merhaba Çamlık Teras Restoran & Izgara, VULQ uygulamasından ${riderCount} motorculuk bir grup ${passTime}'da mekanınızın önünden geçecek. Tek tıkla işletmenizi haritada onaylayıp onlara özel indirim sunarak dükkanınıza çekebilirsiniz: https://vulq.app/partner/${route.id.slice(-5)}`,
      sentAt: '1 dk önce',
      status: 'Davet Gönderildi',
    },
  ];

  return {
    totalDetectedCount: 12,
    venues,
  };
}

/**
 * STRICT ROUTE EDIT LOCK:
 * Only the original creator of the route is authorized to modify route geometry, time, or stops.
 */
export function canEditRoute(
  route: Pick<RouteItem, 'creatorId' | 'creatorUsername'>,
  user: Pick<UserProfile, 'id' | 'username'>
): boolean {
  if (route.creatorId) {
    return route.creatorId === user.id;
  }
  return route.creatorUsername.toLowerCase() === user.username.toLowerCase();
}

/**
 * Applies Route Owner approval or rejection to a venue's stop addition request.
 * Enforces strict edit lock: non-owners cannot approve/modify the route.
 */
export function applyStopAdditionDecision(
  route: RouteItem,
  requestId: string,
  decision: 'approved' | 'rejected',
  actingUser: Pick<UserProfile, 'id' | 'username'>
): { ok: boolean; updatedRoute: RouteItem; error?: string } {
  if (!canEditRoute(route, actingUser)) {
    return {
      ok: false,
      updatedRoute: route,
      error: 'Yetki Kilidi: Bu rotayı sadece rotayı ilk oluşturan Rota Kurucusu düzenleyebilir.',
    };
  }

  const requests = route.pendingStopRequests ?? [];
  const target = requests.find((req) => req.id === requestId);
  if (!target) {
    return { ok: false, updatedRoute: route, error: 'Durak talebi bulunamadı.' };
  }

  const updatedRequests = requests.map((req) =>
    req.id === requestId ? { ...req, status: decision } : req
  );

  if (decision === 'rejected') {
    return {
      ok: true,
      updatedRoute: {
        ...route,
        pendingStopRequests: updatedRequests,
      },
    };
  }

  const newStop: RouteStop = {
    id: `stop-approved-${requestId}`,
    name: target.venueName,
    category: target.category,
    note: target.note,
    coords: target.coords,
    isSponsored: true,
    riderPerk: target.riderPerk,
    rating: 4.8,
    ratingCount: 1,
    isVulqVerifiedStop: true,
  };

  return {
    ok: true,
    updatedRoute: {
      ...route,
      stops: [...route.stops, newStop],
      pendingStopRequests: updatedRequests,
    },
  };
}

/**
 * Creates a live Flash Coupon linked to a route with deterministic QR code string.
 */
export function createFlashCouponForRoute(
  route: RouteItem,
  input: {
    venueName: string;
    offerText: string;
    validTimeWindow: string;
    totalQuota: number;
  },
  nowMs = Date.now()
): FlashCoupon {
  const safeQuota = Math.max(1, Math.min(200, Math.round(input.totalQuota || 15)));
  const prefix =
    input.venueName
      .trim()
      .replace(/[^a-zA-Z0-9]/g, '')
      .toUpperCase()
      .slice(0, 4) || 'CAFE';
  const suffix = String((nowMs % 899) + 100);
  const coords = interpolatePolyline(route.waypoints, 0.48);

  return {
    id: `fc-${route.id}-${nowMs}`,
    routeId: route.id,
    venueName: input.venueName.trim(),
    offerText: input.offerText.trim(),
    validTimeWindow: input.validTimeWindow.trim() || '09:00 – 14:00',
    totalQuota: safeQuota,
    remainingQuota: safeQuota,
    couponCode: `VULQ-${prefix}-${suffix}`,
    coords,
    createdAt: 'Az önce',
    isNewAlert: true,
  };
}

/**
 * Rates a route stop (1–5 stars) and automatically awards the
 * "VULQ Onaylı Motorcu Durağı" badge whenever average rating exceeds 4.5.
 */
export function rateRouteStop(stop: RouteStop, newStars: number): RouteStop {
  const clamped = Math.max(1, Math.min(5, Math.round(newStars)));
  const prevCount = stop.ratingCount ?? 0;
  const prevRating = stop.rating ?? 0;
  const nextCount = prevCount + 1;
  const nextRating = Number(((prevRating * prevCount + clamped) / nextCount).toFixed(2));

  return {
    ...stop,
    rating: nextRating,
    ratingCount: nextCount,
    isVulqVerifiedStop: nextRating > 4.5,
  };
}

/**
 * OFFICIAL OEM BRAND ARENA — Eligibility Checker
 * Enforces brand-exclusive loyalty (e.g., Honda only) or segment-exclusive (e.g., Adventure/Enduro) rules.
 */
export function checkBrandCampaignEligibility(
  campaign: BrandCampaign,
  userBike: MotorcycleModel
): { eligible: boolean; reason?: string } {
  if (campaign.campaignType === 'open_showcase') {
    return { eligible: true };
  }

  if (campaign.campaignType === 'brand_loyalty' && campaign.targetBrandFilter) {
    const targetNorm = campaign.targetBrandFilter.trim().toLowerCase();
    const userBrandNorm = userBike.brand.trim().toLowerCase();
    const matches =
      userBrandNorm === targetNorm ||
      userBrandNorm.includes(targetNorm) ||
      targetNorm.includes(userBrandNorm);
    if (!matches) {
      return {
        eligible: false,
        reason: `Bu resmi sürüş yalnızca garajında ${campaign.targetBrandFilter} motosikleti olan sürücülere özeldir (Mevcut motorun: ${userBike.brand} ${userBike.model}).`,
      };
    }
    return { eligible: true };
  }

  if (campaign.campaignType === 'segment_exclusive' && campaign.targetSegmentFilter) {
    if (userBike.segment !== campaign.targetSegmentFilter) {
      return {
        eligible: false,
        reason: `Bu sürüş ${campaign.targetSegmentFilter} (Enduro/Adventure) segmentine özeldir (Mevcut motorun: ${userBike.segment}).`,
      };
    }
    return { eligible: true };
  }

  return { eligible: true };
}

/**
 * Converts a BrandCampaign into a RouteItem so LiveGpsView & RouteMiniMap can render it seamlessly
 * with Authorized Dealer Finish Pin and mandatory Anti-Cheat checkpoints.
 */
export function brandCampaignToRouteItem(campaign: BrandCampaign): RouteItem {
  const checkpointStops: RouteStop[] = campaign.checkpoints.map((cpName, idx) => ({
    id: `${campaign.id}-cp-${idx}`,
    name: cpName,
    category: 'Manzara Noktası',
    note: `${campaign.brandName} Resmi Ara Kontrol Noktası #${idx + 1}`,
    coords: interpolatePolyline(
      campaign.waypoints,
      Math.min(0.85, (idx + 1) / (campaign.checkpoints.length + 1))
    ),
    isSponsored: true,
    isVulqVerifiedStop: true,
  }));

  const dealerFinishStop: RouteStop = {
    id: `${campaign.id}-dealer-finish`,
    name: `🏁 ${campaign.dealerName}`,
    category: 'Mola & Yakıt',
    note: `Yetkili Bayi Check-in & QR Ödül Teslim Noktası (${campaign.dealerCity})`,
    coords: campaign.dealerCoords,
    isSponsored: true,
    riderPerk: campaign.rewardTitle,
    rating: 5.0,
    ratingCount: 42,
    isVulqVerifiedStop: true,
  };

  return {
    id: `route-${campaign.id}`,
    title: `${campaign.brandName} — ${campaign.title}`,
    region: `${campaign.dealerCity} · Resmi OEM Etabı`,
    startPoint: campaign.startPoint,
    meetingPoint: `${campaign.startPoint} → Bitiş: ${campaign.dealerName}`,
    dateTime: campaign.dateTime,
    difficulty: campaign.targetSegmentFilter === 'Adventure' ? 'Off-road' : 'Virajlı',
    distanceKm: campaign.distanceKm,
    estimatedMinutes: Math.max(45, Math.round((campaign.distanceKm / 68) * 60)),
    isHiddenRoute: false,
    isVenueSponsoredRoute: true,
    sponsorVenueName: campaign.distributorName,
    description: `${campaign.subtitle} Ödül: ${campaign.rewardTitle}`,
    coverImageUrl: campaign.coverImageUrl,
    creatorId: `oem-${campaign.brandName.toLowerCase()}`,
    creatorUsername: campaign.distributorName,
    waypoints: campaign.waypoints,
    stops: [...checkpointStops, dealerFinishStop],
    participants: [],
    scannedVenueCount: 12,
  };
}

/**
 * Issues an Official Brand Reward Certificate (QR Code) when a rider finishes a Brand Arena ride
 * and passes GPS Anti-Cheat verification.
 */
export function completeBrandCampaignWithAntiCheat(
  campaign: BrandCampaign,
  userBike: MotorcycleModel,
  existingCertificateCampaignIds: string[],
  antiCheatPassed: boolean,
  nowMs = Date.now()
): {
  ok: boolean;
  reason?: 'not_eligible' | 'anticheat_failed' | 'already_claimed' | 'quota_full';
  message?: string;
  updatedCampaign: BrandCampaign;
  certificate?: BrandRewardCertificate;
} {
  const elig = checkBrandCampaignEligibility(campaign, userBike);
  if (!elig.eligible) {
    return {
      ok: false,
      reason: 'not_eligible',
      message: elig.reason,
      updatedCampaign: campaign,
    };
  }
  if (!antiCheatPassed) {
    return {
      ok: false,
      reason: 'anticheat_failed',
      message:
        'GPS Anti-Cheat ve fiziksel doğrulama tamamlanmadan Resmi Marka Ödül Sertifikası düzenlenemez.',
      updatedCampaign: campaign,
    };
  }
  if (existingCertificateCampaignIds.includes(campaign.id)) {
    return {
      ok: false,
      reason: 'already_claimed',
      message: 'Bu resmi marka sürüşüne ait ödül sertifikası cüzdanında zaten mevcut.',
      updatedCampaign: campaign,
    };
  }
  if (campaign.remainingQuota <= 0) {
    return {
      ok: false,
      reason: 'quota_full',
      message: 'Bu resmi marka kampanyasının ödül kotası dolmuştur.',
      updatedCampaign: campaign,
    };
  }

  const wonRank = campaign.totalQuota - campaign.remainingQuota + 1;
  const brandCode = campaign.brandName.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 4) || 'OEM';
  const suffix = String((nowMs % 8999) + 1000);

  const certificate: BrandRewardCertificate = {
    id: `cert-${campaign.id}-${nowMs}`,
    campaignId: campaign.id,
    brandName: campaign.brandName,
    distributorName: campaign.distributorName,
    corporateColor: campaign.corporateColor,
    campaignTitle: campaign.title,
    dealerName: campaign.dealerName,
    dealerCity: campaign.dealerCity,
    rewardTitle: campaign.rewardTitle,
    factoryBadgeName: campaign.factoryBadgeName,
    factoryBadgeEmblem: campaign.factoryBadgeEmblem,
    certificateQrCode: `OEM-${brandCode}-${suffix}`,
    wonRank,
    totalQuota: campaign.totalQuota,
    gpsVerified: true,
    antiCheatPassed: true,
    dealerCheckedIn: false,
    issuedAt: new Date(nowMs).toLocaleDateString('tr-TR'),
  };

  return {
    ok: true,
    updatedCampaign: {
      ...campaign,
      remainingQuota: campaign.remainingQuota - 1,
    },
    certificate,
  };
}

/**
 * Authorized Dealer QR Check-in: approves reward handover and permanently mints the rare OEM Factory Badge.
 */
export function redeemDealerCheckInCertificate(
  certificates: BrandRewardCertificate[],
  qrCode: string,
  nowMs = Date.now()
): {
  ok: boolean;
  reason?: 'not_found' | 'already_redeemed';
  updatedCertificates: BrandRewardCertificate[];
  checkedInCertificate?: BrandRewardCertificate;
  factoryBadge?: FactoryBadge;
} {
  const normalized = qrCode.trim().toUpperCase();
  const target = certificates.find(
    (c) => c.certificateQrCode.trim().toUpperCase() === normalized
  );
  if (!target) {
    return { ok: false, reason: 'not_found', updatedCertificates: certificates };
  }
  if (target.dealerCheckedIn) {
    return { ok: false, reason: 'already_redeemed', updatedCertificates: certificates };
  }

  const checkedInAt = new Date(nowMs).toLocaleTimeString('tr-TR', {
    hour: '2-digit',
    minute: '2-digit',
  });

  const updatedCert: BrandRewardCertificate = {
    ...target,
    dealerCheckedIn: true,
    checkedInAt,
  };

  const factoryBadge: FactoryBadge = {
    id: `fb-${target.campaignId}-${nowMs}`,
    campaignId: target.campaignId,
    brandName: target.brandName,
    corporateColor: target.corporateColor,
    badgeName: target.factoryBadgeName,
    emblem: target.factoryBadgeEmblem,
    dealerName: target.dealerName,
    earnedAt: new Date(nowMs).toLocaleDateString('tr-TR'),
  };

  return {
    ok: true,
    updatedCertificates: certificates.map((c) => (c.id === target.id ? updatedCert : c)),
    checkedInCertificate: updatedCert,
    factoryBadge,
  };
}

/**
 * Calculates how many riders match an OEM campaign's criteria for Push Notification dispatch.
 */
export function estimateTargetPushAudience(
  campaign: Pick<BrandCampaign, 'brandName' | 'campaignType' | 'targetBrandFilter' | 'targetSegmentFilter'>,
  currentUserBike: MotorcycleModel
): { matchedUsersCount: number; matchesCurrentUser: boolean; notificationPreview: string } {
  const elig = checkBrandCampaignEligibility(
    campaign as BrandCampaign,
    currentUserBike
  );

  if (campaign.campaignType === 'brand_loyalty') {
    return {
      matchedUsersCount: 1420,
      matchesCurrentUser: elig.eligible,
      notificationPreview: `${campaign.brandName} Resmi Sürüşü Yayında! Garajında ${campaign.targetBrandFilter ?? campaign.brandName} olan 1.420 sürücüye anlık Push Bildirimi gönderildi.`,
    };
  }
  if (campaign.campaignType === 'segment_exclusive') {
    return {
      matchedUsersCount: 2850,
      matchesCurrentUser: elig.eligible,
      notificationPreview: `${campaign.brandName} ${campaign.targetSegmentFilter ?? 'Adventure'} Etabı Açıldı! Uygun segmentteki 2.850 sürücüye Push Bildirimi gönderildi.`,
    };
  }
  return {
    matchedUsersCount: 8640,
    matchesCurrentUser: true,
    notificationPreview: `${campaign.brandName} Tüm Markalara Açık Resmi Sürüşü Yayında! 8.640 VULQ sürücüsüne anlık Push Bildirimi iletildi.`,
  };
}

export interface ProLocalizedPricing {
  currencyCode: 'TRY' | 'EUR' | 'USD';
  currencySymbol: '₺' | '€' | '$';
  headline: string;
  subheadline: string;
  monthly: {
    title: string;
    priceDisplay: string;
    periodLabel: string;
  };
  yearly: {
    title: string;
    popularBadge: string;
    priceDisplay: string;
    periodLabel: string;
    savingsBadge: string;
  };
  team: {
    title: string;
    priceDisplay: string;
    periodLabel: string;
    description: string;
    inviteButtonLabel: string;
    copiedLabel: string;
  };
  venueFlashPricingBanner: string;
}

const EURO_LANGUAGES = new Set<string>(['de', 'fr', 'es', 'it']);

/**
 * Dynamic high-conversion VULQ Pro & Venue Flash Coupon pricing by language.
 * TR -> ₺ (49,90 TL / 399,90 TL / 119,90 TL)
 * DE, FR, ES, IT -> € (€1.99 / €14.99 / €4.99)
 * Global (EN, JP, ZH, AR, RU, PT, HI) -> $ ($1.99 / $14.99 / $4.99)
 */
export function getProPricingForLanguage(language: string): ProLocalizedPricing {
  if (language === 'tr') {
    return {
      currencyCode: 'TRY',
      currencySymbol: '₺',
      headline: 'Bir Kahve Fiyatına Tam Kontrol',
      subheadline:
        'Erişilebilir VULQ Pro paketleriyle çevrimdışı harita, yatış açısı ve gizli virajları aç.',
      monthly: {
        title: 'Aylık Pro',
        priceDisplay: '49,90 TL',
        periodLabel: '/ ay',
      },
      yearly: {
        title: 'Yıllık Pro',
        popularBadge: 'En Popüler',
        priceDisplay: '399,90 TL',
        periodLabel: '/ yıl',
        savingsBadge: 'Aylık sadece 33,30 TL — 4 Ay Bedava!',
      },
      team: {
        title: 'Ekip Paketi (4 Motorcu)',
        priceDisplay: '119,90 TL',
        periodLabel: '/ ay',
        description:
          'Kişi başı 30 TL! 3 rota arkadaşını davet et, hep birlikte Pro kullanın',
        inviteButtonLabel: 'Arkadaş Davet Linkini Kopyala',
        copiedLabel: 'Davet Linki Kopyalandı!',
      },
      venueFlashPricingBanner:
        'İlk 3 Flaş İndirim Kuponu Ücretsiz (Sonrası Sadece 199 TL/ay)',
    };
  }

  if (EURO_LANGUAGES.has(language)) {
    return {
      currencyCode: 'EUR',
      currencySymbol: '€',
      headline: 'Full Control for the Price of a Coffee',
      subheadline:
        'Unlock offline mountain maps, live lean angle telemetry, and hidden twisty routes.',
      monthly: {
        title: 'Monthly Pro',
        priceDisplay: '€1.99',
        periodLabel: '/ mo',
      },
      yearly: {
        title: 'Yearly Pro',
        popularBadge: 'Most Popular',
        priceDisplay: '€14.99',
        periodLabel: '/ yr',
        savingsBadge: 'Only €1.25/mo — 4 Months Free!',
      },
      team: {
        title: 'Crew Pack (4 Riders)',
        priceDisplay: '€4.99',
        periodLabel: '/ mo',
        description: '€1.25 per rider! Invite 3 route buddies and ride Pro together',
        inviteButtonLabel: 'Copy Buddy Invite Link',
        copiedLabel: 'Invite Link Copied!',
      },
      venueFlashPricingBanner:
        'First 3 Flash Discount Coupons Free (Then Only €5.99/mo)',
    };
  }

  return {
    currencyCode: 'USD',
    currencySymbol: '$',
    headline: 'Full Control for the Price of a Coffee',
    subheadline:
      'Unlock offline mountain maps, live lean angle telemetry, and hidden twisty routes.',
    monthly: {
      title: 'Monthly Pro',
      priceDisplay: '$1.99',
      periodLabel: '/ mo',
    },
    yearly: {
      title: 'Yearly Pro',
      popularBadge: 'Most Popular',
      priceDisplay: '$14.99',
      periodLabel: '/ yr',
      savingsBadge: 'Only $1.25/mo — 4 Months Free!',
    },
    team: {
      title: 'Crew Pack (4 Riders)',
      priceDisplay: '$4.99',
      periodLabel: '/ mo',
      description: '$1.25 per rider! Invite 3 route buddies and ride Pro together',
      inviteButtonLabel: 'Copy Buddy Invite Link',
      copiedLabel: 'Invite Link Copied!',
    },
    venueFlashPricingBanner:
      'First 3 Flash Discount Coupons Free (Then Only $5.99/mo)',
  };
}

/**
 * Generates a deterministic shareable Crew Pack (4 Riders) invite URL for a rider.
 */
export function buildProTeamInviteLink(username: string): string {
  const clean = username.trim().replace(/[^a-zA-Z0-9_-]/g, '') || 'vulq_rider';
  return `https://vulq.app/pro-ekip/${clean}?slots=3`;
}

// ==============================================================================
// SOCIAL SEARCH, FRIENDSHIP NETWORK, PRIVACY SHIELD & WHATSAPP RECEIPT LOGIC
// ==============================================================================

/**
 * Fast rider search across username, full name, city, and motorcycle brand/model/segment.
 */
export function searchRiders(riders: RiderProfile[], query: string): RiderProfile[] {
  const normalized = query.trim().toLocaleLowerCase('tr-TR');
  if (!normalized) return riders;
  return riders.filter((rider) => {
    const bike = getBikeById(rider.bikeId);
    const haystack = [
      rider.username,
      rider.fullName,
      rider.city,
      rider.rankTitle ?? '',
      bike.brand,
      bike.model,
      bike.segment,
      `${bike.brand} ${bike.model}`,
    ]
      .join(' ')
      .toLocaleLowerCase('tr-TR');
    return haystack.includes(normalized);
  });
}

/**
 * Resolves the relationship status between current user and target rider.
 */
export function getFriendshipStatus(
  riderId: string,
  friendIds: string[],
  pendingFriendIds: string[]
): FriendshipStatus {
  if (friendIds.includes(riderId)) return 'friends';
  if (pendingFriendIds.includes(riderId)) return 'pending_sent';
  return 'none';
}

/**
 * Applies a friendship state transition:
 * - 'send_request': none -> pending_sent
 * - 'cancel_request': pending_sent -> none
 * - 'accept_request': pending_sent/none -> friends
 * - 'remove_friend': friends -> none
 */
export function applyFriendshipAction(
  riderId: string,
  action: 'send_request' | 'cancel_request' | 'accept_request' | 'remove_friend',
  friendIds: string[],
  pendingFriendIds: string[]
): { friendIds: string[]; pendingFriendIds: string[]; status: FriendshipStatus } {
  if (action === 'send_request') {
    if (friendIds.includes(riderId)) {
      return { friendIds, pendingFriendIds, status: 'friends' };
    }
    const nextPending = pendingFriendIds.includes(riderId)
      ? pendingFriendIds
      : [...pendingFriendIds, riderId];
    return { friendIds, pendingFriendIds: nextPending, status: 'pending_sent' };
  }

  if (action === 'cancel_request') {
    return {
      friendIds,
      pendingFriendIds: pendingFriendIds.filter((id) => id !== riderId),
      status: friendIds.includes(riderId) ? 'friends' : 'none',
    };
  }

  if (action === 'accept_request') {
    const nextFriends = friendIds.includes(riderId) ? friendIds : [...friendIds, riderId];
    return {
      friendIds: nextFriends,
      pendingFriendIds: pendingFriendIds.filter((id) => id !== riderId),
      status: 'friends',
    };
  }

  return {
    friendIds: friendIds.filter((id) => id !== riderId),
    pendingFriendIds: pendingFriendIds.filter((id) => id !== riderId),
    status: 'none',
  };
}

/**
 * Returns mutual friends between current user and another rider profile.
 */
export function getMutualFriends(
  myFriendIds: string[],
  targetRider: RiderProfile,
  allRiders: RiderProfile[]
): RiderProfile[] {
  const targetFriendSet = new Set(targetRider.friendIds ?? []);
  const mutualIds = myFriendIds.filter(
    (id) => id !== targetRider.id && targetFriendSet.has(id)
  );
  return allRiders.filter((r) => mutualIds.includes(r.id));
}

/**
 * Enforces "Arkadaş Listemi Diğer Kullanıcılara Göster" privacy rule.
 */
export function canViewRiderFriendsList(
  targetRider: Pick<RiderProfile, 'id' | 'privacySettings'>,
  viewerId: string
): { allowed: boolean; reason?: string } {
  if (targetRider.id === viewerId) return { allowed: true };
  const showFriends = targetRider.privacySettings?.showFriendsList ?? true;
  if (!showFriends) {
    return {
      allowed: false,
      reason: 'Bu kullanıcının arkadaş listesi gizli',
    };
  }
  return { allowed: true };
}

/**
 * Enforces "Sadece Arkadaşlarım Mesaj Gönderebilsin" privacy rule.
 */
export function canMessageRider(
  targetRider: Pick<RiderProfile, 'id' | 'fullName' | 'privacySettings'>,
  myFriendIds: string[]
): { allowed: boolean; reason?: string } {
  const friendsOnly = targetRider.privacySettings?.friendsOnlyMessages ?? false;
  if (!friendsOnly || myFriendIds.includes(targetRider.id)) {
    return { allowed: true };
  }
  return {
    allowed: false,
    reason: `${targetRider.fullName} sadece arkadaşlarından mesaj kabul ediyor. Önce arkadaşlık isteği gönder.`,
  };
}

/**
 * Filters tagged/visible participant IDs in a shared group album based on current user's
 * "Ortak Grup Fotoğraflarında Beni Etiketle / Göster" setting.
 */
export function getVisibleAlbumTaggedIds(
  taggedIds: string[],
  currentUserId: string,
  privacySettings: PrivacySettings
): string[] {
  if (privacySettings.allowGroupAlbumTagging) return taggedIds;
  return taggedIds.filter((id) => id !== currentUserId);
}

/**
 * Helper to count visible tagged riders in a shared album.
 */
export function countVisibleAlbumParticipants(
  album: SharedRideAlbum,
  currentUserId: string,
  privacySettings: PrivacySettings
): string[] {
  return getVisibleAlbumTaggedIds(album.participantIds, currentUserId, privacySettings);
}

/**
 * Derives WhatsApp-style receipt status from Supabase `delivered_at` / `read_at` timestamps
 * with graceful fallback to explicit `readStatus`.
 */
export function deriveMessageReceiptStatus(
  msg: Pick<ChatMessage, 'readStatus' | 'deliveredAt' | 'readAt'>
): 'sent' | 'delivered' | 'read' {
  if (msg.readAt) return 'read';
  if (msg.deliveredAt) return 'delivered';
  return msg.readStatus ?? 'sent';
}

// ==============================================================================
// IN-APP EQUIPMENT MARKETPLACE, CART & AUTOMATIC 5% / 95% SPLIT PAYMENT ENGINE
// Ready for iyzico Marketplace & PayTR Pazaryeri Sub-Merchant Split Payouts
// ==============================================================================

export const VULQ_MARKETPLACE_COMMISSION_RATE = 0.05;
export const MARKETPLACE_FREE_SHIPPING_THRESHOLD_TL = 1500;
export const MARKETPLACE_STANDARD_SHIPPING_TL = 79;

/**
 * Returns realistic motorcycle gear size & color options by equipment category.
 */
export function getDefaultProductVariants(category: string): {
  sizes: string[];
  colors: string[];
} {
  const cat = category.toLocaleLowerCase('tr-TR');
  if (cat.includes('kask')) {
    return {
      sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
      colors: ['Karbon Siyah', 'Mat Antrasit', 'Turuncu/Amber', 'İnci Beyaz'],
    };
  }
  if (cat.includes('eldiven') || cat.includes('mont') || cat.includes('ceket') || cat.includes('bot')) {
    return {
      sizes: ['S', 'M', 'L', 'XL', 'XXL'],
      colors: ['Karbon Siyah', 'Mat Antrasit', 'Turuncu Detay'],
    };
  }
  return {
    sizes: ['Standart'],
    colors: ['Karbon Siyah', 'Mat Antrasit', 'İridyum Amber'],
  };
}

/**
 * Adds an equipment item to the multi-store cart, merging matching (storeId, productId, size, color).
 */
export function addOrUpdateCartItem(
  cart: CartItem[],
  item: Omit<CartItem, 'id' | 'quantity'>,
  quantityToAdd = 1
): CartItem[] {
  const qty = Math.max(1, Math.round(quantityToAdd));
  const keyMatch = (c: CartItem) =>
    c.storeId === item.storeId &&
    c.productId === item.productId &&
    c.size === item.size &&
    c.color === item.color;

  const existing = cart.find(keyMatch);
  if (existing) {
    return cart.map((c) => (keyMatch(c) ? { ...c, quantity: c.quantity + qty } : c));
  }

  return [
    ...cart,
    {
      ...item,
      id: `ci-${item.storeId}-${item.productId}-${item.size}-${item.color}`.replace(/\s+/g, '-'),
      quantity: qty,
    },
  ];
}

/**
 * Adjusts cart item quantity by delta; removes item if quantity drops to 0.
 */
export function updateCartItemQuantity(
  cart: CartItem[],
  cartItemId: string,
  delta: number
): CartItem[] {
  return cart
    .map((item) =>
      item.id === cartItemId ? { ...item, quantity: item.quantity + delta } : item
    )
    .filter((item) => item.quantity > 0);
}

/**
 * Computes transparent Marketplace Split Payment breakdown across 1 or more stores:
 * - Store Payout (95%): automatically transferred to each store's verified IBAN
 * - VULQ Platform Service Fee (5%): automatically transferred to VULQ platform account
 * Ensures exact integer reconciliation (merchantPayoutTl + platformFeeTl === grossAmountTl).
 */
export function calculateMarketplaceSplitPayment(
  cart: CartItem[],
  deliveryMethod: MarketplaceDeliveryMethod,
  commissionRate = VULQ_MARKETPLACE_COMMISSION_RATE
): MarketplaceSplitSummary {
  const storeMap = new Map<
    string,
    { storeName: string; storeIban: string; itemCount: number; grossAmountTl: number }
  >();

  let subtotalTl = 0;

  for (const item of cart) {
    const lineGross = Math.max(0, Math.round(item.unitPriceTl * item.quantity));
    subtotalTl += lineGross;

    const current = storeMap.get(item.storeId);
    if (current) {
      current.itemCount += item.quantity;
      current.grossAmountTl += lineGross;
    } else {
      storeMap.set(item.storeId, {
        storeName: item.storeName,
        storeIban: item.storeIban,
        itemCount: item.quantity,
        grossAmountTl: lineGross,
      });
    }
  }

  const perStoreSplits: StorePayoutSplit[] = Array.from(storeMap.entries()).map(
    ([storeId, info]) => {
      const platformFeeTl = Math.round(info.grossAmountTl * commissionRate);
      const merchantPayoutTl = info.grossAmountTl - platformFeeTl;
      return {
        storeId,
        storeName: info.storeName,
        storeIban: info.storeIban,
        itemCount: info.itemCount,
        grossAmountTl: info.grossAmountTl,
        merchantPayoutTl,
        platformFeeTl,
        transferStatus: 'Otomatik IBAN Aktarımı Planlandı',
      };
    }
  );

  const platformCommissionTl = perStoreSplits.reduce((sum, s) => sum + s.platformFeeTl, 0);
  const totalMerchantPayoutTl = perStoreSplits.reduce((sum, s) => sum + s.merchantPayoutTl, 0);

  const shippingTl =
    cart.length === 0 ||
    deliveryMethod === 'store_pickup' ||
    subtotalTl >= MARKETPLACE_FREE_SHIPPING_THRESHOLD_TL
      ? 0
      : MARKETPLACE_STANDARD_SHIPPING_TL;

  return {
    subtotalTl,
    shippingTl,
    grandTotalTl: subtotalTl + shippingTl,
    platformCommissionRate: commissionRate,
    platformCommissionTl,
    totalMerchantPayoutTl,
    perStoreSplits,
  };
}

/**
 * Formats 16-digit credit card input into 4-digit groups for POS UI.
 */
export function formatCardNumber(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 16);
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ').trim();
}

/**
 * Validates POS checkout inputs before completing iyzico/PayTR split payment.
 */
export function validateMarketplaceCheckout(params: {
  cart: CartItem[];
  deliveryMethod: MarketplaceDeliveryMethod;
  shippingAddress: string;
  cardHolder: string;
  cardNumber: string;
  cardExpiry: string;
  cardCvv: string;
}): { valid: boolean; error?: string } {
  if (params.cart.length === 0) {
    return { valid: false, error: 'Sepetinde henüz ürün yok.' };
  }
  if (params.deliveryMethod === 'cargo' && params.shippingAddress.trim().length < 6) {
    return { valid: false, error: 'Lütfen kargo teslimat adresini girin.' };
  }
  if (params.cardHolder.trim().length < 3) {
    return { valid: false, error: 'Kart üzerindeki ad soyad bilgisini girin.' };
  }
  const digits = params.cardNumber.replace(/\D/g, '');
  if (digits.length < 16) {
    return { valid: false, error: 'Lütfen 16 haneli kart numarasını eksiksiz girin.' };
  }
  if (!/^\d{2}\/\d{2}$/.test(params.cardExpiry.trim())) {
    return { valid: false, error: 'Son kullanma tarihini AA/YY formatında girin.' };
  }
  if (params.cardCvv.replace(/\D/g, '').length < 3) {
    return { valid: false, error: '3 haneli CVV güvenlik kodunu girin.' };
  }
  return { valid: true };
}

/**
 * Creates a confirmed MarketplaceOrder with a unique delivery/pickup code (`VULQ-ORD-XXXX`),
 * gateway split transaction reference, and instant unread merchant notification flag.
 */
export function createMarketplaceOrder(params: {
  buyer: Pick<UserProfile, 'id' | 'username' | 'fullName'>;
  cart: CartItem[];
  deliveryMethod: MarketplaceDeliveryMethod;
  shippingAddress?: string;
  pickupRouteNote?: string;
  paymentGateway: MarketplacePaymentGateway;
  cardNumber: string;
  nowMs?: number;
}): MarketplaceOrder {
  const ts = params.nowMs ?? Date.now();
  const suffix = String(ts).slice(-4);
  const splitSummary = calculateMarketplaceSplitPayment(params.cart, params.deliveryMethod);
  const completedSplits: StorePayoutSplit[] = splitSummary.perStoreSplits.map((s) => ({
    ...s,
    transferStatus: 'IBAN Aktarımı Tamamlandı',
  }));
  const digits = params.cardNumber.replace(/\D/g, '');
  const cardLast4 = digits.slice(-4) || '8910';
  const gwPrefix = params.paymentGateway === 'iyzico' ? 'IYZ-SPLIT' : 'PTR-SPLIT';

  return {
    id: `ord-${ts}`,
    orderNumber: `VQ-${String(ts).slice(-6)}`,
    deliveryCode: `VULQ-ORD-${suffix}`,
    buyerId: params.buyer.id,
    buyerUsername: params.buyer.username,
    buyerFullName: params.buyer.fullName,
    items: params.cart.map((i) => ({ ...i })),
    deliveryMethod: params.deliveryMethod,
    shippingAddress:
      params.deliveryMethod === 'cargo' ? params.shippingAddress?.trim() : undefined,
    pickupRouteNote:
      params.deliveryMethod === 'store_pickup'
        ? params.pickupRouteNote?.trim() || 'Sürüş rotası geçişinde mağazadan teslim alınacak'
        : undefined,
    paymentGateway: params.paymentGateway,
    gatewayTransactionRef: `${gwPrefix}-${String(ts).slice(-7)}`,
    cardLast4,
    splitSummary: {
      ...splitSummary,
      perStoreSplits: completedSplits,
    },
    status: 'Hazırlanıyor',
    createdAt: new Date(ts).toLocaleTimeString('tr-TR', {
      hour: '2-digit',
      minute: '2-digit',
    }),
    unreadByMerchant: true,
  };
}





