import type { LanguageCode } from '../i18n/translations';

export type BikeSegment =
  | 'Naked'
  | 'Supersport'
  | 'Adventure'
  | 'Cruiser'
  | 'Scooter'
  | 'Touring'
  | 'Retro';

export interface MotorcycleModel {
  id: string;
  brand: string;
  model: string;
  segment: BikeSegment;
  cc: number;
  hp: number;
  torqueNm: number;
  weightKg: number;
  engineType: string;
  imageUrl: string;
}

export interface PresetAvatar {
  id: string;
  label: string;
  initials: string;
  accentHex: string;
  bgFrom: string;
  bgTo: string;
  style: 'helmet' | 'visor' | 'compass' | 'crest' | 'wing' | 'wheel';
}

export interface GarageTheme {
  id: string;
  name: string;
  subtitle: string;
  priceLabel: string;
  priceUsd: number;
  backdropUrl?: string;
  ambientGlow: string;
  accentHex: string;
}

export interface ProfileBadge {
  id: string;
  name: string;
  description: string;
  priceLabel: string;
  priceUsd: number;
  accentHex: string;
}

export type AchievementEmblem = 'night' | 'sile' | 'curves' | 'alps' | 'aegean';

export interface AchievementBadge {
  id: string;
  title: string;
  subtitle: string;
  emblem: AchievementEmblem;
  current: number;
  target: number;
  stars: number; // 1 to 5
  xpReward: number;
  unlocked: boolean;
}

export interface LeaderboardEntry {
  id: string;
  username: string;
  fullName: string;
  avatarId: string;
  bikeLabel: string;
  stars: number;
  points: number;
  level: number;
  rankTitle: string;
  isCurrentUser?: boolean;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  timestamp: string;
  isMe: boolean;
  readStatus?: 'sent' | 'delivered' | 'read';
  deliveredAt?: string;
  readAt?: string;
  locationPin?: {
    label: string;
    coordsText: string;
  };
}

export interface ChatThread {
  id: string;
  type: 'group' | 'direct';
  peerRiderId?: string;
  title: string;
  subtitle: string;
  avatarId: string;
  online: boolean;
  unreadCount: number;
  lastMessageTime: string;
  routeId?: string;
  memberCount?: number;
  messages: ChatMessage[];
}

export interface TargetedOffer {
  id: string;
  partner: string;
  title: string;
  subtitle: string;
  discountLabel: string;
  couponCode: string;
  category: 'Lastik & Bakım' | 'Ekipman & Kask' | 'Yetkili Servis';
  validUntil: string;
}

export interface RideEvent {
  id: string;
  title: string;
  category: 'Sürüş Kampı' | 'Pist Günü' | 'İleri Eğitim';
  location: string;
  date: string;
  priceLabel: string;
  priceUsd: number;
  spotsLeft: number;
  instructor: string;
  description: string;
  imageUrl: string;
}

export interface PurchasedTicket {
  id: string;
  eventId: string;
  eventTitle: string;
  eventDate: string;
  eventLocation: string;
  ticketCode: string;
  quantity: number;
  purchasedAt: string;
}

export type SponsorPackageTier =
  | 'Standart Rozet Sponsorluğu'
  | 'Öne Çıkan Rozet + Harita Pini'
  | 'Global Vitrin + Rota Sponsoru';

export type GiftValuationTier = 'Bronz' | 'Altın' | 'Elit';

export type BadgePrestigeRequirement =
  | 'single_route'
  | 'night_5_routes'
  | 'convoy_leader_20'
  | 'master_20_routes';

export type StorePaymentMethod = 'corporate_card' | 'escrow_pool';

export interface StoreShowcaseProduct {
  id: string;
  name: string;
  category: string;
  priceTl: number;
  stockStatus: 'Stokta Var' | 'Son 3 Adet' | 'Tükendi';
  imageUrl: string;
  directionsQuery: string;
  sizes?: string[];
  colors?: string[];
}

export interface MerchantStore {
  id: string;
  name: string;
  city: string;
  address: string;
  logoInitials: string;
  logoUrl?: string;
  taxNumber: string;
  iban?: string;
  subMerchantKey?: string;
  verifiedBusiness: boolean;
  totalGiftContributionTl: number;
  escrowBalanceTl: number;
  products: StoreShowcaseProduct[];
  isUserOwned?: boolean;
}

export type MarketplaceDeliveryMethod = 'cargo' | 'store_pickup';

export type MarketplacePaymentGateway = 'iyzico' | 'paytr';

export type MarketplaceOrderStatus = 'Hazırlanıyor' | 'Kargoda / Teslime Hazır' | 'Teslim Edildi';

export interface CartItem {
  id: string;
  storeId: string;
  storeName: string;
  storeCity: string;
  storeAddress: string;
  storeIban: string;
  productId: string;
  productName: string;
  category: string;
  unitPriceTl: number;
  imageUrl: string;
  size: string;
  color: string;
  quantity: number;
}

export interface StorePayoutSplit {
  storeId: string;
  storeName: string;
  storeIban: string;
  itemCount: number;
  grossAmountTl: number;
  merchantPayoutTl: number; // 95% auto-transferred to store IBAN
  platformFeeTl: number; // 5% VULQ platform service fee
  transferStatus: 'Otomatik IBAN Aktarımı Planlandı' | 'IBAN Aktarımı Tamamlandı';
}

export interface MarketplaceSplitSummary {
  subtotalTl: number;
  shippingTl: number;
  grandTotalTl: number;
  platformCommissionRate: number; // 0.05
  platformCommissionTl: number;
  totalMerchantPayoutTl: number;
  perStoreSplits: StorePayoutSplit[];
}

export interface MarketplaceOrder {
  id: string;
  orderNumber: string;
  deliveryCode: string; // e.g., VULQ-ORD-7482
  buyerId: string;
  buyerUsername: string;
  buyerFullName: string;
  items: CartItem[];
  deliveryMethod: MarketplaceDeliveryMethod;
  shippingAddress?: string;
  pickupRouteNote?: string;
  paymentGateway: MarketplacePaymentGateway;
  gatewayTransactionRef: string;
  cardLast4: string;
  splitSummary: MarketplaceSplitSummary;
  status: MarketplaceOrderStatus;
  createdAt: string;
  unreadByMerchant: boolean;
}

export interface SponsoredBadge {
  id: string;
  title: string;
  routeId?: string;
  routeLabel: string;
  sponsorName: string;
  sponsorStoreId?: string;
  sponsorLogoInitials: string;
  sponsorLogoUrl?: string;
  rewardTitle: string;
  rewardCategory: 'Kask' | 'Eldiven' | 'Mont' | 'Hediye Çeki' | 'İnterkom' | 'Vizör' | 'Bakım Seti';
  estimatedValueTl?: number;
  aiTier?: GiftValuationTier;
  prestigeRequirement?: BadgePrestigeRequirement;
  paymentMethod?: StorePaymentMethod;
  totalQuota: number;
  remainingQuota: number;
  packageTier: SponsorPackageTier;
  emblem: AchievementEmblem;
  expiresAt: string;
  codePrefix: string;
}

export interface RewardVoucher {
  id: string;
  badgeId: string;
  badgeTitle: string;
  sponsorName: string;
  sponsorLogoInitials: string;
  sponsorLogoUrl?: string;
  rewardTitle: string;
  couponCode: string;
  expiresAt: string;
  wonRank: number;
  totalQuota: number;
  claimedAt: string;
}

export type ProPlanId = 'monthly' | 'yearly' | 'team';

export type FriendshipStatus = 'none' | 'pending_sent' | 'friends';

export interface PrivacySettings {
  showFriendsList: boolean;
  allowGroupAlbumTagging: boolean;
  friendsOnlyMessages: boolean;
}

export interface UserProfile {
  id: string;
  language: LanguageCode;
  phone: string;
  username: string;
  fullName: string;
  city: string;
  bio: string;
  avatarId: string;
  customAvatarUrl?: string;
  bikeId: string;
  bikeYear: number;
  totalKm: number;
  level: number;
  rankTitle: string;
  xpCurrent: number;
  xpNextLevel: number;
  starRating: number;
  leaderboardPoints: number;
  completedRouteIds: string[];
  friendIds: string[];
  pendingFriendIds: string[];
  routeBuddyIds: string[];
  privacySettings: PrivacySettings;
  isPro: boolean;
  proPlan: ProPlanId;
  ownedThemeIds: string[];
  activeThemeId: string;
  ownedBadgeIds: string[];
  activeBadgeId: string | null;
  claimedOfferIds: string[];
  downloadedOfflineRouteIds: string[];
  tickets: PurchasedTicket[];
  claimedSponsoredBadgeIds: string[];
  rewardsWallet: RewardVoucher[];
  brandCertificates: BrandRewardCertificate[];
  factoryBadges: FactoryBadge[];
}

export type BrandCampaignType = 'brand_loyalty' | 'open_showcase' | 'segment_exclusive';

export type BrandRewardType = 'free_service' | 'oem_gear' | 'track_day' | 'grand_raffle';

export interface BrandCampaign {
  id: string;
  brandName: string;
  distributorName: string;
  corporateColor: string;
  verifiedOem: boolean;
  title: string;
  subtitle: string;
  campaignType: BrandCampaignType;
  targetBrandFilter?: string; // e.g., 'Honda' (undefined = all brands)
  targetSegmentFilter?: BikeSegment; // e.g., 'Adventure'
  eligibilityLabel: string;
  startPoint: string;
  checkpoints: string[];
  dealerName: string;
  dealerCity: string;
  dealerCoords: LatLngPoint;
  waypoints: LatLngPoint[];
  distanceKm: number;
  dateTime: string;
  rewardType: BrandRewardType;
  rewardTitle: string;
  factoryBadgeName: string;
  factoryBadgeEmblem: AchievementEmblem;
  totalQuota: number;
  remainingQuota: number;
  budgetTl: number;
  coverImageUrl: string;
  pushedRidersCount?: number;
}

export interface BrandRewardCertificate {
  id: string;
  campaignId: string;
  brandName: string;
  distributorName: string;
  corporateColor: string;
  campaignTitle: string;
  dealerName: string;
  dealerCity: string;
  rewardTitle: string;
  factoryBadgeName: string;
  factoryBadgeEmblem: AchievementEmblem;
  certificateQrCode: string;
  wonRank: number;
  totalQuota: number;
  gpsVerified: boolean;
  antiCheatPassed: boolean;
  dealerCheckedIn: boolean;
  checkedInAt?: string;
  issuedAt: string;
}

export interface FactoryBadge {
  id: string;
  campaignId: string;
  brandName: string;
  corporateColor: string;
  badgeName: string;
  emblem: AchievementEmblem;
  dealerName: string;
  earnedAt: string;
}

export interface RiderProfile {
  id: string;
  username: string;
  fullName: string;
  city: string;
  avatarId: string;
  bikeId: string;
  bikeYear: number;
  totalKm: number;
  routesCount: number;
  level?: number;
  rankTitle?: string;
  ridingStyle: string;
  bio: string;
  online?: boolean;
  friendIds?: string[];
  privacySettings?: PrivacySettings;
}

export interface GroupAlbumPhoto {
  id: string;
  uploaderId: string;
  uploaderUsername: string;
  uploaderFullName: string;
  uploaderAvatarId: string;
  uploaderBikeLabel: string;
  imageUrl: string;
  caption: string;
  takenAt: string;
  likes: number;
  likedByMe: boolean;
  taggedUserIds: string[];
}

export interface SharedRideAlbum {
  id: string;
  routeId?: string;
  title: string;
  dateLabel: string;
  region: string;
  riderCount: number;
  totalPhotoCount: number;
  coverImageUrl: string;
  participantIds: string[];
  photos: GroupAlbumPhoto[];
}

export interface PostComment {
  id: string;
  authorUsername: string;
  text: string;
  timeAgo: string;
}

export interface FeedPost {
  id: string;
  authorId: string;
  authorUsername: string;
  authorFullName: string;
  authorAvatarId: string;
  authorBikeLabel: string;
  location: string;
  imageUrl: string;
  caption: string;
  likes: number;
  likedByMe: boolean;
  timeAgo: string;
  routeId?: string;
  comments: PostComment[];
}

export type RouteDifficulty = 'Virajlı' | 'Manzara' | 'Otoyol' | 'Off-road';

export type StopCategory = 'Kafe' | 'Manzara Noktası' | 'Kahvaltıcı' | 'Mola & Yakıt';

export interface LatLngPoint {
  lat: number;
  lng: number;
}

export interface ScannedVenueItem {
  id: string;
  name: string;
  category: 'Kafe' | 'Restoran' | 'Kahvaltıcı' | 'Motorcu Mağazası';
  distanceFromRouteKm: number; // <= 2.0 km
  isVulqMember: boolean;
  googlePhone: string;
  outreachChannel: 'in_app_push' | 'ai_whatsapp_sms';
  outreachMessage: string;
  sentAt: string;
  status: 'Bildirildi' | 'Kupon Yayınladı' | 'Davet Gönderildi';
}

export interface FlashCoupon {
  id: string;
  routeId: string;
  venueName: string;
  offerText: string;
  validTimeWindow: string;
  totalQuota: number;
  remainingQuota: number;
  couponCode: string;
  coords: LatLngPoint;
  createdAt: string;
  isNewAlert?: boolean;
}

export interface StopAdditionRequest {
  id: string;
  routeId: string;
  venueName: string;
  category: StopCategory;
  note: string;
  riderPerk: string;
  coords: LatLngPoint;
  requestedByStore: string;
  status: 'pending' | 'approved' | 'rejected';
  requestedAt: string;
}

export interface RouteStop {
  id: string;
  name: string;
  category: StopCategory;
  note: string;
  coords: LatLngPoint;
  isSponsored?: boolean;
  riderPerk?: string;
  rating?: number;
  ratingCount?: number;
  isVulqVerifiedStop?: boolean; // Auto-awarded when rating > 4.5
}

export interface RouteParticipant {
  id: string;
  username: string;
  fullName: string;
  avatarId: string;
  customAvatarUrl?: string;
  bikeLabel: string;
}

export interface RouteItem {
  id: string;
  title: string;
  region: string;
  startPoint: string;
  meetingPoint: string;
  dateTime: string;
  difficulty: RouteDifficulty;
  distanceKm: number;
  estimatedMinutes: number;
  isHiddenRoute: boolean;
  isVenueSponsoredRoute?: boolean;
  sponsorVenueName?: string;
  description: string;
  coverImageUrl: string;
  creatorId?: string;
  creatorUsername: string;
  waypoints: LatLngPoint[];
  stops: RouteStop[];
  participants: RouteParticipant[];
  scannedVenueCount?: number;
  scannedVenues?: ScannedVenueItem[];
  flashCoupons?: FlashCoupon[];
  pendingStopRequests?: StopAdditionRequest[];
}

export type MainTab = 'discover' | 'routes' | 'create' | 'chats' | 'garage';

export interface RouteRegionPreset {
  id: string;
  label: string;
  region: string;
  waypoints: LatLngPoint[];
  defaultDistanceKm: number;
  coverImageUrl: string;
}


