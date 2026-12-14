
import { useEffect, useMemo, useState } from 'react';


import { Capacitor } from '@capacitor/core';
import { App as CapacitorApp } from '@capacitor/app';
import { StatusBar, Style } from '@capacitor/status-bar';
import {
  Compass,
  Crown,
  Globe,
  MessageCircle,
  Plus,
  Route as RouteIcon,
  ShoppingBag,
  Store,
  Trophy,
  User,
} from 'lucide-react';
import { BottomSheet } from './components/BottomSheet';
import { ScreenGuard } from './components/ScreenGuard';
import { ChatsView } from './components/ChatsView';
import { CreateRouteView } from './components/CreateRouteView';
import { DiscoverView } from './components/DiscoverView';
import { FriendsListModal } from './components/FriendsListModal';
import { GarageProfileView, type WalletOpenOptions } from './components/GarageProfileView';
import { GarageStoreModal } from './components/GarageStoreModal';
import { LeaderboardPanel } from './components/LeaderboardPanel';
import { LiveGpsView } from './components/LiveGpsView';
import { MarketplaceCartModal, type CartDrawerStep } from './components/MarketplaceCartModal';
import { OnboardingFlow } from './components/OnboardingFlow';
import { PrivacySettingsModal } from './components/PrivacySettingsModal';
import { ProSubscriptionModal } from './components/ProSubscriptionModal';
import { RewardsWalletModal } from './components/RewardsWalletModal';
import { RiderProfileModal } from './components/RiderProfileModal';
import { RoutesView } from './components/RoutesView';
import { SmartStorePortalModal, type SmartStoreTab } from './components/SmartStorePortalModal';
import { VulqLogo } from './components/VulqLogo';
import {
  CORE_ACHIEVEMENT_MILESTONES,
  createDefaultUserProfile,
  GARAGE_THEMES,
  OFFICIAL_BRAND_CAMPAIGNS,
  PROFILE_BADGES,
  ROUTE_REGION_PRESETS,
} from './data/catalog';
import { getBikeById, RIDE_IMAGES, STUDIO_IMAGES } from './data/motorcycles';
import {
  getLanguageMeta,
  getTranslations,
  LANGUAGES,
  type LanguageCode,
} from './i18n/translations';
import {
  initNativeMobileShell,
  registerNativePushNotifications,
  triggerHaptic,
} from './lib/nativeDevice';
import {
  checkinDealerQrRemote,
  claimSponsoredBadgeRemote,
  completeBrandCampaignRemote,
  createBrandCampaignRemote,
  createRouteAndTriggerCorridorScan,
  fetchAllFromSupabase,
  insertFlashCouponRemote,
  loadNativeAppCache,
  markMessageDeliveredRemote,
  markMessageReadRemote,
  persistNativeAppCache,
  registerPushTokenInSupabase,
  sendRealtimeMessageRemote,
  upsertProfileInSupabase,
} from './services/vulqBackend';
import type {
  AchievementBadge,
  BrandCampaign,
  CartItem,
  ChatMessage,
  ChatThread,
  FeedPost,
  FlashCoupon,
  LeaderboardEntry,
  MainTab,
  MarketplaceOrder,
  MerchantStore,
  PrivacySettings,
  ProPlanId,
  RewardVoucher,
  RideEvent,
  RiderProfile,
  RouteItem,
  RouteParticipant,
  SharedRideAlbum,
  SponsoredBadge,
  StopAdditionRequest,
  StoreShowcaseProduct,
  UserProfile,
} from './types/motorota';
import {
  addOrUpdateCartItem,
  applyFriendshipAction,
  applyStopAdditionDecision,
  brandCampaignToRouteItem,
  buildLeaderboardWithUser,
  canEditRoute,
  canMessageRider,
  claimSponsoredBadgeReward,
  completeBrandCampaignWithAntiCheat,
  createSimulatedTicket,
  updateCartItemQuantity,
  estimateTargetPushAudience,
  getFriendshipStatus,
  rateRouteStop,
  redeemDealerCheckInCertificate,
  toggleRouteParticipation,
} from './utils/motorotaLogic';

const DEFAULT_USER: UserProfile = createDefaultUserProfile(
  {
    id: 'user-me',
    language: 'tr',
    phone: '+90 532 480 19 23',
    username: 'VULQ_Rider',
    fullName: 'Mert Kaya',
    city: 'Kuşadası, TR',
    bio: 'Yamaha MT-09 ile Ege virajları, Resmi OEM sürüşleri ve hafta sonu konvoyları.',
    avatarId: 'av-amber',
    bikeId: 'yamaha-mt-09',
    bikeYear: 2024,
    totalKm: 12480,
    level: 18,
    rankTitle: 'Yol Kaptanı',
    xpCurrent: 4850,
    xpNextLevel: 5000,
    starRating: 4.9,
    leaderboardPoints: 7450,
    completedRouteIds: ['route-ege-sirince'],
    friendIds: ['rider-1', 'rider-2'],
    routeBuddyIds: ['rider-1'],
  },
  'tr'
);

const STARTER_RIDERS: RiderProfile[] = [
  {
    id: 'rider-1',
    username: 'RuzgarGulu',
    fullName: 'Selin Aksoy',
    city: 'İzmir, TR',
    avatarId: 'av-visor',
    bikeId: 'yamaha-mt-09',
    bikeYear: 2024,
    totalKm: 18400,
    routesCount: 24,
    ridingStyle: 'Viraj & Gece Sürüşü',
    bio: 'Ege geçitleri ve Yamaha Dark Side gece konvoyları.',
    online: true,
    level: 22,
    rankTitle: 'Asfalt Efsanesi',
    friendIds: ['rider-2', 'rider-3', 'rider-4'],
    privacySettings: {
      showFriendsList: true,
      allowGroupAlbumTagging: true,
      friendsOnlyMessages: false,
    },
  },
  {
    id: 'rider-2',
    username: 'ApexHunter',
    fullName: 'Kaan Demir',
    city: 'İstanbul, TR',
    avatarId: 'av-crest',
    bikeId: 'honda-crf1100l-africa-twin',
    bikeYear: 2023,
    totalKm: 22150,
    routesCount: 31,
    ridingStyle: 'Adventure & Touring',
    bio: 'Anadolu dağ yolları ve off-road etapları.',
    online: true,
    level: 20,
    rankTitle: 'Konvoy Lideri',
    friendIds: ['rider-1', 'rider-3', 'rider-5'],
    privacySettings: {
      showFriendsList: true,
      allowGroupAlbumTagging: true,
      friendsOnlyMessages: false,
    },
  },
  {
    id: 'rider-3',
    username: 'AlpsRunner',
    fullName: 'Emre Yıldız',
    city: 'Bursa, TR',
    avatarId: 'av-compass',
    bikeId: 'bmw-motorrad-r-1300-gs',
    bikeYear: 2024,
    totalKm: 15900,
    routesCount: 19,
    ridingStyle: 'Dağ Geçidi & Uzun Yol',
    bio: 'Uludağ ve Alpler rotaları.',
    online: false,
    level: 16,
    rankTitle: 'Viraj Ustası',
    friendIds: ['rider-1', 'rider-2'],
    privacySettings: {
      showFriendsList: false,
      allowGroupAlbumTagging: true,
      friendsOnlyMessages: false,
    },
  },
  {
    id: 'rider-4',
    username: 'DucatiBora',
    fullName: 'Bora Yılmaz',
    city: 'İzmir, TR',
    avatarId: 'av-amber',
    bikeId: 'ducati-panigale-v4',
    bikeYear: 2024,
    totalKm: 11200,
    routesCount: 14,
    ridingStyle: 'Pist & Süpersport',
    bio: 'İzmir Ülkü Pisti ve Urla sabah sürüşleri.',
    online: true,
    level: 19,
    rankTitle: 'Pist Avcısı',
    friendIds: ['rider-1', 'rider-5'],
    privacySettings: {
      showFriendsList: true,
      allowGroupAlbumTagging: true,
      friendsOnlyMessages: true,
    },
  },
  {
    id: 'rider-5',
    username: 'EgeDefne',
    fullName: 'Defne Karahan',
    city: 'Ankara, TR',
    avatarId: 'av-visor',
    bikeId: 'ktm-890-duke-r',
    bikeYear: 2023,
    totalKm: 14350,
    routesCount: 17,
    ridingStyle: 'Naked & Viraj',
    bio: 'Kızılcahamam orman virajları ve gece kahveleri.',
    online: true,
    level: 15,
    rankTitle: 'Gece Sürücüsü',
    friendIds: ['rider-2', 'rider-4'],
    privacySettings: {
      showFriendsList: true,
      allowGroupAlbumTagging: true,
      friendsOnlyMessages: false,
    },
  },
];

const STARTER_SHARED_ALBUMS: SharedRideAlbum[] = [
  {
    id: 'album-sirince-pazar',
    title: 'Şirince Pazar Sürüşü',
    routeId: 'route-ege-sirince',
    region: 'Şirince – Bafa Gölü, İzmir',
    dateLabel: 'Pazar · 08:30',
    coverImageUrl: RIDE_IMAGES.aegeanCoast,
    riderCount: 14,
    totalPhotoCount: 42,
    participantIds: ['user-me', 'rider-1', 'rider-2', 'rider-4'],
    photos: [
      {
        id: 'ap-1',
        uploaderId: 'rider-1',
        uploaderUsername: 'RuzgarGulu',
        uploaderFullName: 'Selin Aksoy',
        uploaderAvatarId: 'av-visor',
        uploaderBikeLabel: 'Yamaha MT-09',
        imageUrl: RIDE_IMAGES.aegeanCoast,
        caption: 'Zeytinlik virajından 14 motorluk konvoy geçişi! Asfalt güneşle ısındı.',
        takenAt: '2 sa önce',
        likes: 64,
        likedByMe: true,
        taggedUserIds: ['user-me', 'rider-1', 'rider-4'],
      },
      {
        id: 'ap-2',
        uploaderId: 'rider-2',
        uploaderUsername: 'ApexHunter',
        uploaderFullName: 'Kaan Demir',
        uploaderAvatarId: 'av-crest',
        uploaderBikeLabel: 'Honda Africa Twin',
        imageUrl: RIDE_IMAGES.cafeMeet,
        caption: 'Şirince Taş Kahve mola anı — %20 flaş kuponla soğuk kahveler hazır.',
        takenAt: '1 sa önce',
        likes: 49,
        likedByMe: false,
        taggedUserIds: ['user-me', 'rider-2', 'rider-1'],
      },
    ],
  },
  {
    id: 'album-riva-sile',
    title: 'Riva & Şile Orman Virajları',
    routeId: 'route-istanbul-sile',
    region: 'Riva – Şile Feneri, İstanbul',
    dateLabel: 'Cumartesi · 07:45',
    coverImageUrl: RIDE_IMAGES.mountainPass,
    riderCount: 9,
    totalPhotoCount: 28,
    participantIds: ['user-me', 'rider-2', 'rider-3', 'rider-5'],
    photos: [
      {
        id: 'ap-3',
        uploaderId: 'rider-3',
        uploaderUsername: 'AlpsRunner',
        uploaderFullName: 'Emre Yıldız',
        uploaderAvatarId: 'av-compass',
        uploaderBikeLabel: 'BMW R 1300 GS',
        imageUrl: RIDE_IMAGES.mountainPass,
        caption: 'Sabah sisi dağılırken orman içi S virajlarında ekip fotoğrafı.',
        takenAt: 'Dün',
        likes: 53,
        likedByMe: false,
        taggedUserIds: ['user-me', 'rider-3', 'rider-5'],
      },
    ],
  },
  {
    id: 'album-yamaha-dark-side',
    title: 'Yamaha Dark Side Gece Konvoyu',
    region: 'Maltepe Sahil – Bağdat Caddesi, İstanbul',
    dateLabel: 'Cuma · 21:30',
    coverImageUrl: STUDIO_IMAGES.naked,
    riderCount: 21,
    totalPhotoCount: 56,
    participantIds: ['user-me', 'rider-1', 'rider-4'],
    photos: [
      {
        id: 'ap-4',
        uploaderId: 'rider-4',
        uploaderUsername: 'DucatiBora',
        uploaderFullName: 'Bora Yılmaz',
        uploaderAvatarId: 'av-amber',
        uploaderBikeLabel: 'Ducati Panigale V4',
        imageUrl: STUDIO_IMAGES.supersport,
        caption: 'Gece ışıkları altında bayi finişi ve QR check-in hatırası.',
        takenAt: '3 gün önce',
        likes: 87,
        likedByMe: false,
        taggedUserIds: ['user-me', 'rider-1', 'rider-4'],
      },
    ],
  },
];

const STARTER_LEADERBOARD: LeaderboardEntry[] = [
  {
    id: 'rider-1',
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
    id: 'rider-2',
    username: 'ApexHunter',
    fullName: 'Kaan Demir',
    avatarId: 'av-crest',
    bikeLabel: 'Honda Africa Twin',
    stars: 4.8,
    points: 8900,
    level: 20,
    rankTitle: 'Konvoy Lideri',
  },
  {
    id: 'rider-3',
    username: 'AlpsRunner',
    fullName: 'Emre Yıldız',
    avatarId: 'av-compass',
    bikeLabel: 'BMW Motorrad R 1300 GS',
    stars: 4.7,
    points: 6820,
    level: 16,
    rankTitle: 'Viraj Ustası',
  },
];

const STARTER_ROUTES: RouteItem[] = [
  {
    id: 'route-ege-sirince',
    title: 'Kuşadası – Şirince – Bafa Gölü Viraj Etabı',
    region: ROUTE_REGION_PRESETS[0].region,
    startPoint: 'Kuşadası Marina Shell',
    meetingPoint: 'Kuşadası Marina · 08:30',
    dateTime: 'Pazar · 08:30',
    difficulty: 'Virajlı',
    distanceKm: 118,
    estimatedMinutes: 135,
    isHiddenRoute: true,
    description:
      'Zeytin ağaçları arasında akıcı asfalt, Şirince tırmanışı ve Bafa Gölü kıyısında kahve molası.',
    coverImageUrl: RIDE_IMAGES.aegeanCoast,
    creatorId: 'user-me',
    creatorUsername: 'VULQ_Rider',
    waypoints: ROUTE_REGION_PRESETS[0].waypoints,
    stops: [
      {
        id: 'stop-sirince-kahve',
        name: 'Şirince Taş Kahve & Roastery',
        category: 'Kafe',
        note: 'Kask askılığı ve geniş motor park alanı mevcut.',
        coords: { lat: 37.9439, lng: 27.4342 },
        isSponsored: true,
        riderPerk: 'Kaskını gösterene filtre kahvede %20 indirim',
        rating: 4.8,
        ratingCount: 34,
        isVulqVerifiedStop: true,
      },
      {
        id: 'stop-bafa-seyir',
        name: 'Bafa Gölü Zeytinlik Teras',
        category: 'Manzara Noktası',
        note: 'Gün doğumu fotoğraf noktası ve köy kahvaltısı.',
        coords: { lat: 37.521, lng: 27.4318 },
        rating: 4.4,
        ratingCount: 11,
        isVulqVerifiedStop: false,
      },
    ],
    participants: [
      {
        id: 'user-me',
        username: 'VULQ_Rider',
        fullName: 'Mert Kaya',
        avatarId: 'av-amber',
        bikeLabel: 'Yamaha MT-09',
      },
      {
        id: 'rider-1',
        username: 'RuzgarGulu',
        fullName: 'Selin Aksoy',
        avatarId: 'av-visor',
        bikeLabel: 'Yamaha MT-09',
      },
    ],
    scannedVenueCount: 12,
    flashCoupons: [
      {
        id: 'fc-sirince-1',
        routeId: 'route-ege-sirince',
        venueName: 'Şirince Taş Kahve & Roastery',
        offerText: 'Kaskını gösterene %20 İndirim + Ücretsiz Soğuk Su',
        validTimeWindow: '08:30 – 13:30',
        totalQuota: 20,
        remainingQuota: 14,
        couponCode: 'VULQ-SIRI-402',
        coords: { lat: 37.9439, lng: 27.4342 },
        createdAt: '10 dk önce',
        isNewAlert: true,
      },
    ],
    pendingStopRequests: [
      {
        id: 'req-init-selcuk',
        routeId: 'route-ege-sirince',
        venueName: 'Selçuk Viraj Espresso Bar',
        category: 'Kafe',
        note: 'Güzergahın 600 m yanında, 25 motorluk kapalı otopark.',
        riderPerk: 'İlk 15 motorcuya tek shot espresso ikramı',
        coords: { lat: 37.951, lng: 27.369 },
        requestedByStore: 'Selçuk Viraj Espresso Bar',
        status: 'pending',
        requestedAt: '12 dk önce',
      },
    ],
  },
  {
    id: 'route-istanbul-sile',
    title: 'İstanbul – Riva – Şile Orman Virajları',
    region: ROUTE_REGION_PRESETS[1].region,
    startPoint: 'Beykoz Kavacık Opet',
    meetingPoint: 'Kavacık Opet · 07:45',
    dateTime: 'Cumartesi · 07:45',
    difficulty: 'Virajlı',
    distanceKm: 96,
    estimatedMinutes: 105,
    isHiddenRoute: false,
    description: 'Sabah serinliğinde orman içi teknik S virajları ve Şile Feneri finişi.',
    coverImageUrl: RIDE_IMAGES.cafeMeet,
    creatorId: 'rider-2',
    creatorUsername: 'ApexHunter',
    waypoints: ROUTE_REGION_PRESETS[1].waypoints,
    stops: [
      {
        id: 'stop-sile-fener',
        name: 'Şile Feneri Moto Kafe',
        category: 'Kafe',
        note: 'Karadeniz manzaralı kahvaltı ve sıcak çay.',
        coords: { lat: 41.1768, lng: 29.6133 },
        rating: 4.7,
        ratingCount: 28,
        isVulqVerifiedStop: true,
      },
    ],
    participants: [
      {
        id: 'rider-2',
        username: 'ApexHunter',
        fullName: 'Kaan Demir',
        avatarId: 'av-crest',
        bikeLabel: 'Honda Africa Twin',
      },
    ],
    scannedVenueCount: 12,
  },
];

const STARTER_STORES: MerchantStore[] = [
  {
    id: 'store-motogaraj',
    name: 'MotoGaraj Ekipman & Servis',
    city: 'İzmir, TR',
    address: 'Bornova 4. Sanayi Motorcular Çarşısı No:18, İzmir',
    logoInitials: 'MG',
    taxNumber: '6230481920',
    iban: 'TR42 0006 2000 3510 0006 2984 12',
    subMerchantKey: 'IYZ-SUB-MOTOGARAJ-35',
    verifiedBusiness: true,
    totalGiftContributionTl: 12000,
    escrowBalanceTl: 8000,
    isUserOwned: true,
    products: [
      {
        id: 'prod-gloves',
        name: 'Kevlar Korumalı Yazlık Eldiven',
        category: 'Eldiven',
        priceTl: 2000,
        stockStatus: 'Stokta Var',
        imageUrl: STUDIO_IMAGES.naked,
        directionsQuery: 'Bornova Motorcular Çarşısı İzmir',
        sizes: ['S', 'M', 'L', 'XL'],
        colors: ['Karbon Siyah', 'Mat Antrasit', 'Turuncu Detay'],
      },
      {
        id: 'prod-helmet',
        name: 'Karbon Vizörlü Full-Face Kask',
        category: 'Kask',
        priceTl: 14500,
        stockStatus: 'Stokta Var',
        imageUrl: STUDIO_IMAGES.supersport,
        directionsQuery: 'Bornova Motorcular Çarşısı İzmir',
        sizes: ['XS', 'S', 'M', 'L', 'XL'],
        colors: ['Karbon Siyah', 'Mat Antrasit', 'Turuncu/Amber'],
      },
      {
        id: 'prod-jacket',
        name: '4 Mevsim Touring Korumalı Mont',
        category: 'Mont',
        priceTl: 6800,
        stockStatus: 'Son 3 Adet',
        imageUrl: STUDIO_IMAGES.adventure,
        directionsQuery: 'Bornova Motorcular Çarşısı İzmir',
        sizes: ['M', 'L', 'XL', 'XXL'],
        colors: ['Mat Antrasit', 'Karbon Siyah'],
      },
    ],
  },
  {
    id: 'store-apexgear',
    name: 'Apex Gear Shop',
    city: 'İstanbul, TR',
    address: 'Kadıköy Hasanpaşa Motosiklet Caddesi No:44, İstanbul',
    logoInitials: 'AG',
    taxNumber: '8140923415',
    iban: 'TR88 0001 5001 5800 7314 9205 61',
    subMerchantKey: 'IYZ-SUB-APEXGEAR-34',
    verifiedBusiness: true,
    totalGiftContributionTl: 8000,
    escrowBalanceTl: 5000,
    isUserOwned: false,
    products: [
      {
        id: 'prod-intercom',
        name: 'Mesh Grup İnterkom Seti (1.6 km)',
        category: 'İnterkom',
        priceTl: 4400,
        stockStatus: 'Stokta Var',
        imageUrl: STUDIO_IMAGES.naked,
        directionsQuery: 'Hasanpaşa Kadıköy İstanbul',
        sizes: ['Standart'],
        colors: ['Karbon Siyah', 'Mat Antrasit'],
      },
      {
        id: 'prod-visor',
        name: 'Anti-Fog İridyum Karbon Vizör',
        category: 'Vizör',
        priceTl: 1800,
        stockStatus: 'Stokta Var',
        imageUrl: STUDIO_IMAGES.supersport,
        directionsQuery: 'Hasanpaşa Kadıköy İstanbul',
        sizes: ['Standart'],
        colors: ['İridyum Amber', 'Karbon Siyah'],
      },
    ],
  },
];

const STARTER_MARKETPLACE_ORDERS: MarketplaceOrder[] = [
  {
    id: 'ord-starter-1',
    orderNumber: 'VQ-204810',
    deliveryCode: 'VULQ-ORD-4810',
    buyerId: 'rider-1',
    buyerUsername: 'RuzgarGulu',
    buyerFullName: 'Selin Aksoy',
    items: [
      {
        id: 'ci-init-1',
        storeId: 'store-motogaraj',
        storeName: 'MotoGaraj Ekipman & Servis',
        storeCity: 'İzmir, TR',
        storeAddress: 'Bornova 4. Sanayi Motorcular Çarşısı No:18, İzmir',
        storeIban: 'TR42 0006 2000 3510 0006 2984 12',
        productId: 'prod-gloves',
        productName: 'Kevlar Korumalı Yazlık Eldiven',
        category: 'Eldiven',
        unitPriceTl: 2000,
        imageUrl: STUDIO_IMAGES.naked,
        size: 'M',
        color: 'Karbon Siyah',
        quantity: 1,
      },
    ],
    deliveryMethod: 'store_pickup',
    pickupRouteNote: 'Şirince sürüşü dönüşü mağazaya uğrayacağım',
    paymentGateway: 'iyzico',
    gatewayTransactionRef: 'IYZ-SPLIT-2048101',
    cardLast4: '4421',
    splitSummary: {
      subtotalTl: 2000,
      shippingTl: 0,
      grandTotalTl: 2000,
      platformCommissionRate: 0.05,
      platformCommissionTl: 100,
      totalMerchantPayoutTl: 1900,
      perStoreSplits: [
        {
          storeId: 'store-motogaraj',
          storeName: 'MotoGaraj Ekipman & Servis',
          storeIban: 'TR42 0006 2000 3510 0006 2984 12',
          itemCount: 1,
          grossAmountTl: 2000,
          merchantPayoutTl: 1900,
          platformFeeTl: 100,
          transferStatus: 'IBAN Aktarımı Tamamlandı',
        },
      ],
    },
    status: 'Teslim Edildi',
    createdAt: 'Dün · 16:40',
    unreadByMerchant: false,
  },
];

const STARTER_SPONSORED_BADGES: SponsoredBadge[] = [
  {
    id: 'sb-ege-viraj',
    title: 'Ege Viraj Fatihi',
    routeId: 'route-ege-sirince',
    routeLabel: 'Kuşadası – Şirince – Bafa Etabı',
    sponsorName: 'MotoGaraj Ekipman',
    sponsorStoreId: 'store-motogaraj',
    sponsorLogoInitials: 'MG',
    rewardTitle: 'Karbon Vizör veya 2.000 TL Kask Çeki',
    rewardCategory: 'Vizör',
    estimatedValueTl: 2000,
    aiTier: 'Bronz',
    prestigeRequirement: 'single_route',
    paymentMethod: 'escrow_pool',
    totalQuota: 10,
    remainingQuota: 3,
    packageTier: 'Standart Rozet Sponsorluğu',
    emblem: 'aegean',
    expiresAt: '31 Aralık 2026',
    codePrefix: 'MOTO',
  },
  {
    id: 'sb-gece-kartali',
    title: 'Gece Kartalı',
    routeId: 'route-istanbul-sile',
    routeLabel: 'İstanbul – Riva – Şile Gece Etabı',
    sponsorName: 'Apex Gear Shop',
    sponsorLogoInitials: 'AG',
    rewardTitle: 'Korumalı Yazlık Eldiven',
    rewardCategory: 'Eldiven',
    estimatedValueTl: 2400,
    aiTier: 'Bronz',
    prestigeRequirement: 'single_route',
    paymentMethod: 'corporate_card',
    totalQuota: 5,
    remainingQuota: 1,
    packageTier: 'Öne Çıkan Rozet + Harita Pini',
    emblem: 'night',
    expiresAt: '30 Kasım 2026',
    codePrefix: 'APEX',
  },
  {
    id: 'sb-toros-zirvesi',
    title: 'Toros Zirvesi',
    routeLabel: 'Alanya – Taşkent – Toros Geçidi',
    sponsorName: 'RiderZone',
    sponsorLogoInitials: 'RZ',
    rewardTitle: 'İnterkom İndirim Çeki (%50)',
    rewardCategory: 'İnterkom',
    estimatedValueTl: 6500,
    aiTier: 'Altın',
    prestigeRequirement: 'convoy_leader_20',
    paymentMethod: 'escrow_pool',
    totalQuota: 20,
    remainingQuota: 14,
    packageTier: 'Global Vitrin + Rota Sponsoru',
    emblem: 'alps',
    expiresAt: '31 Aralık 2026',
    codePrefix: 'RIDE',
  },
];

const STARTER_POSTS: FeedPost[] = [
  {
    id: 'post-1',
    authorId: 'user-me',
    authorUsername: 'VULQ_Rider',
    authorFullName: 'Mert Kaya',
    authorAvatarId: 'av-amber',
    authorBikeLabel: 'Yamaha MT-09',
    location: 'Şirince Virajları, İzmir',
    imageUrl: RIDE_IMAGES.aegeanCoast,
    caption: 'Sabah 07:30 asfaltı bomboş, CP3 sesi vadiyi inletti. Yamaha gece sürüşüne hazırız!',
    likes: 128,
    likedByMe: false,
    timeAgo: '2 sa önce',
    routeId: 'route-ege-sirince',
    comments: [
      {
        id: 'c-1',
        authorUsername: 'RuzgarGulu',
        text: 'Cuma akşamı Dark Side of Japan sürüşünde Maltepe bayide buluşalım!',
        timeAgo: '1 sa önce',
      },
    ],
  },
  {
    id: 'post-2',
    authorId: 'rider-2',
    authorUsername: 'ApexHunter',
    authorFullName: 'Kaan Demir',
    authorAvatarId: 'av-crest',
    authorBikeLabel: 'Honda Africa Twin',
    location: 'Kızılcahamam Geçidi, Ankara',
    imageUrl: RIDE_IMAGES.mountainPass,
    caption: 'Honda Anadolu Etabı öncesi keşif turu. Toprak geçişler harika durumda.',
    likes: 94,
    likedByMe: false,
    timeAgo: '5 sa önce',
    comments: [],
  },
];

const STARTER_CHATS: ChatThread[] = [
  {
    id: 'chat-ege-group',
    type: 'group',
    routeId: 'route-ege-sirince',
    title: 'Ege Viraj Ekibi (Rota Grubu)',
    subtitle: 'Pazar · 08:30 · Kuşadası Marina',
    avatarId: 'av-amber',
    online: true,
    memberCount: 14,
    unreadCount: 2,
    lastMessageTime: '17:38',
    messages: [
      {
        id: 'm-1',
        senderId: 'rider-1',
        senderName: 'Selin Aksoy',
        text: 'Cuma gecesi Yamaha Resmi Marka Sürüşü için kayıt oldum, Maltepe bayide check-in yapacağız!',
        timestamp: '17:35',
        isMe: false,
        readStatus: 'read',
      },
      {
        id: 'm-2',
        senderId: 'rider-2',
        senderName: 'Kaan Demir',
        text: 'Buluşma noktasına 10 dk! Şirince kafede %20 flaş kupon açılmış.',
        timestamp: '17:38',
        isMe: false,
        readStatus: 'delivered',
      },
    ],
  },
  {
    id: 'chat-dm-selin',
    type: 'direct',
    title: 'Selin Aksoy (Yamaha)',
    subtitle: 'Yamaha MT-09 · İzmir, TR',
    avatarId: 'av-visor',
    online: true,
    unreadCount: 0,
    lastMessageTime: '16:12',
    messages: [
      {
        id: 'm-3',
        senderId: 'rider-1',
        senderName: 'Selin Aksoy',
        text: 'Konum attım, yarın sabah kahvede görüşürüz.',
        timestamp: '16:12',
        isMe: false,
        readStatus: 'read',
        locationPin: {
          label: 'Kuşadası Marina Shell',
          coordsText: '37.8579° N, 27.2610° E',
        },
      },
    ],
  },
];

const STARTER_EVENTS: RideEvent[] = [
  {
    id: 'ev-track-1',
    title: 'VULQ Pist Günü & Viraj Akademisi',
    category: 'Pist Günü',
    location: 'İstanbul Park Pisti',
    date: '18 Mayıs · 09:00',
    priceLabel: '1.490 TL',
    priceUsd: 49,
    spotsLeft: 14,
    instructor: 'Kenan Demir · FIM Eğitmeni',
    description: 'Profesyonel telemetri, viraj çizgisi ve frenleme pist eğitimi.',
    imageUrl: STUDIO_IMAGES.supersport,
  },
  {
    id: 'ev-camp-2',
    title: 'Kazdağları Enduro & Kamp Buluşması',
    category: 'Sürüş Kampı',
    location: 'Kazdağları, Çanakkale',
    date: '25 Mayıs · 10:00',
    priceLabel: '890 TL',
    priceUsd: 29,
    spotsLeft: 22,
    instructor: 'Burak Öztürk · Adventure Lideri',
    description: 'İki günlük orman etabı, kamp ateşi sohbeti ve arazi sürüş teknikleri.',
    imageUrl: RIDE_IMAGES.mountainPass,
  },
];

interface CachedState {
  onboarded: boolean;
  user: UserProfile;
  routes: RouteItem[];
  posts: FeedPost[];
  sharedAlbums: SharedRideAlbum[];
  chats: ChatThread[];
  sponsoredBadges: SponsoredBadge[];
  stores: MerchantStore[];
  events: RideEvent[];
  brandCampaigns: BrandCampaign[];
  achievements: AchievementBadge[];
}

function nowTimeLabel(): string {
  const now = new Date();
  const h = String(now.getHours()).padStart(2, '0');
  const m = String(now.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

function isAutostartMode(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('autostart') === '1';
}

export function App() {
  const [onboarded, setOnboarded] = useState<boolean>(() => isAutostartMode());
  const [user, setUser] = useState<UserProfile>(DEFAULT_USER);
  const [riders, setRiders] = useState<RiderProfile[]>(STARTER_RIDERS);
  const [leaderboardSource, setLeaderboardSource] =
    useState<LeaderboardEntry[]>(STARTER_LEADERBOARD);
  const [routes, setRoutes] = useState<RouteItem[]>(STARTER_ROUTES);
  const [posts, setPosts] = useState<FeedPost[]>(STARTER_POSTS);
  const [sharedAlbums, setSharedAlbums] = useState<SharedRideAlbum[]>(STARTER_SHARED_ALBUMS);
  const [chats, setChats] = useState<ChatThread[]>(STARTER_CHATS);
  const [sponsoredBadges, setSponsoredBadges] =
    useState<SponsoredBadge[]>(STARTER_SPONSORED_BADGES);
  const [stores, setStores] = useState<MerchantStore[]>(STARTER_STORES);
  const [events, setEvents] = useState<RideEvent[]>(STARTER_EVENTS);
  const [brandCampaigns, setBrandCampaigns] =
    useState<BrandCampaign[]>(OFFICIAL_BRAND_CAMPAIGNS);
  const [achievements] = useState<AchievementBadge[]>(CORE_ACHIEVEMENT_MILESTONES);

  const [activeTab, setActiveTab] = useState<MainTab>('discover');
  const [selectedRouteId, setSelectedRouteId] = useState<string | null>(null);
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [activeGpsRouteId, setActiveGpsRouteId] = useState<string | null>(null);
  const [activeBrandCampaignId, setActiveBrandCampaignId] = useState<string | null>(null);

  // Modals / Bottom Sheets
  const [showStoreModal, setShowStoreModal] = useState(false);
  const [showProModal, setShowProModal] = useState(false);
  const [showLeaderboardModal, setShowLeaderboardModal] = useState(false);
  const [showLangMenu, setShowLangMenu] = useState(false);
  const [selectedProfileRiderId, setSelectedProfileRiderId] = useState<string | null>(null);
  const [showFriendsModal, setShowFriendsModal] = useState(false);
  const [showPrivacyModal, setShowPrivacyModal] = useState(false);
  const [walletModalState, setWalletModalState] = useState<{
    open: boolean;
    tab?: 'oem' | 'store';
    voucherId: string | null;
    certificateId: string | null;
  }>({ open: false, tab: undefined, voucherId: null, certificateId: null });
  const [smartStoreModal, setSmartStoreModal] = useState<{
    open: boolean;
    tab: SmartStoreTab;
    routeId: string | null;
    storeId: string | null;
  }>({ open: false, tab: 'directory', routeId: null, storeId: null });

  // Equipment Marketplace Cart & Split-Payment Orders State
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [marketplaceOrders, setMarketplaceOrders] = useState<MarketplaceOrder[]>(
    STARTER_MARKETPLACE_ORDERS
  );
  const [cartModalState, setCartModalState] = useState<{
    open: boolean;
    step: CartDrawerStep;
  }>({ open: false, step: 'cart' });

  const totalCartUnits = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.quantity, 0),
    [cartItems]
  );
  const unreadMerchantOrdersCount = useMemo(
    () => marketplaceOrders.filter((o) => o.unreadByMerchant).length,
    [marketplaceOrders]
  );

  const [toast, setToast] = useState<string | null>(null);
  const [cacheHydrated, setCacheHydrated] = useState(false);

  const t = getTranslations(user.language);
  const langMeta = getLanguageMeta(user.language);
  const userBike = useMemo(() => getBikeById(user.bikeId), [user.bikeId]);

  // Native Capacitor StatusBar (non-overlay, #0A0A0A) + Offline Cache + Supabase Hydration
  useEffect(() => {
    let active = true;
    initNativeMobileShell();
    if (Capacitor.isNativePlatform()) {
      (async () => {
        try {
          await StatusBar.setOverlaysWebView({ overlay: false });
          await StatusBar.setBackgroundColor({ color: '#0A0A0A' });
          await StatusBar.setStyle({ style: Style.Dark });
        } catch {
          // Ignore on unsupported simulators
        }
      })();
    }

    (async () => {
      const autostart = isAutostartMode();
      const cached = await loadNativeAppCache<Partial<CachedState>>();
      if (active && cached) {
        if (!autostart && typeof cached.onboarded === 'boolean') {
          setOnboarded(cached.onboarded);
        }
        if (cached.user) {
          setUser((prev) => ({
            ...prev,
            ...cached.user,
            pendingFriendIds: cached.user?.pendingFriendIds ?? prev.pendingFriendIds,
            privacySettings: {
              ...prev.privacySettings,
              ...(cached.user?.privacySettings ?? {}),
            },
            brandCertificates: cached.user?.brandCertificates ?? prev.brandCertificates,
            factoryBadges: cached.user?.factoryBadges ?? prev.factoryBadges,
          }));
        }
        if (Array.isArray(cached.routes) && cached.routes.length > 0) setRoutes(cached.routes);
        if (Array.isArray(cached.posts) && cached.posts.length > 0) setPosts(cached.posts);
        if (Array.isArray(cached.sharedAlbums) && cached.sharedAlbums.length > 0) {
          setSharedAlbums(cached.sharedAlbums);
        }
        if (Array.isArray(cached.chats) && cached.chats.length > 0) setChats(cached.chats);
        if (Array.isArray(cached.sponsoredBadges) && cached.sponsoredBadges.length > 0) {
          setSponsoredBadges(cached.sponsoredBadges);
        }
        if (Array.isArray(cached.stores) && cached.stores.length > 0) setStores(cached.stores);
        if (Array.isArray(cached.events) && cached.events.length > 0) setEvents(cached.events);
        if (Array.isArray(cached.brandCampaigns) && cached.brandCampaigns.length > 0) {
          setBrandCampaigns(cached.brandCampaigns);
        }
      }

      const remote = await fetchAllFromSupabase(cached?.user?.id ?? DEFAULT_USER.id);
      if (active && remote) {
        if (remote.profile) setUser(remote.profile);
        if (remote.riders.length > 0) setRiders(remote.riders);
        if (remote.leaderboard.length > 0) setLeaderboardSource(remote.leaderboard);
        if (remote.routes.length > 0) setRoutes(remote.routes);
        if (remote.posts.length > 0) setPosts(remote.posts);
        if (remote.chats.length > 0) setChats(remote.chats);
        if (remote.sponsoredBadges.length > 0) setSponsoredBadges(remote.sponsoredBadges);
        if (remote.stores.length > 0) setStores(remote.stores);
        if (remote.brandCampaigns.length > 0) setBrandCampaigns(remote.brandCampaigns);
      }

      if (active) setCacheHydrated(true);
    })();

    return () => {
      active = false;
    };
  }, []);

  // Register APNs/FCM Push Notification Token on Native Platforms
  useEffect(() => {
    if (!onboarded) return;
    registerNativePushNotifications(
      (token, platform) => {
        registerPushTokenInSupabase(user.id, token, platform);
      },
      (title, body) => {
        showToast(`${title}: ${body}`);
      }
    );
  }, [onboarded, user.id]);

  // Android Back Button Guard (closes modals/GPS/chats first, asks confirmation before exit)
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    let listenerHandle: { remove: () => Promise<void> } | null = null;
    CapacitorApp.addListener('backButton', () => {
      if (activeGpsRouteId || activeBrandCampaignId) {
        setActiveGpsRouteId(null);
        setActiveBrandCampaignId(null);
        return;
      }
      if (
        showStoreModal ||
        showProModal ||
        showLeaderboardModal ||
        showLangMenu ||
        selectedProfileRiderId ||
        showFriendsModal ||
        showPrivacyModal ||
        cartModalState.open ||
        walletModalState.open ||
        smartStoreModal.open
      ) {
        closeAllModals();
        return;
      }
      if (activeChatId) {
        setActiveChatId(null);
        return;
      }
      if (selectedRouteId) {
        setSelectedRouteId(null);
        return;
      }
      if (activeTab !== 'discover') {
        setActiveTab('discover');
        return;
      }
      const shouldExit = window.confirm('VULQ uygulamasından çıkmak istiyor musunuz?');
      if (shouldExit) {
        CapacitorApp.exitApp();
      }
    }).then((h) => {
      listenerHandle = h;
    }).catch(() => {});

    return () => {
      listenerHandle?.remove().catch(() => {});
    };
  }, [
    activeGpsRouteId,
    activeBrandCampaignId,
    showStoreModal,
    showProModal,
    showLeaderboardModal,
    showLangMenu,
    selectedProfileRiderId,
    showFriendsModal,
    showPrivacyModal,
    cartModalState.open,
    walletModalState.open,
    smartStoreModal.open,
    activeChatId,
    selectedRouteId,
    activeTab,
  ]);

  useEffect(() => {
    document.documentElement.dir = langMeta.rtl ? 'rtl' : 'ltr';
    document.documentElement.lang = user.language;
  }, [langMeta.rtl, user.language]);

  // Persist to Capacitor Preferences / Local Cache
  useEffect(() => {
    if (!cacheHydrated) return;
    const payload: CachedState = {
      onboarded,
      user,
      routes,
      posts,
      sharedAlbums,
      chats,
      sponsoredBadges,
      stores,
      events,
      brandCampaigns,
      achievements,
    };
    persistNativeAppCache(payload);
  }, [
    cacheHydrated,
    onboarded,
    user,
    routes,
    posts,
    sharedAlbums,
    chats,
    sponsoredBadges,
    stores,
    events,
    brandCampaigns,
    achievements,
  ]);

  function showToast(message: string) {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 4800);
  }

  const totalUnreadChats = useMemo(
    () => chats.reduce((sum, c) => sum + c.unreadCount, 0),
    [chats]
  );

  const userPosts = useMemo(
    () => posts.filter((p) => p.authorId === user.id || p.authorUsername === user.username),
    [posts, user.id, user.username]
  );

  const completedRoutes = useMemo(
    () =>
      routes.filter(
        (r) =>
          user.completedRouteIds.includes(r.id) ||
          r.participants.some((p) => p.id === user.id) ||
          r.creatorId === user.id
      ),
    [routes, user.completedRouteIds, user.id]
  );

  const leaderboardEntries = useMemo(
    () => buildLeaderboardWithUser(leaderboardSource, user),
    [leaderboardSource, user]
  );

  const activeBrandCampaign = useMemo(
    () =>
      activeBrandCampaignId
        ? brandCampaigns.find((c) => c.id === activeBrandCampaignId) ?? null
        : null,
    [activeBrandCampaignId, brandCampaigns]
  );

  const activeGpsRoute = useMemo(() => {
    if (activeBrandCampaign) {
      return brandCampaignToRouteItem(activeBrandCampaign);
    }
    return activeGpsRouteId ? routes.find((r) => r.id === activeGpsRouteId) ?? null : null;
  }, [activeBrandCampaign, activeGpsRouteId, routes]);

  // Onboarding
  function handleLanguageChange(lang: LanguageCode) {
    triggerHaptic('light');
    setUser((prev) => ({ ...prev, language: lang }));
    setShowLangMenu(false);
  }

  function handleCompleteOnboarding(profile: UserProfile) {
    setUser(profile);
    setOnboarded(true);
    setActiveTab('garage');
    upsertProfileInSupabase(profile);
    showToast(`Hoş geldin @${profile.username}! 3D Garajın ve Resmi Marka Sürüşlerin hazır.`);
  }

  function handleQuickDemo(lang: LanguageCode) {
    triggerHaptic('medium');
    setUser((prev) => ({ ...prev, language: lang }));
    setOnboarded(true);
    setActiveTab('discover');
    showToast('VULQ Demo Profili aktif! Resmi Marka Sürüşleri ve tüm modüller hazır.');
  }

  // Garage & Bike
  function handleUpdateBike(bikeId: string, bikeYear: number) {
    const bike = getBikeById(bikeId);
    setUser((prev) => {
      const next = { ...prev, bikeId, bikeYear };
      upsertProfileInSupabase(next);
      return next;
    });
    showToast(`Garaj güncellendi: ${bike.brand} ${bike.model} (${bikeYear})`);
  }

  function handleAddPhotoPost(caption: string, location: string, imageUrl: string) {
    const newPost: FeedPost = {
      id: `post-${Date.now()}`,
      authorId: user.id,
      authorFullName: user.fullName,
      authorUsername: user.username,
      authorAvatarId: user.avatarId,
      authorBikeLabel: `${userBike.brand} ${userBike.model}`,
      imageUrl,
      caption,
      location,
      timeAgo: 'Az önce',
      likes: 1,
      likedByMe: true,
      comments: [],
    };
    setPosts((prev) => [newPost, ...prev]);
    setUser((prev) => ({
      ...prev,
      xpCurrent: prev.xpCurrent + 50,
      leaderboardPoints: prev.leaderboardPoints + 40,
    }));
    showToast('Fotoğraf garajına ve keşfet akışına eklendi (+50 XP).');
  }

  // VULQ Store & PRO
  function handlePurchaseOrApplyTheme(themeId: string) {
    const theme = GARAGE_THEMES.find((g) => g.id === themeId);
    if (!theme) return;
    triggerHaptic('success');
    setUser((prev) => {
      const alreadyOwned = prev.ownedThemeIds.includes(themeId);
      return {
        ...prev,
        activeThemeId: themeId,
        ownedThemeIds: alreadyOwned ? prev.ownedThemeIds : [...prev.ownedThemeIds, themeId],
      };
    });
    showToast(`3D Garaj Ortamı uygulandı: ${theme.name}`);
  }

  function handlePurchaseOrEquipBadge(badgeId: string) {
    const badge = PROFILE_BADGES.find((b) => b.id === badgeId);
    if (!badge) return;
    triggerHaptic('success');
    setUser((prev) => {
      const owned = prev.ownedBadgeIds.includes(badgeId);
      const nextOwned = owned ? prev.ownedBadgeIds : [...prev.ownedBadgeIds, badgeId];
      const nextActive = prev.activeBadgeId === badgeId ? null : badgeId;
      return {
        ...prev,
        ownedBadgeIds: nextOwned,
        activeBadgeId: nextActive,
      };
    });
    showToast(`Profil rozeti güncellendi: ${badge.name}`);
  }

  function handleTogglePro(active: boolean, plan: ProPlanId) {
    triggerHaptic('success');
    setUser((prev) => ({ ...prev, isPro: active, proPlan: plan }));
    const planLabel =
      plan === 'yearly'
        ? 'Yıllık Pro'
        : plan === 'team'
          ? 'Ekip Paketi (4 Motorcu)'
          : 'Aylık Pro';
    showToast(
      active
        ? `VULQ PRO (${planLabel}) aktif edildi! Çevrimdışı harita, Yatış Açısı ve Gizli Rotalar açıldı.`
        : 'VULQ PRO aboneliği duraklatıldı.'
    );
  }

  // Sponsored Badges & Rewards Wallet
  function handleCompleteSponsoredBadge(badgeId: string): RewardVoucher | null {
    const targetBadge = sponsoredBadges.find((b) => b.id === badgeId);
    if (!targetBadge) return null;

    const result = claimSponsoredBadgeReward(targetBadge, user.claimedSponsoredBadgeIds);
    if (!result.ok || !result.voucher) {
      if (result.reason === 'already_claimed') {
        showToast('Bu sponsorlu rozetin ödülü zaten Ödüllerim Cüzdanında kayıtlı!');
      } else if (result.reason === 'quota_full') {
        showToast('Üzgünüz, bu sponsorlu rozet için ilk kazanan kotası dolmuş.');
      }
      return null;
    }

    claimSponsoredBadgeRemote(badgeId);
    setSponsoredBadges((prev) =>
      prev.map((b) => (b.id === badgeId ? result.updatedBadge : b))
    );
    setUser((prev) => ({
      ...prev,
      xpCurrent: prev.xpCurrent + 350,
      leaderboardPoints: prev.leaderboardPoints + 250,
      claimedSponsoredBadgeIds: [...prev.claimedSponsoredBadgeIds, badgeId],
      rewardsWallet: [result.voucher!, ...prev.rewardsWallet],
    }));
    showToast(`Tebrikler! ${result.voucher.sponsorName} ödülün cüzdanına eklendi (+350 XP).`);
    return result.voucher;
  }

  // OFFICIAL OEM BRAND ARENA & CORPORATE BRAND PARTNER PORTAL
  function handleStartBrandCampaignGps(campaign: BrandCampaign) {
    triggerHaptic('medium');
    if (finishedRouteId) {
      setChats((prev) => prev.filter((c) => !(c.type === 'group' && c.routeId === finishedRouteId)));
    }
    setActiveGpsRouteId(null);
    setActiveBrandCampaignId(campaign.id);
    showToast(`${campaign.brandName} rotası açıldı. Başlangıç noktasına vardığında GPS seni sürüşe alacak.`);
  }

  function handlePublishBrandCampaign(campaign: BrandCampaign) {
    triggerHaptic('success');
    setBrandCampaigns((prev) => [campaign, ...prev]);
    createBrandCampaignRemote(campaign, user.id);
    setSmartStoreModal((prev) => ({ ...prev, open: false }));
    setActiveTab('discover');
    const pushInfo = estimateTargetPushAudience(campaign, userBike);
    showToast(`Resmi OEM Yayında! ${pushInfo.notificationPreview}`);
  }

  function handleOpenCertificateWallet(campaignId: string) {
    const cert = user.brandCertificates.find((c) => c.campaignId === campaignId);
    setWalletModalState({
      open: true,
      tab: 'oem',
      voucherId: null,
      certificateId: cert?.id ?? null,
    });
  }

  function handleDealerCheckIn(qrCode: string): { ok: boolean; message: string } {
    const result = redeemDealerCheckInCertificate(user.brandCertificates, qrCode);
    if (!result.ok || !result.factoryBadge || !result.checkedInCertificate) {
      return {
        ok: false,
        message:
          result.reason === 'already_redeemed'
            ? 'Bu sertifika için yetkili bayi check-in işlemi zaten onaylandı.'
            : 'Geçerli bir Resmi Marka Ödül Sertifikası QR kodu bulunamadı.',
      };
    }

    checkinDealerQrRemote(qrCode);
    const badge = result.factoryBadge;
    const cert = result.checkedInCertificate;

    setUser((prev) => {
      const next: UserProfile = {
        ...prev,
        brandCertificates: result.updatedCertificates,
        factoryBadges: prev.factoryBadges.some((fb) => fb.campaignId === badge.campaignId)
          ? prev.factoryBadges
          : [badge, ...prev.factoryBadges],
        xpCurrent: prev.xpCurrent + 500,
        leaderboardPoints: prev.leaderboardPoints + 400,
      };
      upsertProfileInSupabase(next);
      return next;
    });

    const msg = `${cert.dealerName} check-in onaylandı! Nadir "${badge.badgeName}" kalıcı olarak profiline işlendi (+500 XP).`;
    showToast(msg);
    return { ok: true, message: msg };
  }

  // Smart Store Portal (B2B + OEM)
  function handleOpenStorePortal(
    tab: SmartStoreTab = 'campaign',
    routeId: string | null = null,
    storeId: string | null = null
  ) {
    triggerHaptic('light');
    setSmartStoreModal({ open: true, tab, routeId, storeId });
  }

  function handleCreateStore(store: MerchantStore) {
    setStores((prev) => [store, ...prev]);
    showToast(`${store.name} doğrulandı ve VULQ Akıllı Mağaza ağına eklendi!`);
  }

  function handlePublishCampaign(
    storeId: string,
    badge: SponsoredBadge,
    contributionAddedTl: number,
    escrowAddedTl: number
  ) {
    setSponsoredBadges((prev) => [badge, ...prev]);
    setStores((prev) =>
      prev.map((store) =>
        store.id === storeId
          ? {
              ...store,
              totalGiftContributionTl: store.totalGiftContributionTl + contributionAddedTl,
              escrowBalanceTl: store.escrowBalanceTl + escrowAddedTl,
            }
          : store
      )
    );
    showToast(`Kampanya yayında! "${badge.title}" rozeti aktif edildi ve Vitrin Kredin arttı.`);
  }

  function handleAddShowcaseProduct(storeId: string, product: StoreShowcaseProduct) {
    setStores((prev) =>
      prev.map((store) =>
        store.id === storeId
          ? { ...store, products: [product, ...store.products] }
          : store
      )
    );
    showToast(`"${product.name}" mağaza vitrinine eklendi!`);
  }

  function handlePublishFlashCoupon(routeId: string, coupon: FlashCoupon) {
    insertFlashCouponRemote(coupon);
    setRoutes((prev) =>
      prev.map((route) =>
        route.id === routeId
          ? { ...route, flashCoupons: [coupon, ...(route.flashCoupons ?? [])] }
          : route
      )
    );
    showToast(
      `Yol Üstü Fırsat Yakalandı! ${coupon.venueName} (${coupon.offerText}) güzergaha eklendi.`
    );
  }

  function handleCreateVenueSponsoredRoute(newRoute: RouteItem) {
    createRouteAndTriggerCorridorScan(newRoute, user.id);
    setRoutes((prev) => [newRoute, ...prev]);
    const time = nowTimeLabel();
    const groupChat: ChatThread = {
      id: `chat-${newRoute.id}`,
      type: 'group',
      routeId: newRoute.id,
      title: `${newRoute.title} (Sponsorlu Grup)`,
      subtitle: `${newRoute.dateTime} · ${newRoute.meetingPoint}`,
      avatarId: 'av-amber',
      online: true,
      memberCount: Math.max(1, newRoute.participants.length),
      unreadCount: 1,
      lastMessageTime: time,
      messages: [
        {
          id: `msg-${Date.now()}`,
          senderId: 'system',
          senderName: newRoute.sponsorVenueName ?? newRoute.creatorUsername,
          text: `${newRoute.title} güzergahı açıldı! Flaş mekan indirimi rota kartında aktif.`,
          timestamp: time,
          isMe: false,
          readStatus: 'delivered',
        },
      ],
    };
    setChats((prev) => [groupChat, ...prev]);
    setSmartStoreModal((prev) => ({ ...prev, open: false }));
    setActiveTab('routes');
    setSelectedRouteId(newRoute.id);
    showToast(
      `Mekan Sponsorlu Sürüş Rotası yayında: "${newRoute.title}" (+12 AI mekan taraması hazır).`
    );
  }

  // Discover Social Interactions, Mutual Friends, Shared Albums & Privacy Shield
  function closeAllModals() {
    setShowStoreModal(false);
    setShowProModal(false);
    setShowLeaderboardModal(false);
    setShowLangMenu(false);
    setSelectedProfileRiderId(null);
    setShowFriendsModal(false);
    setShowPrivacyModal(false);
    setCartModalState({ open: false, step: 'cart' });
    setWalletModalState({ open: false, tab: undefined, voucherId: null, certificateId: null });
    setSmartStoreModal((prev) => ({ ...prev, open: false }));
  }

  // Equipment Marketplace Cart & 5%/95% Split Payment Order Handlers
  function handleAddToCart(
    store: MerchantStore,
    product: StoreShowcaseProduct,
    size: string,
    color: string
  ) {
    setCartItems((prev) =>
      addOrUpdateCartItem(prev, {
        storeId: store.id,
        storeName: store.name,
        storeCity: store.city,
        storeAddress: store.address,
        storeIban: store.iban || 'TR42 0006 2000 3510 0006 2984 12',
        productId: product.id,
        productName: product.name,
        category: product.category,
        unitPriceTl: product.priceTl,
        imageUrl: product.imageUrl,
        size,
        color,
      })
    );
    showToast(`${product.name} (${size}, ${color}) sepete eklendi.`);
  }

  function handleBuyNow(
    store: MerchantStore,
    product: StoreShowcaseProduct,
    size: string,
    color: string
  ) {
    handleAddToCart(store, product, size, color);
    setSmartStoreModal((prev) => ({ ...prev, open: false }));
    setCartModalState({ open: true, step: 'checkout' });
  }

  function handleUpdateCartQty(cartItemId: string, delta: number) {
    setCartItems((prev) => updateCartItemQuantity(prev, cartItemId, delta));
  }

  function handleRemoveCartItem(cartItemId: string) {
    setCartItems((prev) => prev.filter((item) => item.id !== cartItemId));
  }

  function handlePlaceMarketplaceOrder(order: MarketplaceOrder) {
    setMarketplaceOrders((prev) => [order, ...prev]);
    setCartItems([]);
    setUser((prev) => ({
      ...prev,
      xpCurrent: prev.xpCurrent + 150,
      leaderboardPoints: prev.leaderboardPoints + 120,
    }));
    showToast(
      `Sipariş Onaylandı (${order.deliveryCode})! Mağaza paneline yeni sipariş bildirimi & %95 IBAN hakedişi iletildi.`
    );
  }

  function handleAdvanceOrderStatus(orderId: string) {
    setMarketplaceOrders((prev) =>
      prev.map((ord) => {
        if (ord.id !== orderId) return ord;
        const nextStatus =
          ord.status === 'Hazırlanıyor'
            ? 'Kargoda / Teslime Hazır'
            : 'Teslim Edildi';
        return { ...ord, status: nextStatus, unreadByMerchant: false };
      })
    );
    showToast('Sipariş durumu güncellendi ve alıcıya bildirildi.');
  }

  function handleMarkMerchantOrdersRead() {
    setMarketplaceOrders((prev) =>
      prev.map((ord) => (ord.unreadByMerchant ? { ...ord, unreadByMerchant: false } : ord))
    );
  }

  function handleSwitchMainTab(nextTab: MainTab) {
    triggerHaptic(nextTab === 'create' ? 'medium' : 'light');
    closeAllModals();
    setActiveTab(nextTab);
    if (nextTab !== 'routes') {
      setSelectedRouteId(null);
    }
  }

  function handleRiderFriendAction(
    rider: RiderProfile,
    action: 'send_request' | 'cancel_request' | 'accept_request' | 'remove_friend'
  ) {
    setUser((prev) => {
      const updated = applyFriendshipAction(
        rider.id,
        action,
        prev.friendIds,
        prev.pendingFriendIds
      );
      const next: UserProfile = {
        ...prev,
        friendIds: updated.friendIds,
        pendingFriendIds: updated.pendingFriendIds,
      };
      upsertProfileInSupabase(next);
      return next;
    });

    if (action === 'send_request') {
      showToast(`@${rider.username} kullanıcısına arkadaşlık isteği gönderildi.`);
    } else if (action === 'cancel_request') {
      showToast(`@${rider.username} arkadaşlık isteği iptal edildi.`);
    } else if (action === 'accept_request') {
      showToast(`@${rider.username} artık arkadaş listenizde!`);
    } else {
      showToast(`@${rider.username} arkadaş listenden çıkarıldı.`);
    }
  }

  function handleFriendButtonClick(rider: RiderProfile) {
    const status = getFriendshipStatus(rider.id, user.friendIds, user.pendingFriendIds);
    if (status === 'none') {
      handleRiderFriendAction(rider, 'send_request');
    } else if (status === 'pending_sent') {
      handleRiderFriendAction(rider, 'cancel_request');
    } else {
      setSelectedProfileRiderId(rider.id);
    }
  }

  function handleToggleFriend(riderId: string) {
    const target = riders.find((r) => r.id === riderId);
    if (!target) {
      setUser((prev) => {
        const exists = prev.friendIds.includes(riderId);
        return {
          ...prev,
          friendIds: exists
            ? prev.friendIds.filter((id) => id !== riderId)
            : [...prev.friendIds, riderId],
        };
      });
      return;
    }
    const status = getFriendshipStatus(riderId, user.friendIds, user.pendingFriendIds);
    handleRiderFriendAction(target, status === 'friends' ? 'remove_friend' : 'accept_request');
  }

  function handleUpdatePrivacySettings(nextPrivacy: PrivacySettings) {
    setUser((prev) => {
      const next: UserProfile = { ...prev, privacySettings: nextPrivacy };
      upsertProfileInSupabase(next);
      return next;
    });
    showToast('Gizlilik kalkanı ayarların anında güncellendi.');
  }

  function handleToggleAlbumPhotoLike(albumId: string, photoId: string) {
    setSharedAlbums((prev) =>
      prev.map((album) =>
        album.id !== albumId
          ? album
          : {
              ...album,
              photos: album.photos.map((photo) =>
                photo.id !== photoId
                  ? photo
                  : {
                      ...photo,
                      likedByMe: !photo.likedByMe,
                      likes: photo.likedByMe ? Math.max(0, photo.likes - 1) : photo.likes + 1,
                    }
              ),
            }
      )
    );
  }

  function handleAddPhotoToAlbum(albumId: string, caption: string, imageUrl: string) {
    const newPhoto = {
      id: `ap-${Date.now()}`,
      uploaderId: user.id,
      uploaderUsername: user.username,
      uploaderFullName: user.fullName,
      uploaderAvatarId: user.avatarId,
      uploaderBikeLabel: `${userBike.brand} ${userBike.model}`,
      imageUrl,
      caption,
      takenAt: 'Az önce',
      likes: 1,
      likedByMe: true,
      taggedUserIds: user.privacySettings.allowGroupAlbumTagging ? [user.id] : [],
    };
    setSharedAlbums((prev) =>
      prev.map((album) =>
        album.id !== albumId
          ? album
          : {
              ...album,
              totalPhotoCount: album.totalPhotoCount + 1,
              photos: [newPhoto, ...album.photos],
            }
      )
    );
    setUser((prev) => ({
      ...prev,
      xpCurrent: prev.xpCurrent + 60,
      leaderboardPoints: prev.leaderboardPoints + 50,
    }));
    showToast('Fotoğraf ortak grup albümüne eklendi (+60 XP).');
  }

  function handleToggleRouteBuddy(riderId: string) {
    setUser((prev) => {
      const exists = prev.routeBuddyIds.includes(riderId);
      return {
        ...prev,
        routeBuddyIds: exists
          ? prev.routeBuddyIds.filter((id) => id !== riderId)
          : [...prev.routeBuddyIds, riderId],
      };
    });
  }

  function handleToggleLike(postId: string) {
    setPosts((prev) =>
      prev.map((post) =>
        post.id === postId
          ? {
              ...post,
              likedByMe: !post.likedByMe,
              likes: post.likedByMe ? Math.max(0, post.likes - 1) : post.likes + 1,
            }
          : post
      )
    );
  }

  function handleAddComment(postId: string, text: string) {
    setPosts((prev) =>
      prev.map((post) =>
        post.id === postId
          ? {
              ...post,
              comments: [
                ...post.comments,
                {
                  id: `c-${Date.now()}`,
                  authorUsername: user.username,
                  text,
                  timeAgo: 'Şimdi',
                },
              ],
            }
          : post
      )
    );
  }

  function handleClaimOffer(offerId: string, couponCode: string) {
    setUser((prev) => {
      if (prev.claimedOfferIds.includes(offerId)) return prev;
      return { ...prev, claimedOfferIds: [...prev.claimedOfferIds, offerId] };
    });
    showToast(`Fırsat kuponu aktif edildi: ${couponCode}`);
  }

  // Routes, Strict Edit Lock & Stop Ratings
  function handleOpenRoute(routeId: string) {
    setSelectedRouteId(routeId);
    setActiveTab('routes');
  }

  function handleToggleJoinRoute(routeId: string) {
    const target = routes.find((r) => r.id === routeId);
    if (!target) return;

    const participant: RouteParticipant = {
      id: user.id,
      username: user.username,
      fullName: user.fullName,
      avatarId: user.avatarId,
      customAvatarUrl: user.customAvatarUrl,
      bikeLabel: `${userBike.brand} ${userBike.model}`,
    };

    const { updatedRoute, joined } = toggleRouteParticipation(target, participant);
    setRoutes((prev) => prev.map((r) => (r.id === routeId ? updatedRoute : r)));

    if (joined) {
      const time = nowTimeLabel();
      setChats((prev) => {
        const existing = prev.find((c) => c.routeId === routeId);
        if (existing) {
          return prev.map((c) =>
            c.id === existing.id
              ? {
                  ...c,
                  memberCount: updatedRoute.participants.length,
                  lastMessageTime: time,
                  messages: [
                    ...c.messages,
                    {
                      id: `msg-${Date.now()}`,
                      senderId: user.id,
                      senderName: user.fullName,
                      text: `Rotaya katıldım! ${updatedRoute.meetingPoint} buluşma noktasında görüşürüz.`,
                      timestamp: time,
                      isMe: true,
                      readStatus: 'read',
                    },
                  ],
                }
              : c
          );
        }
        const newGroup: ChatThread = {
          id: `chat-${routeId}`,
          type: 'group',
          routeId,
          title: `${updatedRoute.title} (Rota Grubu)`,
          subtitle: `${updatedRoute.dateTime} · ${updatedRoute.meetingPoint}`,
          avatarId: 'av-amber',
          online: true,
          memberCount: updatedRoute.participants.length,
          unreadCount: 0,
          lastMessageTime: time,
          messages: [
            {
              id: `msg-${Date.now()}`,
              senderId: user.id,
              senderName: user.fullName,
              text: `${updatedRoute.title} sürüş grubuna katıldım!`,
              timestamp: time,
              isMe: true,
              readStatus: 'read',
            },
          ],
        };
        return [newGroup, ...prev];
      });
      showToast(`"${updatedRoute.title}" rotasına katıldın ve grup sohbetine eklendin!`);
    } else {
      showToast(`"${updatedRoute.title}" rotasından ayrıldın.`);
    }
  }

  function handleCreateRoute(newRoute: RouteItem) {
    createRouteAndTriggerCorridorScan(newRoute, user.id);
    setRoutes((prev) => [newRoute, ...prev]);
    const time = nowTimeLabel();
    const groupChat: ChatThread = {
      id: `chat-${newRoute.id}`,
      type: 'group',
      routeId: newRoute.id,
      title: `${newRoute.title} (Rota Grubu)`,
      subtitle: `${newRoute.dateTime} · ${newRoute.meetingPoint}`,
      avatarId: user.avatarId,
      online: true,
      memberCount: newRoute.participants.length,
      unreadCount: 1,
      lastMessageTime: time,
      messages: [
        {
          id: `msg-${Date.now()}`,
          senderId: user.id,
          senderName: user.fullName,
          text: `Yeni rotamızı açtım! Buluşma: ${newRoute.meetingPoint} (${newRoute.dateTime}).`,
          timestamp: time,
          isMe: true,
          readStatus: 'read',
        },
      ],
    };
    setChats((prev) => [groupChat, ...prev]);
    setUser((prev) => ({
      ...prev,
      xpCurrent: prev.xpCurrent + 120,
      leaderboardPoints: prev.leaderboardPoints + 90,
    }));
    setSelectedRouteId(newRoute.id);
    setActiveTab('routes');
    showToast(
      `Rota yayınlandı! VULQ AI güzergah üzerindeki 12 mekanı otomatik taradı (+120 XP).`
    );
  }

  function handleUpdateRouteByOwner(
    routeId: string,
    patch: { dateTime: string; meetingPoint: string; startPoint: string }
  ) {
    const target = routes.find((r) => r.id === routeId);
    if (!target) return;
    if (!canEditRoute(target, user)) {
      showToast('Yetki Kilidi: Bu rotayı yalnızca orijinal Rota Kurucusu düzenleyebilir.');
      return;
    }
    setRoutes((prev) => prev.map((r) => (r.id === routeId ? { ...r, ...patch } : r)));
    showToast('Rota bilgileri Rota Kurucusu yetkisiyle güncellendi.');
  }

  function handleRequestAddStop(routeId: string, req: StopAdditionRequest) {
    setRoutes((prev) =>
      prev.map((r) =>
        r.id === routeId
          ? { ...r, pendingStopRequests: [req, ...(r.pendingStopRequests ?? [])] }
          : r
      )
    );
    showToast(`"${req.venueName}" için durak ekleme talebi orijinal Rota Kurucusuna iletildi.`);
  }

  function handleDecideStopRequest(
    routeId: string,
    requestId: string,
    decision: 'approved' | 'rejected'
  ) {
    const target = routes.find((r) => r.id === routeId);
    if (!target) return;
    const result = applyStopAdditionDecision(target, requestId, decision, user);
    if (!result.ok) {
      showToast(
        result.error ?? 'Yetki Hatası: Durak taleplerini yalnızca Rota Kurucusu onaylayabilir.'
      );
      return;
    }
    setRoutes((prev) => prev.map((r) => (r.id === routeId ? result.updatedRoute : r)));
    showToast(
      decision === 'approved'
        ? 'Durak talebi onaylandı ve haritadaki mola noktalarına eklendi!'
        : 'Durak ekleme talebi reddedildi.'
    );
  }

  function handleRateStop(routeId: string, stopId: string, stars: number) {
    let unlockedBadgeStopName: string | null = null;
    setRoutes((prev) =>
      prev.map((r) => {
        if (r.id !== routeId) return r;
        const nextStops = r.stops.map((stop) => {
          if (stop.id !== stopId) return stop;
          const updated = rateRouteStop(stop, stars);
          if (updated.isVulqVerifiedStop && !stop.isVulqVerifiedStop) {
            unlockedBadgeStopName = updated.name;
          }
          return updated;
        });
        return { ...r, stops: nextStops };
      })
    );
    if (unlockedBadgeStopName) {
      showToast(
        `${unlockedBadgeStopName} 4.5+ puanı geçerek "VULQ Onaylı Motorcu Durağı" rozeti kazandı!`
      );
    } else {
      showToast(`${stars} yıldız değerlendirmen kaydedildi. Teşekkürler!`);
    }
  }

  function handleDownloadOfflineMap(routeId: string) {
    setUser((prev) => {
      if (prev.downloadedOfflineRouteIds.includes(routeId)) return prev;
      return {
        ...prev,
        downloadedOfflineRouteIds: [...prev.downloadedOfflineRouteIds, routeId],
      };
    });
    showToast('Çevrimdışı harita paketi cihazına kaydedildi (VULQ PRO).');
  }

  function handleBuyEventTicket(event: RideEvent, quantity: number) {
    const ticket = createSimulatedTicket(event, quantity);
    setUser((prev) => ({
      ...prev,
      tickets: [ticket, ...prev.tickets],
      xpCurrent: prev.xpCurrent + 80,
    }));
    setEvents((prev) =>
      prev.map((e) =>
        e.id === event.id ? { ...e, spotsLeft: Math.max(0, e.spotsLeft - quantity) } : e
      )
    );
    showToast(`Bilet hazır! Kod: ${ticket.ticketCode} (${quantity} adet).`);
  }

  // Chats (WhatsApp-style Delivery/Read Ticks + Supabase Realtime)
  function handleSelectChat(chatId: string) {
    setActiveChatId(chatId);
    setChats((prev) => prev.map((c) => (c.id === chatId ? { ...c, unreadCount: 0 } : c)));
  }

  function handleMessageReceiptUpdate(
    chatId: string,
    patch: { messageId: string; deliveredAt?: string; readAt?: string }
  ) {
    setChats((prev) =>
      prev.map((c) =>
        c.id !== chatId
          ? c
          : {
              ...c,
              messages: c.messages.map((m) => {
                if (m.id !== patch.messageId) return m;
                const nextDelivered = patch.deliveredAt ?? m.deliveredAt;
                const nextRead = patch.readAt ?? m.readAt;
                return {
                  ...m,
                  deliveredAt: nextDelivered,
                  readAt: nextRead,
                  readStatus: nextRead ? 'read' : nextDelivered ? 'delivered' : m.readStatus,
                };
              }),
            }
      )
    );
  }

  function handleSendChatMessage(
    chatId: string,
    text: string,
    locationPin?: { label: string; coordsText: string }
  ) {
    const messageId = `msg-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    sendRealtimeMessageRemote(chatId, user.id, user.fullName, text, locationPin);
    const time = nowTimeLabel();
    setChats((prev) =>
      prev.map((c) =>
        c.id === chatId
          ? {
              ...c,
              unreadCount: 0,
              lastMessageTime: time,
              messages: [
                ...c.messages,
                {
                  id: messageId,
                  senderId: user.id,
                  senderName: user.fullName,
                  text,
                  timestamp: time,
                  isMe: true,
                  readStatus: 'sent',
                  locationPin,
                },
              ],
            }
          : c
      )
    );

    // Live WhatsApp-style receipt progression: single gray (sent) -> ~1s double gray (delivered) -> ~2s bright orange double tick (read)
    window.setTimeout(() => {
      const deliveredIso = new Date().toISOString();
      markMessageDeliveredRemote(messageId, deliveredIso);
      handleMessageReceiptUpdate(chatId, { messageId, deliveredAt: deliveredIso });
    }, 900);

    window.setTimeout(() => {
      const readIso = new Date().toISOString();
      markMessageReadRemote(messageId, user.id);
      handleMessageReceiptUpdate(chatId, { messageId, readAt: readIso });
    }, 1900);
  }

  function handleIncomingRealtimeMessage(chatId: string, msg: ChatMessage) {
    setChats((prev) =>
      prev.map((c) => {
        if (c.id !== chatId) return c;
        if (c.messages.some((m) => m.id === msg.id)) return c;
        return {
          ...c,
          lastMessageTime: msg.timestamp,
          messages: [...c.messages, msg],
        };
      })
    );
  }

  function handleStartDirectChat(rider: RiderProfile) {
    const access = canMessageRider(rider, user.friendIds);
    if (!access.allowed) {
      triggerHaptic('warning');
      showToast(access.reason ?? 'Bu sürücü sadece arkadaşlarından mesaj kabul ediyor.');
      setSelectedProfileRiderId(rider.id);
      return;
    }

    const bike = getBikeById(rider.bikeId);
    const titlePrefix = `${rider.fullName}`;
    const existing = chats.find(
      (c) =>
        c.type === 'direct' &&
        (c.peerRiderId === rider.id || c.title.startsWith(titlePrefix))
    );
    if (existing) {
      closeAllModals();
      handleSelectChat(existing.id);
      setActiveTab('chats');
      return;
    }
    const time = nowTimeLabel();
    const newThread: ChatThread = {
      id: `chat-dm-${rider.id}-${Date.now()}`,
      type: 'direct',
      peerRiderId: rider.id,
      title: `${rider.fullName} (${bike.brand})`,
      subtitle: `${bike.brand} ${bike.model} · ${rider.city}`,
      avatarId: rider.avatarId,
      online: Boolean(rider.online ?? true),
      unreadCount: 0,
      lastMessageTime: time,
      messages: [
        {
          id: `msg-${Date.now()}`,
          senderId: rider.id,
          senderName: rider.fullName,
          text: `Selam! ${rider.city} tarafında hafta sonu sürüş planı var mı?`,
          timestamp: time,
          isMe: false,
          readStatus: 'read',
        },
      ],
    };
    closeAllModals();
    setChats((prev) => [newThread, ...prev]);
    setActiveChatId(newThread.id);
    setActiveTab('chats');
  }

  function handleCreateGroupChat(groupTitle: string, memberNames: string[]) {
    const time = nowTimeLabel();
    const newGroup: ChatThread = {
      id: `chat-grp-${Date.now()}`,
      type: 'group',
      title: groupTitle,
      subtitle: `${memberNames.length + 1} üye · ${memberNames.slice(0, 3).join(', ')}`,
      avatarId: user.avatarId,
      online: true,
      memberCount: memberNames.length + 1,
      unreadCount: 0,
      lastMessageTime: time,
      messages: [
        {
          id: `msg-${Date.now()}`,
          senderId: user.id,
          senderName: user.fullName,
          text: `"${groupTitle}" sürüş grubu oluşturuldu! Rotayı ve saati buradan planlayalım.`,
          timestamp: time,
          isMe: true,
          readStatus: 'read',
        },
      ],
    };
    setChats((prev) => [newGroup, ...prev]);
    setActiveChatId(newGroup.id);
    showToast(`"${groupTitle}" grup sohbeti oluşturuldu.`);
  }

  // Live GPS Finish (Supports BOTH Standard Routes & Official OEM Brand Campaigns)
  function handleFinishGpsRide(coveredKm: number, antiCheatVerified: boolean) {
    const safeKm = Math.max(1, Math.round(coveredKm));

    if (activeBrandCampaign) {
      const existingIds = user.brandCertificates.map((c) => c.campaignId);
      const outcome = completeBrandCampaignWithAntiCheat(
        activeBrandCampaign,
        userBike,
        existingIds,
        antiCheatVerified
      );

      completeBrandCampaignRemote(activeBrandCampaign.id, antiCheatVerified);
      setActiveBrandCampaignId(null);

      if (outcome.ok && outcome.certificate) {
        const cert = outcome.certificate;
        setBrandCampaigns((prev) =>
          prev.map((c) => (c.id === activeBrandCampaign.id ? outcome.updatedCampaign : c))
        );
        setUser((prev) => {
          const next: UserProfile = {
            ...prev,
            totalKm: prev.totalKm + safeKm,
            xpCurrent: prev.xpCurrent + 400,
            leaderboardPoints: prev.leaderboardPoints + 320,
            brandCertificates: [cert, ...prev.brandCertificates],
          };
          upsertProfileInSupabase(next);
          return next;
        });
        setWalletModalState({
          open: true,
          tab: 'oem',
          voucherId: null,
          certificateId: cert.id,
        });
        showToast(
          `Resmi ${cert.brandName} Ödül Sertifikan hazır! Yetkili bayide QR okutarak Fabrika Rozetini aç (+400 XP).`
        );
      } else {
        setUser((prev) => ({
          ...prev,
          totalKm: prev.totalKm + safeKm,
          xpCurrent: prev.xpCurrent + 100,
        }));
        showToast(outcome.message || 'Resmi marka sürüşü tamamlandı.');
      }
      return;
    }

    const gainedXp = antiCheatVerified ? 250 : 100;
    const gainedPts = antiCheatVerified ? 180 : 60;
    const finishedRouteId = activeGpsRouteId;
    setUser((prev) => {
      const next: UserProfile = {
        ...prev,
        totalKm: prev.totalKm + safeKm,
        xpCurrent: prev.xpCurrent + gainedXp,
        leaderboardPoints: prev.leaderboardPoints + gainedPts,
        completedRouteIds:
          finishedRouteId && !prev.completedRouteIds.includes(finishedRouteId)
            ? [...prev.completedRouteIds, finishedRouteId]
            : prev.completedRouteIds,
      };
      upsertProfileInSupabase(next);
      return next;
    });
    if (finishedRouteId) {
      setChats((prev) => prev.filter((c) => !(c.type === 'group' && c.routeId === finishedRouteId)));
    }
    setActiveGpsRouteId(null);
    showToast(
      antiCheatVerified
        ? `Anti-Cheat onaylı sürüş tamamlandı! +${safeKm} km ve +${gainedXp} XP eklendi.`
        : `Sürüş kaydedildi (+${safeKm} km, +${gainedXp} XP).`
    );
  }

  function handleOpenWallet(opts?: WalletOpenOptions) {
    setWalletModalState({
      open: true,
      tab: opts?.tab,
      voucherId: opts?.voucherId ?? null,
      certificateId: opts?.certificateId ?? null,
    });
  }

  const selectedProfileRider = useMemo(
    () =>
      selectedProfileRiderId
        ? riders.find((r) => r.id === selectedProfileRiderId) ?? null
        : null,
    [riders, selectedProfileRiderId]
  );

  const myFriendsList = useMemo(
    () => riders.filter((r) => user.friendIds.includes(r.id)),
    [riders, user.friendIds]
  );

  const myPendingRidersList = useMemo(
    () => riders.filter((r) => user.pendingFriendIds.includes(r.id)),
    [riders, user.pendingFriendIds]
  );

  if (!onboarded) {
    return (
      <OnboardingFlow
        initialLanguage={user.language}
        onLanguageChange={handleLanguageChange}
        onComplete={handleCompleteOnboarding}
        onQuickDemo={handleQuickDemo}
      />
    );
  }

  return (
    <div
      data-testid="app-shell"
      className="fixed inset-0 h-[100dvh] max-h-[100dvh] flex flex-col w-full max-w-md mx-auto bg-[#0A0A0A] text-[#F5F6F8] overflow-hidden overflow-x-hidden shadow-[0_0_60px_rgba(0,0,0,0.9)] border-x border-white/6"
    >
      {/* LOCKED TOP HEADER (Compact, zero horizontal overflow, safe-area top guard) */}
      <header
        data-testid="app-top-header"
        className="shrink-0 z-30 w-full max-w-full overflow-hidden px-2.5 pt-[max(env(safe-area-inset-top),28px)] pb-2.5 border-b border-white/8 bg-[#0A0A0A]/95 backdrop-blur-md"
      >
        <div className="w-full max-w-full flex items-center justify-between gap-1 min-w-0">
          {/* Left: Brand */}
          <button
            type="button"
            onClick={() => handleSwitchMainTab('discover')}
            className="flex items-center gap-1 shrink-0 cursor-pointer"
          >
            <VulqLogo size="sm" />
          </button>

          {/* Right: Compact Utility Actions (Mağaza, Sepet, Kupa, TR, PRO — strictly zero overflow on 360px) */}
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              data-testid="topbar-open-store-portal"
              onClick={() =>
                handleOpenStorePortal(unreadMerchantOrdersCount > 0 ? 'orders' : 'directory')
              }
              className="relative inline-flex items-center gap-1 px-1.5 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-700/40 text-amber-500/85/90 text-[11px] font-bold whitespace-nowrap transition-colors cursor-pointer shrink-0"
            >
              <Store className="w-3 h-3 shrink-0" aria-hidden="true" />
              <span>Mağaza</span>
              {unreadMerchantOrdersCount > 0 && (
                <span
                  data-testid="topbar-merchant-order-dot"
                  className="w-1.5 h-1.5 rounded-full bg-orange-400 shrink-0"
                  aria-label="Yeni mağaza siparişi"
                />
              )}
            </button>

            <button
              type="button"
              data-testid="topbar-open-cart-btn"
              onClick={() => setCartModalState({ open: true, step: 'cart' })}
              aria-label="Ekipman Sepeti"
              title="Ekipman Sepeti"
              className="relative inline-flex items-center justify-center px-1.5 py-1 rounded-lg bg-[#141619] hover:bg-white/10 border border-white/10 text-amber-500/85 text-[11px] cursor-pointer shrink-0"
            >
              <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
              {totalCartUnits > 0 && (
                <span
                  data-testid="topbar-cart-badge"
                  className="ml-0.5 px-1 rounded-full bg-amber-700 text-black text-[9px] font-mono-num font-extrabold leading-tight"
                >
                  {totalCartUnits}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setShowLeaderboardModal(true)}
              aria-label={t.leaderboard}
              title={t.leaderboard}
              className="inline-flex items-center justify-center px-1.5 py-1 rounded-lg bg-[#141619] hover:bg-white/10 border border-white/10 text-amber-500/85 text-[11px] cursor-pointer shrink-0"
            >
              <Trophy className="w-3.5 h-3.5 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => setShowLangMenu(true)}
              aria-label={t.language}
              className="inline-flex items-center gap-0.5 px-1.5 py-1 rounded-lg bg-[#141619] hover:bg-white/10 border border-white/10 text-[11px] font-bold text-zinc-200 whitespace-nowrap cursor-pointer shrink-0"
            >
              <Globe className="w-3 h-3 text-amber-500/85 shrink-0" aria-hidden="true" />
              <span>{langMeta.shortCode}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowProModal(true)}
              className={`inline-flex items-center gap-0.5 px-1.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap border transition-colors cursor-pointer shrink-0 ${
                user.isPro
                  ? 'bg-amber-500/20 border-amber-500/50 text-amber-500/85/90'
                  : 'bg-[#141619] hover:bg-white/10 border-white/10 text-zinc-200'
              }`}
            >
              <Crown className="w-3 h-3 text-amber-500/85 shrink-0" aria-hidden="true" />
              <span>PRO</span>
            </button>
          </div>
        </div>
      </header>

      {/* SCROLLABLE MIDDLE CONTENT AREA (Only this area scrolls vertically) */}
      <main
        data-testid="app-main-scroll"
        className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden overscroll-contain px-3 pt-4 pb-28"
      >
        {activeTab === 'discover' && (
          <ScreenGuard><DiscoverView
            user={user}
            t={t}
            riders={riders}
            posts={posts}
            routes={routes}
            stores={stores}
            brandCampaigns={brandCampaigns}
            sharedAlbums={sharedAlbums}
            onToggleFriend={handleToggleFriend}
            onFriendButtonClick={handleFriendButtonClick}
            onOpenRiderProfile={(riderId) => setSelectedProfileRiderId(riderId)}
            onToggleRouteBuddy={handleToggleRouteBuddy}
            onToggleLike={handleToggleLike}
            onAddComment={handleAddComment}
            onToggleAlbumPhotoLike={handleToggleAlbumPhotoLike}
            onAddPhotoToAlbum={handleAddPhotoToAlbum}
            onOpenRoute={handleOpenRoute}
            onStartGps={(route) => {
              setActiveBrandCampaignId(null);
              setActiveGpsRouteId(route.id);
            }}
            onStartBrandCampaignGps={handleStartBrandCampaignGps}
            onOpenBrandPartnerPortal={() => handleOpenStorePortal('brand_partner')}
            onOpenCertificateWallet={handleOpenCertificateWallet}
            onMessageRider={handleStartDirectChat}
            onClaimOffer={handleClaimOffer}
            onOpenStorePortal={handleOpenStorePortal}
            cartCount={totalCartUnits}
            onOpenCart={() => setCartModalState({ open: true, step: 'cart' })}
          /></ScreenGuard>
        )}

        {activeTab === 'routes' && (
          <ScreenGuard><RoutesView
            routes={routes}
            brandCampaigns={brandCampaigns}
            events={events}
            user={user}
            t={t}
            selectedRouteId={selectedRouteId}
            onSelectRoute={setSelectedRouteId}
            onToggleJoin={handleToggleJoinRoute}
            onStartGps={(route) => {
              setActiveBrandCampaignId(null);
              setActiveGpsRouteId(route.id);
            }}
            onStartBrandCampaignGps={handleStartBrandCampaignGps}
            onOpenBrandPartnerPortal={() => handleOpenStorePortal('brand_partner')}
            onOpenCertificateWallet={handleOpenCertificateWallet}
            onGoCreateRoute={() => handleSwitchMainTab('create')}
            onDownloadOfflineMap={handleDownloadOfflineMap}
            onOpenProModal={() => setShowProModal(true)}
            onBuyEventTicket={handleBuyEventTicket}
            onOpenStorePortal={handleOpenStorePortal}
            onUpdateRouteByOwner={handleUpdateRouteByOwner}
            onRequestAddStop={handleRequestAddStop}
            onDecideStopRequest={handleDecideStopRequest}
            onRateStop={handleRateStop}
          /></ScreenGuard>
        )}

        {activeTab === 'create' && (
          <CreateRouteView user={user} t={t} onCreateRoute={handleCreateRoute} />
        )}

        {activeTab === 'chats' && (
          <ScreenGuard><ChatsView
            chats={chats}
            riders={riders}
            friendIds={user.friendIds}
            pendingFriendIds={user.pendingFriendIds}
            currentUser={{ id: user.id, username: user.username }}
            t={t}
            initialActiveChatId={activeChatId}
            onSelectChat={handleSelectChat}
            onSendMessage={handleSendChatMessage}
            onIncomingRealtimeMessage={handleIncomingRealtimeMessage}
            onMessageReceiptUpdate={handleMessageReceiptUpdate}
            onStartDirectChat={handleStartDirectChat}
            onCreateGroupChat={handleCreateGroupChat}
            onFriendButtonClick={handleFriendButtonClick}
            onOpenRiderProfile={(riderId) => setSelectedProfileRiderId(riderId)}
          /></ScreenGuard>
        )}

        {!['discover', 'routes', 'create', 'chats', 'garage'].includes(activeTab) && setActiveTab('discover')}
        {activeTab === 'garage' && (
          <ScreenGuard><GarageProfileView
            user={user}
            t={t}
            userPosts={userPosts}
            completedRoutes={completedRoutes}
            achievements={achievements}
            sponsoredBadges={sponsoredBadges}
            leaderboardSource={leaderboardSource}
            onUpdateBike={handleUpdateBike}
            onAddPhotoPost={handleAddPhotoPost}
            onOpenRoute={handleOpenRoute}
            onStartGps={(route) => {
              setActiveBrandCampaignId(null);
              setActiveGpsRouteId(route.id);
            }}
            onOpenStore={() => setShowStoreModal(true)}
            onOpenProModal={() => setShowProModal(true)}
            onOpenWallet={handleOpenWallet}
            onOpenB2BSponsor={() => handleOpenStorePortal('campaign')}
            onCompleteSponsoredBadge={handleCompleteSponsoredBadge}
            onOpenFriendsModal={() => setShowFriendsModal(true)}
            onOpenPrivacyModal={() => setShowPrivacyModal(true)}
          /></ScreenGuard>
        )}
      </main>

      {/* SADE VE EKSİKSİZ ALT MENÜ */}
      <nav
        aria-label="Ana Menü"
        className="fixed bottom-0 inset-x-0 z-30 max-w-md mx-auto bg-[#0D0F13]/95 backdrop-blur-md border-t border-white/10 px-2 pt-1.5 pb-[max(env(safe-area-inset-bottom),10px)] grid grid-cols-5 gap-1"
      >
        <button
          type="button"
          onClick={() => setActiveTab('discover')}
          className={'flex flex-col items-center justify-center py-1.5 rounded-xl cursor-pointer ' + (activeTab === 'discover' ? 'text-amber-500/85 font-bold bg-white/5' : 'text-zinc-400')}
        >
          <Compass className="w-5 h-5" />
          <span className="text-[11px] mt-0.5">Akış</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('routes')}
          className={'flex flex-col items-center justify-center py-1.5 rounded-xl cursor-pointer ' + (activeTab === 'routes' || activeTab === 'create' ? 'text-amber-500/85 font-bold bg-white/5' : 'text-zinc-400')}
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
          className="flex flex-col items-center justify-center py-1.5 rounded-xl bg-amber-700 text-black font-bold shadow-md cursor-pointer"
        >
          <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><polygon points="3 11 22 2 13 21 11 13 3 11" /></svg>
          <span className="text-[11px] mt-0.5">Sür</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('chats')}
          className={'flex flex-col items-center justify-center py-1.5 rounded-xl cursor-pointer ' + (activeTab === 'chats' ? 'text-amber-500/85 font-bold bg-white/5' : 'text-zinc-400')}
        >
          <MessageCircle className="w-5 h-5" />
          <span className="text-[11px] mt-0.5">Mesajlar</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('garage')}
          className={'flex flex-col items-center justify-center py-1.5 rounded-xl cursor-pointer ' + (activeTab === 'garage' ? 'text-amber-500/85 font-bold bg-white/5' : 'text-zinc-400')}
        >
          <User className="w-5 h-5" />
          <span className="text-[11px] mt-0.5">Garajım</span>
        </button>
      </nav>

      {/* Modals & Native Swipeable Bottom Sheets (Strictly above z-40 Bottom Nav) */}
      {smartStoreModal.open && (
        <SmartStorePortalModal
          routes={routes}
          stores={stores}
          userBike={userBike}
          language={user.language}
          initialTab={smartStoreModal.tab}
          initialRouteId={smartStoreModal.routeId}
          initialStoreId={smartStoreModal.storeId}
          cartCount={totalCartUnits}
          marketplaceOrders={marketplaceOrders}
          onAddToCart={handleAddToCart}
          onBuyNow={handleBuyNow}
          onOpenCart={() => setCartModalState({ open: true, step: 'cart' })}
          onAdvanceOrderStatus={handleAdvanceOrderStatus}
          onMarkMerchantOrdersRead={handleMarkMerchantOrdersRead}
          onCreateStore={handleCreateStore}
          onPublishCampaign={handlePublishCampaign}
          onPublishBrandCampaign={handlePublishBrandCampaign}
          onAddShowcaseProduct={handleAddShowcaseProduct}
          onPublishFlashCoupon={handlePublishFlashCoupon}
          onCreateVenueSponsoredRoute={handleCreateVenueSponsoredRoute}
          onClose={() => setSmartStoreModal((prev) => ({ ...prev, open: false }))}
        />
      )}

      {cartModalState.open && (
        <MarketplaceCartModal
          user={user}
          cart={cartItems}
          orders={marketplaceOrders}
          initialStep={cartModalState.step}
          onUpdateQty={handleUpdateCartQty}
          onRemoveItem={handleRemoveCartItem}
          onPlaceOrder={handlePlaceMarketplaceOrder}
          onBrowseStores={() => handleOpenStorePortal('directory')}
          onOpenMerchantOrders={() => {
            handleMarkMerchantOrdersRead();
            handleOpenStorePortal('orders');
          }}
          onClose={() => setCartModalState({ open: false, step: 'cart' })}
        />
      )}

      {showStoreModal && (
        <GarageStoreModal
          user={user}
          onPurchaseOrApplyTheme={handlePurchaseOrApplyTheme}
          onPurchaseOrEquipBadge={handlePurchaseOrEquipBadge}
          onClose={() => setShowStoreModal(false)}
        />
      )}

      {showProModal && (
        <ProSubscriptionModal
          user={user}
          t={t}
          onTogglePro={handleTogglePro}
          onClose={() => setShowProModal(false)}
        />
      )}

      {walletModalState.open && (
        <RewardsWalletModal
          vouchers={user.rewardsWallet}
          brandCertificates={user.brandCertificates}
          initialTab={walletModalState.tab}
          initialVoucherId={walletModalState.voucherId}
          initialCertificateId={walletModalState.certificateId}
          onDealerCheckIn={handleDealerCheckIn}
          onClose={() =>
            setWalletModalState({
              open: false,
              tab: undefined,
              voucherId: null,
              certificateId: null,
            })
          }
        />
      )}

      {showLeaderboardModal && (
        <BottomSheet
          open
          ariaLabel="En İyiler Liderlik Tablosu"
          title="VULQ Küresel Sıralama"
          subtitle="Sürüş puanı, resmi marka etapları ve yıldız derecelendirmesi"
          onClose={() => setShowLeaderboardModal(false)}
        >
          <div className="p-4">
            <LeaderboardPanel entries={leaderboardEntries} />
          </div>
        </BottomSheet>
      )}

      {showLangMenu && (
        <BottomSheet
          open
          ariaLabel="Dil Seçimi"
          title="Uygulama Dili"
          subtitle="Arayüz ve abonelik para birimi anında güncellenir"
          onClose={() => setShowLangMenu(false)}
        >
          <div className="p-3 grid grid-cols-2 gap-2">
            {LANGUAGES.map((lang) => (
              <button
                key={lang.code}
                type="button"
                onClick={() => handleLanguageChange(lang.code)}
                className={`px-3 py-2.5 rounded-xl text-left text-xs font-semibold flex items-center justify-between border cursor-pointer ${
                  user.language === lang.code
                    ? 'bg-amber-700/20 border-amber-700/70/50 text-amber-500/85/90'
                    : 'bg-[#0E1014] border-white/8 text-zinc-200 hover:bg-white/8'
                }`}
              >
                <span className="truncate">
                  {lang.flag} {lang.nativeName}
                </span>
                <span className="font-mono-num text-[10px] text-zinc-400 shrink-0 ml-1">
                  {lang.shortCode}
                </span>
              </button>
            ))}
          </div>
        </BottomSheet>
      )}

      {selectedProfileRider && (
        <RiderProfileModal
          rider={selectedProfileRider}
          user={user}
          allRiders={riders}
          onClose={() => setSelectedProfileRiderId(null)}
          onFriendAction={handleRiderFriendAction}
          onMessageRider={handleStartDirectChat}
          onOpenOtherRider={(other) => setSelectedProfileRiderId(other.id)}
        />
      )}

      {showFriendsModal && (
        <FriendsListModal
          friends={myFriendsList}
          pendingRiders={myPendingRidersList}
          onClose={() => setShowFriendsModal(false)}
          onStartChat={(rider) => {
            setShowFriendsModal(false);
            handleStartDirectChat(rider);
          }}
          onRemoveFriend={(rider) => handleRiderFriendAction(rider, 'remove_friend')}
          onCancelPendingRequest={(rider) => handleRiderFriendAction(rider, 'cancel_request')}
          onOpenRiderProfile={(rider) => setSelectedProfileRiderId(rider.id)}
        />
      )}

      {showPrivacyModal && (
        <PrivacySettingsModal
          settings={user.privacySettings}
          onChange={handleUpdatePrivacySettings}
          onClose={() => setShowPrivacyModal(false)}
        />
      )}

      {/* Fullscreen Live GPS Overlay */}
      {activeGpsRoute && (
        <ScreenGuard><LiveGpsView
          route={activeGpsRoute}
          brandCampaign={activeBrandCampaign}
          user={user}
          t={t}
          onOpenProModal={() => setShowProModal(true)}
          onRateStop={handleRateStop}
          onFinishRide={handleFinishGpsRide}
        /></ScreenGuard>
      )}

      {/* Global Toast Notification (positioned safely above Bottom Nav) */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          data-testid="vulq-toast"
          className="fixed bottom-[calc(88px+env(safe-area-inset-bottom,0px))] left-1/2 -translate-x-1/2 z-50 max-w-[420px] w-[calc(100%-24px)] rounded-2xl bg-[#181B22]/96 border border-amber-700/45 shadow-2xl px-4 py-3 text-xs sm:text-sm font-medium text-white backdrop-blur-md text-center"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
export default App;
