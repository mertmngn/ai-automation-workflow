import { useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  Award,
  BadgeCheck,
  Building2,
  Camera,
  Check,
  Crown,
  Gauge,
  Gift,
  Grid3X3,
  Heart,
  Lock,
  MapPin,
  Navigation,
  QrCode,
  Route as RouteIcon,
  Search,
  Settings,
  Sparkles,
  Star,
  Trophy,
  Users,
} from 'lucide-react';
import {
  GARAGE_THEMES,
  PROFILE_BADGES,
} from '../data/catalog';
import { captureNativePhoto, triggerHaptic } from '../lib/nativeDevice';
import { uploadImageToSupabaseStorage } from '../services/vulqBackend';
import {
  getBikeById,
  MODEL_YEARS,
  MOTORCYCLE_BRANDS,
  MOTORCYCLE_CATALOG,
} from '../data/motorcycles';
import type { TranslationDictionary } from '../i18n/translations';
import type {
  AchievementBadge,
  FeedPost,
  LeaderboardEntry,
  RewardVoucher,
  RouteItem,
  SponsoredBadge,
  UserProfile,
} from '../types/motorota';
import { buildLeaderboardWithUser, filterMotorcycles } from '../utils/motorotaLogic';
import { AvatarBadge } from './AvatarBadge';
import { BadgeEmblemSvg } from './BadgeEmblemSvg';
import { BottomSheet } from './BottomSheet';
import { getOemThemeClasses } from './BrandArenaSection';
import { Garage3DCard } from './Garage3DCard';
import { LeaderboardPanel } from './LeaderboardPanel';
import { SafeImage } from './SafeImage';

export interface WalletOpenOptions {
  tab?: 'oem' | 'store';
  voucherId?: string | null;
  certificateId?: string | null;
}

interface GarageProfileViewProps {
  user: UserProfile;
  t: TranslationDictionary;
  userPosts: FeedPost[];
  completedRoutes: RouteItem[];
  achievements: AchievementBadge[];
  sponsoredBadges: SponsoredBadge[];
  leaderboardSource: LeaderboardEntry[];
  onUpdateBike: (bikeId: string, bikeYear: number) => void;
  onAddPhotoPost: (caption: string, location: string, imageUrl: string) => void;
  onOpenRoute: (routeId: string) => void;
  onStartGps: (route: RouteItem) => void;
  onOpenStore: () => void;
  onOpenProModal: () => void;
  onOpenWallet: (opts?: WalletOpenOptions) => void;
  onOpenB2BSponsor: () => void;
  onCompleteSponsoredBadge: (badgeId: string) => RewardVoucher | null;
  onOpenFriendsModal: () => void;
  onOpenPrivacyModal: () => void;
}

type GarageSubTab = 'badges' | 'leaderboard' | 'photos' | 'routes';

export function GarageProfileView({
  user,
  t,
  userPosts,
  completedRoutes,
  achievements,
  sponsoredBadges,
  leaderboardSource,
  onUpdateBike,
  onAddPhotoPost,
  onOpenRoute,
  onStartGps,
  onOpenStore,
  onOpenProModal,
  onOpenWallet,
  onOpenB2BSponsor,
  onCompleteSponsoredBadge,
  onOpenFriendsModal,
  onOpenPrivacyModal,
}: GarageProfileViewProps) {
  const bike = getBikeById(user.bikeId);
  const activeTheme =
    GARAGE_THEMES.find((th) => th.id === user.activeThemeId) ?? GARAGE_THEMES[0];
  const activeProfileBadge = PROFILE_BADGES.find((b) => b.id === user.activeBadgeId) ?? null;

  const [subTab, setSubTab] = useState<GarageSubTab>('badges');
  const [selectedPost, setSelectedPost] = useState<FeedPost | null>(null);
  const [wonVoucherCelebration, setWonVoucherCelebration] = useState<RewardVoucher | null>(null);

  // Bike switcher modal
  const [bikeModalOpen, setBikeModalOpen] = useState(false);
  const [bikeSearch, setBikeSearch] = useState('');
  const [brandFilter, setBrandFilter] = useState<string | null>(null);
  const [draftBikeId, setDraftBikeId] = useState(user.bikeId);
  const [draftYear, setDraftYear] = useState(user.bikeYear);

  // Share photo modal
  const [shareOpen, setShareOpen] = useState(false);
  const [caption, setCaption] = useState('');
  const [location, setLocation] = useState(user.city);
  const [photoPreview, setPhotoPreview] = useState<string>(bike.imageUrl);
  const fileRef = useRef<HTMLInputElement>(null);

  const filteredBikes = useMemo(
    () => filterMotorcycles(MOTORCYCLE_CATALOG, bikeSearch, brandFilter),
    [bikeSearch, brandFilter]
  );

  const leaderboardEntries = useMemo(
    () => buildLeaderboardWithUser(leaderboardSource, user),
    [leaderboardSource, user]
  );

  const xpPercent = Math.min(100, Math.round((user.xpCurrent / user.xpNextLevel) * 100));

  async function handleUploadPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result === 'string') {
        const publicUrl = await uploadImageToSupabaseStorage(
          reader.result,
          'ride-photos',
          user.id
        );
        setPhotoPreview(publicUrl);
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleNativeCameraClick() {
    triggerHaptic('light');
    const captured = await captureNativePhoto('prompt');
    if (captured) {
      const publicUrl = await uploadImageToSupabaseStorage(captured, 'ride-photos', user.id);
      setPhotoPreview(publicUrl);
    } else {
      fileRef.current?.click();
    }
  }

  function handleSubmitPost(e: React.FormEvent) {
    e.preventDefault();
    if (!caption.trim()) return;
    triggerHaptic('success');
    onAddPhotoPost(caption.trim(), location.trim() || user.city, photoPreview);
    setCaption('');
    setShareOpen(false);
  }

  function handleTestCompleteSponsored(badgeId: string) {
    const voucher = onCompleteSponsoredBadge(badgeId);
    if (voucher) {
      triggerHaptic('success');
      setWonVoucherCelebration(voucher);
    } else {
      triggerHaptic('warning');
    }
  }

  return (
    <div className="space-y-6">
      {/* 1. 3D GARAGE SHOWCASE + STORE */}
      <Garage3DCard
        bike={bike}
        year={user.bikeYear}
        activeTheme={activeTheme}
        storeButtonLabel={t.customizeGarageStore}
        changeBikeLabel={t.changeBike}
        onOpenStoreClick={onOpenStore}
        onChangeBikeClick={() => {
          setDraftBikeId(user.bikeId);
          setDraftYear(user.bikeYear);
          setBikeModalOpen(true);
        }}
      />

      {/* 2. RANK & LEVEL CARD (Gelişim ve Ünvan) + PROFILE HEADER */}
      <div className="flex flex-col gap-4">
        {/* Profile Header Card */}
        <section
          aria-label="Sürücü Profil Bilgileri"
          className="rounded-2xl bg-[#141619] border border-white/8 p-4 flex flex-col justify-between gap-4"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-4 min-w-0">
              <AvatarBadge
                avatarId={user.avatarId}
                customAvatarUrl={user.customAvatarUrl}
                name={user.fullName}
                size="lg"
                ring
              />
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-display text-lg font-bold text-white truncate">
                    {user.fullName}
                  </h3>
                  <span className="text-sm text-zinc-400">@{user.username}</span>
                  {user.isPro && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-400">
                      <Crown className="w-3.5 h-3.5" aria-hidden="true" />
                      PRO
                    </span>
                  )}
                </div>

                <p className="text-xs text-zinc-400 mt-0.5 flex items-center gap-1 flex-wrap">
                  <MapPin className="w-3.5 h-3.5 text-amber-500/90 shrink-0" aria-hidden="true" />
                  <span>{user.city}</span>
                  {activeProfileBadge && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span style={{ color: activeProfileBadge.accentHex }} className="font-semibold">
                        {activeProfileBadge.name}
                      </span>
                    </>
                  )}
                </p>
                <p className="text-sm text-zinc-300 mt-2 leading-relaxed">{user.bio}</p>
              </div>
            </div>

            {/* Top-Right Privacy Shield & Settings Gear Button */}
            <button
              type="button"
              data-testid="open-privacy-settings-btn"
              aria-label="Ayarlar ve Gizlilik"
              title="Ayarlar & Gizlilik Kalkanı"
              onClick={() => {
                triggerHaptic('light');
                onOpenPrivacyModal();
              }}
              className="w-10 h-10 rounded-xl bg-[#1D2026] hover:bg-[#272C36] border border-white/12 flex items-center justify-center text-zinc-200 hover:text-amber-500/90 transition-colors cursor-pointer shrink-0"
            >
              <Settings className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          {/* Action Row: Rewards Wallet + Share Photo + PRO */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => onOpenWallet({ tab: user.brandCertificates.length > 0 ? 'oem' : 'store' })}
              className="min-h-[42px] px-4 rounded-xl bg-gradient-to-r from-amber-700 to-amber-500 hover:from-orange-400 hover:to-amber-400 text-black font-semibold text-xs sm:text-sm inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <Gift className="w-4 h-4" aria-hidden="true" />
              <span>Ödüllerim ({user.rewardsWallet.length + user.brandCertificates.length})</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setPhotoPreview(bike.imageUrl);
                setShareOpen(true);
              }}
              className="min-h-[42px] px-3.5 rounded-xl bg-[#1D2026] hover:bg-[#262B34] border border-white/10 text-xs sm:text-sm font-medium text-white inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Camera className="w-4 h-4 text-amber-500/90" aria-hidden="true" />
              <span>{t.shareRidePhoto}</span>
            </button>

            <button
              type="button"
              onClick={onOpenProModal}
              className="min-h-[42px] px-3.5 rounded-xl bg-[#1D2026] hover:bg-[#262B34] border border-amber-500/35 text-xs sm:text-sm font-semibold text-amber-400/90 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Crown className="w-4 h-4" aria-hidden="true" />
              <span>{user.isPro ? t.proActive : t.vulqPro}</span>
            </button>
          </div>

          {/* Stats Row (Includes Clickable Arkadaşlarım Drawer Trigger) */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-white/8 text-left">
            <div>
              <p className="font-mono-num text-lg sm:text-xl font-bold text-white">
                {user.totalKm.toLocaleString('tr-TR')}{' '}
                <span className="text-xs font-normal text-zinc-400">km</span>
              </p>
              <p className="text-xs text-zinc-400">{t.totalDistance}</p>
            </div>
            <div>
              <p className="font-mono-num text-lg sm:text-xl font-bold text-white">
                {completedRoutes.length}
              </p>
              <p className="text-xs text-zinc-400">{t.joinedRoutes}</p>
            </div>
            <button
              type="button"
              data-testid="open-my-friends-btn"
              onClick={() => {
                triggerHaptic('light');
                onOpenFriendsModal();
              }}
              className="text-left rounded-xl p-2 -m-2 hover:bg-white/6 transition-colors cursor-pointer group"
            >
              <p className="font-mono-num text-lg sm:text-xl font-bold text-amber-500/90 inline-flex items-center gap-1.5">
                <span>{user.friendIds.length}</span>
                <Users className="w-4 h-4 text-amber-500/90/80 group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
              </p>
              <p className="text-xs text-zinc-300 group-hover:text-white underline decoration-orange-500/50 underline-offset-2">
                Arkadaşlarım
              </p>
            </button>
            <div>
              <p className="font-mono-num text-lg sm:text-xl font-bold text-amber-400">
                {user.routeBuddyIds.length}
              </p>
              <p className="text-xs text-zinc-400">{t.routeBuddies}</p>
            </div>
          </div>
        </section>

        {/* Gelişim ve Ünvan Card (Exact VULQ Gamification Style) */}
        <section
          aria-label="Ünvan ve Seviye"
          className="rounded-2xl bg-[#141619] border border-amber-700/70/25 p-4 flex flex-col justify-between gap-4"
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-amber-500/90">{t.rankAndLevel}</p>
            <button
              type="button"
              onClick={() => setSubTab('leaderboard')}
              className="text-xs font-medium text-amber-400 hover:text-amber-400/90 inline-flex items-center gap-1 cursor-pointer"
            >
              <Trophy className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.leaderboardTab}</span>
            </button>
          </div>

          <div className="flex items-center gap-4">
            {/* Circular Orange Level Ring */}
            <div className="relative w-16 h-16 shrink-0 flex items-center justify-center">
              <svg viewBox="0 0 64 64" className="w-full h-full -rotate-90" aria-hidden="true">
                <circle
                  cx="32"
                  cy="32"
                  r="27"
                  fill="none"
                  stroke="rgba(255,255,255,0.1)"
                  strokeWidth="5"
                />
                <circle
                  cx="32"
                  cy="32"
                  r="27"
                  fill="none"
                  stroke="url(#lvl-grad)"
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeDasharray={170}
                  strokeDashoffset={170 - (170 * xpPercent) / 100}
                />
                <defs>
                  <linearGradient id="lvl-grad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#B45309" />
                    <stop offset="100%" stopColor="#FBBF24" />
                  </linearGradient>
                </defs>
              </svg>
              <span className="absolute font-mono-num text-xl font-extrabold text-white">
                {user.level}
              </span>
            </div>

            <div className="min-w-0">
              <p className="text-xs text-zinc-400">Seviye {user.level}</p>
              <h3 className="font-display text-xl font-bold text-white leading-tight">
                {user.rankTitle}
              </h3>
              <p className="text-xs font-mono-num text-amber-400 mt-0.5 inline-flex items-center gap-1">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
                <span>
                  {user.starRating.toFixed(1)} · {user.leaderboardPoints.toLocaleString('tr-TR')} Puan
                </span>
              </p>
            </div>
          </div>

          {/* XP Progress Bar */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-mono-num">
              <span className="text-zinc-400">XP İlerlemesi</span>
              <span className="text-white font-semibold">
                {user.xpCurrent.toLocaleString('tr-TR')} / {user.xpNextLevel.toLocaleString('tr-TR')} XP
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-orange-600 via-orange-500 to-amber-400 transition-all duration-500"
                style={{ width: `${xpPercent}%` }}
              />
            </div>
          </div>
        </section>
      </div>

      {/* 3. SUB-NAVIGATION TABS: Badges / Leaderboard / Photos / Routes */}
      <div
        role="tablist"
        aria-label="Garaj sekmeleri"
        className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1.5 rounded-2xl bg-[#141619] border border-white/8"
      >
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'badges'}
          onClick={() => setSubTab('badges')}
          className={`min-h-[42px] px-3 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
            subTab === 'badges'
              ? 'bg-amber-700 text-black'
              : 'text-zinc-300 hover:text-white'
          }`}
        >
          <Award className="w-4 h-4" aria-hidden="true" />
          <span>{t.badgesTab}</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'leaderboard'}
          onClick={() => setSubTab('leaderboard')}
          className={`min-h-[42px] px-3 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
            subTab === 'leaderboard'
              ? 'bg-amber-700 text-black'
              : 'text-zinc-300 hover:text-white'
          }`}
        >
          <Trophy className="w-4 h-4" aria-hidden="true" />
          <span>{t.leaderboardTab}</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'photos'}
          onClick={() => setSubTab('photos')}
          className={`min-h-[42px] px-3 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
            subTab === 'photos'
              ? 'bg-amber-700 text-black'
              : 'text-zinc-300 hover:text-white'
          }`}
        >
          <Grid3X3 className="w-4 h-4" aria-hidden="true" />
          <span>
            {t.photosTab} ({userPosts.length})
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'routes'}
          onClick={() => setSubTab('routes')}
          className={`min-h-[42px] px-3 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
            subTab === 'routes'
              ? 'bg-amber-700 text-black'
              : 'text-zinc-300 hover:text-white'
          }`}
        >
          <RouteIcon className="w-4 h-4" aria-hidden="true" />
          <span>
            {t.completedRoutesTab} ({completedRoutes.length})
          </span>
        </button>
      </div>

      {/* TAB A: BADGES, OEM FACTORY BADGES & SPONSORED REWARD BADGES */}
      {subTab === 'badges' && (
        <div className="space-y-6">
          {/* RARE OFFICIAL OEM FACTORY BADGES */}
          <section
            aria-label="Nadir Fabrika Rozetlerim"
            data-testid="factory-badges-section"
            className="rounded-2xl bg-gradient-to-b from-[#131924] via-[#141619] to-[#141619] border border-sky-500/35 p-5 space-y-4 shadow-[0_0_28px_rgba(14,165,233,0.08)]"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-sky-400 inline-flex items-center gap-1.5">
                  <BadgeCheck className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Resmi Üretici (OEM) · Bayi Check-in Onaylı</span>
                </p>
                <h3 className="font-display text-xl font-bold text-white mt-0.5">
                  Nadir Fabrika Rozetlerim ({user.factoryBadges.length})
                </h3>
              </div>

              <button
                type="button"
                onClick={() => onOpenWallet({ tab: 'oem' })}
                className="min-h-[40px] px-3.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/40 text-xs font-semibold text-sky-300 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
                <span>OEM Sertifikalarım ({user.brandCertificates.length})</span>
              </button>
            </div>

            {user.factoryBadges.length === 0 ? (
              <div className="rounded-xl bg-[#0D0F13] border border-dashed border-white/12 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Henüz kalıcı bir Fabrika Rozetin yok. Keşfet veya Rotalar bölümündeki{' '}
                  <strong className="text-white">Resmi Marka Sürüşlerini</strong> GPS ile tamamlayıp
                  yetkili bayide QR Check-in yaptığında nadir OEM rozetin profiline işlenir.
                </p>
                {user.brandCertificates.length > 0 && (
                  <button
                    type="button"
                    onClick={() => onOpenWallet({ tab: 'oem' })}
                    className="min-h-[38px] px-3.5 rounded-xl bg-amber-700 hover:bg-amber-600 text-black text-xs font-bold whitespace-nowrap cursor-pointer shrink-0"
                  >
                    Bekleyen Sertifikayı Onayla
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3.5">
                {user.factoryBadges.map((fb) => {
                  const theme = getOemThemeClasses(fb.brandName);
                  return (
                    <article
                      key={fb.id}
                      data-testid={`factory-badge-${fb.campaignId}`}
                      className={`rounded-2xl bg-[#0E1014] border ${theme.border} p-4 flex items-center gap-3.5 shadow-lg`}
                    >
                      <BadgeEmblemSvg
                        emblem={fb.emblem}
                        accentHex={fb.corporateColor}
                        unlocked
                        size="md"
                      />
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md border ${theme.accentBg}`}
                          >
                            {fb.brandName}
                          </span>
                          <BadgeCheck className="w-3.5 h-3.5 text-sky-400 shrink-0" aria-hidden="true" />
                        </div>
                        <h4 className="font-display text-sm font-bold text-white leading-snug">
                          {fb.badgeName}
                        </h4>
                        <p className="text-[11px] text-zinc-400 truncate">{fb.dealerName}</p>
                        <p className="text-[10px] font-mono-num text-emerald-400">
                          Kalıcı Profil Rozeti · {fb.earnedAt}
                        </p>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {/* SPONSORED REWARD BADGES (Gold/Orange Glowing Frame + Live Quota Counter) */}
          <section
            aria-label="Sponsorlu Ödüllü Rozetler"
            className="rounded-2xl bg-gradient-to-b from-[#1E160E] via-[#141619] to-[#141619] border border-amber-500/45 p-5 space-y-4 shadow-[0_0_32px_rgba(249,115,22,0.1)]"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-amber-400 inline-flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Sınırlı Kontenjan · Ekipman Ödüllü</span>
                </p>
                <h3 className="font-display text-xl font-bold text-white mt-0.5">
                  Sponsorlu Ödüllü Rozetler
                </h3>
              </div>

              <button
                type="button"
                onClick={onOpenB2BSponsor}
                className="min-h-[40px] px-3.5 rounded-xl bg-[#1F1A14] hover:bg-[#2B2218] border border-amber-500/45 text-xs font-semibold text-amber-400/90 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Building2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Mağazalar İçin: Rozet Sponsoru Ol</span>
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3.5">
              {sponsoredBadges.map((sb) => {
                const alreadyWon = user.claimedSponsoredBadgeIds.includes(sb.id);
                const quotaFull = sb.remainingQuota <= 0;
                const filledCount = sb.totalQuota - sb.remainingQuota;
                const pct = Math.round((filledCount / sb.totalQuota) * 100);

                return (
                  <article
                    key={sb.id}
                    data-testid={`sponsored-badge-${sb.id}`}
                    className="rounded-2xl bg-[#101216] border border-amber-500/40 p-4 flex flex-col justify-between gap-4 shadow-[inset_0_1px_0_rgba(251,191,36,0.2)]"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start gap-3">
                        <BadgeEmblemSvg emblem={sb.emblem} sponsored unlocked size="md" />
                        <div className="min-w-0 flex-1">
                          <p className="text-[11px] font-semibold text-amber-400 truncate">
                            Sponsor: {sb.sponsorName}
                          </p>
                          <h4 className="font-display text-base font-bold text-white leading-snug mt-0.5">
                            {sb.title}
                          </h4>
                          <p className="text-xs text-zinc-400 truncate mt-0.5">{sb.routeLabel}</p>
                        </div>
                      </div>

                      {/* Reward Highlight */}
                      <div className="p-3 rounded-xl bg-[#171410] border border-amber-700/70/25">
                        <p className="text-[11px] text-zinc-400">Kazanılacak Ödül</p>
                        <p className="text-xs sm:text-sm font-semibold text-amber-400/90 mt-0.5">
                          {sb.rewardTitle}
                        </p>
                      </div>

                      {/* Live Quota Counter */}
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-zinc-300">
                            İlk {sb.totalQuota} Kazanan Ödüllü
                          </span>
                          <span
                            data-testid={`quota-${sb.id}`}
                            className={`font-mono-num font-bold ${
                              sb.remainingQuota <= 2 ? 'text-red-400' : 'text-amber-400'
                            }`}
                          >
                            Kalan: {sb.remainingQuota}/{sb.totalQuota}
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-amber-700 to-amber-300 transition-all duration-500"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    {alreadyWon ? (
                      <button
                        type="button"
                        onClick={() => onOpenWallet({ tab: 'store' })}
                        className="w-full min-h-[42px] rounded-xl bg-emerald-500/15 hover:bg-emerald-500/22 border border-emerald-500/45 text-emerald-300 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <QrCode className="w-4 h-4" aria-hidden="true" />
                        <span>Ödülü Kazandın · QR Cüzdanı Aç</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={quotaFull}
                        onClick={() => handleTestCompleteSponsored(sb.id)}
                        className={`w-full min-h-[42px] rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                          quotaFull
                            ? 'bg-white/8 text-zinc-500 cursor-not-allowed'
                            : 'bg-gradient-to-r from-amber-700 to-amber-400 hover:from-orange-400 hover:to-amber-300 text-black'
                        }`}
                      >
                        <Gift className="w-4 h-4" aria-hidden="true" />
                        <span>{quotaFull ? 'Kota Doldu' : 'Tamamla (Test Et)'}</span>
                      </button>
                    )}
                  </article>
                );
              })}
            </div>
          </section>

          {/* PERSONAL METALLIC ACHIEVEMENT BADGES */}
          <section aria-label="Başarılarım ve Rozetler" className="space-y-3">
            <h3 className="font-display text-lg font-bold text-white">
              Başarılarım & Rota Rozetleri
            </h3>
            <div className="grid grid-cols-1 gap-3.5">
              {achievements.map((ach) => {
                const pct = Math.min(100, Math.round((ach.current / ach.target) * 100));
                return (
                  <article
                    key={ach.id}
                    className={`rounded-2xl p-4 border flex items-center gap-4 ${
                      ach.unlocked
                        ? 'bg-[#141619] border-amber-700/70/35'
                        : 'bg-[#111317] border-white/8'
                    }`}
                  >
                    <BadgeEmblemSvg emblem={ach.emblem} unlocked={ach.unlocked} size="md" />
                    <div className="min-w-0 flex-1 space-y-2">
                      <div>
                        <h4 className="font-display text-base font-bold text-white truncate">
                          {ach.title}
                        </h4>
                        <p className="text-xs text-zinc-400 line-clamp-2">{ach.subtitle}</p>
                      </div>

                      {/* Star Rating 1–5 */}
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-0.5" aria-label={`${ach.stars} yıldız`}>
                          {[1, 2, 3, 4, 5].map((s) => (
                            <Star
                              key={s}
                              className={`w-3.5 h-3.5 ${
                                s <= ach.stars
                                  ? 'fill-amber-400 text-amber-400'
                                  : 'text-zinc-600'
                              }`}
                              aria-hidden="true"
                            />
                          ))}
                        </div>
                        <span className="font-mono-num text-[11px] font-semibold text-amber-500/90">
                          {ach.current}/{ach.target}{' '}
                          {ach.current >= ach.target ? 'tamamlandı' : 'ilerleme'}
                        </span>
                      </div>

                      <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-amber-700 to-amber-400"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* TAB B: LEADERBOARD */}
      {subTab === 'leaderboard' && <LeaderboardPanel entries={leaderboardEntries} />}

      {/* TAB C: INSTAGRAM 3-COL GRID + PRO TELEMETRY */}
      {subTab === 'photos' && (
        <div className="space-y-5">
          {/* PRO Telemetry Card */}
          <section className="rounded-2xl bg-[#141619] border border-white/8 p-5">
            <div className="flex items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2">
                <Gauge className="w-5 h-5 text-amber-500/90" aria-hidden="true" />
                <h3 className="font-display text-base font-bold text-white">{t.telemetryTitle}</h3>
              </div>
              {!user.isPro && (
                <button
                  type="button"
                  onClick={onOpenProModal}
                  className="min-h-[36px] px-3 rounded-lg bg-amber-700/16 border border-amber-700/70/40 text-xs font-semibold text-amber-400/90 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.unlockWithPro}</span>
                </button>
              )}
            </div>

            {user.isPro ? (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
                <div className="p-3.5 rounded-xl bg-[#0D0F12] border border-white/8">
                  <p className="text-xs text-zinc-400">Maks. Yatış Açısı</p>
                  <p className="font-mono-num text-2xl font-bold text-amber-500/90 mt-0.5">44° Sağ</p>
                </div>
                <div className="p-3.5 rounded-xl bg-[#0D0F12] border border-white/8">
                  <p className="text-xs text-zinc-400">Son Sürüş Ort. Hız</p>
                  <p className="font-mono-num text-2xl font-bold text-white mt-0.5">78 km/s</p>
                </div>
                <div className="p-3.5 rounded-xl bg-[#0D0F12] border border-white/8">
                  <p className="text-xs text-zinc-400">Zirve Hız (Pist)</p>
                  <p className="font-mono-num text-2xl font-bold text-white mt-0.5">214 km/s</p>
                </div>
              </div>
            ) : (
              <p className="text-xs text-zinc-400">
                VULQ PRO ile her sürüşte kaydedilen viraj yatış açısı (sol/sağ °) ve hız eğrilerini
                burada analiz et.
              </p>
            )}
          </section>

          <div data-testid="garage-photo-grid" className="grid grid-cols-3 gap-1.5 sm:gap-3">
            {userPosts.map((post) => (
              <button
                key={post.id}
                type="button"
                onClick={() => setSelectedPost(post)}
                aria-label={`Fotoğrafı aç: ${post.location}`}
                className="group relative aspect-square rounded-lg sm:rounded-xl overflow-hidden bg-[#141619] border border-white/8 cursor-pointer text-left"
              >
                <SafeImage
                  src={post.imageUrl}
                  alt={post.caption}
                  fallbackTitle={post.location}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent opacity-80 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity flex flex-col justify-end p-2.5">
                  <p className="text-[11px] sm:text-xs font-medium text-white truncate">
                    {post.location}
                  </p>
                  <p className="text-[10px] sm:text-xs text-zinc-300 font-mono-num inline-flex items-center gap-1">
                    <Heart className="w-3 h-3 text-amber-500/90" aria-hidden="true" />
                    {post.likes}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* TAB D: COMPLETED ROUTES */}
      {subTab === 'routes' && (
        <div className="grid grid-cols-1 gap-4">
          {completedRoutes.map((route) => (
            <article
              key={route.id}
              className="rounded-2xl bg-[#141619] border border-white/8 overflow-hidden flex flex-col"
            >
              <div className="relative h-36 overflow-hidden">
                <SafeImage
                  src={route.coverImageUrl}
                  alt={route.title}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
                <div className="absolute bottom-3 left-3 right-3">
                  <p className="text-xs text-amber-400/90 font-medium">
                    {route.difficulty} · {route.distanceKm} km
                  </p>
                  <h4 className="font-display text-base font-bold text-white line-clamp-1">
                    {route.title}
                  </h4>
                </div>
              </div>
              <div className="p-4 flex items-center justify-between gap-2 mt-auto">
                <button
                  type="button"
                  onClick={() => onOpenRoute(route.id)}
                  className="min-h-[40px] px-3 rounded-lg bg-[#1D2026] hover:bg-[#262A32] text-xs font-medium text-zinc-200 cursor-pointer"
                >
                  {t.routeDetailBtn}
                </button>
                <button
                  type="button"
                  onClick={() => onStartGps(route)}
                  className="min-h-[40px] px-3.5 rounded-lg bg-amber-700 hover:bg-amber-600 text-black text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Navigation className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.rideWithGps}</span>
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* CELEBRATION MODAL WHEN WINNING A SPONSORED REWARD BADGE */}
      {wonVoucherCelebration && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Tebrikler Ödül Kazandın"
          className="fixed top-0 bottom-[calc(50px+max(env(safe-area-inset-bottom),24px))] left-1/2 -translate-x-1/2 w-full max-w-md z-[36] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.85, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 320, damping: 24 }}
            className="w-full max-w-md rounded-2xl bg-gradient-to-b from-[#25190D] via-[#141619] to-[#111317] border border-amber-400/60 p-6 text-center space-y-5 shadow-[0_0_50px_rgba(249,115,22,0.28)]"
          >
            <div className="flex justify-center">
              <BadgeEmblemSvg emblem="aegean" sponsored unlocked size="lg" />
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-bold text-amber-400">
                İlk {wonVoucherCelebration.totalQuota} İçinde {wonVoucherCelebration.wonRank}. Kazanan · +350 XP
              </p>
              <h3 className="font-display text-2xl font-extrabold text-white">
                Tebrikler, Ödülü Kaptın!
              </h3>
              <p className="text-sm text-zinc-300">
                <strong className="text-white">{wonVoucherCelebration.sponsorName}</strong>{' '}
                sponsorluğundaki <strong className="text-amber-400/90">{wonVoucherCelebration.badgeTitle}</strong>{' '}
                rozetini tamamladın.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-[#0B0C0E] border border-amber-700/70/40 space-y-1">
              <p className="text-xs text-zinc-400">Kazanılan Ekipman Ödülü</p>
              <p className="text-base font-bold text-amber-400/90">
                {wonVoucherCelebration.rewardTitle}
              </p>
              <p className="font-mono-num text-sm font-bold text-white pt-1">
                Kod: {wonVoucherCelebration.couponCode}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setWonVoucherCelebration(null)}
                className="min-h-[44px] rounded-xl bg-[#1F232B] hover:bg-[#2A303B] text-xs font-semibold text-zinc-200 cursor-pointer"
              >
                Kapat
              </button>
              <button
                type="button"
                onClick={() => {
                  const id = wonVoucherCelebration.id;
                  setWonVoucherCelebration(null);
                  onOpenWallet({ tab: 'store', voucherId: id });
                }}
                className="min-h-[44px] rounded-xl bg-gradient-to-r from-amber-700 to-amber-400 hover:from-orange-400 hover:to-amber-300 text-black text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <QrCode className="w-4 h-4" aria-hidden="true" />
                <span>QR Cüzdanda Gör</span>
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Lightbox BottomSheet */}
      {selectedPost && (
        <BottomSheet
          open
          ariaLabel="Sürüş fotoğrafı detayı"
          title={selectedPost.location}
          subtitle={`${selectedPost.authorBikeLabel} · ${selectedPost.timeAgo}`}
          onClose={() => setSelectedPost(null)}
        >
          <div className="aspect-[4/3] bg-black">
            <SafeImage
              src={selectedPost.imageUrl}
              alt={selectedPost.caption}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="p-5 space-y-2">
            <p className="text-sm text-zinc-200 leading-relaxed">{selectedPost.caption}</p>
            <p className="text-xs text-zinc-400 font-mono-num">{selectedPost.likes} beğeni</p>
          </div>
        </BottomSheet>
      )}

      {/* Share Photo BottomSheet */}
      {shareOpen && (
        <BottomSheet
          open
          ariaLabel="Sürüş Fotoğrafı Paylaş"
          title={t.shareRidePhoto}
          subtitle="Native kamera veya galeriden fotoğraf ekle"
          onClose={() => setShareOpen(false)}
        >
          <form onSubmit={handleSubmitPost} className="p-5 space-y-4">
            <div className="relative aspect-[4/3] rounded-xl overflow-hidden bg-[#0B0C0E] border border-white/10">
              <SafeImage src={photoPreview} alt="Önizleme" className="w-full h-full object-cover" />
              <input ref={fileRef} type="file" accept="image/*" onChange={handleUploadPhoto} className="hidden" />
              <button
                type="button"
                onClick={handleNativeCameraClick}
                className="absolute bottom-3 right-3 min-h-[38px] px-3 rounded-lg bg-black/80 hover:bg-black text-xs font-semibold text-white border border-white/15 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5 text-amber-500/90" aria-hidden="true" />
                <span>Kamera / Galeri</span>
              </button>
            </div>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Konum (Örn. Şirince Virajları)"
              className="w-full h-11 px-3.5 rounded-xl bg-[#0E1013] border border-white/12 text-sm text-white"
            />
            <textarea
              rows={3}
              required
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Sürüş notun..."
              className="w-full p-3 rounded-xl bg-[#0E1013] border border-white/12 text-sm text-white resize-none"
            />
            <button
              type="submit"
              className="w-full h-11 rounded-xl bg-amber-700 hover:bg-amber-600 text-black font-semibold text-sm cursor-pointer"
            >
              Paylaş
            </button>
          </form>
        </BottomSheet>
      )}

      {/* Switch Bike BottomSheet */}
      {bikeModalOpen && (
        <BottomSheet
          open
          ariaLabel="Garaj Motorunu Değiştir"
          title={t.changeBike}
          subtitle="Resmi Marka Sürüşleri uygunluğu seçtiğin motora göre belirlenir"
          onClose={() => setBikeModalOpen(false)}
          footer={
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setBikeModalOpen(false)}
                className="h-10 px-4 rounded-xl text-xs font-medium text-zinc-300 cursor-pointer"
              >
                Vazgeç
              </button>
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('success');
                  onUpdateBike(draftBikeId, draftYear);
                  setBikeModalOpen(false);
                }}
                className="h-10 px-5 rounded-xl bg-amber-700 hover:bg-amber-600 text-black text-xs font-semibold cursor-pointer"
              >
                Garajı Güncelle
              </button>
            </div>
          }
        >
          <div className="p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <div className="relative sm:col-span-8">
                <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
                <input
                  type="search"
                  placeholder="Marka veya model ara..."
                  value={bikeSearch}
                  onChange={(e) => setBikeSearch(e.target.value)}
                  className="w-full h-10 pl-9 pr-3 rounded-xl bg-[#0E1013] border border-white/12 text-sm text-white"
                />
              </div>
              <select
                aria-label="Model yılı"
                value={draftYear}
                onChange={(e) => setDraftYear(Number(e.target.value))}
                className="sm:col-span-4 h-10 px-3 rounded-xl bg-[#0E1013] border border-white/12 text-sm font-mono-num text-white"
              >
                {MODEL_YEARS.map((y) => (
                  <option key={y} value={y}>
                    {y} Model
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setBrandFilter(null)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                  brandFilter === null ? 'bg-amber-700 text-black font-semibold' : 'bg-[#1D2026] text-zinc-300'
                }`}
              >
                {t.allBrands}
              </button>
              {MOTORCYCLE_BRANDS.map((brand) => (
                <button
                  key={brand}
                  type="button"
                  onClick={() => setBrandFilter(brand)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                    brandFilter === brand ? 'bg-amber-700 text-black font-semibold' : 'bg-[#1D2026] text-zinc-300'
                  }`}
                >
                  {brand}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[280px] overflow-y-auto">
              {filteredBikes.map((b) => {
                const selected = b.id === draftBikeId;
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setDraftBikeId(b.id)}
                    className={`p-3 rounded-xl border text-left flex items-center justify-between gap-2 cursor-pointer ${
                      selected
                        ? 'bg-amber-700/12 border-amber-700/70 text-white'
                        : 'bg-[#0E1013] border-white/8 text-zinc-300'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-[11px] text-zinc-400 truncate">{b.brand}</p>
                      <p className="text-sm font-semibold text-white truncate">{b.model}</p>
                      <p className="text-[11px] font-mono-num text-zinc-400">
                        {b.cc} cc · {b.hp} HP
                      </p>
                    </div>
                    {selected && <Check className="w-4 h-4 text-amber-500/90 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>
        </BottomSheet>
      )}
    </div>
  );
}
