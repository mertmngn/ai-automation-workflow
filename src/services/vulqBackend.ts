import type { RealtimeChannel } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase, toPostGisLineString, toPostGisPoint } from '../lib/supabase';
import { readSecurePreference, saveSecurePreference } from '../lib/nativeDevice';
import type {
  BrandCampaign,
  BrandRewardCertificate,
  ChatMessage,
  ChatThread,
  FactoryBadge,
  FeedPost,
  FlashCoupon,
  LatLngPoint,
  LeaderboardEntry,
  MerchantStore,
  RewardVoucher,
  RiderProfile,
  RouteItem,
  SponsoredBadge,
  StopAdditionRequest,
  StoreShowcaseProduct,
  UserProfile,
} from '../types/motorota';
import { createDefaultUserProfile } from '../data/catalog';
import { getBikeById } from '../data/motorcycles';

const LOCAL_CACHE_KEY = 'vulq_native_state_v2';

export interface LiveBuddyPosition {
  riderId: string;
  username: string;
  bikeLabel: string;
  lat: number;
  lng: number;
  speedKmh: number;
  updatedAt: number;
}

export interface HydratedAppData {
  profile: UserProfile | null;
  riders: RiderProfile[];
  leaderboard: LeaderboardEntry[];
  routes: RouteItem[];
  posts: FeedPost[];
  chats: ChatThread[];
  sponsoredBadges: SponsoredBadge[];
  stores: MerchantStore[];
  brandCampaigns: BrandCampaign[];
}

export interface CorridorEdgeFunctionResult {
  ok: boolean;
  detectedCount: number;
  inAppPushCount: number;
  externalOutreachCount: number;
  mode: 'supabase_edge_postgis' | 'local_corridor_engine';
}

/**
 * Formats an international dial code + local phone input into strict E.164 format (+90532...).
 */
export function toE164Phone(dialCode: string, localPhone: string): string {
  const cleanDial = dialCode.replace(/[^\d+]/g, '');
  const cleanLocal = localPhone.replace(/\D/g, '').replace(/^0+/, '');
  return `${cleanDial.startsWith('+') ? cleanDial : `+${cleanDial}`}${cleanLocal}`;
}

/**
 * Real Supabase Phone Auth (Twilio SMS OTP).
 * When VITE_SUPABASE_URL & VITE_SUPABASE_ANON_KEY are configured, dispatches a real SMS via Supabase Auth.
 */
export async function sendSupabasePhoneOtp(e164Phone: string): Promise<{
  ok: boolean;
  mode: 'supabase_twilio' | 'local_preview';
  error?: string;
}> {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: true, mode: 'local_preview' };
  }

  try {
    const { error } = await supabase.auth.signInWithOtp({ phone: e164Phone });
    if (error) {
      return { ok: false, mode: 'supabase_twilio', error: error.message };
    }
    return { ok: true, mode: 'supabase_twilio' };
  } catch (err) {
    return {
      ok: false,
      mode: 'supabase_twilio',
      error: err instanceof Error ? err.message : 'SMS gönderilemedi.',
    };
  }
}

/**
 * Verifies the 6-digit SMS OTP code via Supabase Auth and returns the authenticated user ID.
 */
export async function verifySupabasePhoneOtp(
  e164Phone: string,
  token: string
): Promise<{
  ok: boolean;
  userId?: string;
  mode: 'supabase_twilio' | 'local_preview';
  error?: string;
}> {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: true, userId: `rider-${e164Phone.replace(/\D/g, '').slice(-8)}`, mode: 'local_preview' };
  }

  try {
    const { data, error } = await supabase.auth.verifyOtp({
      phone: e164Phone,
      token,
      type: 'sms',
    });
    if (error || !data.user) {
      return {
        ok: false,
        mode: 'supabase_twilio',
        error: error?.message || 'Doğrulama kodu geçersiz.',
      };
    }
    return { ok: true, userId: data.user.id, mode: 'supabase_twilio' };
  } catch (err) {
    return {
      ok: false,
      mode: 'supabase_twilio',
      error: err instanceof Error ? err.message : 'OTP doğrulaması başarısız.',
    };
  }
}

export async function getActiveAuthUserId(): Promise<string | null> {
  if (!isSupabaseConfigured || !supabase) return null;
  try {
    const { data } = await supabase.auth.getSession();
    return data.session?.user?.id ?? null;
  } catch {
    return null;
  }
}

export async function signOutVulq(): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    try {
      await supabase.auth.signOut();
    } catch {
      // Ignore sign-out errors
    }
  }
}

/**
 * Uploads a Data URL (from @capacitor/camera) to Supabase Storage ('ride-photos' or 'avatars').
 * Falls back cleanly to the captured Data URL if Supabase env vars aren't configured yet.
 */
export async function uploadImageToSupabaseStorage(
  dataUrl: string,
  bucket: 'ride-photos' | 'avatars' | 'merchant-assets',
  userId: string
): Promise<string> {
  if (!isSupabaseConfigured || !supabase || !dataUrl.startsWith('data:')) {
    return dataUrl;
  }

  try {
    const res = await fetch(dataUrl);
    const blob = await res.blob();
    const ext = blob.type.includes('png') ? 'png' : 'jpg';
    const filePath = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

    const { error } = await supabase.storage.from(bucket).upload(filePath, blob, {
      contentType: blob.type || 'image/jpeg',
      upsert: false,
    });
    if (error) {
      return dataUrl;
    }

    const { data: pub } = supabase.storage.from(bucket).getPublicUrl(filePath);
    return pub.publicUrl || dataUrl;
  } catch {
    return dataUrl;
  }
}

/**
 * Persists device Push Notification token (APNs / FCM) to profiles table.
 */
export async function registerPushTokenInSupabase(
  userId: string,
  token: string,
  platform: 'ios' | 'android'
): Promise<void> {
  if (!isSupabaseConfigured || !supabase) return;
  try {
    await supabase
      .from('profiles')
      .update({ push_token: token, push_platform: platform })
      .eq('id', userId);
  } catch {
    // Ignore background token sync errors
  }
}

/**
 * Upserts the rider profile in Supabase `profiles` table.
 */
export async function upsertProfileInSupabase(profile: UserProfile): Promise<void> {
  if (!isSupabaseConfigured || !supabase) return;
  try {
    await supabase.from('profiles').upsert({
      id: profile.id,
      language: profile.language,
      phone: profile.phone || null,
      username: profile.username,
      full_name: profile.fullName,
      city: profile.city,
      bio: profile.bio,
      avatar_id: profile.avatarId,
      custom_avatar_url: profile.customAvatarUrl ?? null,
      bike_id: profile.bikeId,
      bike_year: profile.bikeYear,
      total_km: profile.totalKm,
      level: profile.level,
      rank_title: profile.rankTitle,
      xp_current: profile.xpCurrent,
      xp_next_level: profile.xpNextLevel,
      star_rating: profile.starRating,
      leaderboard_points: profile.leaderboardPoints,
      is_pro: profile.isPro,
      pro_plan: profile.proPlan,
      owned_theme_ids: profile.ownedThemeIds,
      active_theme_id: profile.activeThemeId,
      owned_badge_ids: profile.ownedBadgeIds,
      active_badge_id: profile.activeBadgeId,
      friend_ids: profile.friendIds,
      pending_friend_ids: profile.pendingFriendIds,
      privacy_settings: profile.privacySettings,
      updated_at: new Date().toISOString(),
    });
  } catch {
    // Sanitized client failure; state stays synced locally
  }
}

/**
 * Fetches all real backend tables from Supabase PostgreSQL (profiles, routes, merchants, badges, chats, posts).
 */
export async function fetchAllFromSupabase(currentUserId: string): Promise<HydratedAppData | null> {
  if (!isSupabaseConfigured || !supabase) return null;

  try {
    const [
      profilesRes,
      routesRes,
      merchantsRes,
      badgesRes,
      postsRes,
      roomsRes,
      userBadgesRes,
      brandCampaignsRes,
      brandEntriesRes,
    ] = await Promise.all([
      supabase.from('profiles').select('*').order('leaderboard_points', { ascending: false }).limit(50),
      supabase
        .from('routes')
        .select('*, route_participants(*), flash_coupons(*), stop_addition_requests(*)')
        .order('created_at', { ascending: false })
        .limit(40),
      supabase.from('merchants').select('*, merchant_products(*)').order('created_at', { ascending: false }),
      supabase.from('badges').select('*').order('created_at', { ascending: false }),
      supabase.from('posts').select('*, post_comments(*)').order('created_at', { ascending: false }).limit(40),
      supabase.from('chat_rooms').select('*, messages(*)').order('created_at', { ascending: false }).limit(30),
      supabase.from('user_badges').select('*, badges(*)').eq('user_id', currentUserId),
      supabase.from('brand_campaigns').select('*').order('created_at', { ascending: false }).limit(30),
      supabase
        .from('brand_campaign_entries')
        .select('*, brand_campaigns(*)')
        .eq('user_id', currentUserId),
    ]);

    const profileRows = profilesRes.data ?? [];
    const profileMap = new Map<string, Record<string, unknown>>();
    for (const row of profileRows) {
      profileMap.set(String(row.id), row as Record<string, unknown>);
    }

    const myRow = profileMap.get(currentUserId);
    const vouchers: RewardVoucher[] = (userBadgesRes.data ?? []).map((ub: Record<string, unknown>) => {
      const b = (ub.badges ?? {}) as Record<string, unknown>;
      return {
        id: String(ub.id),
        badgeId: String(ub.badge_id),
        badgeTitle: String(b.title ?? 'Sponsorlu Ödül'),
        sponsorName: String(b.sponsor_name ?? 'VULQ Partner'),
        sponsorLogoInitials: String(b.sponsor_logo_initials ?? 'VQ'),
        sponsorLogoUrl: b.sponsor_logo_url ? String(b.sponsor_logo_url) : undefined,
        rewardTitle: String(b.reward_title ?? 'Ekipman Ödülü'),
        couponCode: String(ub.coupon_code),
        expiresAt: String(b.expires_at ?? '31 Aralık 2026'),
        wonRank: Number(ub.won_rank ?? 1),
        totalQuota: Number(b.total_quota ?? 10),
        claimedAt: new Date(String(ub.claimed_at ?? Date.now())).toLocaleDateString('tr-TR'),
      };
    });

    const brandCampaigns: BrandCampaign[] = (brandCampaignsRes.data ?? []).map(
      (bc: Record<string, unknown>) => {
        const type = (bc.campaign_type as BrandCampaign['campaignType']) || 'open_showcase';
        const targetBrand = bc.target_brand_filter ? String(bc.target_brand_filter) : undefined;
        const targetSeg = bc.target_segment_filter
          ? (String(bc.target_segment_filter) as BrandCampaign['targetSegmentFilter'])
          : undefined;
        return {
          id: String(bc.id),
          brandName: String(bc.brand_name),
          distributorName: String(bc.distributor_name || `${bc.brand_name} Türkiye`),
          corporateColor: String(bc.corporate_color || '#0057FF'),
          verifiedOem: Boolean(bc.verified_oem ?? true),
          title: String(bc.title),
          subtitle: String(bc.subtitle ?? ''),
          campaignType: type,
          targetBrandFilter: targetBrand,
          targetSegmentFilter: targetSeg,
          eligibilityLabel:
            type === 'brand_loyalty'
              ? `Sadece ${targetBrand ?? bc.brand_name} Sahiplerine Özel`
              : type === 'segment_exclusive'
                ? `${targetSeg ?? 'Adventure'} Segmentine Özel`
                : 'Tüm Markalara Açık',
          startPoint: String(bc.start_point),
          checkpoints: (bc.checkpoints as string[]) ?? [],
          dealerName: String(bc.dealer_name),
          dealerCity: String(bc.dealer_city),
          dealerCoords: ((bc.waypoints as LatLngPoint[])?.slice(-1)[0] ?? {
            lat: 40.9355,
            lng: 29.1322,
          }),
          waypoints: (bc.waypoints as LatLngPoint[]) ?? [],
          distanceKm: Number(bc.distance_km ?? 80),
          dateTime: String(bc.date_time || 'Cumartesi · 09:00'),
          rewardType: (bc.reward_type as BrandCampaign['rewardType']) || 'oem_gear',
          rewardTitle: String(bc.reward_title),
          factoryBadgeName: String(bc.factory_badge_name),
          factoryBadgeEmblem:
            (bc.factory_badge_emblem as BrandCampaign['factoryBadgeEmblem']) || 'curves',
          totalQuota: Number(bc.total_quota ?? 25),
          remainingQuota: Number(bc.remaining_quota ?? 0),
          budgetTl: Number(bc.budget_tl ?? 0),
          coverImageUrl: String(bc.cover_image_url ?? ''),
        };
      }
    );

    const brandCertificates: BrandRewardCertificate[] = [];
    const factoryBadges: FactoryBadge[] = [];

    for (const entry of (brandEntriesRes.data ?? []) as Record<string, unknown>[]) {
      const camp = (entry.brand_campaigns ?? {}) as Record<string, unknown>;
      const cert: BrandRewardCertificate = {
        id: String(entry.id),
        campaignId: String(entry.campaign_id),
        brandName: String(camp.brand_name ?? 'OEM'),
        distributorName: String(camp.distributor_name ?? ''),
        corporateColor: String(camp.corporate_color ?? '#0057FF'),
        campaignTitle: String(camp.title ?? 'Resmi Marka Sürüşü'),
        dealerName: String(camp.dealer_name ?? 'Yetkili Bayi'),
        dealerCity: String(camp.dealer_city ?? ''),
        rewardTitle: String(camp.reward_title ?? ''),
        factoryBadgeName: String(camp.factory_badge_name ?? 'Fabrika Rozeti'),
        factoryBadgeEmblem:
          (camp.factory_badge_emblem as BrandRewardCertificate['factoryBadgeEmblem']) || 'curves',
        certificateQrCode: String(entry.certificate_qr_code),
        wonRank: Number(entry.won_rank ?? 1),
        totalQuota: Number(camp.total_quota ?? 25),
        gpsVerified: Boolean(entry.gps_verified),
        antiCheatPassed: Boolean(entry.anti_cheat_passed),
        dealerCheckedIn: Boolean(entry.dealer_checked_in),
        checkedInAt: entry.dealer_checked_in_at
          ? new Date(String(entry.dealer_checked_in_at)).toLocaleTimeString('tr-TR', {
              hour: '2-digit',
              minute: '2-digit',
            })
          : undefined,
        issuedAt: new Date(String(entry.created_at ?? Date.now())).toLocaleDateString('tr-TR'),
      };
      brandCertificates.push(cert);
      if (Boolean(entry.factory_badge_awarded)) {
        factoryBadges.push({
          id: `fb-${entry.id}`,
          campaignId: cert.campaignId,
          brandName: cert.brandName,
          corporateColor: cert.corporateColor,
          badgeName: cert.factoryBadgeName,
          emblem: cert.factoryBadgeEmblem,
          dealerName: cert.dealerName,
          earnedAt: cert.issuedAt,
        });
      }
    }

    const profile: UserProfile | null = myRow
      ? createDefaultUserProfile({
          id: String(myRow.id),
          language: (myRow.language as UserProfile['language']) || 'tr',
          phone: String(myRow.phone ?? ''),
          username: String(myRow.username ?? 'vulq_rider'),
          fullName: String(myRow.full_name ?? ''),
          city: String(myRow.city ?? ''),
          bio: String(myRow.bio ?? ''),
          avatarId: String(myRow.avatar_id ?? 'av-amber'),
          customAvatarUrl: myRow.custom_avatar_url ? String(myRow.custom_avatar_url) : undefined,
          bikeId: String(myRow.bike_id ?? 'yamaha-mt09'),
          bikeYear: Number(myRow.bike_year ?? 2024),
          totalKm: Number(myRow.total_km ?? 0),
          level: Number(myRow.level ?? 1),
          rankTitle: String(myRow.rank_title ?? 'Çaylak Sürücü'),
          xpCurrent: Number(myRow.xp_current ?? 0),
          xpNextLevel: Number(myRow.xp_next_level ?? 500),
          starRating: Number(myRow.star_rating ?? 5),
          leaderboardPoints: Number(myRow.leaderboard_points ?? 0),
          isPro: Boolean(myRow.is_pro),
          proPlan: (myRow.pro_plan as UserProfile['proPlan']) || 'monthly',
          ownedThemeIds: (myRow.owned_theme_ids as string[]) ?? ['theme-carbon-studio'],
          activeThemeId: String(myRow.active_theme_id ?? 'theme-carbon-studio'),
          ownedBadgeIds: (myRow.owned_badge_ids as string[]) ?? [],
          activeBadgeId: myRow.active_badge_id ? String(myRow.active_badge_id) : null,
          claimedSponsoredBadgeIds: vouchers.map((v) => v.badgeId),
          rewardsWallet: vouchers,
          brandCertificates,
          factoryBadges,
          friendIds: (myRow.friend_ids as string[]) ?? [],
          pendingFriendIds: (myRow.pending_friend_ids as string[]) ?? [],
          privacySettings: (myRow.privacy_settings as UserProfile['privacySettings']) ?? {
            showFriendsList: true,
            allowGroupAlbumTagging: true,
            friendsOnlyMessages: false,
          },
        })
      : null;

    const riders: RiderProfile[] = profileRows
      .filter((r) => String(r.id) !== currentUserId)
      .map((r) => ({
        id: String(r.id),
        username: String(r.username ?? 'rider'),
        fullName: String(r.full_name ?? r.username ?? 'Sürücü'),
        city: String(r.city ?? ''),
        avatarId: String(r.avatar_id ?? 'av-amber'),
        bikeId: String(r.bike_id ?? 'yamaha-mt-09'),
        bikeYear: Number(r.bike_year ?? 2024),
        totalKm: Number(r.total_km ?? 0),
        routesCount: 0,
        level: Number(r.level ?? 1),
        rankTitle: String(r.rank_title ?? 'Sürücü'),
        ridingStyle: 'Viraj & Touring',
        bio: String(r.bio ?? ''),
        online: true,
        friendIds: (r.friend_ids as string[]) ?? [],
        privacySettings: (r.privacy_settings as UserProfile['privacySettings']) ?? {
          showFriendsList: true,
          allowGroupAlbumTagging: true,
          friendsOnlyMessages: false,
        },
      }));

    const leaderboard: LeaderboardEntry[] = profileRows.map((r) => {
      const bike = getBikeById(String(r.bike_id ?? 'yamaha-mt09'));
      return {
        id: String(r.id),
        username: String(r.username ?? 'rider'),
        fullName: String(r.full_name ?? r.username ?? 'Sürücü'),
        avatarId: String(r.avatar_id ?? 'av-amber'),
        bikeLabel: `${bike.brand} ${bike.model}`,
        stars: Number(r.star_rating ?? 5),
        points: Number(r.leaderboard_points ?? 0),
        level: Number(r.level ?? 1),
        rankTitle: String(r.rank_title ?? 'Sürücü'),
        isCurrentUser: String(r.id) === currentUserId,
      };
    });

    const routes: RouteItem[] = (routesRes.data ?? []).map((r: Record<string, unknown>) => {
      const participants = ((r.route_participants as Record<string, unknown>[]) ?? []).map((rp) => {
        const p = profileMap.get(String(rp.user_id));
        const bike = getBikeById(String(p?.bike_id ?? 'yamaha-mt09'));
        return {
          id: String(rp.user_id),
          username: String(p?.username ?? 'rider'),
          fullName: String(p?.full_name ?? 'Sürücü'),
          avatarId: String(p?.avatar_id ?? 'av-amber'),
          bikeLabel: `${bike.brand} ${bike.model}`,
        };
      });

      const flashCoupons: FlashCoupon[] = ((r.flash_coupons as Record<string, unknown>[]) ?? []).map(
        (fc) => ({
          id: String(fc.id),
          routeId: String(fc.route_id),
          venueName: String(fc.venue_name),
          offerText: String(fc.offer_text),
          validTimeWindow: String(fc.valid_time_window),
          totalQuota: Number(fc.total_quota),
          remainingQuota: Number(fc.remaining_quota),
          couponCode: String(fc.coupon_code),
          coords: ((r.waypoints as LatLngPoint[])?.[0] ?? { lat: 37.8579, lng: 27.261 }),
          createdAt: new Date(String(fc.created_at ?? Date.now())).toLocaleTimeString('tr-TR', {
            hour: '2-digit',
            minute: '2-digit',
          }),
          isNewAlert: true,
        })
      );

      const pendingStopRequests: StopAdditionRequest[] = (
        (r.stop_addition_requests as Record<string, unknown>[]) ?? []
      ).map((sr) => ({
        id: String(sr.id),
        routeId: String(sr.route_id),
        venueName: String(sr.venue_name),
        category: sr.category as StopAdditionRequest['category'],
        note: String(sr.note ?? ''),
        riderPerk: String(sr.rider_perk ?? ''),
        coords: ((r.waypoints as LatLngPoint[])?.[0] ?? { lat: 37.8579, lng: 27.261 }),
        requestedByStore: String(sr.requested_by_store),
        status: sr.status as StopAdditionRequest['status'],
        requestedAt: new Date(String(sr.created_at ?? Date.now())).toLocaleTimeString('tr-TR', {
          hour: '2-digit',
          minute: '2-digit',
        }),
      }));

      return {
        id: String(r.id),
        title: String(r.title),
        region: String(r.region),
        startPoint: String(r.start_point),
        meetingPoint: String(r.meeting_point),
        dateTime: String(r.date_time),
        difficulty: r.difficulty as RouteItem['difficulty'],
        distanceKm: Number(r.distance_km),
        estimatedMinutes: Number(r.estimated_minutes),
        isHiddenRoute: Boolean(r.is_hidden_route),
        isVenueSponsoredRoute: Boolean(r.is_venue_sponsored_route),
        sponsorVenueName: r.sponsor_venue_name ? String(r.sponsor_venue_name) : undefined,
        description: String(r.description ?? ''),
        coverImageUrl: String(r.cover_image_url ?? ''),
        creatorId: String(r.creator_id),
        creatorUsername: String(r.creator_username),
        waypoints: (r.waypoints as LatLngPoint[]) ?? [],
        stops: (r.stops as RouteItem['stops']) ?? [],
        participants,
        scannedVenueCount: Number(r.scanned_venue_count ?? 0),
        flashCoupons,
        pendingStopRequests,
      };
    });

    const stores: MerchantStore[] = (merchantsRes.data ?? []).map((m: Record<string, unknown>) => ({
      id: String(m.id),
      name: String(m.name),
      city: String(m.city),
      address: String(m.address),
      logoInitials: String(m.logo_initials ?? 'VQ'),
      logoUrl: m.logo_url ? String(m.logo_url) : undefined,
      taxNumber: String(m.tax_number ?? ''),
      verifiedBusiness: Boolean(m.verified_business),
      totalGiftContributionTl: Number(m.total_gift_contribution_tl ?? 0),
      escrowBalanceTl: Number(m.escrow_balance_tl ?? 0),
      isUserOwned: String(m.owner_id ?? '') === currentUserId,
      products: ((m.merchant_products as Record<string, unknown>[]) ?? []).map((p) => ({
        id: String(p.id),
        name: String(p.name),
        category: String(p.category),
        priceTl: Number(p.price_tl),
        stockStatus: p.stock_status as StoreShowcaseProduct['stockStatus'],
        imageUrl: String(p.image_url ?? ''),
        directionsQuery: String(p.directions_query ?? m.address),
      })),
    }));

    const sponsoredBadges: SponsoredBadge[] = (badgesRes.data ?? [])
      .filter((b: Record<string, unknown>) => b.kind === 'sponsored')
      .map((b: Record<string, unknown>) => ({
        id: String(b.id),
        title: String(b.title),
        routeId: b.route_id ? String(b.route_id) : undefined,
        routeLabel: String(b.route_label ?? ''),
        sponsorName: String(b.sponsor_name ?? 'VULQ Partner'),
        sponsorStoreId: b.merchant_id ? String(b.merchant_id) : undefined,
        sponsorLogoInitials: String(b.sponsor_logo_initials ?? 'VQ'),
        sponsorLogoUrl: b.sponsor_logo_url ? String(b.sponsor_logo_url) : undefined,
        rewardTitle: String(b.reward_title ?? ''),
        rewardCategory: (b.reward_category as SponsoredBadge['rewardCategory']) || 'Hediye Çeki',
        estimatedValueTl: Number(b.estimated_value_tl ?? 0),
        aiTier: b.ai_tier as SponsoredBadge['aiTier'],
        prestigeRequirement: b.prestige_requirement as SponsoredBadge['prestigeRequirement'],
        paymentMethod: b.payment_method as SponsoredBadge['paymentMethod'],
        totalQuota: Number(b.total_quota ?? 10),
        remainingQuota: Number(b.remaining_quota ?? 0),
        packageTier: (b.package_tier as SponsoredBadge['packageTier']) || 'Standart Rozet Sponsorluğu',
        emblem: (b.emblem as SponsoredBadge['emblem']) || 'curves',
        expiresAt: String(b.expires_at ?? '31 Aralık 2026'),
        codePrefix: String(b.code_prefix ?? 'VULQ'),
      }));

    const posts: FeedPost[] = (postsRes.data ?? []).map((p: Record<string, unknown>) => {
      const author = profileMap.get(String(p.author_id));
      const bike = getBikeById(String(author?.bike_id ?? 'yamaha-mt09'));
      return {
        id: String(p.id),
        authorId: String(p.author_id),
        authorUsername: String(author?.username ?? 'rider'),
        authorFullName: String(author?.full_name ?? 'VULQ Sürücüsü'),
        authorAvatarId: String(author?.avatar_id ?? 'av-amber'),
        authorBikeLabel: `${bike.brand} ${bike.model}`,
        location: String(p.location ?? ''),
        imageUrl: String(p.image_url),
        caption: String(p.caption ?? ''),
        likes: Number(p.likes_count ?? 0),
        likedByMe: false,
        timeAgo: new Date(String(p.created_at ?? Date.now())).toLocaleDateString('tr-TR'),
        routeId: p.route_id ? String(p.route_id) : undefined,
        comments: ((p.post_comments as Record<string, unknown>[]) ?? []).map((c) => ({
          id: String(c.id),
          authorUsername: String(c.author_username),
          text: String(c.body),
          timeAgo: new Date(String(c.created_at ?? Date.now())).toLocaleTimeString('tr-TR', {
            hour: '2-digit',
            minute: '2-digit',
          }),
        })),
      };
    });

    const chats: ChatThread[] = (roomsRes.data ?? []).map((rm: Record<string, unknown>) => {
      const msgs = ((rm.messages as Record<string, unknown>[]) ?? []).map((m) => {
        const deliveredAt = m.delivered_at ? String(m.delivered_at) : undefined;
        const readAt = m.read_at ? String(m.read_at) : undefined;
        const readStatus: ChatMessage['readStatus'] = readAt
          ? 'read'
          : deliveredAt
            ? 'delivered'
            : 'sent';
        return {
          id: String(m.id),
          senderId: String(m.sender_id),
          senderName: String(m.sender_name),
          text: String(m.body),
          timestamp: new Date(String(m.created_at ?? Date.now())).toLocaleTimeString('tr-TR', {
            hour: '2-digit',
            minute: '2-digit',
          }),
          isMe: String(m.sender_id) === currentUserId,
          readStatus,
          deliveredAt,
          readAt,
          locationPin: (m.location_pin as ChatMessage['locationPin']) ?? undefined,
        };
      });
      return {
        id: String(rm.id),
        type: (rm.type as 'group' | 'direct') || 'group',
        title: String(rm.title),
        subtitle: String(rm.subtitle ?? ''),
        avatarId: String(rm.avatar_id ?? 'av-amber'),
        online: true,
        unreadCount: 0,
        lastMessageTime: msgs[msgs.length - 1]?.timestamp ?? '',
        routeId: rm.route_id ? String(rm.route_id) : undefined,
        messages: msgs,
      };
    });

    return {
      profile,
      riders,
      leaderboard,
      routes,
      posts,
      chats,
      sponsoredBadges,
      stores,
      brandCampaigns,
    };
  } catch {
    return null;
  }
}

/**
 * Inserts a new route with PostGIS GEOGRAPHY(LineString, 4326) and invokes
 * the Supabase Edge Function `notify-corridor-merchants` (ST_DWithin 2 km scan).
 */
export async function createRouteAndTriggerCorridorScan(
  route: RouteItem,
  creatorId: string
): Promise<CorridorEdgeFunctionResult> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      ok: true,
      detectedCount: route.scannedVenueCount ?? 12,
      inAppPushCount: 5,
      externalOutreachCount: 7,
      mode: 'local_corridor_engine',
    };
  }

  try {
    const { data: inserted, error } = await supabase
      .from('routes')
      .insert({
        creator_id: creatorId,
        creator_username: route.creatorUsername,
        title: route.title,
        region: route.region,
        start_point: route.startPoint,
        meeting_point: route.meetingPoint,
        date_time: route.dateTime,
        difficulty: route.difficulty,
        distance_km: route.distanceKm,
        estimated_minutes: route.estimatedMinutes,
        is_hidden_route: route.isHiddenRoute,
        is_venue_sponsored_route: Boolean(route.isVenueSponsoredRoute),
        sponsor_venue_name: route.sponsorVenueName ?? null,
        description: route.description,
        cover_image_url: route.coverImageUrl,
        route_geom: toPostGisLineString(route.waypoints),
        waypoints: route.waypoints,
        stops: route.stops,
      })
      .select('id')
      .single();

    if (error || !inserted) {
      return {
        ok: false,
        detectedCount: 0,
        inAppPushCount: 0,
        externalOutreachCount: 0,
        mode: 'supabase_edge_postgis',
      };
    }

    await supabase.from('route_participants').insert({
      route_id: inserted.id,
      user_id: creatorId,
      status: 'joined',
    });

    // Trigger PostGIS ST_DWithin 2 km Corridor Outreach Edge Function
    const { data: fnData } = await supabase.functions.invoke('notify-corridor-merchants', {
      body: { routeId: inserted.id, radiusMeters: 2000 },
    });

    return {
      ok: true,
      detectedCount: Number(fnData?.detectedCount ?? 0),
      inAppPushCount: Number(fnData?.inAppPushCount ?? 0),
      externalOutreachCount: Number(fnData?.externalOutreachCount ?? 0),
      mode: 'supabase_edge_postgis',
    };
  } catch {
    return {
      ok: false,
      detectedCount: 0,
      inAppPushCount: 0,
      externalOutreachCount: 0,
      mode: 'supabase_edge_postgis',
    };
  }
}

/**
 * Persists a newly published Flash Coupon to Supabase (PostGIS Point) so all riders get live Realtime updates.
 */
export async function insertFlashCouponRemote(coupon: FlashCoupon): Promise<void> {
  if (!isSupabaseConfigured || !supabase) return;
  try {
    await supabase.from('flash_coupons').insert({
      route_id: coupon.routeId,
      venue_name: coupon.venueName,
      offer_text: coupon.offerText,
      valid_time_window: coupon.validTimeWindow,
      total_quota: coupon.totalQuota,
      remaining_quota: coupon.remainingQuota,
      coupon_code: coupon.couponCode,
      location: toPostGisPoint(coupon.coords),
    });
  } catch {
    // Handled gracefully
  }
}

/**
 * Calls atomic PostgreSQL RPC `redeem_flash_coupon_qr` when a rider scans a venue QR code with native camera.
 */
export async function redeemFlashCouponQrCode(couponCode: string): Promise<{
  ok: boolean;
  venueName?: string;
  offerText?: string;
  error?: string;
}> {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: true, venueName: 'VULQ Partner Mekan', offerText: `Kod doğrulandı: ${couponCode}` };
  }
  try {
    const { data, error } = await supabase.rpc('redeem_flash_coupon_qr', {
      p_coupon_code: couponCode,
    });
    if (error) {
      return { ok: false, error: error.message };
    }
    const row = Array.isArray(data) ? data[0] : data;
    return {
      ok: true,
      venueName: row?.venue_name,
      offerText: row?.offer_text,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'QR kupon doğrulanamadı.',
    };
  }
}

/**
 * Calls atomic PostgreSQL RPC `claim_sponsored_badge` to decrement quota safely on server.
 */
export async function claimSponsoredBadgeRemote(badgeId: string): Promise<{
  ok: boolean;
  couponCode?: string;
  wonRank?: number;
  error?: string;
}> {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: false };
  }
  try {
    const { data, error } = await supabase.rpc('claim_sponsored_badge', { p_badge_id: badgeId });
    if (error) return { ok: false, error: error.message };
    const row = Array.isArray(data) ? data[0] : data;
    return { ok: true, couponCode: row?.coupon_code, wonRank: row?.won_rank };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Ödül talep edilemedi.' };
  }
}

/**
 * Sends a WhatsApp-style Realtime message into Supabase `messages` table
 * and returns the persisted message ID for subsequent `delivered_at` / `read_at` updates.
 */
export async function sendRealtimeMessageRemote(
  roomId: string,
  senderId: string,
  senderName: string,
  text: string,
  locationPin?: { label: string; coordsText: string }
): Promise<string | null> {
  if (!isSupabaseConfigured || !supabase) return null;
  try {
    const { data } = await supabase
      .from('messages')
      .insert({
        room_id: roomId,
        sender_id: senderId,
        sender_name: senderName,
        body: text,
        location_pin: locationPin ?? null,
      })
      .select('id')
      .single();
    return data?.id ? String(data.id) : null;
  } catch {
    return null;
  }
}

/**
 * Updates `messages.delivered_at` in Supabase so Realtime broadcasts double-gray delivery tick.
 */
export async function markMessageDeliveredRemote(messageId: string, deliveredAtIso: string): Promise<void> {
  if (!isSupabaseConfigured || !supabase || !messageId) return;
  try {
    await supabase
      .from('messages')
      .update({ delivered_at: deliveredAtIso })
      .eq('id', messageId);
  } catch {
    // Graceful offline fallback
  }
}

/**
 * Updates `messages.read_at` in Supabase so Realtime broadcasts bright double read tick.
 */
export async function markMessageReadRemote(messageId: string, readAtIso: string): Promise<void> {
  if (!isSupabaseConfigured || !supabase || !messageId) return;
  try {
    await supabase
      .from('messages')
      .update({ read_at: readAtIso })
      .eq('id', messageId);
  } catch {
    // Graceful offline fallback
  }
}

/**
 * Subscribes to live GPS coordinates of route buddies using Supabase Realtime Broadcast + Presence.
 */
export function subscribeToLiveRideChannel(
  routeId: string,
  myRider: { id: string; username: string; bikeLabel: string },
  onBuddiesUpdate: (buddies: LiveBuddyPosition[]) => void
): {
  broadcastPosition: (lat: number, lng: number, speedKmh: number) => void;
  unsubscribe: () => void;
} {
  if (!isSupabaseConfigured || !supabase) {
    return {
      broadcastPosition: () => {},
      unsubscribe: () => {},
    };
  }

  const buddiesMap = new Map<string, LiveBuddyPosition>();
  const channel: RealtimeChannel = supabase.channel(`ride-live:${routeId}`, {
    config: { presence: { key: myRider.id } },
  });

  channel
    .on('broadcast', { event: 'gps_fix' }, ({ payload }) => {
      if (!payload || payload.riderId === myRider.id) return;
      buddiesMap.set(String(payload.riderId), {
        riderId: String(payload.riderId),
        username: String(payload.username),
        bikeLabel: String(payload.bikeLabel),
        lat: Number(payload.lat),
        lng: Number(payload.lng),
        speedKmh: Number(payload.speedKmh ?? 0),
        updatedAt: Date.now(),
      });
      onBuddiesUpdate(Array.from(buddiesMap.values()));
    })
    .subscribe(async (status) => {
      if (status === 'SUBSCRIBED') {
        await channel.track({
          riderId: myRider.id,
          username: myRider.username,
          onlineAt: new Date().toISOString(),
        });
      }
    });

  return {
    broadcastPosition: (lat: number, lng: number, speedKmh: number) => {
      channel
        .send({
          type: 'broadcast',
          event: 'gps_fix',
          payload: {
            riderId: myRider.id,
            username: myRider.username,
            bikeLabel: myRider.bikeLabel,
            lat,
            lng,
            speedKmh,
          },
        })
        .catch(() => {});
    },
    unsubscribe: () => {
      supabase?.removeChannel(channel).catch(() => {});
    },
  };
}

/**
 * Subscribes to real-time chat messages & typing indicator ("yazıyor...") via Supabase Realtime.
 */
export function subscribeToChatRoomRealtime(
  roomId: string,
  myUser: { id: string; username: string },
  onIncomingMessage: (msg: ChatMessage) => void,
  onTypingUsersChange: (typingUsernames: string[]) => void,
  onReceiptUpdate?: (patch: { messageId: string; deliveredAt?: string; readAt?: string }) => void
): {
  setTyping: (isTyping: boolean) => void;
  unsubscribe: () => void;
} {
  if (!isSupabaseConfigured || !supabase) {
    return {
      setTyping: () => {},
      unsubscribe: () => {},
    };
  }

  const channel = supabase.channel(`chat-room:${roomId}`, {
    config: { presence: { key: myUser.id } },
  });

  channel
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'messages',
        filter: `room_id=eq.${roomId}`,
      },
      (payload) => {
        const row = payload.new as Record<string, unknown>;
        if (!row || String(row.sender_id) === myUser.id) return;
        const nowIso = new Date().toISOString();
        markMessageReadRemote(String(row.id), nowIso);
        onIncomingMessage({
          id: String(row.id),
          senderId: String(row.sender_id),
          senderName: String(row.sender_name),
          text: String(row.body),
          timestamp: new Date(String(row.created_at ?? Date.now())).toLocaleTimeString('tr-TR', {
            hour: '2-digit',
            minute: '2-digit',
          }),
          isMe: false,
          readStatus: 'read',
          deliveredAt: row.delivered_at ? String(row.delivered_at) : nowIso,
          readAt: row.read_at ? String(row.read_at) : nowIso,
          locationPin: (row.location_pin as ChatMessage['locationPin']) ?? undefined,
        });
      }
    )
    .on(
      'postgres_changes',
      {
        event: 'UPDATE',
        schema: 'public',
        table: 'messages',
        filter: `room_id=eq.${roomId}`,
      },
      (payload) => {
        const row = payload.new as Record<string, unknown>;
        if (!row || !onReceiptUpdate) return;
        onReceiptUpdate({
          messageId: String(row.id),
          deliveredAt: row.delivered_at ? String(row.delivered_at) : undefined,
          readAt: row.read_at ? String(row.read_at) : undefined,
        });
      }
    )
    .on('presence', { event: 'sync' }, () => {
      const state = channel.presenceState<{ username?: string; typing?: boolean }>();
      const typingNames: string[] = [];
      for (const [key, presences] of Object.entries(state)) {
        if (key === myUser.id) continue;
        if (presences.some((p) => p.typing)) {
          const name = presences.find((p) => p.username)?.username;
          if (name) typingNames.push(name);
        }
      }
      onTypingUsersChange(typingNames);
    })
    .subscribe(async (status) => {
      if (status === 'SUBSCRIBED') {
        await channel.track({ username: myUser.username, typing: false });
      }
    });

  return {
    setTyping: (isTyping: boolean) => {
      channel.track({ username: myUser.username, typing: isTyping }).catch(() => {});
    },
    unsubscribe: () => {
      supabase?.removeChannel(channel).catch(() => {});
    },
  };
}

/**
 * Saves and restores user state via Capacitor Preferences (native) so the app launches instantaneously offline.
 */
export async function persistNativeAppCache(payload: unknown): Promise<void> {
  try {
    await saveSecurePreference(LOCAL_CACHE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore cache write errors
  }
}

export async function loadNativeAppCache<T>(): Promise<T | null> {
  try {
    const raw = await readSecurePreference(LOCAL_CACHE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

/**
 * Inserts a new Official OEM Brand Campaign into Supabase `brand_campaigns` (PostGIS LineString & Dealer Point).
 */
export async function createBrandCampaignRemote(
  campaign: BrandCampaign,
  oemPartnerId: string
): Promise<{ ok: boolean; remoteId?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: true, remoteId: campaign.id };
  }
  try {
    const { data, error } = await supabase
      .from('brand_campaigns')
      .insert({
        oem_partner_id: oemPartnerId,
        brand_name: campaign.brandName,
        distributor_name: campaign.distributorName,
        corporate_color: campaign.corporateColor,
        verified_oem: true,
        title: campaign.title,
        subtitle: campaign.subtitle,
        campaign_type: campaign.campaignType,
        target_brand_filter: campaign.targetBrandFilter ?? null,
        target_segment_filter: campaign.targetSegmentFilter ?? null,
        start_point: campaign.startPoint,
        checkpoints: campaign.checkpoints,
        dealer_name: campaign.dealerName,
        dealer_city: campaign.dealerCity,
        dealer_location: toPostGisPoint(campaign.dealerCoords),
        route_geom: toPostGisLineString(campaign.waypoints),
        waypoints: campaign.waypoints,
        distance_km: campaign.distanceKm,
        date_time: campaign.dateTime,
        reward_type: campaign.rewardType,
        reward_title: campaign.rewardTitle,
        factory_badge_name: campaign.factoryBadgeName,
        factory_badge_emblem: campaign.factoryBadgeEmblem,
        total_quota: campaign.totalQuota,
        remaining_quota: campaign.remainingQuota,
        budget_tl: campaign.budgetTl,
        cover_image_url: campaign.coverImageUrl,
      })
      .select('id')
      .single();

    if (error || !data) return { ok: false };
    return { ok: true, remoteId: String(data.id) };
  } catch {
    return { ok: false };
  }
}

/**
 * Calls atomic PostgreSQL RPC `complete_brand_campaign_ride` after Anti-Cheat GPS verification.
 */
export async function completeBrandCampaignRemote(
  campaignId: string,
  antiCheatPassed: boolean
): Promise<{ ok: boolean; certificateQrCode?: string; wonRank?: number; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: false };
  }
  try {
    const { data, error } = await supabase.rpc('complete_brand_campaign_ride', {
      p_campaign_id: campaignId,
      p_anti_cheat_passed: antiCheatPassed,
    });
    if (error) return { ok: false, error: error.message };
    const row = Array.isArray(data) ? data[0] : data;
    return {
      ok: true,
      certificateQrCode: row?.certificate_qr_code,
      wonRank: Number(row?.won_rank ?? 1),
    };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Sertifika üretilemedi.' };
  }
}

/**
 * Calls atomic PostgreSQL RPC `checkin_brand_dealer_qr` when rider checks in at Authorized Dealer.
 */
export async function checkinDealerQrRemote(qrCode: string): Promise<{
  ok: boolean;
  brandName?: string;
  factoryBadgeName?: string;
  error?: string;
}> {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: false };
  }
  try {
    const { data, error } = await supabase.rpc('checkin_brand_dealer_qr', {
      p_qr_code: qrCode,
    });
    if (error) return { ok: false, error: error.message };
    const row = Array.isArray(data) ? data[0] : data;
    return {
      ok: true,
      brandName: row?.brand_name,
      factoryBadgeName: row?.factory_badge_name,
    };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Bayi check-in onaylanamadı.' };
  }
}
