import test from 'node:test';
import assert from 'node:assert/strict';
import { getBikeById, MOTORCYCLE_CATALOG, RIDE_IMAGES, STUDIO_IMAGES } from '../data/motorcycles';
import {
  createDefaultUserProfile,
  OFFICIAL_BRAND_CAMPAIGNS,
  ROUTE_REGION_PRESETS,
} from '../data/catalog';
import { getTranslations, LANGUAGES } from '../i18n/translations';
import { toPostGisLineString, toPostGisPoint } from '../lib/supabase';
import { toE164Phone } from '../services/vulqBackend';
import type {
  LeaderboardEntry,
  RideEvent,
  RiderProfile,
  RouteItem,
  SponsoredBadge,
} from '../types/motorota';
import {
  addOrUpdateCartItem,
  applyFriendshipAction,
  applyStopAdditionDecision,
  brandCampaignToRouteItem,
  buildLeaderboardWithUser,
  calculateCampaignPaymentBreakdown,
  calculateMarketplaceSplitPayment,
  calculateShowcaseQuota,
  canEditRoute,
  canMessageRider,
  canViewRiderFriendsList,
  checkBrandCampaignEligibility,
  claimSponsoredBadgeReward,
  completeBrandCampaignWithAntiCheat,
  computeGpsTelemetry,
  computePolylineLengthKm,
  createFlashCouponForRoute,
  createMarketplaceOrder,
  createSimulatedTicket,
  deriveMessageReceiptStatus,
  detectGpsTeleportAnomaly,
  estimateTargetPushAudience,
  evaluateGiftWithAi,
  evaluateRouteCheckpoints,
  filterMotorcycles,
  filterRoutes,
  formatCardNumber,
  formatInternationalPhone,
  generateQrMatrix,
  getDefaultProductVariants,
  getMutualFriends,
  getProPricingForLanguage,
  getSameBikeRiders,
  getTargetedOffersForBike,
  getVisibleAlbumTaggedIds,
  haversineDistanceKm,
  interpolatePolyline,
  isValidInternationalPhone,
  isValidOtpCode,
  rateRouteStop,
  redeemDealerCheckInCertificate,
  scanRouteVenuesWithAi,
  searchRiders,
  toggleRouteParticipation,
  updateCartItemQuantity,
  validateBadgeTierCompatibility,
  validateMarketplaceCheckout,
  buildProTeamInviteLink,
} from './motorotaLogic';

const TEST_USER = createDefaultUserProfile({
  id: 'user-me',
  username: 'VULQ_Rider',
  fullName: 'Mert Kaya',
  bikeId: 'yamaha-mt-09',
  leaderboardPoints: 7450,
  level: 18,
  rankTitle: 'Yol Kaptanı',
});

const TEST_RIDERS: RiderProfile[] = [
  {
    id: 'r1',
    username: 'RuzgarGulu',
    fullName: 'Selin Aksoy',
    city: 'İzmir, TR',
    avatarId: 'av-visor',
    bikeId: 'yamaha-mt-09',
    bikeYear: 2024,
    totalKm: 18400,
    routesCount: 22,
    ridingStyle: 'Viraj',
    bio: 'MT-09 sürücüsü',
  },
  {
    id: 'r2',
    username: 'MT09Pro',
    fullName: 'Can Yılmaz',
    city: 'İstanbul, TR',
    avatarId: 'av-amber',
    bikeId: 'yamaha-mt-09',
    bikeYear: 2023,
    totalKm: 12100,
    routesCount: 15,
    ridingStyle: 'Gece',
    bio: 'MT-09 gece sürüşleri',
  },
];

const TEST_LEADERBOARD: LeaderboardEntry[] = [
  {
    id: 'r1',
    username: 'RüzgarGülü',
    fullName: 'Selin Aksoy',
    avatarId: 'av-visor',
    bikeLabel: 'Yamaha MT-09',
    stars: 5.0,
    points: 9840,
    level: 22,
    rankTitle: 'Asfalt Efsanesi',
  },
  {
    id: 'r2',
    username: 'ApexHunter',
    fullName: 'Kaan Demir',
    avatarId: 'av-crest',
    bikeLabel: 'Honda Africa Twin',
    stars: 4.8,
    points: 8900,
    level: 20,
    rankTitle: 'Konvoy Lideri',
  },
];

const TEST_ROUTES: RouteItem[] = [
  {
    id: 'route-ege',
    title: 'Kuşadası – Şirince – Bafa Gölü',
    region: ROUTE_REGION_PRESETS[0].region,
    startPoint: 'Kuşadası Marina',
    meetingPoint: 'Kuşadası Marina Shell',
    dateTime: 'Pazar · 08:30',
    difficulty: 'Virajlı',
    distanceKm: 118,
    estimatedMinutes: 135,
    isHiddenRoute: true,
    description: 'Ege virajları',
    coverImageUrl: RIDE_IMAGES.aegeanCoast,
    creatorId: 'user-me',
    creatorUsername: 'VULQ_Rider',
    waypoints: ROUTE_REGION_PRESETS[0].waypoints,
    stops: [
      {
        id: 'stop-1',
        name: 'Şirince Taş Kahve',
        category: 'Kafe',
        note: 'Park alanı geniş',
        coords: { lat: 37.9439, lng: 27.4342 },
        rating: 4.8,
        ratingCount: 30,
        isVulqVerifiedStop: true,
      },
      {
        id: 'stop-2',
        name: 'Bafa Seyir Teras',
        category: 'Manzara Noktası',
        note: 'Göl manzarası',
        coords: { lat: 37.521, lng: 27.4318 },
        rating: 4.4,
        ratingCount: 11,
        isVulqVerifiedStop: false,
      },
    ],
    participants: [],
    pendingStopRequests: [
      {
        id: 'req-init-selcuk',
        routeId: 'route-ege',
        venueName: 'Selçuk Viraj Espresso Bar',
        category: 'Kafe',
        note: '600 m uzaklıkta',
        riderPerk: 'Espresso ikramı',
        coords: { lat: 37.951, lng: 27.369 },
        requestedByStore: 'Selçuk Viraj Espresso Bar',
        status: 'pending',
        requestedAt: '10 dk önce',
      },
    ],
  },
  {
    id: 'route-stelvio',
    title: 'Stelvio Pass Alpler Etabı',
    region: ROUTE_REGION_PRESETS[2].region,
    startPoint: 'Bormio',
    meetingPoint: 'Bormio Merkez',
    dateTime: 'Cumartesi · 08:00',
    difficulty: 'Virajlı',
    distanceKm: 138,
    estimatedMinutes: 150,
    isHiddenRoute: true,
    description: '48 saç tokası viraj',
    coverImageUrl: RIDE_IMAGES.mountainPass,
    creatorId: 'rider-6',
    creatorUsername: 'AlpineWolf',
    waypoints: ROUTE_REGION_PRESETS[2].waypoints,
    stops: [],
    participants: [],
  },
];

const TEST_EVENT: RideEvent = {
  id: 'ev-1',
  title: 'VULQ Pist Günü',
  category: 'Pist Günü',
  location: 'İstanbul Park',
  date: '18 Mayıs',
  priceLabel: '1.490 TL',
  priceUsd: 49,
  spotsLeft: 12,
  instructor: 'Kenan Demir',
  description: 'Pist sürüş eğitimi',
  imageUrl: STUDIO_IMAGES.supersport,
};

const TEST_SPONSORED_BADGE: SponsoredBadge = {
  id: 'sb-ege',
  title: 'Ege Viraj Fatihi',
  routeId: 'route-ege',
  routeLabel: 'Kuşadası – Şirince',
  sponsorName: 'MotoGaraj Ekipman',
  sponsorLogoInitials: 'MG',
  rewardTitle: 'Karbon Vizör veya 2.000 TL Kask Çeki',
  rewardCategory: 'Vizör',
  totalQuota: 10,
  remainingQuota: 3,
  packageTier: 'Standart Rozet Sponsorluğu',
  emblem: 'aegean',
  expiresAt: '31 Aralık 2026',
  codePrefix: 'MOTO',
};

test('All 12 global languages resolve complete UI translation dictionaries', () => {
  assert.equal(LANGUAGES.length, 12);
  for (const lang of LANGUAGES) {
    const dict = getTranslations(lang.code);
    assert.ok(dict.navDiscover.length > 0);
    assert.ok(dict.navGarage.length > 0);
    assert.ok(dict.proModalTitle.length > 0);
  }
});

test('International phone formatting, E.164 normalization, and OTP validation', () => {
  assert.equal(formatInternationalPhone('+90', '5321234567'), '+90 532 123 45 67');
  assert.equal(formatInternationalPhone('+1', '4155550199'), '+1 415 555 019 9');
  assert.equal(toE164Phone('+90', '0532 123 45 67'), '+905321234567');
  assert.equal(isValidInternationalPhone('5321234567'), true);
  assert.equal(isValidInternationalPhone('12345'), false);
  assert.equal(isValidOtpCode('123456'), true);
  assert.equal(isValidOtpCode('12345'), false);
});

test('PostGIS WKT Point and LineString formatters generate valid SRID=4326 strings', () => {
  const pt = toPostGisPoint({ lat: 40.9355, lng: 29.1322 });
  assert.equal(pt, 'SRID=4326;POINT(29.132200 40.935500)');

  const line = toPostGisLineString([
    { lat: 40.9, lng: 29.1 },
    { lat: 41.0, lng: 29.2 },
  ]);
  assert.equal(line, 'SRID=4326;LINESTRING(29.100000 40.900000, 29.200000 41.000000)');
});

test('Motorcycle search and bike-targeted offers generator', () => {
  const mtResults = filterMotorcycles(MOTORCYCLE_CATALOG, 'MT-07', null);
  assert.equal(mtResults.length, 1);

  const offers = getTargetedOffersForBike('yamaha-mt-07');
  assert.equal(offers.length, 3);
  assert.ok(offers[0].title.includes('Yamaha MT-07'));
  assert.ok(offers[0].couponCode.startsWith('VULQ-'));
});

test('Same-bike rider matcher always returns lively matches', () => {
  const mt09Matches = getSameBikeRiders(TEST_RIDERS, 'yamaha-mt-09');
  assert.ok(mt09Matches.exactMatches.length >= 2);

  const vespaMatches = getSameBikeRiders(TEST_RIDERS, 'vespa-gts-300-super-sport');
  assert.equal(vespaMatches.exactMatches.length, 3);
});

test('Route filtering includes global routes (Stelvio) and Turkish hidden routes', () => {
  const stelvio = filterRoutes(TEST_ROUTES, { query: 'Stelvio' });
  assert.equal(stelvio.length, 1);

  const hiddenOnly = filterRoutes(TEST_ROUTES, { onlyHidden: true });
  assert.equal(hiddenOnly.length, 2);
  assert.ok(hiddenOnly.every((r) => r.isHiddenRoute));
});

test('Route RSVP toggle and simulated event ticket generation', () => {
  const baseRoute = TEST_ROUTES[1];
  const me = {
    id: 'user-me',
    username: 'VULQ_Rider',
    fullName: 'Mert Kaya',
    avatarId: 'av-amber',
    bikeLabel: 'Yamaha MT-09',
  };

  const first = toggleRouteParticipation(baseRoute, me);
  assert.equal(first.joined, true);
  assert.equal(first.updatedRoute.participants.length, 1);

  const second = toggleRouteParticipation(first.updatedRoute, me);
  assert.equal(second.joined, false);

  const ticket = createSimulatedTicket(TEST_EVENT, 2, 1735000123456);
  assert.equal(ticket.quantity, 2);
  assert.ok(ticket.ticketCode.startsWith('VULQ-'));
});

test('GPS polyline math and PRO lean angle telemetry', () => {
  const waypoints = TEST_ROUTES[0].waypoints;
  const start = interpolatePolyline(waypoints, 0);
  const mid = interpolatePolyline(waypoints, 0.5);
  assert.ok(haversineDistanceKm(start, mid) > 5);
  assert.ok(computePolylineLengthKm(waypoints) > 30);

  const running = computeGpsTelemetry(148, 0.25, 'Virajlı', 2, false);
  assert.equal(running.coveredKm, 37);
  assert.equal(running.remainingKm, 111);
  assert.ok(Math.abs(running.leanAngleDeg) <= 45 && running.leanAngleDeg !== 0);

  const paused = computeGpsTelemetry(148, 0.5, 'Virajlı', 2, true);
  assert.equal(paused.speedKmh, 0);
  assert.equal(paused.leanAngleDeg, 0);
});

test('Sponsored badge claim decrements quota, computes rank, and prevents double claim', () => {
  const win = claimSponsoredBadgeReward(TEST_SPONSORED_BADGE, [], 1735000000849);
  assert.equal(win.ok, true);
  assert.equal(win.updatedBadge.remainingQuota, 2);
  assert.ok(win.voucher);
  assert.equal(win.voucher.wonRank, 8);
  assert.ok(win.voucher.couponCode.startsWith('VULQ-MOTO-'));

  const duplicate = claimSponsoredBadgeReward(win.updatedBadge, [TEST_SPONSORED_BADGE.id]);
  assert.equal(duplicate.ok, false);
  assert.equal(duplicate.reason, 'already_claimed');

  const exhausted = claimSponsoredBadgeReward({ ...TEST_SPONSORED_BADGE, remainingQuota: 0 }, []);
  assert.equal(exhausted.ok, false);
  assert.equal(exhausted.reason, 'quota_full');
});

test('Leaderboard sorts current user dynamically and QR matrix has finder corners', () => {
  const ranked = buildLeaderboardWithUser(TEST_LEADERBOARD, TEST_USER);
  assert.equal(ranked[0].username, 'RüzgarGülü');
  assert.equal(ranked[1].username, 'ApexHunter');
  assert.equal(ranked[2].isCurrentUser, true);

  const qr = generateQrMatrix('VULQ-MOTO-849', 15);
  assert.equal(qr.length, 15);
  assert.equal(qr[0][0], true);
  assert.equal(qr[2][2], true);
});

test('VULQ AI gift valuation tiers and prestige badge matching enforcement', () => {
  const bronze = evaluateGiftWithAi('Zincir Bakım Seti', 1000);
  assert.equal(bronze.tier, 'Bronz');
  const elite = evaluateGiftWithAi('Shoei NXR2 Kask', 22000);
  assert.equal(elite.tier, 'Elit');

  const blocked = validateBadgeTierCompatibility('Bronz', 'master_20_routes');
  assert.equal(blocked.allowed, false);
  const allowed = validateBadgeTierCompatibility('Elit', 'master_20_routes');
  assert.equal(allowed.allowed, true);
});

test('Dynamic showcase quota (3 products per 1.000 TL) and Escrow payment breakdown', () => {
  assert.equal(calculateShowcaseQuota(2000), 6);
  assert.equal(calculateShowcaseQuota(950), 0);

  const escrow = calculateCampaignPaymentBreakdown(2000, 10, 'escrow_pool');
  assert.equal(escrow.giftPoolTl, 20000);
  assert.equal(escrow.immediateChargeTl, 1600);
});

test('Anti-cheat GPS teleport detector and hidden route checkpoints', () => {
  const p1 = { lat: 37.8579, lng: 27.261 };
  const pNormal = { lat: 37.8588, lng: 27.2618 };
  assert.equal(detectGpsTeleportAnomaly(p1, pNormal, 5).isAnomaly, false);

  const pSpoof = { lat: 38.4192, lng: 27.1287 };
  assert.equal(detectGpsTeleportAnomaly(p1, pSpoof, 2).isAnomaly, true);

  const cpDone = evaluateRouteCheckpoints(TEST_ROUTES[0].waypoints, 0.95);
  assert.equal(cpDone.verifiedCount, 3);
});

test('AI route venue scanner, strict route edit lock, flash coupon, and >4.5 star stop badge', () => {
  const scan = scanRouteVenuesWithAi(TEST_ROUTES[0]);
  assert.equal(scan.totalDetectedCount, 12);
  assert.ok(scan.venues.every((v) => v.distanceFromRouteKm <= 2.0));

  assert.equal(canEditRoute(TEST_ROUTES[0], TEST_USER), true);
  assert.equal(canEditRoute(TEST_ROUTES[1], TEST_USER), false);

  const ownerApprove = applyStopAdditionDecision(
    TEST_ROUTES[0],
    'req-init-selcuk',
    'approved',
    TEST_USER
  );
  assert.equal(ownerApprove.ok, true);
  assert.equal(ownerApprove.updatedRoute.stops.length, 3);

  const coupon = createFlashCouponForRoute(
    TEST_ROUTES[0],
    {
      venueName: 'Şirince Moto Kafe',
      offerText: '%20 indirim',
      validTimeWindow: '09:00 – 13:00',
      totalQuota: 20,
    },
    1735000000518
  );
  assert.ok(coupon.couponCode.startsWith('VULQ-'));

  const promoted = rateRouteStop({ ...TEST_ROUTES[0].stops[1], rating: 4.4, ratingCount: 2 }, 5);
  assert.equal(promoted.isVulqVerifiedStop, true);
});

test('OFFICIAL OEM BRAND ARENA: eligibility rules (open, brand_loyalty, segment_exclusive)', () => {
  const yamahaOpen = OFFICIAL_BRAND_CAMPAIGNS[0];
  const hondaLoyalty = OFFICIAL_BRAND_CAMPAIGNS[1];
  const bmwAdventure = OFFICIAL_BRAND_CAMPAIGNS[2];

  const mt09 = getBikeById('yamaha-mt-09');
  const africaTwin = getBikeById('honda-crf1100l-africa-twin');
  const gs1300 = getBikeById('bmw-motorrad-r-1300-gs');

  // Yamaha open showcase accepts everyone
  assert.equal(checkBrandCampaignEligibility(yamahaOpen, mt09).eligible, true);
  assert.equal(checkBrandCampaignEligibility(yamahaOpen, africaTwin).eligible, true);

  // Honda loyalty accepts Honda only
  assert.equal(checkBrandCampaignEligibility(hondaLoyalty, africaTwin).eligible, true);
  assert.equal(checkBrandCampaignEligibility(hondaLoyalty, mt09).eligible, false);

  // BMW Adventure segment accepts Adventure bikes (GS & Africa Twin), blocks Naked MT-09
  assert.equal(checkBrandCampaignEligibility(bmwAdventure, gs1300).eligible, true);
  assert.equal(checkBrandCampaignEligibility(bmwAdventure, africaTwin).eligible, true);
  assert.equal(checkBrandCampaignEligibility(bmwAdventure, mt09).eligible, false);
});

test('OFFICIAL OEM BRAND ARENA: GPS Anti-Cheat finish mints QR Certificate & Dealer Check-in mints Factory Badge', () => {
  const yamahaOpen = OFFICIAL_BRAND_CAMPAIGNS[0];
  const mt09 = getBikeById('yamaha-mt-09');

  // Route conversion includes Authorized Dealer Finish Pin
  const route = brandCampaignToRouteItem(yamahaOpen);
  assert.ok(route.stops[route.stops.length - 1].name.includes(yamahaOpen.dealerName));

  // Fails if Anti-Cheat did not pass
  const failedCheat = completeBrandCampaignWithAntiCheat(yamahaOpen, mt09, [], false);
  assert.equal(failedCheat.ok, false);
  assert.equal(failedCheat.reason, 'anticheat_failed');

  // Passes with Anti-Cheat -> decrements quota & mints Official QR Certificate
  const completed = completeBrandCampaignWithAntiCheat(
    yamahaOpen,
    mt09,
    [],
    true,
    1735000004321
  );
  assert.equal(completed.ok, true);
  assert.equal(completed.updatedCampaign.remainingQuota, yamahaOpen.remainingQuota - 1);
  assert.ok(completed.certificate);
  assert.ok(completed.certificate.certificateQrCode.startsWith('OEM-YAMA-'));
  assert.equal(completed.certificate.dealerCheckedIn, false);

  // Duplicate claim is prevented
  const dup = completeBrandCampaignWithAntiCheat(
    completed.updatedCampaign,
    mt09,
    [yamahaOpen.id],
    true
  );
  assert.equal(dup.ok, false);
  assert.equal(dup.reason, 'already_claimed');

  // Authorized Dealer QR Check-in approves handover & mints permanent Factory Badge
  const checkin = redeemDealerCheckInCertificate(
    [completed.certificate],
    completed.certificate.certificateQrCode,
    1735000009999
  );
  assert.equal(checkin.ok, true);
  assert.equal(checkin.checkedInCertificate?.dealerCheckedIn, true);
  assert.ok(checkin.factoryBadge);
  assert.equal(checkin.factoryBadge.badgeName, yamahaOpen.factoryBadgeName);

  // Second check-in with same QR is rejected
  const doubleCheckin = redeemDealerCheckInCertificate(
    checkin.updatedCertificates,
    completed.certificate.certificateQrCode
  );
  assert.equal(doubleCheckin.ok, false);
  assert.equal(doubleCheckin.reason, 'already_redeemed');

  // Targeted Push Notification audience calculation
  const africaTwin = getBikeById('honda-crf1100l-africa-twin');
  const push = estimateTargetPushAudience(OFFICIAL_BRAND_CAMPAIGNS[1], africaTwin);
  assert.equal(push.matchesCurrentUser, true);
  assert.ok(push.matchedUsersCount > 1000);
});

test('High-conversion VULQ Pro multi-currency pricing (TR / EUR / USD) and 4-rider crew invite link', () => {
  const tr = getProPricingForLanguage('tr');
  assert.equal(tr.currencySymbol, '₺');
  assert.equal(tr.headline, 'Bir Kahve Fiyatına Tam Kontrol');
  assert.equal(tr.monthly.priceDisplay, '49,90 TL');
  assert.equal(tr.yearly.priceDisplay, '399,90 TL');
  assert.ok(tr.yearly.savingsBadge.includes('33,30 TL'));
  assert.equal(tr.team.priceDisplay, '119,90 TL');
  assert.ok(tr.team.description.includes('30 TL'));
  assert.ok(tr.venueFlashPricingBanner.includes('199 TL/ay'));

  const en = getProPricingForLanguage('en');
  assert.equal(en.currencySymbol, '$');
  assert.equal(en.monthly.priceDisplay, '$1.99');
  assert.equal(en.yearly.priceDisplay, '$14.99');
  assert.equal(en.team.priceDisplay, '$4.99');

  const de = getProPricingForLanguage('de');
  assert.equal(de.currencySymbol, '€');
  assert.equal(de.monthly.priceDisplay, '€1.99');
  assert.equal(de.yearly.priceDisplay, '€14.99');
  assert.equal(de.team.priceDisplay, '€4.99');

  const invite = buildProTeamInviteLink('VULQ_Rider');
  assert.equal(invite, 'https://vulq.app/pro-ekip/VULQ_Rider?slots=3');
});

test('Social Rider Search matches username, full name, city, and motorcycle model', () => {
  const socialRiders: RiderProfile[] = [
    ...TEST_RIDERS,
    {
      id: 'r3',
      username: 'GS_Kaptani',
      fullName: 'Emre Yıldız',
      city: 'Antalya, TR',
      avatarId: 'av-crest',
      bikeId: 'bmw-motorrad-r-1300-gs',
      bikeYear: 2025,
      totalKm: 34200,
      routesCount: 41,
      ridingStyle: 'Uzun Yol',
      bio: 'Toroslar ADV sürücüsü',
      level: 25,
      rankTitle: 'Toros Fatihi',
      friendIds: ['r1', 'r2'],
      privacySettings: {
        showFriendsList: false,
        allowGroupAlbumTagging: true,
        friendsOnlyMessages: false,
      },
    },
    {
      id: 'r4',
      username: 'BoraDucati',
      fullName: 'Bora Yılmaz',
      city: 'Ankara, TR',
      avatarId: 'av-amber',
      bikeId: 'ducati-panigale-v4',
      bikeYear: 2024,
      totalKm: 9800,
      routesCount: 11,
      ridingStyle: 'Hız',
      bio: 'Pist & viraj',
      friendIds: ['r1'],
      privacySettings: {
        showFriendsList: true,
        allowGroupAlbumTagging: false,
        friendsOnlyMessages: true,
      },
    },
  ];

  // Search by motorcycle model ("GS")
  const byBike = searchRiders(socialRiders, 'GS');
  assert.equal(byBike.length, 1);
  assert.equal(byBike[0].id, 'r3');

  // Search by city ("İzmir")
  const byCity = searchRiders(socialRiders, 'İzmir');
  assert.equal(byCity.length, 1);
  assert.equal(byCity[0].id, 'r1');

  // Search by username ("BoraDucati")
  const byHandle = searchRiders(socialRiders, 'boraducati');
  assert.equal(byHandle.length, 1);
  assert.equal(byHandle[0].id, 'r4');
});

test('Friendship actions, mutual friends, privacy shield, album tagging, and WhatsApp receipt status', () => {
  const sendReq = applyFriendshipAction('r3', 'send_request', ['r1'], []);
  assert.deepEqual(sendReq.pendingFriendIds, ['r3']);
  assert.deepEqual(sendReq.friendIds, ['r1']);
  assert.equal(sendReq.status, 'pending_sent');

  const acceptReq = applyFriendshipAction('r3', 'accept_request', sendReq.friendIds, sendReq.pendingFriendIds);
  assert.deepEqual(acceptReq.pendingFriendIds, []);
  assert.ok(acceptReq.friendIds.includes('r3'));
  assert.equal(acceptReq.status, 'friends');

  const removed = applyFriendshipAction('r3', 'remove_friend', acceptReq.friendIds, acceptReq.pendingFriendIds);
  assert.equal(removed.friendIds.includes('r3'), false);
  assert.equal(removed.status, 'none');

  const privateRider: RiderProfile = {
    ...TEST_RIDERS[0],
    id: 'r-priv',
    friendIds: ['r1', 'r2'],
    privacySettings: {
      showFriendsList: false,
      allowGroupAlbumTagging: false,
      friendsOnlyMessages: true,
    },
  };
  const publicRider: RiderProfile = {
    ...TEST_RIDERS[1],
    id: 'r-pub',
    friendIds: ['r1'],
    privacySettings: {
      showFriendsList: true,
      allowGroupAlbumTagging: true,
      friendsOnlyMessages: false,
    },
  };

  // Mutual friends intersection
  const mutuals = getMutualFriends(['r1'], privateRider, [TEST_RIDERS[0], TEST_RIDERS[1]]);
  assert.equal(mutuals.length, 1);
  assert.equal(mutuals[0].id, 'r1');

  // Privacy Shield: hidden friends list & friends-only messaging
  assert.equal(canViewRiderFriendsList(privateRider, 'user-me').allowed, false);
  assert.equal(canViewRiderFriendsList(privateRider, 'r-priv').allowed, true);
  assert.equal(canViewRiderFriendsList(publicRider, 'user-me').allowed, true);

  assert.equal(canMessageRider(privateRider, []).allowed, false);
  assert.equal(canMessageRider(privateRider, ['r-priv']).allowed, true);
  assert.equal(canMessageRider(publicRider, []).allowed, true);

  // Group album tagging respects user's allowGroupAlbumTagging toggle
  const hiddenTag = getVisibleAlbumTaggedIds(['user-me', 'r1'], 'user-me', {
    showFriendsList: true,
    allowGroupAlbumTagging: false,
    friendsOnlyMessages: false,
  });
  assert.deepEqual(hiddenTag, ['r1']);
  const visibleTag = getVisibleAlbumTaggedIds(['user-me', 'r1'], 'user-me', {
    showFriendsList: true,
    allowGroupAlbumTagging: true,
    friendsOnlyMessages: false,
  });
  assert.deepEqual(visibleTag, ['user-me', 'r1']);

  // WhatsApp delivery / read receipt derivation
  assert.equal(deriveMessageReceiptStatus({}), 'sent');
  assert.equal(deriveMessageReceiptStatus({ deliveredAt: '2026-12-07T09:00:00Z' }), 'delivered');
  assert.equal(
    deriveMessageReceiptStatus({
      deliveredAt: '2026-12-07T09:00:00Z',
      readAt: '2026-12-07T09:00:02Z',
    }),
    'read'
  );
  assert.equal(deriveMessageReceiptStatus({ readStatus: 'read' }), 'read');
});

test('EQUIPMENT MARKETPLACE: multi-store cart, exact 95%/5% split payment (2000 -> 1900/100), POS validation & delivery code', () => {
  const helmetVariants = getDefaultProductVariants('Kask');
  assert.ok(helmetVariants.sizes.includes('L'));
  assert.ok(helmetVariants.colors.includes('Karbon Siyah'));

  // Add 2.000 TL gloves from Store 1
  let cart = addOrUpdateCartItem([], {
    storeId: 'store-motogaraj',
    storeName: 'MotoGaraj Ekipman & Servis',
    storeCity: 'İzmir, TR',
    storeAddress: 'Bornova İzmir',
    storeIban: 'TR42 0006 2000 3510 0006 2984 12',
    productId: 'prod-gloves',
    productName: 'Kevlar Korumalı Yazlık Eldiven',
    category: 'Eldiven',
    unitPriceTl: 2000,
    imageUrl: STUDIO_IMAGES.naked,
    size: 'L',
    color: 'Karbon Siyah',
  });

  // Exact spec verification: 2.000 TL -> Store 95% = 1.900 TL, VULQ 5% = 100 TL
  const singleSplit = calculateMarketplaceSplitPayment(cart, 'store_pickup');
  assert.equal(singleSplit.subtotalTl, 2000);
  assert.equal(singleSplit.shippingTl, 0);
  assert.equal(singleSplit.totalMerchantPayoutTl, 1900);
  assert.equal(singleSplit.platformCommissionTl, 100);
  assert.equal(singleSplit.perStoreSplits.length, 1);
  assert.equal(singleSplit.perStoreSplits[0].merchantPayoutTl, 1900);
  assert.equal(singleSplit.perStoreSplits[0].platformFeeTl, 100);

  // Add item from second store (Apex Gear Shop: 1.800 TL visor) -> multi-store split
  cart = addOrUpdateCartItem(cart, {
    storeId: 'store-apexgear',
    storeName: 'Apex Gear Shop',
    storeCity: 'İstanbul, TR',
    storeAddress: 'Kadıköy İstanbul',
    storeIban: 'TR88 0001 5001 5800 7314 9205 61',
    productId: 'prod-visor',
    productName: 'Anti-Fog İridyum Karbon Vizör',
    category: 'Vizör',
    unitPriceTl: 1800,
    imageUrl: STUDIO_IMAGES.supersport,
    size: 'Standart',
    color: 'İridyum Amber',
  });

  // Adding same item & variant merges quantity instead of duplicating
  cart = addOrUpdateCartItem(cart, {
    storeId: 'store-motogaraj',
    storeName: 'MotoGaraj Ekipman & Servis',
    storeCity: 'İzmir, TR',
    storeAddress: 'Bornova İzmir',
    storeIban: 'TR42 0006 2000 3510 0006 2984 12',
    productId: 'prod-gloves',
    productName: 'Kevlar Korumalı Yazlık Eldiven',
    category: 'Eldiven',
    unitPriceTl: 2000,
    imageUrl: STUDIO_IMAGES.naked,
    size: 'L',
    color: 'Karbon Siyah',
  });
  assert.equal(cart.length, 2);
  assert.equal(cart[0].quantity, 2);

  // Decrement back to 1
  cart = updateCartItemQuantity(cart, cart[0].id, -1);
  assert.equal(cart[0].quantity, 1);

  const multiSplit = calculateMarketplaceSplitPayment(cart, 'cargo');
  assert.equal(multiSplit.subtotalTl, 3800);
  assert.equal(multiSplit.shippingTl, 0); // Above 1.500 TL free shipping threshold
  assert.equal(multiSplit.perStoreSplits.length, 2);
  assert.equal(multiSplit.totalMerchantPayoutTl, 1900 + 1710);
  assert.equal(multiSplit.platformCommissionTl, 100 + 90);
  assert.equal(multiSplit.totalMerchantPayoutTl + multiSplit.platformCommissionTl, multiSplit.subtotalTl);

  // Card formatting & checkout validation
  assert.equal(formatCardNumber('4543601288408910'), '4543 6012 8840 8910');
  assert.equal(
    validateMarketplaceCheckout({
      cart,
      deliveryMethod: 'store_pickup',
      shippingAddress: '',
      cardHolder: 'MERT KAYA',
      cardNumber: '4543 6012 8840 8910',
      cardExpiry: '09/28',
      cardCvv: '482',
    }).valid,
    true
  );

  // Order creation produces delivery code + iyzico split ref + unread merchant alert
  const order = createMarketplaceOrder({
    buyer: TEST_USER,
    cart,
    deliveryMethod: 'store_pickup',
    pickupRouteNote: 'Pazar sürüşünde uğrayacağım',
    paymentGateway: 'iyzico',
    cardNumber: '4543 6012 8840 8910',
    nowMs: 1735000007482,
  });
  assert.equal(order.deliveryCode, 'VULQ-ORD-7482');
  assert.ok(order.gatewayTransactionRef.startsWith('IYZ-SPLIT-'));
  assert.equal(order.unreadByMerchant, true);
  assert.equal(order.splitSummary.totalMerchantPayoutTl, 3610);
  assert.equal(order.splitSummary.platformCommissionTl, 190);
});


