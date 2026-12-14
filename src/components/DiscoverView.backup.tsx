
import { useMemo, useState } from 'react';
import {
  BadgeCheck,
  Calendar,
  Check,
  Compass,
  Flame,
  Images,
  MapPin,
  MessageCircle,
  MessageSquare,
  Navigation,
  Send,
  ShoppingBag,
  Sparkles,
  Store,
  Tag,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { getBikeById } from '../data/motorcycles';
import type { TranslationDictionary } from '../i18n/translations';
import { triggerHaptic } from '../lib/nativeDevice';
import type {
  BrandCampaign,
  FeedPost,
  MerchantStore,
  RiderProfile,
  RouteItem,
  SharedRideAlbum,
  UserProfile,
} from '../types/motorota';
import { getSameBikeRiders, getTargetedOffersForBike } from '../utils/motorotaLogic';
import { AvatarBadge } from './AvatarBadge';
import { BrandArenaSection } from './BrandArenaSection';
import { RiderSearchBar } from './RiderSearchBar';
import { SafeImage } from './SafeImage';
import { SharedAlbumsSection } from './SharedAlbumsSection';
import type { SmartStoreTab } from './SmartStorePortalModal';

interface DiscoverViewProps {
  user: UserProfile;
  t: TranslationDictionary;
  riders: RiderProfile[];
  posts: FeedPost[];
  routes: RouteItem[];
  stores: MerchantStore[];
  brandCampaigns: BrandCampaign[];
  sharedAlbums: SharedRideAlbum[];
  onToggleFriend: (riderId: string) => void;
  onFriendButtonClick: (rider: RiderProfile) => void;
  onOpenRiderProfile: (riderId: string) => void;
  onToggleRouteBuddy: (riderId: string) => void;
  onToggleLike: (postId: string) => void;
  onAddComment: (postId: string, text: string) => void;
  onToggleAlbumPhotoLike: (albumId: string, photoId: string) => void;
  onAddPhotoToAlbum: (albumId: string, caption: string, imageUrl: string) => void;
  onOpenRoute: (routeId: string) => void;
  onStartGps: (route: RouteItem) => void;
  onStartBrandCampaignGps: (campaign: BrandCampaign) => void;
  onOpenBrandPartnerPortal: () => void;
  onOpenCertificateWallet: (campaignId: string) => void;
  onMessageRider: (rider: RiderProfile) => void;
  onClaimOffer: (offerId: string, couponCode: string) => void;
  onOpenStorePortal: (tab?: SmartStoreTab, routeId?: string | null, storeId?: string | null) => void;
  cartCount: number;
  onOpenCart: () => void;
}

type DiscoverTab = 'feed' | 'same-bike' | 'group-rides';
type FeedFilterMode = 'all' | 'albums';

export function DiscoverView({
  user,
  t,
  riders,
  posts,
  routes,
  stores,
  brandCampaigns,
  sharedAlbums,
  onToggleFriend,
  onFriendButtonClick,
  onOpenRiderProfile,
  onToggleRouteBuddy,
  onToggleLike,
  onAddComment,
  onToggleAlbumPhotoLike,
  onAddPhotoToAlbum,
  onOpenRoute,
  onStartGps,
  onStartBrandCampaignGps,
  onOpenBrandPartnerPortal,
  onOpenCertificateWallet,
  onMessageRider,
  onClaimOffer,
  onOpenStorePortal,
  cartCount,
  onOpenCart,
}: DiscoverViewProps) {
  const [activeTab, setActiveTab] = useState<DiscoverTab>('feed');
  const [feedFilter, setFeedFilter] = useState<FeedFilterMode>('all');
  const [openCommentPostId, setOpenCommentPostId] = useState<string | null>(null);
  const [commentDraft, setCommentDraft] = useState('');

  const userBike = getBikeById(user.bikeId);
  const { exactMatches, brandMatches } = useMemo(
    () => getSameBikeRiders(riders, user.bikeId),
    [riders, user.bikeId]
  );

  const targetedOffers = useMemo(
    () => getTargetedOffersForBike(user.bikeId),
    [user.bikeId]
  );

  function handleCommentSubmit(e: React.FormEvent, postId: string) {
    e.preventDefault();
    if (!commentDraft.trim()) return;
    onAddComment(postId, commentDraft.trim());
    setCommentDraft('');
  }

  function renderRiderCard(rider: RiderProfile, highlightExact = false) {
    const bike = getBikeById(rider.bikeId);
    const isFriend = user.friendIds.includes(rider.id);
    const isBuddy = user.routeBuddyIds.includes(rider.id);

    return (
      <article
        key={rider.id}
        className="rounded-2xl bg-[#141619] border border-white/8 p-4 flex flex-col justify-between gap-4"
      >
        <div className="space-y-3">
          <button
            type="button"
            onClick={() => onOpenRiderProfile(rider.id)}
            className="w-full text-left flex items-start gap-3 hover:opacity-90 transition-opacity cursor-pointer"
          >
            <div className="relative shrink-0">
              <AvatarBadge
                avatarId={rider.avatarId}
                name={rider.fullName}
                size="md"
                ring={highlightExact}
              />
              {rider.online && (
                <span
                  aria-label="Çevrimiçi"
                  className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 border-2 border-[#141619]"
                />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-base font-bold text-white truncate">
                  {rider.fullName}
                </h3>
                <span className="text-xs text-zinc-400 font-mono-num shrink-0">
                  {rider.bikeYear}
                </span>
              </div>
              <p className="text-xs text-zinc-400 truncate">
                @{rider.username} · {rider.city}
              </p>
              <p className="text-xs font-medium text-orange-400 mt-1 truncate">
                {bike.brand} {bike.model} · {bike.cc} cc
              </p>
            </div>
          </button>

          <p className="text-sm text-zinc-300 leading-relaxed">{rider.bio}</p>

          <div className="flex items-center gap-3 text-xs text-zinc-400 font-mono-num pt-1 border-t border-white/6">
            <span>{rider.totalKm.toLocaleString('tr-TR')} km</span>
            <span aria-hidden="true">·</span>
            <span>{rider.routesCount} rota</span>
            <span aria-hidden="true">·</span>
            <span className="font-sans truncate text-zinc-400">{rider.ridingStyle}</span>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          <button
            type="button"
            onClick={() => onToggleFriend(rider.id)}
            aria-label={
              isFriend ? `${rider.fullName} arkadaşlıktan çıkar` : `${rider.fullName} arkadaş ekle`
            }
            className={`min-h-[40px] px-2 rounded-xl text-[11px] font-semibold inline-flex items-center justify-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
              isFriend
                ? 'bg-[#22262E] text-white border border-white/12'
                : 'bg-[#1B1E24] hover:bg-[#242830] text-zinc-200 border border-white/10'
            }`}
          >
            {isFriend ? (
              <>
                <UserCheck className="w-3.5 h-3.5 text-orange-400 shrink-0" aria-hidden="true" />
                <span className="truncate">{t.friendsLabel}</span>
              </>
            ) : (
              <>
                <UserPlus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{t.addFriend}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => onToggleRouteBuddy(rider.id)}
            aria-label={
              isBuddy
                ? `${rider.fullName} rota arkadaşlığından çıkar`
                : `${rider.fullName} ile rota arkadaşı ol`
            }
            className={`min-h-[40px] px-2 rounded-xl text-[11px] font-semibold inline-flex items-center justify-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
              isBuddy
                ? 'bg-orange-500/18 text-orange-300 border border-orange-500/50'
                : 'bg-orange-500 hover:bg-orange-400 text-black'
            }`}
          >
            {isBuddy ? (
              <>
                <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">Rota Ark.</span>
              </>
            ) : (
              <>
                <Compass className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">Rota Ark. Ol</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => onMessageRider(rider)}
            aria-label={`${rider.fullName} ile sohbet başlat`}
            className="min-h-[40px] px-2 rounded-xl bg-[#1D222B] hover:bg-[#272D39] border border-white/10 text-[11px] font-semibold text-zinc-100 inline-flex items-center justify-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
          >
            <MessageSquare className="w-3.5 h-3.5 text-orange-400 shrink-0" aria-hidden="true" />
            <span>{t.messageRiderBtn}</span>
          </button>
        </div>
      </article>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Discover Header & Segmented Tabs */}
      <div className="flex flex-col gap-3">
        <div>
          <h1 className="font-display text-xl font-bold text-white">{t.discoverTitle}</h1>
          <p className="text-xs text-zinc-400 mt-0.5 truncate">
            {userBike.brand} {userBike.model} · {t.discoverSubtitle}
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Keşfet sekmeleri"
          className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#141619] border border-white/8"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'feed'}
            onClick={() => setActiveTab('feed')}
            className={`min-h-[40px] min-w-0 px-1.5 rounded-lg text-[11px] font-semibold truncate transition-colors cursor-pointer ${
              activeTab === 'feed'
                ? 'bg-orange-500 text-black'
                : 'text-zinc-300 hover:text-white'
            }`}
          >
            {t.tabFeed}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'same-bike'}
            onClick={() => setActiveTab('same-bike')}
            className={`min-h-[40px] min-w-0 px-1.5 rounded-lg text-[11px] font-semibold truncate transition-colors cursor-pointer ${
              activeTab === 'same-bike'
                ? 'bg-orange-500 text-black'
                : 'text-zinc-300 hover:text-white'
            }`}
          >
            {t.tabSameBike}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'group-rides'}
            onClick={() => setActiveTab('group-rides')}
            className={`min-h-[40px] min-w-0 px-1.5 rounded-lg text-[11px] font-semibold truncate transition-colors cursor-pointer ${
              activeTab === 'group-rides'
                ? 'bg-orange-500 text-black'
                : 'text-zinc-300 hover:text-white'
            }`}
          >
            {t.tabGroupRides}
          </button>
        </div>
      </div>

      {/* FAST RIDER DISCOVERY SEARCH BAR */}
      <RiderSearchBar
        riders={riders}
        friendIds={user.friendIds}
        pendingFriendIds={user.pendingFriendIds}
        testIdPrefix="discover"
        onSelectRiderProfile={(rider) => onOpenRiderProfile(rider.id)}
        onFriendButtonClick={onFriendButtonClick}
        onMessageRider={onMessageRider}
      />

      {/* PRESTIGIOUS OFFICIAL OEM BRAND ARENA SHOWCASE */}
      <BrandArenaSection
        campaigns={brandCampaigns}
        userBike={userBike}
        completedCampaignIds={user.brandCertificates.map((c) => c.campaignId)}
        onStartBrandCampaignGps={onStartBrandCampaignGps}
        onOpenBrandPartnerPortal={onOpenBrandPartnerPortal}
        onOpenCertificateWallet={onOpenCertificateWallet}
      />

      {/* SMART STORE & TARGETED BIKE DEALS BAND */}
      <section
        aria-label="Motoruna Özel Fırsatlar ve Mağaza Portalı"
        className="rounded-2xl bg-gradient-to-br from-[#1C150F] via-[#14161A] to-[#111317] border border-orange-500/30 p-4 sm:p-5 space-y-4"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-amber-400 inline-flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {userBike.brand} {userBike.model} Sahiplerine Özel
              </span>
            </p>
            <h2 className="font-display text-lg font-bold text-white mt-0.5">
              {t.offersBandTitle} & Dijital Ekipman Vitrinleri
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-testid="discover-open-marketplace-btn"
              onClick={() => onOpenStorePortal('directory')}
              className="min-h-[40px] px-3 rounded-xl bg-[#1D2027] hover:bg-[#272C36] border border-white/12 text-xs font-semibold text-zinc-100 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Store className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
              <span>Ekipman Pazaryeri ({stores.length})</span>
            </button>
            <button
              type="button"
              data-testid="discover-open-cart-btn"
              onClick={onOpenCart}
              className="min-h-[40px] px-3 rounded-xl bg-orange-500/15 hover:bg-orange-500/25 border border-orange-500/45 text-xs font-bold text-orange-300 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sepet{cartCount > 0 ? ` (${cartCount})` : ''}</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenStorePortal('campaign')}
              className="min-h-[40px] px-3.5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-400 hover:from-orange-400 hover:to-amber-300 text-black text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Mağazanı Aç & Sponsor Ol</span>
            </button>
          </div>
        </div>

        <div className="flex gap-3 overflow-x-auto pb-1 snap-x snap-mandatory">
          {targetedOffers.map((offer) => {
            const claimed = user.claimedOfferIds.includes(offer.id);
            return (
              <article
                key={offer.id}
                className="snap-start shrink-0 w-[82%] max-w-[300px] rounded-xl bg-[#0E1014] border border-white/8 p-3.5 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="text-zinc-400 truncate">{offer.partner}</span>
                    <span className="font-mono-num font-bold text-orange-400 shrink-0">
                      {offer.discountLabel}
                    </span>
                  </div>
                  <h3 className="text-xs sm:text-sm font-bold text-white leading-snug">
                    {offer.title}
                  </h3>
                  <p className="text-[11px] text-zinc-400 line-clamp-2">{offer.subtitle}</p>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/8">
                  <span className="font-mono-num text-[11px] font-semibold text-amber-300">
                    {claimed ? offer.couponCode : `Son: ${offer.validUntil}`}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('success');
                      onClaimOffer(offer.id, offer.couponCode);
                    }}
                    className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                      claimed
                        ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/40'
                        : 'bg-orange-500 hover:bg-orange-400 text-black'
                    }`}
                  >
                    {claimed ? t.couponClaimed : t.claimCoupon}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* TAB 1: INSTAGRAM-STYLE SOCIAL FEED & SHARED GROUP ALBUMS */}
      {activeTab === 'feed' && (
        <div className="space-y-5">
          {/* Feed Filter Tabs: Tüm Akış vs Ortak Grup & Sürüş Albümleri */}
          <div
            role="tablist"
            aria-label="Sosyal akış filtreleri"
            className="grid grid-cols-2 p-1 rounded-2xl bg-[#141619] border border-white/8 max-w-xl"
          >
            <button
              type="button"
              role="tab"
              data-testid="feed-filter-all"
              aria-selected={feedFilter === 'all'}
              onClick={() => {
                triggerHaptic('light');
                setFeedFilter('all');
              }}
              className={`min-h-[42px] px-3 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                feedFilter === 'all'
                  ? 'bg-orange-500 text-black'
                  : 'text-zinc-300 hover:text-white'
              }`}
            >
              <Flame className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="truncate">Tüm Akış</span>
            </button>
            <button
              type="button"
              role="tab"
              data-testid="feed-filter-albums"
              aria-selected={feedFilter === 'albums'}
              onClick={() => {
                triggerHaptic('light');
                setFeedFilter('albums');
              }}
              className={`min-h-[42px] px-3 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                feedFilter === 'albums'
                  ? 'bg-orange-500 text-black'
                  : 'text-zinc-300 hover:text-white'
              }`}
            >
              <Images className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="truncate">Ortak Grup & Sürüş Albümleri</span>
            </button>
          </div>

          {feedFilter === 'albums' ? (
            <SharedAlbumsSection
              albums={sharedAlbums}
              user={user}
              riders={riders}
              onToggleAlbumPhotoLike={onToggleAlbumPhotoLike}
              onAddPhotoToAlbum={onAddPhotoToAlbum}
              onOpenRiderProfile={onOpenRiderProfile}
              onOpenRoute={onOpenRoute}
            />
          ) : (
            <div className="flex flex-col gap-5">
              {/* Posts column */}
              <div className="space-y-5">
                {posts.map((post) => {
                  const linkedRoute = post.routeId
                    ? routes.find((r) => r.id === post.routeId)
                    : undefined;
                  const commentsOpen = openCommentPostId === post.id;
                  const canOpenAuthor =
                    post.authorId !== user.id && riders.some((r) => r.id === post.authorId);

                  return (
                    <article
                      key={post.id}
                      className="rounded-2xl bg-[#141619] border border-white/8 overflow-hidden"
                    >
                      {/* Author Header */}
                      <div className="flex items-center justify-between gap-3 px-4 py-3.5">
                        {canOpenAuthor ? (
                          <button
                            type="button"
                            data-testid={`post-author-btn-${post.id}`}
                            onClick={() => onOpenRiderProfile(post.authorId)}
                            className="flex items-center gap-3 min-w-0 text-left hover:opacity-90 transition-opacity cursor-pointer"
                          >
                            <AvatarBadge
                              avatarId={post.authorAvatarId}
                              name={post.authorFullName}
                              size="sm"
                              ring
                            />
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 text-sm">
                                <span className="font-semibold text-white hover:text-orange-400 transition-colors truncate">
                                  {post.authorUsername}
                                </span>
                                <span className="text-zinc-500" aria-hidden="true">
                                  ·
                                </span>
                                <span className="text-xs text-zinc-400 whitespace-nowrap">
                                  {post.timeAgo}
                                </span>
                              </div>
                              <p className="text-xs text-zinc-400 truncate">
                                {post.location} ·{' '}
                                <span className="text-orange-400">{post.authorBikeLabel}</span>
                              </p>
                            </div>
                          </button>
                        ) : (
                          <div className="flex items-center gap-3 min-w-0">
                            <AvatarBadge
                              avatarId={post.authorAvatarId}
                              customAvatarUrl={
                                post.authorId === user.id ? user.customAvatarUrl : undefined
                              }
                              name={post.authorFullName}
                              size="sm"
                            />
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 text-sm">
                                <span className="font-semibold text-white truncate">
                                  {post.authorUsername}
                                </span>
                                <span className="text-zinc-500" aria-hidden="true">
                                  ·
                                </span>
                                <span className="text-xs text-zinc-400 whitespace-nowrap">
                                  {post.timeAgo}
                                </span>
                              </div>
                              <p className="text-xs text-zinc-400 truncate">
                                {post.location} ·{' '}
                                <span className="text-orange-400">{post.authorBikeLabel}</span>
                              </p>
                            </div>
                          </div>
                        )}

                        {linkedRoute && (
                          <button
                            type="button"
                            onClick={() => onOpenRoute(linkedRoute.id)}
                            className="min-h-[38px] px-3 rounded-lg bg-[#1D2026] hover:bg-[#262A32] text-xs font-medium text-zinc-200 inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                          >
                            <MapPin className="w-3.5 h-3.5 text-orange-400" aria-hidden="true" />
                            <span>{t.viewRoute}</span>
                          </button>
                        )}
                      </div>

                      {/* Photo */}
                      <div className="relative aspect-[4/3] bg-[#0B0C0E]">
                        <SafeImage
                          src={post.imageUrl}
                          alt={post.caption}
                          fallbackTitle={post.location}
                          className="w-full h-full object-cover"
                        />
                      </div>

                      {/* Actions & Caption */}
                      <div className="p-4 space-y-3">
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-4">
                            <button
                              type="button"
                              onClick={() => {
                                triggerHaptic('light');
                                onToggleLike(post.id);
                              }}
                              aria-label={post.likedByMe ? 'Beğeniyi kaldır' : 'Alevle beğen'}
                              className="min-h-[40px] inline-flex items-center gap-1.5 text-sm font-mono-num text-zinc-200 hover:text-orange-400 transition-colors cursor-pointer"
                            >
                              <Flame
                                className={`w-5 h-5 ${
                                  post.likedByMe
                                    ? 'fill-orange-500 text-orange-500'
                                    : 'text-zinc-300'
                                }`}
                                aria-hidden="true"
                              />
                              <span>{post.likes}</span>
                            </button>

                        <button
                          type="button"
                          onClick={() =>
                            setOpenCommentPostId(commentsOpen ? null : post.id)
                          }
                          aria-label="Yorumları aç"
                          className="min-h-[40px] inline-flex items-center gap-1.5 text-sm font-mono-num text-zinc-200 hover:text-white transition-colors cursor-pointer"
                        >
                          <MessageCircle className="w-5 h-5 text-zinc-300" aria-hidden="true" />
                          <span>{post.comments.length}</span>
                        </button>
                      </div>

                      {linkedRoute && (
                        <button
                          type="button"
                          onClick={() => onStartGps(linkedRoute)}
                          className="min-h-[38px] px-3 rounded-lg text-xs font-semibold text-orange-400 hover:bg-orange-500/10 inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <Navigation className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{t.rideWithGps}</span>
                        </button>
                      )}
                    </div>

                    <p className="text-sm text-zinc-200 leading-relaxed">
                      <span className="font-semibold text-white mr-1.5">
                        {post.authorUsername}
                      </span>
                      {post.caption}
                    </p>

                    {(post.comments.length > 0 || commentsOpen) && (
                      <div className="pt-2 border-t border-white/6 space-y-2.5">
                        {post.comments.map((c) => (
                          <p key={c.id} className="text-xs text-zinc-300 leading-relaxed">
                            <span className="font-semibold text-white mr-1.5">
                              {c.authorUsername}
                            </span>
                            {c.text}
                            <span className="text-zinc-500 ml-2">{c.timeAgo}</span>
                          </p>
                        ))}

                        {commentsOpen && (
                          <form
                            onSubmit={(e) => handleCommentSubmit(e, post.id)}
                            className="flex items-center gap-2 pt-1"
                          >
                            <input
                              type="text"
                              aria-label="Yorum yaz"
                              placeholder="Yorum ekle..."
                              value={commentDraft}
                              onChange={(e) => setCommentDraft(e.target.value)}
                              className="flex-1 h-10 px-3 rounded-xl bg-[#0D0F12] border border-white/10 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-orange-500"
                            />
                            <button
                              type="submit"
                              aria-label="Yorumu gönder"
                              className="w-10 h-10 rounded-xl bg-orange-500 hover:bg-orange-400 text-black flex items-center justify-center cursor-pointer shrink-0"
                            >
                              <Send className="w-4 h-4" />
                            </button>
                          </form>
                        )}
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>

          {/* Side Column: Verified Partner Stores, Upcoming Group Rides & Same Bike Teaser */}
          <aside className="space-y-4">
            {/* Verified Equipment Stores Teaser */}
            <section className="rounded-2xl bg-[#141619] border border-amber-500/30 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-bold text-white flex items-center gap-1.5">
                  <Store className="w-4 h-4 text-amber-400" aria-hidden="true" />
                  <span>Doğrulanmış Mağazalar</span>
                </h2>
                <button
                  type="button"
                  onClick={() => onOpenStorePortal('directory')}
                  className="text-xs font-medium text-orange-400 hover:text-orange-300 cursor-pointer"
                >
                  Vitrinler
                </button>
              </div>
              <div className="divide-y divide-white/6">
                {stores.slice(0, 3).map((store) => (
                  <button
                    key={store.id}
                    type="button"
                    onClick={() => onOpenStorePortal('directory', null, store.id)}
                    className="w-full py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3 text-left hover:opacity-90 cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded-lg bg-orange-500/15 border border-orange-500/40 flex items-center justify-center text-xs font-bold text-orange-300 shrink-0">
                        {store.logoInitials}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-white flex items-center gap-1 truncate">
                          <span className="truncate">{store.name}</span>
                          {store.verifiedBusiness && (
                            <BadgeCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          )}
                        </p>
                        <p className="text-[11px] text-zinc-400 truncate">
                          {store.city} · {store.products.length} vitrin ürünü
                        </p>
                      </div>
                    </div>
                    <span className="text-[11px] font-semibold text-orange-400 shrink-0">
                      Gez →
                    </span>
                  </button>
                ))}
              </div>
            </section>

            {/* Upcoming Group Rides */}
            <section className="rounded-2xl bg-[#141619] border border-white/8 p-4 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-bold text-white">
                  Yaklaşan Grup Sürüşleri
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('group-rides')}
                  className="text-xs font-medium text-orange-400 hover:text-orange-300 cursor-pointer"
                >
                  Tümü
                </button>
              </div>

              <div className="divide-y divide-white/6">
                {routes.slice(0, 3).map((route) => (
                  <div key={route.id} className="py-3 first:pt-0 last:pb-0 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs text-orange-400 font-medium">
                          {route.dateTime} · {route.difficulty}
                        </p>
                        <button
                          type="button"
                          onClick={() => onOpenRoute(route.id)}
                          className="text-left font-display text-sm font-bold text-white hover:text-orange-400 transition-colors cursor-pointer line-clamp-1 mt-0.5"
                        >
                          {route.title}
                        </button>
                      </div>
                      <span className="text-xs font-mono-num text-zinc-400 shrink-0">
                        {route.distanceKm} km
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs text-zinc-400">
                      <span className="truncate">{route.meetingPoint}</span>
                      <span className="font-mono-num shrink-0 ml-2 text-zinc-300">
                        {route.participants.length} sürücü
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Same Bike Teaser */}
            <section className="rounded-2xl bg-[#141619] border border-white/8 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-bold text-white">
                  {t.tabSameBike}
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('same-bike')}
                  className="text-xs font-medium text-orange-400 hover:text-orange-300 cursor-pointer"
                >
                  Tümünü Gör
                </button>
              </div>
              <p className="text-xs text-zinc-400">
                Garajındaki{' '}
                <span className="text-white font-medium">
                  {userBike.brand} {userBike.model}
                </span>{' '}
                ile birebir aynı motora sahip {exactMatches.length} aktif sürücü.
              </p>

              <div className="space-y-2.5 pt-1">
                {exactMatches.slice(0, 2).map((rider) => (
                  <div
                    key={rider.id}
                    className="flex items-center justify-between gap-3 py-2 border-t border-white/6 first:border-t-0"
                  >
                    <button
                      type="button"
                      onClick={() => onOpenRiderProfile(rider.id)}
                      className="flex items-center gap-2.5 min-w-0 text-left hover:opacity-90 cursor-pointer"
                    >
                      <AvatarBadge avatarId={rider.avatarId} name={rider.fullName} size="sm" />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-white truncate">
                          {rider.fullName}
                        </p>
                        <p className="text-xs text-zinc-400 truncate">
                          {rider.city} · {rider.bikeYear}
                        </p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onMessageRider(rider)}
                      className="min-h-[34px] px-2.5 rounded-lg bg-[#1F232C] hover:bg-[#2A303B] text-xs font-semibold text-orange-300 shrink-0 cursor-pointer"
                    >
                      {t.messageRiderBtn}
                    </button>
                  </div>
                ))}
              </div>
            </section>
          </aside>
        </div>
          )}
        </div>
      )}

      {/* TAB 2: SAME MOTORCYCLE RIDERS */}
      {activeTab === 'same-bike' && (
        <div className="space-y-6">
          <div className="rounded-2xl bg-[#141619] border border-white/8 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-orange-400">Model Eşleşmesi Aktif</p>
              <h2 className="font-display text-xl font-bold text-white mt-0.5">
                {userBike.brand} {userBike.model} Sürücüleri
              </h2>
              <p className="text-sm text-zinc-400 mt-1">
                Aynı makineyi süren motorcularla arkadaş ol, mesajlaş ve birlikte hafta sonu
                rotalarına çık.
              </p>
            </div>
            <div className="text-left sm:text-right font-mono-num shrink-0">
              <p className="text-2xl font-bold text-white">{exactMatches.length}</p>
              <p className="text-xs text-zinc-400 font-sans">Aynı Model Sürücü</p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4">
            {exactMatches.map((r) => renderRiderCard(r, true))}
          </div>

          {brandMatches.length > 0 && (
            <div className="space-y-3 pt-2">
              <h3 className="font-display text-lg font-bold text-white">
                Diğer {userBike.brand} Sürücüleri
              </h3>
              <div className="grid grid-cols-1 gap-4">
                {brandMatches.map((r) => renderRiderCard(r, false))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: UPCOMING GROUP RIDES */}
      {activeTab === 'group-rides' && (
        <div className="grid grid-cols-1 gap-4">
          {routes.map((route) => {
            const isJoined = route.participants.some((p) => p.id === user.id);
            return (
              <article
                key={route.id}
                className="rounded-2xl bg-[#141619] border border-white/8 overflow-hidden flex flex-col"
              >
                <div className="relative h-44 bg-[#0B0C0E]">
                  <SafeImage
                    src={route.coverImageUrl}
                    alt={route.title}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent" />
                  <div className="absolute bottom-3 left-4 right-4">
                    <p className="text-xs text-orange-300 font-medium">
                      {route.isVenueSponsoredRoute
                        ? 'Mekan Sponsorlu Rota · '
                        : route.isHiddenRoute
                          ? 'Gizli Rota · '
                          : ''}
                      {route.difficulty} · {route.distanceKm} km
                    </p>
                    <h3 className="font-display text-lg font-bold text-white line-clamp-1 mt-0.5">
                      {route.title}
                    </h3>
                  </div>
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-2 text-xs text-zinc-300">
                    <p className="flex items-center gap-2">
                      <Calendar className="w-3.5 h-3.5 text-orange-400 shrink-0" aria-hidden="true" />
                      <span>{route.dateTime}</span>
                    </p>
                    <p className="flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 text-orange-400 shrink-0" aria-hidden="true" />
                      <span className="truncate">{route.meetingPoint}</span>
                    </p>
                    <p className="flex items-center gap-2">
                      <Users className="w-3.5 h-3.5 text-orange-400 shrink-0" aria-hidden="true" />
                      <span className="font-mono-num">
                        {route.participants.length} onaylı katılımcı
                        {isJoined ? ' (Sen de katılıyorsun)' : ''}
                      </span>
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenRoute(route.id)}
                      className="min-h-[42px] px-3 rounded-xl bg-[#1F232A] hover:bg-[#272C35] text-xs font-semibold text-white transition-colors cursor-pointer"
                    >
                      İncele & Katıl
                    </button>
                    <button
                      type="button"
                      onClick={() => onStartGps(route)}
                      className="min-h-[42px] px-3 rounded-xl bg-orange-500 hover:bg-orange-400 text-black text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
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
      )}
    </div>
  );
}
