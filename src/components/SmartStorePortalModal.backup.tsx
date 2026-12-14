import { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Award,
  BadgeCheck,
  BrainCircuit,
  Building2,
  Check,
  CreditCard,
  BellRing,
  Flag,
  Gift,
  Lock,
  MapPin,
  Navigation,
  Package,
  Plus,
  Receipt,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  Store,
  Trophy,
  Truck,
  Upload,
  Wallet,
  Zap,
} from 'lucide-react';
import { OEM_BRAND_PRESETS, ROUTE_REGION_PRESETS } from '../data/catalog';
import { STUDIO_IMAGES } from '../data/motorcycles';
import { triggerHaptic } from '../lib/nativeDevice';
import { BadgeEmblemSvg } from './BadgeEmblemSvg';
import { BottomSheet } from './BottomSheet';
import { getOemThemeClasses } from './BrandArenaSection';
import type {
  AchievementEmblem,
  BadgePrestigeRequirement,
  BrandCampaign,
  BrandCampaignType,
  BrandRewardType,
  FlashCoupon,
  MarketplaceOrder,
  MerchantStore,
  MotorcycleModel,
  RouteItem,
  SponsoredBadge,
  SponsorPackageTier,
  StorePaymentMethod,
  StoreShowcaseProduct,
} from '../types/motorota';
import {
  calculateCampaignPaymentBreakdown,
  calculateShowcaseQuota,
  createFlashCouponForRoute,
  estimateTargetPushAudience,
  evaluateGiftWithAi,
  getDefaultProductVariants,
  getProPricingForLanguage,
  interpolatePolyline,
  scanRouteVenuesWithAi,
  validateBadgeTierCompatibility,
} from '../utils/motorotaLogic';
import type { LanguageCode } from '../i18n/translations';
import { SafeImage } from './SafeImage';

export type SmartStoreTab =
  | 'directory'
  | 'orders'
  | 'campaign'
  | 'flash_coupon'
  | 'storefront'
  | 'brand_partner';

interface SmartStorePortalModalProps {
  routes: RouteItem[];
  stores: MerchantStore[];
  userBike: MotorcycleModel;
  language?: LanguageCode;
  initialTab?: SmartStoreTab;
  initialRouteId?: string | null;
  initialStoreId?: string | null;
  cartCount: number;
  marketplaceOrders: MarketplaceOrder[];
  onAddToCart: (store: MerchantStore, product: StoreShowcaseProduct, size: string, color: string) => void;
  onBuyNow: (store: MerchantStore, product: StoreShowcaseProduct, size: string, color: string) => void;
  onOpenCart: () => void;
  onAdvanceOrderStatus: (orderId: string) => void;
  onMarkMerchantOrdersRead: () => void;
  onCreateStore: (store: MerchantStore) => void;
  onPublishCampaign: (
    storeId: string,
    badge: SponsoredBadge,
    contributionAddedTl: number,
    escrowAddedTl: number
  ) => void;
  onPublishBrandCampaign: (campaign: BrandCampaign) => void;
  onAddShowcaseProduct: (storeId: string, product: StoreShowcaseProduct) => void;
  onPublishFlashCoupon: (routeId: string, coupon: FlashCoupon) => void;
  onCreateVenueSponsoredRoute: (route: RouteItem) => void;
  onClose: () => void;
}

const PRESTIGE_OPTIONS: Array<{
  id: BadgePrestigeRequirement;
  title: string;
  subtitle: string;
  minTier: 'Bronz' | 'Altın' | 'Elit';
}> = [
  {
    id: 'single_route',
    title: 'Standart Tek Rota Rozeti',
    subtitle: 'Seçili güzergahı 1 kez güvenle tamamlayan ilk kazananlar',
    minTier: 'Bronz',
  },
  {
    id: 'night_5_routes',
    title: 'Gece Kartalı (5 Gece Sürüşü)',
    subtitle: '5 gece rotasını doğrulamayla tamamlayan sürücüler',
    minTier: 'Bronz',
  },
  {
    id: 'convoy_leader_20',
    title: '20 Kişilik Konvoy Lideri Rozeti',
    subtitle: 'En az 20 motorculuk büyük grup sürüşünü yöneten liderler (Altın/Elit)',
    minTier: 'Altın',
  },
  {
    id: 'master_20_routes',
    title: '20 Rota Tamamlamış Usta Sürücü Rozeti',
    subtitle: '20 onaylı güzergah tamamlamış yüksek prestijli ustalar (Altın/Elit)',
    minTier: 'Elit',
  },
];

const REWARD_CATEGORIES: SponsoredBadge['rewardCategory'][] = [
  'Kask',
  'Eldiven',
  'Mont',
  'İnterkom',
  'Vizör',
  'Bakım Seti',
  'Hediye Çeki',
];

const QUOTA_OPTIONS = [5, 10, 20, 25];

const PACKAGE_OPTIONS: SponsorPackageTier[] = [
  'Öne Çıkan Rozet + Harita Pini',
  'Global Vitrin + Rota Sponsoru',
  'Standart Rozet Sponsorluğu',
];

export function SmartStorePortalModal({
  routes,
  stores,
  userBike,
  language = 'tr',
  initialTab = 'directory',
  initialRouteId = null,
  initialStoreId = null,
  cartCount,
  marketplaceOrders,
  onAddToCart,
  onBuyNow,
  onOpenCart,
  onAdvanceOrderStatus,
  onMarkMerchantOrdersRead,
  onCreateStore,
  onPublishCampaign,
  onPublishBrandCampaign,
  onAddShowcaseProduct,
  onPublishFlashCoupon,
  onCreateVenueSponsoredRoute,
  onClose,
}: SmartStorePortalModalProps) {
  const myStores = useMemo(() => stores.filter((s) => s.isUserOwned), [stores]);
  const defaultStore = myStores[0] ?? stores[0];

  const [activeTab, setActiveTab] = useState<SmartStoreTab>(initialTab);
  const [activeStoreId, setActiveStoreId] = useState<string>(
    initialStoreId ?? defaultStore?.id ?? ''
  );
  const [directoryStoreId, setDirectoryStoreId] = useState<string>(
    initialStoreId ?? stores[0]?.id ?? ''
  );
  // Selected size & color per product ID for Marketplace Add-to-Cart / Buy-Now
  const [selectedVariants, setSelectedVariants] = useState<
    Record<string, { size: string; color: string }>
  >({});

  const unreadOrdersCount = useMemo(
    () => marketplaceOrders.filter((o) => o.unreadByMerchant).length,
    [marketplaceOrders]
  );

  function getSelectedVariant(prod: StoreShowcaseProduct) {
    const defaults = getDefaultProductVariants(prod.category);
    const sizes = prod.sizes?.length ? prod.sizes : defaults.sizes;
    const colors = prod.colors?.length ? prod.colors : defaults.colors;
    const existing = selectedVariants[prod.id];
    return {
      sizes,
      colors,
      size: existing?.size ?? sizes[Math.min(2, sizes.length - 1)] ?? sizes[0],
      color: existing?.color ?? colors[0],
    };
  }

  function setProductVariant(prodId: string, patch: Partial<{ size: string; color: string }>, prod: StoreShowcaseProduct) {
    const current = getSelectedVariant(prod);
    setSelectedVariants((prev) => ({
      ...prev,
      [prodId]: {
        size: patch.size ?? current.size,
        color: patch.color ?? current.color,
      },
    }));
  }

  // Create New Store form
  const [showCreateStore, setShowCreateStore] = useState(false);
  const [newStoreName, setNewStoreName] = useState('');
  const [newStoreCity, setNewStoreCity] = useState('');
  const [newStoreAddress, setNewStoreAddress] = useState('');
  const [newStoreTax, setNewStoreTax] = useState('TR-3519084412');
  const [newStoreLogoUrl, setNewStoreLogoUrl] = useState<string | undefined>(undefined);
  const [storeFormError, setStoreFormError] = useState('');
  const storeLogoRef = useRef<HTMLInputElement>(null);

  // Campaign + AI Valuation + Payment state
  const [selectedRouteId, setSelectedRouteId] = useState<string>(
    initialRouteId && routes.some((r) => r.id === initialRouteId)
      ? initialRouteId
      : routes[0]?.id ?? ''
  );
  const [giftName, setGiftName] = useState('Shoei NXR2 Kask');
  const [estimatedValueTl, setEstimatedValueTl] = useState<number>(22000);
  const [rewardCategory, setRewardCategory] =
    useState<SponsoredBadge['rewardCategory']>('Kask');
  const [prestigeReq, setPrestigeReq] = useState<BadgePrestigeRequirement>('master_20_routes');
  const [winnerQuota, setWinnerQuota] = useState<number>(5);
  const [packageTier, setPackageTier] = useState<SponsorPackageTier>(
    'Öne Çıkan Rozet + Harita Pini'
  );
  const [paymentMethod, setPaymentMethod] = useState<StorePaymentMethod>('escrow_pool');
  const [cardLast4, setCardLast4] = useState('4543 •••• •••• 8910');
  const [campaignStep, setCampaignStep] = useState<'design' | 'payment'>('design');
  const [campaignError, setCampaignError] = useState('');

  // Add Showcase Product form
  const [prodName, setProdName] = useState('');
  const [prodCategory, setProdCategory] = useState('Kask');
  const [prodPriceTl, setProdPriceTl] = useState<number>(4500);
  const [prodStock, setProdStock] = useState<StoreShowcaseProduct['stockStatus']>('Stokta Var');
  const [prodImage, setProdImage] = useState<string>(STUDIO_IMAGES.naked);
  const [prodError, setProdError] = useState('');
  const prodFileRef = useRef<HTMLInputElement>(null);

  // Directions sheet state (no window.open)
  const [directionsBanner, setDirectionsBanner] = useState<string | null>(null);

  // Flash Coupon Publisher state
  const [fcRouteId, setFcRouteId] = useState<string>(
    initialRouteId && routes.some((r) => r.id === initialRouteId)
      ? initialRouteId
      : routes[0]?.id ?? ''
  );
  const [fcVenueName, setFcVenueName] = useState(defaultStore?.name ?? 'Zeytin Dalı Moto Kafe');
  const [fcOfferText, setFcOfferText] = useState('Kaskını gösterene %20 indirim + Türk kahvesi ikram');
  const [fcTimeWindow, setFcTimeWindow] = useState('09:00 – 14:00');
  const [fcQuota, setFcQuota] = useState<number>(25);

  // Venue-Sponsored Route Creator state
  const [vsrTitle, setVsrTitle] = useState('');
  const [vsrRegionPresetId, setVsrRegionPresetId] = useState(ROUTE_REGION_PRESETS[0].id);
  const [vsrDateTime, setVsrDateTime] = useState('Cumartesi · 09:00');
  const [vsrPerk, setVsrPerk] = useState('Dükkanımızda ücretsiz kahve + ücretsiz lastik basınç kontrolü');
  const [vsrError, setVsrError] = useState('');

  // Corporate OEM Brand Partner Portal state
  const [oemBrandName, setOemBrandName] = useState<string>(OEM_BRAND_PRESETS[3].brandName); // Ducati default for quick testing
  const [oemCampaignType, setOemCampaignType] = useState<BrandCampaignType>('open_showcase');
  const [oemTitle, setOemTitle] = useState('Redline Panigale & Monster Boğaz Etabı');
  const [oemSubtitle, setOemSubtitle] = useState(
    'Yetkili showroom bitişli resmi marka sürüşü, pist günü çekilişi ve özel fabrika rozeti.'
  );
  const [oemRegionId, setOemRegionId] = useState<string>(ROUTE_REGION_PRESETS[1].id);
  const [oemStartPoint, setOemStartPoint] = useState('Bebek Sahil Buluşma');
  const [oemCheckpointsText, setOemCheckpointsText] = useState(
    'Polonezköy Orman Virajı, Riva Kıyı Kontrol, Şile Çıkışı'
  );
  const [oemDealerName, setOemDealerName] = useState(OEM_BRAND_PRESETS[3].defaultDealerName);
  const [oemDealerCity, setOemDealerCity] = useState(OEM_BRAND_PRESETS[3].defaultDealerCity);
  const [oemRewardType, setOemRewardType] = useState<BrandRewardType>('track_day');
  const [oemRewardTitle, setOemRewardTitle] = useState(
    'İstanbul Park Pist Günü Bileti + Orijinal Ducati Corse Tişört'
  );
  const [oemQuota, setOemQuota] = useState<number>(30);
  const [oemBudgetTl, setOemBudgetTl] = useState<number>(250000);
  const [oemBadgeName, setOemBadgeName] = useState('Ducati Redline Fabrika Rozeti');
  const [oemBadgeEmblem, setOemBadgeEmblem] = useState<AchievementEmblem>('curves');
  const [oemError, setOemError] = useState('');

  const selectedOemPreset =
    OEM_BRAND_PRESETS.find((p) => p.brandName === oemBrandName) ?? OEM_BRAND_PRESETS[0];

  const oemAudiencePreview = useMemo(
    () =>
      estimateTargetPushAudience(
        {
          brandName: selectedOemPreset.brandName,
          campaignType: oemCampaignType,
          targetBrandFilter:
            oemCampaignType === 'brand_loyalty' ? selectedOemPreset.brandName : undefined,
          targetSegmentFilter: oemCampaignType === 'segment_exclusive' ? 'Adventure' : undefined,
        },
        userBike
      ),
    [selectedOemPreset.brandName, oemCampaignType, userBike]
  );

  const activeStore = stores.find((s) => s.id === activeStoreId) ?? defaultStore;
  const directoryStore = stores.find((s) => s.id === directoryStoreId) ?? stores[0];
  const selectedRoute = routes.find((r) => r.id === selectedRouteId) ?? routes[0];

  // Live VULQ AI Valuation Engine
  const aiResult = useMemo(
    () => evaluateGiftWithAi(giftName, estimatedValueTl),
    [giftName, estimatedValueTl]
  );

  // Badge Prestige Compatibility Rule Check
  const compatibility = useMemo(
    () => validateBadgeTierCompatibility(aiResult.tier, prestigeReq),
    [aiResult.tier, prestigeReq]
  );

  // Transparent Payment Breakdown
  const paymentSummary = useMemo(
    () => calculateCampaignPaymentBreakdown(aiResult.verifiedMarketValueTl, winnerQuota, paymentMethod),
    [aiResult.verifiedMarketValueTl, winnerQuota, paymentMethod]
  );

  const bonusShowcaseSlots = calculateShowcaseQuota(aiResult.verifiedMarketValueTl);
  const currentMaxQuota = activeStore ? calculateShowcaseQuota(activeStore.totalGiftContributionTl) : 0;
  const currentUsedQuota = activeStore ? activeStore.products.length : 0;

  function applyQuickPreset(
    name: string,
    val: number,
    cat: SponsoredBadge['rewardCategory'],
    prestige: BadgePrestigeRequirement
  ) {
    setGiftName(name);
    setEstimatedValueTl(val);
    setRewardCategory(cat);
    setPrestigeReq(prestige);
    setCampaignError('');
  }

  function handleStoreLogoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setNewStoreLogoUrl(reader.result);
    };
    reader.readAsDataURL(file);
  }

  function handleProdImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setProdImage(reader.result);
    };
    reader.readAsDataURL(file);
  }

  function handleCreateStoreSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (newStoreName.trim().length < 2) {
      setStoreFormError('Lütfen mağaza adını girin.');
      return;
    }
    if (newStoreCity.trim().length < 2) {
      setStoreFormError('Lütfen şehir ve konum bilgisini girin.');
      return;
    }
    setStoreFormError('');

    const initials =
      newStoreName
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((w) => w[0]?.toUpperCase() ?? '')
        .join('') || 'MS';

    const created: MerchantStore = {
      id: `store-${Date.now()}`,
      name: newStoreName.trim(),
      city: newStoreCity.trim(),
      address: newStoreAddress.trim() || `${newStoreCity.trim()} Merkez Ekipman Şubesi`,
      logoInitials: initials,
      logoUrl: newStoreLogoUrl,
      taxNumber: newStoreTax.trim() || 'TR-0000000000',
      verifiedBusiness: true,
      totalGiftContributionTl: 1000,
      escrowBalanceTl: 5000,
      products: [],
      isUserOwned: true,
    };

    triggerHaptic('success');
    onCreateStore(created);
    setActiveStoreId(created.id);
    setDirectoryStoreId(created.id);
    setShowCreateStore(false);
    setNewStoreName('');
    setNewStoreCity('');
    setNewStoreAddress('');
  }

  function handleProceedToPayment() {
    if (giftName.trim().length < 3) {
      setCampaignError('Lütfen en az 3 karakterli bir hediye ürün adı girin.');
      return;
    }
    if (estimatedValueTl < 500) {
      setCampaignError('Minimum hediye değeri 500 TL olmalıdır.');
      return;
    }
    if (!compatibility.allowed) {
      setCampaignError(
        compatibility.warning ??
          'Seçili rozet seviyesi bu hediye tutarı ile uyumlu değil.'
      );
      return;
    }
    setCampaignError('');
    setCampaignStep('payment');
  }

  function handleConfirmPaymentAndPublish() {
    if (!activeStore || !selectedRoute) return;
    if (!compatibility.allowed) {
      setCampaignError(compatibility.warning ?? 'Uyumsuz rozet seviyesi.');
      setCampaignStep('design');
      return;
    }

    const prefix =
      activeStore.name
        .replace(/[^a-zA-Z0-9]/g, '')
        .toUpperCase()
        .slice(0, 4) || 'SHOP';

    const prestigeInfo = PRESTIGE_OPTIONS.find((p) => p.id === prestigeReq);
    const badge: SponsoredBadge = {
      id: `sp-smart-${Date.now()}`,
      title:
        prestigeReq === 'master_20_routes'
          ? `${selectedRoute.region.split('·')[1]?.trim() || 'VULQ'} Usta Sürücü Ödülü`
          : prestigeReq === 'convoy_leader_20'
            ? `${selectedRoute.title.split('–')[0].trim()} Konvoy Lideri`
            : `${selectedRoute.title.split('–')[0].trim()} Sponsorlu Etap`,
      routeId: selectedRoute.id,
      routeLabel: `${selectedRoute.title} (${prestigeInfo?.title ?? ''})`,
      sponsorName: activeStore.name,
      sponsorStoreId: activeStore.id,
      sponsorLogoInitials: activeStore.logoInitials,
      sponsorLogoUrl: activeStore.logoUrl,
      rewardTitle: `${giftName.trim()} (${aiResult.verifiedMarketValueTl.toLocaleString('tr-TR')} TL · ${aiResult.tier})`,
      rewardCategory,
      estimatedValueTl: aiResult.verifiedMarketValueTl,
      aiTier: aiResult.tier,
      prestigeRequirement: prestigeReq,
      paymentMethod,
      totalQuota: winnerQuota,
      remainingQuota: winnerQuota,
      packageTier,
      emblem: aiResult.tier === 'Elit' ? 'alps' : aiResult.tier === 'Altın' ? 'curves' : 'aegean',
      expiresAt: '31 Aralık 2026',
      codePrefix: prefix,
    };

    triggerHaptic('success');
    onPublishCampaign(
      activeStore.id,
      badge,
      aiResult.verifiedMarketValueTl,
      paymentSummary.escrowHoldTl
    );
    setCampaignStep('design');
    setActiveTab('storefront');
  }

  function handleAddProductSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!activeStore) return;
    if (currentUsedQuota >= currentMaxQuota) {
      setProdError(
        `Vitrin hakkın doldu (${currentUsedQuota}/${currentMaxQuota}). Her 1.000 TL yeni hediye katkısı +3 vitrin hakkı açar!`
      );
      return;
    }
    if (prodName.trim().length < 3) {
      setProdError('Lütfen ürün adını girin.');
      return;
    }
    setProdError('');

    const product: StoreShowcaseProduct = {
      id: `prod-${Date.now()}`,
      name: prodName.trim(),
      category: prodCategory,
      priceTl: Math.max(100, Number(prodPriceTl) || 1000),
      stockStatus: prodStock,
      imageUrl: prodImage,
      directionsQuery: `${activeStore.name}, ${activeStore.address}`,
    };

    onAddShowcaseProduct(activeStore.id, product);
    setProdName('');
  }

  const tierBadgeStyle =
    aiResult.tier === 'Elit'
      ? 'bg-amber-400/20 text-amber-300 border-amber-400/60'
      : aiResult.tier === 'Altın'
        ? 'bg-orange-500/20 text-orange-300 border-orange-500/50'
        : 'bg-zinc-700/40 text-zinc-200 border-zinc-500/40';

  return (
    <BottomSheet
      ariaLabel="VULQ Akıllı Mağaza ve Pazaryeri Portalı"
      title="Ekipman Pazaryeri"
      subtitle="Güvenli %95/%5 Split Ödeme · Mağaza Portalı"
      onClose={onClose}
      headerRight={
        <button
          type="button"
          data-testid="store-modal-open-cart-btn"
          onClick={() => {
            triggerHaptic('light');
            onClose();
            onOpenCart();
          }}
          className="relative min-h-[36px] px-2.5 rounded-xl bg-orange-500/15 hover:bg-orange-500/25 border border-orange-500/45 text-orange-300 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <ShoppingBag className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Sepet</span>
          {cartCount > 0 && (
            <span
              data-testid="store-modal-cart-count"
              className="px-1.5 py-0.5 rounded-full bg-orange-500 text-black text-[10px] font-mono-num font-extrabold leading-none"
            >
              {cartCount}
            </span>
          )}
        </button>
      }
    >
      <div className="bg-[#111317] flex flex-col">

        {/* Main Portal Tabs (Horizontal Scrollable Pill Strip) */}
        <div
          role="tablist"
          aria-label="Mağaza, pazaryeri ve OEM marka portal sekmeleri"
          className="px-3.5 pt-3 pb-2 bg-[#111317] border-b border-white/8 flex gap-2 overflow-x-auto"
        >
          <button
            type="button"
            role="tab"
            data-testid="portal-tab-directory"
            aria-selected={activeTab === 'directory'}
            onClick={() => {
              triggerHaptic('light');
              setActiveTab('directory');
            }}
            className={`shrink-0 min-h-[38px] px-3 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              activeTab === 'directory'
                ? 'bg-orange-500 text-black'
                : 'bg-[#191C22] text-zinc-200 hover:text-white'
            }`}
          >
            <Store className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Ekipman Vitrinleri ({stores.length})</span>
          </button>

          <button
            type="button"
            role="tab"
            data-testid="portal-tab-orders"
            aria-selected={activeTab === 'orders'}
            onClick={() => {
              triggerHaptic('light');
              setActiveTab('orders');
              if (unreadOrdersCount > 0) {
                onMarkMerchantOrdersRead();
              }
            }}
            className={`shrink-0 min-h-[38px] px-3 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              activeTab === 'orders'
                ? 'bg-orange-500 text-black'
                : 'bg-[#191C22] text-emerald-300 border border-emerald-500/35 hover:text-white'
            }`}
          >
            <Receipt className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Siparişler & Hakediş (%95)</span>
            {unreadOrdersCount > 0 && (
              <span
                data-testid="merchant-unread-orders-badge"
                className="px-1.5 py-0.5 rounded-full bg-orange-500 text-black text-[10px] font-mono-num font-extrabold leading-none"
              >
                {unreadOrdersCount} YENİ
              </span>
            )}
          </button>

          <button
            type="button"
            role="tab"
            data-testid="portal-tab-brand-partner"
            aria-selected={activeTab === 'brand_partner'}
            onClick={() => {
              triggerHaptic('light');
              setActiveTab('brand_partner');
            }}
            className={`shrink-0 min-h-[38px] px-3 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              activeTab === 'brand_partner'
                ? 'bg-[#0057FF] text-white'
                : 'bg-[#191C22] text-sky-300 border border-[#0057FF]/35 hover:text-white'
            }`}
          >
            <Trophy className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Marka Partneri (OEM)</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'campaign'}
            onClick={() => {
              triggerHaptic('light');
              setActiveTab('campaign');
            }}
            className={`shrink-0 min-h-[38px] px-3 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              activeTab === 'campaign'
                ? 'bg-orange-500 text-black'
                : 'bg-[#191C22] text-zinc-300 hover:text-white'
            }`}
          >
            <BrainCircuit className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Güzergaha Hediye & AI</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'flash_coupon'}
            onClick={() => {
              triggerHaptic('light');
              setActiveTab('flash_coupon');
            }}
            className={`shrink-0 min-h-[38px] px-3 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              activeTab === 'flash_coupon'
                ? 'bg-orange-500 text-black'
                : 'bg-[#191C22] text-zinc-300 hover:text-white'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Flaş Kupon</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'storefront'}
            onClick={() => {
              triggerHaptic('light');
              setActiveTab('storefront');
            }}
            className={`shrink-0 min-h-[38px] px-3 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              activeTab === 'storefront'
                ? 'bg-orange-500 text-black'
                : 'bg-[#191C22] text-zinc-300 hover:text-white'
            }`}
          >
            <Package className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Vitrin Kredisi</span>
          </button>
        </div>

        {/* Directions Inline Banner */}
        {directionsBanner && (
          <div
            role="status"
            className="mx-5 mt-3 p-3 rounded-xl bg-emerald-500/12 border border-emerald-500/40 flex items-center justify-between gap-3 text-xs text-emerald-200"
          >
            <div className="flex items-center gap-2 min-w-0">
              <Navigation className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
              <span className="truncate">{directionsBanner}</span>
            </div>
            <button
              type="button"
              onClick={() => setDirectionsBanner(null)}
              className="text-emerald-300 hover:text-white font-semibold shrink-0 cursor-pointer"
            >
              Tamam
            </button>
          </div>
        )}

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* TAB 1: ADD GIFT TO ROUTE + AI VALUATION + ESCROW PAYMENT */}
          {activeTab === 'campaign' && (
            <div className="space-y-5">
              {/* Active Merchant Selector Strip */}
              <div className="p-3.5 rounded-2xl bg-[#16191F] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-orange-500/18 border border-orange-500/40 flex items-center justify-center font-display font-bold text-orange-300 shrink-0">
                    {activeStore?.logoInitials}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-white flex items-center gap-1.5 truncate">
                      <span>{activeStore?.name}</span>
                      {activeStore?.verifiedBusiness && (
                        <BadgeCheck
                          className="w-4 h-4 text-emerald-400 shrink-0"
                          aria-label="Doğrulanmış İşletme"
                        />
                      )}
                    </p>
                    <p className="text-xs text-zinc-400 truncate">
                      {activeStore?.city} · Vergi No: {activeStore?.taxNumber} · Vitrin Hakkı:{' '}
                      <strong className="text-amber-300 font-mono-num">
                        {currentUsedQuota}/{currentMaxQuota} Ürün
                      </strong>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {stores.length > 1 && (
                    <select
                      aria-label="Aktif mağaza seç"
                      value={activeStoreId}
                      onChange={(e) => setActiveStoreId(e.target.value)}
                      className="h-9 px-2.5 rounded-lg bg-[#0D0F12] border border-white/12 text-xs text-white cursor-pointer"
                    >
                      {stores.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('storefront');
                      setShowCreateStore(true);
                    }}
                    className="min-h-[36px] px-3 rounded-lg bg-[#22262F] hover:bg-[#2B303C] text-xs font-semibold text-orange-300 cursor-pointer whitespace-nowrap"
                  >
                    + Kendi Mağazanı Oluştur
                  </button>
                </div>
              </div>

              {campaignStep === 'design' ? (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                  {/* Left: Route & Gift Form */}
                  <div className="lg:col-span-7 space-y-4">
                    {/* Route Picker */}
                    <div className="space-y-1.5">
                      <label htmlFor="smart-route-select" className="text-xs font-semibold text-zinc-300">
                        1. Hediyeyi Ekleyeceğin Güzergahı Seç
                      </label>
                      <select
                        id="smart-route-select"
                        value={selectedRouteId}
                        onChange={(e) => setSelectedRouteId(e.target.value)}
                        className="w-full h-11 px-3 rounded-xl bg-[#0B0C0E] border border-white/12 text-sm text-white focus:outline-none focus:border-orange-500 cursor-pointer"
                      >
                        {routes.map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.title} ({r.region} · {r.distanceKm} km)
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Quick AI Test Presets */}
                    <div className="space-y-1.5">
                      <span className="block text-[11px] font-medium text-zinc-400">
                        Hızlı AI Değerleme Test Örnekleri:
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            applyQuickPreset('Shoei NXR2 Kask', 22000, 'Kask', 'master_20_routes')
                          }
                          className="px-2.5 py-1.5 rounded-lg bg-[#1A1D24] hover:bg-[#232732] border border-amber-500/35 text-[11px] font-semibold text-amber-300 cursor-pointer"
                        >
                          Shoei NXR2 Kask (22.000 TL · Elit)
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            applyQuickPreset('Cardo Packtalk İnterkom', 7500, 'İnterkom', 'convoy_leader_20')
                          }
                          className="px-2.5 py-1.5 rounded-lg bg-[#1A1D24] hover:bg-[#232732] border border-orange-500/35 text-[11px] font-semibold text-orange-300 cursor-pointer"
                        >
                          Cardo İnterkom (7.500 TL · Altın)
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            applyQuickPreset('Zincir Bakım Seti', 1000, 'Bakım Seti', 'single_route')
                          }
                          className="px-2.5 py-1.5 rounded-lg bg-[#1A1D24] hover:bg-[#232732] border border-white/12 text-[11px] font-semibold text-zinc-300 cursor-pointer"
                        >
                          Zincir Bakım Seti (1.000 TL · Bronz)
                        </button>
                      </div>
                    </div>

                    {/* Gift Product Name & Estimated Value */}
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                      <div className="sm:col-span-7 space-y-1.5">
                        <label htmlFor="smart-gift-name" className="text-xs font-semibold text-zinc-300">
                          2. Hediye Ürün Adı
                        </label>
                        <input
                          id="smart-gift-name"
                          type="text"
                          value={giftName}
                          onChange={(e) => {
                            setGiftName(e.target.value);
                            if (campaignError) setCampaignError('');
                          }}
                          placeholder="Örn. Shoei NXR2 Kask veya Zincir Bakım Seti"
                          className="w-full h-11 px-3.5 rounded-xl bg-[#0B0C0E] border border-white/12 text-sm text-white focus:outline-none focus:border-orange-500"
                        />
                      </div>

                      <div className="sm:col-span-5 space-y-1.5">
                        <label htmlFor="smart-gift-value" className="text-xs font-semibold text-zinc-300">
                          Tahmini Değer (TL)
                        </label>
                        <input
                          id="smart-gift-value"
                          type="number"
                          min={500}
                          step={500}
                          value={estimatedValueTl}
                          onChange={(e) => {
                            setEstimatedValueTl(Number(e.target.value));
                            if (campaignError) setCampaignError('');
                          }}
                          className="w-full h-11 px-3.5 rounded-xl bg-[#0B0C0E] border border-white/12 text-sm font-mono-num font-bold text-orange-300 focus:outline-none focus:border-orange-500"
                        />
                      </div>
                    </div>

                    {/* Reward Category */}
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {REWARD_CATEGORIES.map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setRewardCategory(cat)}
                          className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                            rewardCategory === cat
                              ? 'bg-orange-500 text-black border-orange-500'
                              : 'bg-[#0B0C0E] text-zinc-300 border-white/10 hover:border-white/25'
                          }`}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>

                    {/* Prestige Badge Matching Rule Selector */}
                    <div className="space-y-2">
                      <span className="block text-xs font-semibold text-zinc-300">
                        3. Bağlanacak Rozet & Prestij Seviyesi (AI Kural Denetimli)
                      </span>
                      <div className="space-y-2">
                        {PRESTIGE_OPTIONS.map((opt) => {
                          const selected = prestigeReq === opt.id;
                          const check = validateBadgeTierCompatibility(aiResult.tier, opt.id);
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => {
                                setPrestigeReq(opt.id);
                                setCampaignError('');
                              }}
                              className={`w-full p-3 rounded-xl border text-left flex items-start justify-between gap-3 transition-colors cursor-pointer ${
                                selected
                                  ? check.allowed
                                    ? 'bg-orange-500/12 border-orange-500 text-white'
                                    : 'bg-red-500/12 border-red-500 text-red-100'
                                  : 'bg-[#0B0C0E] border-white/10 text-zinc-300 hover:border-white/25'
                              }`}
                            >
                              <div className="min-w-0">
                                <p className="text-xs sm:text-sm font-semibold flex items-center gap-1.5">
                                  {!check.allowed && (
                                    <Lock className="w-3.5 h-3.5 text-red-400 shrink-0" aria-hidden="true" />
                                  )}
                                  <span>{opt.title}</span>
                                </p>
                                <p className="text-[11px] text-zinc-400 mt-0.5">{opt.subtitle}</p>
                              </div>
                              <span className="text-[11px] font-mono-num font-semibold text-amber-400 shrink-0">
                                Min. {opt.minTier}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Winner Quota */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {QUOTA_OPTIONS.map((q) => (
                        <button
                          key={q}
                          type="button"
                          onClick={() => setWinnerQuota(q)}
                          className={`min-h-[40px] rounded-xl text-xs font-mono-num font-semibold border cursor-pointer ${
                            winnerQuota === q
                              ? 'bg-orange-500/18 border-orange-500 text-orange-300'
                              : 'bg-[#0B0C0E] border-white/10 text-zinc-300'
                          }`}
                        >
                          İlk {q} Kazanan
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Right: Live VULQ AI Valuation Card */}
                  <aside className="lg:col-span-5 space-y-4">
                    <div
                      data-testid="ai-valuation-panel"
                      className="rounded-2xl bg-gradient-to-b from-[#1D1711] via-[#15181F] to-[#111317] border border-amber-500/40 p-4 space-y-4"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <BrainCircuit className="w-5 h-5 text-amber-400" aria-hidden="true" />
                          <h3 className="font-display text-sm font-bold text-white">
                            VULQ AI Değer Kontrolü
                          </h3>
                        </div>
                        <span className="text-[11px] font-mono-num text-emerald-400 font-semibold">
                          %{aiResult.confidencePercent} Güven
                        </span>
                      </div>

                      <div className="p-3.5 rounded-xl bg-[#0B0C0E] border border-white/10 space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-zinc-400">AI Doğrulanan Piyasa Değeri</span>
                          <span className="font-mono-num text-base font-extrabold text-white">
                            {aiResult.verifiedMarketValueTl.toLocaleString('tr-TR')} TL
                          </span>
                        </div>

                        <div className="flex items-center justify-between text-xs">
                          <span className="text-zinc-400">Belirlenen Ödül Seviyesi</span>
                          <span
                            data-testid="ai-tier-badge"
                            className={`px-2 py-0.5 rounded-md border text-xs font-bold ${tierBadgeStyle}`}
                          >
                            {aiResult.tier} Seviye
                          </span>
                        </div>

                        <p className="text-[11px] text-zinc-400 leading-relaxed pt-1 border-t border-white/8">
                          {aiResult.marketNote}
                        </p>
                      </div>

                      {/* Dynamic Showcase Credit Preview */}
                      <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 space-y-1">
                        <p className="text-[11px] font-semibold text-emerald-300 flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Dinamik Vitrin Kredisi Kazancı</span>
                        </p>
                        <p className="text-xs text-zinc-200">
                          Bu kampanyayla mağazana{' '}
                          <strong className="text-white font-mono-num">
                            +{bonusShowcaseSlots} Ürün Vitrin Hakkı
                          </strong>{' '}
                          (her 1.000 TL için 3 ürün) anında tanımlanır.
                        </p>
                      </div>

                      {/* AI Prestige Rule Alert if blocked */}
                      {!compatibility.allowed ? (
                        <div
                          role="alert"
                          data-testid="ai-prestige-warning"
                          className="p-3.5 rounded-xl bg-red-500/15 border border-red-500/50 text-xs text-red-200 space-y-2"
                        >
                          <p className="font-bold flex items-center gap-1.5 text-red-300">
                            <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                            <span>Rozet Eşleştirme Engellendi</span>
                          </p>
                          <p className="leading-relaxed">{compatibility.warning}</p>
                          <button
                            type="button"
                            onClick={() => setPrestigeReq(aiResult.recommendedPrestige)}
                            className="w-full min-h-[36px] rounded-lg bg-red-500/25 hover:bg-red-500/35 text-white font-semibold cursor-pointer"
                          >
                            AI Önerilen Rozete Geç
                          </button>
                        </div>
                      ) : (
                        <div className="p-3 rounded-xl bg-[#0B0C0E] border border-emerald-500/35 text-xs text-emerald-300 flex items-center gap-2">
                          <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>Rozet prestij seviyesi AI kurallarıyla %100 uyumlu.</span>
                        </div>
                      )}

                      {campaignError && (
                        <p role="alert" className="text-xs text-red-400 font-medium">
                          {campaignError}
                        </p>
                      )}

                      <button
                        type="button"
                        onClick={handleProceedToPayment}
                        disabled={!compatibility.allowed}
                        className={`w-full min-h-[46px] rounded-xl font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                          compatibility.allowed
                            ? 'bg-orange-500 hover:bg-orange-400 text-black'
                            : 'bg-white/10 text-zinc-500 cursor-not-allowed'
                        }`}
                      >
                        <CreditCard className="w-4 h-4" aria-hidden="true" />
                        <span>Ödeme Adımına Geç</span>
                      </button>
                    </div>
                  </aside>
                </div>
              ) : (
                /* STEP 2: PAYMENT & ESCROW CHECKOUT */
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                  <div className="lg:col-span-7 space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="font-display text-lg font-bold text-white">
                        Ödeme & Güvenli Ödül Havuzu (Escrow)
                      </h3>
                      <button
                        type="button"
                        onClick={() => setCampaignStep('design')}
                        className="text-xs text-orange-400 hover:text-orange-300 font-semibold cursor-pointer"
                      >
                        ← Kampanyayı Düzenle
                      </button>
                    </div>

                    {/* Payment Method Choice */}
                    <div className="space-y-2.5">
                      <button
                        type="button"
                        onClick={() => setPaymentMethod('escrow_pool')}
                        className={`w-full p-4 rounded-2xl border text-left flex items-start justify-between gap-3 cursor-pointer transition-colors ${
                          paymentMethod === 'escrow_pool'
                            ? 'bg-orange-500/12 border-orange-500 text-white'
                            : 'bg-[#0B0C0E] border-white/10 text-zinc-300'
                        }`}
                      >
                        <div className="space-y-1">
                          <p className="text-sm font-bold flex items-center gap-2">
                            <Wallet className="w-4 h-4 text-orange-400" aria-hidden="true" />
                            <span>Güvenli Ödül Havuzu (Escrow) · Önerilen</span>
                          </p>
                          <p className="text-xs text-zinc-400 leading-relaxed">
                            Ödül tutarı güvenli havuzda tutulur; sadece Anti-Cheat doğrulamalı
                            motorcuya QR ile teslim edildikçe bakiyeden düşer. Komisyon %8.
                          </p>
                        </div>
                        <span
                          className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                            paymentMethod === 'escrow_pool'
                              ? 'bg-orange-500 text-black'
                              : 'border border-white/20'
                          }`}
                        >
                          {paymentMethod === 'escrow_pool' && <Check className="w-3 h-3" />}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setPaymentMethod('corporate_card')}
                        className={`w-full p-4 rounded-2xl border text-left flex items-start justify-between gap-3 cursor-pointer transition-colors ${
                          paymentMethod === 'corporate_card'
                            ? 'bg-orange-500/12 border-orange-500 text-white'
                            : 'bg-[#0B0C0E] border-white/10 text-zinc-300'
                        }`}
                      >
                        <div className="space-y-1">
                          <p className="text-sm font-bold flex items-center gap-2">
                            <CreditCard className="w-4 h-4 text-amber-400" aria-hidden="true" />
                            <span>Kurumsal Kredi Kartı (Tek Çekim / Fatura)</span>
                          </p>
                          <p className="text-xs text-zinc-400 leading-relaxed">
                            Tüm kampanya bütçesi tek seferde faturalandırılır, şirket vergi
                            numarana e-fatura anında kesilir. Komisyon %10.
                          </p>
                        </div>
                        <span
                          className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                            paymentMethod === 'corporate_card'
                              ? 'bg-orange-500 text-black'
                              : 'border border-white/20'
                          }`}
                        >
                          {paymentMethod === 'corporate_card' && <Check className="w-3 h-3" />}
                        </span>
                      </button>
                    </div>

                    {/* Package Tier & Card Reference */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <label htmlFor="smart-pkg" className="text-xs font-medium text-zinc-300">
                          Sponsorluk Görünürlük Paketi
                        </label>
                        <select
                          id="smart-pkg"
                          value={packageTier}
                          onChange={(e) => setPackageTier(e.target.value as SponsorPackageTier)}
                          className="w-full h-11 px-3 rounded-xl bg-[#0B0C0E] border border-white/12 text-xs text-white cursor-pointer"
                        >
                          {PACKAGE_OPTIONS.map((p) => (
                            <option key={p} value={p}>
                              {p}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-1.5">
                        <label htmlFor="smart-card" className="text-xs font-medium text-zinc-300">
                          {paymentMethod === 'escrow_pool'
                            ? 'Escrow Teminat Kartı / Hesap'
                            : 'Kurumsal Kart Bilgisi'}
                        </label>
                        <input
                          id="smart-card"
                          type="text"
                          value={cardLast4}
                          onChange={(e) => setCardLast4(e.target.value)}
                          className="w-full h-11 px-3.5 rounded-xl bg-[#0B0C0E] border border-white/12 text-xs font-mono-num text-white"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Right: Transparent Budget & Commission Summary */}
                  <aside className="lg:col-span-5 rounded-2xl bg-[#16191F] border border-orange-500/35 p-5 space-y-4">
                    <h4 className="font-display text-base font-bold text-white">
                      Şeffaf Kampanya Bütçesi Özeti
                    </h4>

                    <div className="space-y-2.5 text-xs border-y border-white/10 py-3.5">
                      <div className="flex justify-between">
                        <span className="text-zinc-400">Güzergah</span>
                        <span className="text-white font-semibold truncate max-w-[180px]">
                          {selectedRoute?.title}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-zinc-400">Ödül × Kota</span>
                        <span className="font-mono-num text-white">
                          {aiResult.verifiedMarketValueTl.toLocaleString('tr-TR')} TL × {winnerQuota}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-zinc-400">Toplam Ödül Havuzu</span>
                        <span className="font-mono-num text-white font-semibold">
                          {paymentSummary.giftPoolTl.toLocaleString('tr-TR')} TL
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-zinc-400">
                          VULQ Komisyonu (%{Math.round(paymentSummary.platformCommissionRate * 100)})
                        </span>
                        <span className="font-mono-num text-amber-300 font-semibold">
                          {paymentSummary.platformCommissionTl.toLocaleString('tr-TR')} TL
                        </span>
                      </div>
                      {paymentSummary.escrowHoldTl > 0 && (
                        <div className="flex justify-between">
                          <span className="text-emerald-300">Escrow Havuz Bloke</span>
                          <span className="font-mono-num text-emerald-300 font-semibold">
                            {paymentSummary.escrowHoldTl.toLocaleString('tr-TR')} TL
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="flex items-baseline justify-between">
                      <span className="text-xs text-zinc-400">
                        {paymentMethod === 'escrow_pool'
                          ? 'Şimdi Çekilecek (Aktivasyon)'
                          : 'Toplam Ödenecek'}
                      </span>
                      <span className="font-mono-num text-2xl font-extrabold text-orange-400">
                        {paymentSummary.immediateChargeTl.toLocaleString('tr-TR')} TL
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={handleConfirmPaymentAndPublish}
                      className="w-full min-h-[48px] rounded-xl bg-gradient-to-r from-orange-500 to-amber-400 hover:from-orange-400 hover:to-amber-300 text-black font-extrabold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Award className="w-4 h-4" aria-hidden="true" />
                      <span>Ödemeyi Tamamla ve Yayına Al</span>
                    </button>
                  </aside>
                </div>
              )}
            </div>
          )}

          {/* TAB 1.5: FLASH COUPON PUBLISHER & VENUE-SPONSORED DRIVING ROUTE */}
          {activeTab === 'flash_coupon' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
              {/* Left: Rota Üzeri Flaş Kupon Yayınla */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const targetRoute = routes.find((r) => r.id === fcRouteId) ?? routes[0];
                  if (!targetRoute || !fcVenueName.trim() || !fcOfferText.trim()) return;
                  const coupon = createFlashCouponForRoute(targetRoute, {
                    venueName: fcVenueName,
                    offerText: fcOfferText,
                    validTimeWindow: fcTimeWindow,
                    totalQuota: fcQuota,
                  });
                  onPublishFlashCoupon(targetRoute.id, coupon);
                  setDirectionsBanner(
                    `⚡ Flaş Kupon Yayında! "${targetRoute.title}" katılımcılarına "Yol Üstü Fırsat Yakalandı!" bildirimi gitti (Kod: ${coupon.couponCode}).`
                  );
                }}
                className="rounded-2xl bg-[#161920] border border-emerald-500/35 p-5 space-y-4"
              >
                <div className="space-y-2.5">
                  <div>
                    <p className="text-xs font-bold text-emerald-400">
                      Canlı GPS Haritasında Yanıp Sönen İndirim Pini
                    </p>
                    <h3 className="font-display text-lg font-bold text-white mt-0.5">
                      Rota Üzeri Flaş Kupon Yayınla
                    </h3>
                    <p className="text-xs text-zinc-400 mt-1">
                      Yayınladığın fırsat o rotaya katılan tüm motorculara anında push bildirim olarak düşer.
                    </p>
                  </div>

                  {/* High-Conversion Venue Pricing Highlight */}
                  <div
                    data-testid="venue-flash-pricing-banner"
                    className="p-3 rounded-xl bg-gradient-to-r from-amber-500/16 via-orange-500/12 to-emerald-500/10 border border-amber-400/45 flex items-center gap-2.5"
                  >
                    <Sparkles className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-amber-200 leading-snug">
                        {getProPricingForLanguage(language).venueFlashPricingBanner}
                      </p>
                      <p className="text-[11px] text-zinc-300 mt-0.5">
                        Yol üstü kafe ve restoranlar için taahhütsüz esnaf dostu başlangıç paketi.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="space-y-1">
                    <label htmlFor="fc-route" className="text-xs font-medium text-zinc-300">
                      Hedef Sürüş Rotası
                    </label>
                    <select
                      id="fc-route"
                      value={fcRouteId}
                      onChange={(e) => setFcRouteId(e.target.value)}
                      className="w-full h-10 px-3 rounded-xl bg-[#0B0C0E] border border-white/12 text-xs text-white cursor-pointer"
                    >
                      {routes.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.title} ({r.dateTime})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="fc-venue" className="text-xs font-medium text-zinc-300">
                      Mekan / İşletme Adı
                    </label>
                    <input
                      id="fc-venue"
                      type="text"
                      value={fcVenueName}
                      onChange={(e) => setFcVenueName(e.target.value)}
                      placeholder="Örn. Şirince Taş Kafe"
                      className="w-full h-10 px-3 rounded-xl bg-[#0B0C0E] border border-white/12 text-xs text-white"
                    />
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="fc-offer" className="text-xs font-medium text-zinc-300">
                      İndirim Oranı veya İkram
                    </label>
                    <input
                      id="fc-offer"
                      type="text"
                      value={fcOfferText}
                      onChange={(e) => setFcOfferText(e.target.value)}
                      placeholder="Örn. Kaskını gösterene %20 indirim veya ücretsiz Türk kahvesi"
                      className="w-full h-10 px-3 rounded-xl bg-[#0B0C0E] border border-white/12 text-xs text-white"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label htmlFor="fc-window" className="text-xs font-medium text-zinc-300">
                        Geçerlilik Saat Aralığı
                      </label>
                      <input
                        id="fc-window"
                        type="text"
                        value={fcTimeWindow}
                        onChange={(e) => setFcTimeWindow(e.target.value)}
                        className="w-full h-10 px-3 rounded-xl bg-[#0B0C0E] border border-white/12 text-xs text-white"
                      />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="fc-quota" className="text-xs font-medium text-zinc-300">
                        Kontenjan (Kişi)
                      </label>
                      <input
                        id="fc-quota"
                        type="number"
                        min={5}
                        max={200}
                        value={fcQuota}
                        onChange={(e) => setFcQuota(Number(e.target.value))}
                        className="w-full h-10 px-3 rounded-xl bg-[#0B0C0E] border border-white/12 text-xs font-mono-num text-white"
                      />
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full min-h-[44px] rounded-xl bg-gradient-to-r from-emerald-500 to-orange-500 hover:from-emerald-400 hover:to-orange-400 text-black font-extrabold text-xs inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" aria-hidden="true" />
                  <span>Flaş Kuponu Anında Yayınla</span>
                </button>
              </form>

              {/* Right: Mekan Sponsorlu Sürüş Rotası Oluştur */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!activeStore) return;
                  if (vsrTitle.trim().length < 4) {
                    setVsrError('Lütfen en az 4 karakterli bir sponsorlu rota adı girin.');
                    return;
                  }
                  setVsrError('');
                  const preset =
                    ROUTE_REGION_PRESETS.find((p) => p.id === vsrRegionPresetId) ??
                    ROUTE_REGION_PRESETS[0];
                  const shopCoords = interpolatePolyline(preset.waypoints, 0.5);

                  const venueRoute: RouteItem = {
                    id: `route-venue-${Date.now()}`,
                    title: vsrTitle.trim(),
                    region: preset.region,
                    startPoint: `${activeStore.city} Ana Bulvar`,
                    meetingPoint: `${activeStore.name} Önü (Sponsorlu Başlangıç)`,
                    dateTime: vsrDateTime.trim() || 'Cumartesi · 09:00',
                    difficulty: 'Virajlı',
                    distanceKm: preset.defaultDistanceKm,
                    estimatedMinutes: Math.round((preset.defaultDistanceKm / 58) * 60),
                    isHiddenRoute: false,
                    isVenueSponsoredRoute: true,
                    sponsorVenueName: activeStore.name,
                    description: `${activeStore.name} tarafından hazırlanan Mekan Sponsorlu Sürüş Rotası. ${vsrPerk}`,
                    coverImageUrl: preset.coverImageUrl,
                    creatorId: activeStore.id,
                    creatorUsername: activeStore.name,
                    waypoints: preset.waypoints,
                    stops: [
                      {
                        id: `stop-shop-${Date.now()}`,
                        name: `${activeStore.name} (Sponsor Mekan)`,
                        category: 'Kafe',
                        note: activeStore.address,
                        coords: shopCoords,
                        isSponsored: true,
                        riderPerk: vsrPerk.trim(),
                        rating: 4.9,
                        ratingCount: 12,
                        isVulqVerifiedStop: true,
                      },
                    ],
                    participants: [],
                    scannedVenueCount: 12,
                  };

                  const scan = scanRouteVenuesWithAi(venueRoute);
                  venueRoute.scannedVenues = scan.venues;
                  venueRoute.flashCoupons = [
                    createFlashCouponForRoute(venueRoute, {
                      venueName: activeStore.name,
                      offerText: vsrPerk.trim(),
                      validTimeWindow: '08:30 – 15:00',
                      totalQuota: 30,
                    }),
                  ];

                  onCreateVenueSponsoredRoute(venueRoute);
                  setVsrTitle('');
                  onClose();
                }}
                className="rounded-2xl bg-[#161920] border border-amber-500/35 p-5 space-y-4"
              >
                <div>
                  <p className="text-xs font-bold text-amber-400">
                    Kendi Dükkanından Geçen Sıfırdan Rota
                  </p>
                  <h3 className="font-display text-lg font-bold text-white mt-0.5">
                    Mekan Sponsorlu Sürüş Rotası Oluştur
                  </h3>
                  <p className="text-xs text-zinc-400 mt-1">
                    Dükkan konumunu ana durak olarak işaretle, tüm motorcuları mağazandan geçen özel rotaya davet et.
                  </p>
                </div>

                <div className="space-y-3">
                  <div className="space-y-1">
                    <label htmlFor="vsr-title" className="text-xs font-medium text-zinc-300">
                      Sponsorlu Rota Adı
                    </label>
                    <input
                      id="vsr-title"
                      type="text"
                      value={vsrTitle}
                      onChange={(e) => {
                        setVsrTitle(e.target.value);
                        if (vsrError) setVsrError('');
                      }}
                      placeholder={`Örn. ${activeStore?.name ?? 'MotoGaraj'} Pazar Kahve & Viraj Etabı`}
                      className="w-full h-10 px-3 rounded-xl bg-[#0B0C0E] border border-white/12 text-xs text-white"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label htmlFor="vsr-region" className="text-xs font-medium text-zinc-300">
                        Harita Bölgesi (Dükkan Konumu)
                      </label>
                      <select
                        id="vsr-region"
                        value={vsrRegionPresetId}
                        onChange={(e) => setVsrRegionPresetId(e.target.value)}
                        className="w-full h-10 px-2.5 rounded-xl bg-[#0B0C0E] border border-white/12 text-xs text-white cursor-pointer"
                      >
                        {ROUTE_REGION_PRESETS.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="vsr-date" className="text-xs font-medium text-zinc-300">
                        Buluşma Günü / Saati
                      </label>
                      <input
                        id="vsr-date"
                        type="text"
                        value={vsrDateTime}
                        onChange={(e) => setVsrDateTime(e.target.value)}
                        className="w-full h-10 px-3 rounded-xl bg-[#0B0C0E] border border-white/12 text-xs text-white"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="vsr-perk" className="text-xs font-medium text-zinc-300">
                      Dükkan Durağı Motorcu Ayrıcalığı
                    </label>
                    <input
                      id="vsr-perk"
                      type="text"
                      value={vsrPerk}
                      onChange={(e) => setVsrPerk(e.target.value)}
                      className="w-full h-10 px-3 rounded-xl bg-[#0B0C0E] border border-white/12 text-xs text-white"
                    />
                  </div>
                </div>

                {vsrError && (
                  <p role="alert" className="text-xs text-red-400">
                    {vsrError}
                  </p>
                )}

                <button
                  type="submit"
                  className="w-full min-h-[44px] rounded-xl bg-orange-500 hover:bg-orange-400 text-black font-extrabold text-xs inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <MapPin className="w-4 h-4" aria-hidden="true" />
                  <span>Mekan Sponsorlu Rotayı Yayınla</span>
                </button>
              </form>
            </div>
          )}

          {/* TAB 2: MY STOREFRONT & DYNAMIC SHOWCASE QUOTA */}
          {activeTab === 'storefront' && (
            <div className="space-y-5">
              {/* Toggle Create Store Form */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="font-display text-lg font-bold text-white">
                    Mağaza Yönetimi & Dinamik Vitrin Kredisi
                  </h3>
                  <p className="text-xs text-zinc-400">
                    Her 1.000 TL hediye katkısı için mağaza vitrininde 3 ürün sergileme hakkı kazan.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowCreateStore((v) => !v)}
                  className="min-h-[40px] px-4 rounded-xl bg-[#1C2028] hover:bg-[#252B36] border border-orange-500/40 text-xs font-semibold text-orange-300 inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  <Building2 className="w-4 h-4" aria-hidden="true" />
                  <span>{showCreateStore ? 'Formu Kapat' : 'Kendi Mağazanı Oluştur'}</span>
                </button>
              </div>

              {/* Create Verified Store Form */}
              {showCreateStore && (
                <form
                  onSubmit={handleCreateStoreSubmit}
                  className="p-4 rounded-2xl bg-[#161920] border border-orange-500/40 space-y-4"
                >
                  <div className="flex items-center gap-2 text-sm font-bold text-white">
                    <BadgeCheck className="w-4 h-4 text-emerald-400" aria-hidden="true" />
                    <span>Yeni İşletme & Mağaza Kaydı (Anında Doğrulama)</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      aria-label="Mağaza Adı"
                      placeholder="Mağaza Adı (Örn. Ege Moto Ekipman)"
                      value={newStoreName}
                      onChange={(e) => setNewStoreName(e.target.value)}
                      className="h-11 px-3.5 rounded-xl bg-[#0B0C0E] border border-white/12 text-sm text-white"
                    />
                    <input
                      type="text"
                      aria-label="Şehir ve Konum"
                      placeholder="Şehir / İlçe (Örn. İzmir / Bornova)"
                      value={newStoreCity}
                      onChange={(e) => setNewStoreCity(e.target.value)}
                      className="h-11 px-3.5 rounded-xl bg-[#0B0C0E] border border-white/12 text-sm text-white"
                    />
                    <input
                      type="text"
                      aria-label="Açık Adres"
                      placeholder="Mağaza Adresi"
                      value={newStoreAddress}
                      onChange={(e) => setNewStoreAddress(e.target.value)}
                      className="h-11 px-3.5 rounded-xl bg-[#0B0C0E] border border-white/12 text-sm text-white"
                    />
                    <input
                      type="text"
                      aria-label="Vergi Numarası"
                      placeholder="Vergi / İşletme No (TR-...)"
                      value={newStoreTax}
                      onChange={(e) => setNewStoreTax(e.target.value)}
                      className="h-11 px-3.5 rounded-xl bg-[#0B0C0E] border border-white/12 text-sm font-mono-num text-white"
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <input
                        ref={storeLogoRef}
                        type="file"
                        accept="image/*"
                        onChange={handleStoreLogoUpload}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => storeLogoRef.current?.click()}
                        className="min-h-[40px] px-3.5 rounded-xl bg-[#0B0C0E] border border-white/12 text-xs text-zinc-200 inline-flex items-center gap-2 cursor-pointer"
                      >
                        <Upload className="w-3.5 h-3.5 text-orange-400" aria-hidden="true" />
                        <span>{newStoreLogoUrl ? 'Logo Yüklendi ✓' : 'Mağaza Logosu Yükle'}</span>
                      </button>
                    </div>
                    <button
                      type="submit"
                      className="min-h-[42px] px-5 rounded-xl bg-orange-500 hover:bg-orange-400 text-black font-bold text-xs cursor-pointer"
                    >
                      Mağazayı Doğrula ve Aç (+3 Başlangıç Vitrini)
                    </button>
                  </div>
                  {storeFormError && (
                    <p role="alert" className="text-xs text-red-400">
                      {storeFormError}
                    </p>
                  )}
                </form>
              )}

              {/* Live Showcase Quota Meter */}
              {activeStore && (
                <>
                  <div
                    data-testid="showcase-quota-meter"
                    className="p-4 rounded-2xl bg-gradient-to-r from-[#1E160F] via-[#15181F] to-[#14171D] border border-amber-500/40 space-y-3"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <p className="text-xs sm:text-sm font-bold text-white">
                        Toplam Hediye Katkın:{' '}
                        <span className="font-mono-num text-amber-400">
                          {activeStore.totalGiftContributionTl.toLocaleString('tr-TR')} TL
                        </span>{' '}
                        | Kazanılan Vitrin Hakkı:{' '}
                        <span className="font-mono-num text-orange-400">
                          {currentMaxQuota} Ürün
                        </span>{' '}
                        <span className="font-mono-num text-zinc-300">
                          (Kullanılan: {currentUsedQuota}/{currentMaxQuota})
                        </span>
                      </p>
                      <button
                        type="button"
                        onClick={() => setActiveTab('campaign')}
                        className="text-xs font-semibold text-orange-400 hover:text-orange-300 cursor-pointer shrink-0"
                      >
                        + Hediye Ver, Vitrin Artır
                      </button>
                    </div>
                    <div className="h-2.5 rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-orange-500 to-amber-400 transition-all duration-500"
                        style={{
                          width: `${
                            currentMaxQuota > 0
                              ? Math.min(100, Math.round((currentUsedQuota / currentMaxQuota) * 100))
                              : 0
                          }%`,
                        }}
                      />
                    </div>
                  </div>

                  {/* Add Product to Store Showcase */}
                  <form
                    onSubmit={handleAddProductSubmit}
                    className="p-4 rounded-2xl bg-[#16191F] border border-white/10 space-y-3"
                  >
                    <h4 className="font-display text-sm font-bold text-white flex items-center gap-2">
                      <Plus className="w-4 h-4 text-orange-400" aria-hidden="true" />
                      <span>Mağaza Vitrinine Ekipman Ekle ({activeStore.name})</span>
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                      <input
                        type="text"
                        aria-label="Vitrin ürün adı"
                        placeholder="Ürün Adı (Örn. Dainese Korumalı Eldiven)"
                        value={prodName}
                        onChange={(e) => {
                          setProdName(e.target.value);
                          if (prodError) setProdError('');
                        }}
                        className="sm:col-span-5 h-10 px-3 rounded-xl bg-[#0B0C0E] border border-white/12 text-xs text-white"
                      />
                      <input
                        type="number"
                        aria-label="Ürün fiyatı TL"
                        min={100}
                        step={100}
                        value={prodPriceTl}
                        onChange={(e) => setProdPriceTl(Number(e.target.value))}
                        className="sm:col-span-2 h-10 px-3 rounded-xl bg-[#0B0C0E] border border-white/12 text-xs font-mono-num text-white"
                      />
                      <select
                        aria-label="Stok durumu"
                        value={prodStock}
                        onChange={(e) =>
                          setProdStock(e.target.value as StoreShowcaseProduct['stockStatus'])
                        }
                        className="sm:col-span-2 h-10 px-2.5 rounded-xl bg-[#0B0C0E] border border-white/12 text-xs text-white cursor-pointer"
                      >
                        <option value="Stokta Var">Stokta Var</option>
                        <option value="Son 3 Adet">Son 3 Adet</option>
                        <option value="Tükendi">Tükendi</option>
                      </select>
                      <div className="sm:col-span-3 flex gap-1.5">
                        <input
                          ref={prodFileRef}
                          type="file"
                          accept="image/*"
                          onChange={handleProdImageUpload}
                          className="hidden"
                        />
                        <button
                          type="button"
                          onClick={() => prodFileRef.current?.click()}
                          aria-label="Ürün fotoğrafı yükle"
                          className="h-10 px-2.5 rounded-xl bg-[#222630] border border-white/12 text-xs text-zinc-200 cursor-pointer shrink-0"
                        >
                          <Upload className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="submit"
                          className="flex-1 h-10 px-3 rounded-xl bg-orange-500 hover:bg-orange-400 text-black text-xs font-bold cursor-pointer whitespace-nowrap"
                        >
                          Vitrine Ekle
                        </button>
                      </div>
                    </div>
                    {prodError && (
                      <p role="alert" className="text-xs text-red-400">
                        {prodError}
                      </p>
                    )}
                  </form>

                  {/* Current Showcase Products Grid (single-column inside max-w-md mobile sheet) */}
                  <div className="grid grid-cols-1 gap-3">
                    {activeStore.products.map((prod) => (
                      <article
                        key={prod.id}
                        className="rounded-xl bg-[#16191F] border border-white/8 overflow-hidden flex flex-col"
                      >
                        <div className="h-28 bg-[#0B0C0E] relative">
                          <SafeImage
                            src={prod.imageUrl}
                            alt={prod.name}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="p-3 space-y-2 flex-1 flex flex-col justify-between">
                          <div>
                            <p className="text-[11px] text-zinc-400">
                              {prod.category} ·{' '}
                              <span
                                className={
                                  prod.stockStatus === 'Stokta Var'
                                    ? 'text-emerald-400'
                                    : 'text-amber-400'
                                }
                              >
                                {prod.stockStatus}
                              </span>
                            </p>
                            <h5 className="text-xs sm:text-sm font-bold text-white line-clamp-2 mt-0.5">
                              {prod.name}
                            </h5>
                          </div>
                          <div className="flex items-center justify-between pt-2 border-t border-white/8">
                            <span className="font-mono-num text-sm font-extrabold text-orange-400">
                              {prod.priceTl.toLocaleString('tr-TR')} TL
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setDirectionsBanner(
                                  `Yol Tarifi Hazır: ${activeStore.name} (${activeStore.address}) — Navigasyon rotası oluşturuldu.`
                                )
                              }
                              className="text-[11px] font-semibold text-zinc-200 hover:text-orange-300 inline-flex items-center gap-1 cursor-pointer"
                            >
                              <MapPin className="w-3 h-3 text-orange-400" aria-hidden="true" />
                              <span>Yol Tarifi</span>
                            </button>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}

          {/* TAB 3: RIDER-FACING EQUIPMENT MARKETPLACE & STOREFRONT DIRECTORY */}
          {activeTab === 'directory' && directoryStore && (
            <div className="space-y-4">
              {/* Store Switcher Strip */}
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {stores.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    data-testid={`store-switch-${s.id}`}
                    onClick={() => {
                      triggerHaptic('light');
                      setDirectoryStoreId(s.id);
                    }}
                    className={`min-h-[38px] px-3 rounded-xl text-xs font-semibold border whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 cursor-pointer ${
                      directoryStore.id === s.id
                        ? 'bg-orange-500 text-black border-orange-500'
                        : 'bg-[#16191F] text-zinc-300 border-white/10 hover:border-white/25'
                    }`}
                  >
                    <span>{s.name}</span>
                    <BadgeCheck className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                ))}
              </div>

              {/* Selected Digital Storefront Header */}
              <div className="p-3.5 rounded-2xl bg-[#16191F] border border-amber-500/35 space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-orange-500/25 to-amber-500/10 border border-orange-500/45 flex items-center justify-center font-display text-base font-extrabold text-orange-300 shrink-0">
                    {directoryStore.logoInitials}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-display text-base font-bold text-white flex items-center gap-1.5 truncate">
                      <span className="truncate">{directoryStore.name}</span>
                      {directoryStore.verifiedBusiness && (
                        <BadgeCheck className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                      )}
                    </h3>
                    <p className="text-[11px] text-zinc-400 truncate">
                      {directoryStore.address}
                    </p>
                    <p className="text-[10px] text-emerald-300 font-semibold mt-0.5">
                      iyzico / PayTR Korumalı Alışveriş · Mağazadan Teslim & Kargo
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/8">
                  <span className="text-[11px] text-amber-300 font-mono-num">
                    {directoryStore.products.length} Ekipman Satışta
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setDirectionsBanner(
                        `Mağazaya Yol Tarifi: ${directoryStore.name} (${directoryStore.address}) — Sürüş rotasında uğrayıp teslim alabilirsin.`
                      )
                    }
                    className="min-h-[34px] px-3 rounded-lg bg-[#222630] hover:bg-[#2C313E] text-zinc-100 text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Navigation className="w-3.5 h-3.5 text-orange-400" aria-hidden="true" />
                    <span>Yol Tarifi</span>
                  </button>
                </div>
              </div>

              {/* Storefront Products with Variant Picker + Sepete Ekle / Hemen Satın Al */}
              <div className="grid grid-cols-1 gap-3.5">
                {directoryStore.products.map((prod) => {
                  const variant = getSelectedVariant(prod);
                  const outOfStock = prod.stockStatus === 'Tükendi';
                  const merchantShareTl = prod.priceTl - Math.round(prod.priceTl * 0.05);
                  return (
                    <article
                      key={prod.id}
                      data-testid={`marketplace-product-${prod.id}`}
                      className="rounded-2xl bg-[#16191F] border border-white/10 overflow-hidden flex flex-col"
                    >
                      <div className="h-36 bg-[#0B0C0E] relative">
                        <SafeImage
                          src={prod.imageUrl}
                          alt={prod.name}
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md bg-black/75 border border-white/15 text-[10px] font-bold text-zinc-100">
                          {prod.category}
                        </span>
                        <span
                          className={`absolute top-2.5 right-2.5 px-2 py-0.5 rounded-md bg-black/75 border text-[10px] font-bold ${
                            outOfStock
                              ? 'border-red-500/50 text-red-300'
                              : 'border-emerald-500/45 text-emerald-300'
                          }`}
                        >
                          {prod.stockStatus}
                        </span>
                      </div>

                      <div className="p-3.5 space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h4 className="text-sm font-bold text-white leading-snug">
                              {prod.name}
                            </h4>
                            <p className="text-[11px] text-zinc-400 mt-0.5">
                              Satıcı: {directoryStore.name} · Hakediş %95 ({merchantShareTl.toLocaleString('tr-TR')} TL)
                            </p>
                          </div>
                          <span className="font-mono-num text-base font-extrabold text-orange-400 shrink-0">
                            {prod.priceTl.toLocaleString('tr-TR')} TL
                          </span>
                        </div>

                        {/* Size Selector */}
                        <div className="space-y-1">
                          <span className="text-[10px] font-semibold text-zinc-400 uppercase">
                            Beden: <strong className="text-zinc-200">{variant.size}</strong>
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {variant.sizes.map((sz) => (
                              <button
                                key={sz}
                                type="button"
                                onClick={() => setProductVariant(prod.id, { size: sz }, prod)}
                                className={`min-w-[34px] h-7 px-2 rounded-lg text-[11px] font-bold border cursor-pointer transition-colors ${
                                  variant.size === sz
                                    ? 'bg-orange-500 text-black border-orange-500'
                                    : 'bg-[#0B0C0E] text-zinc-300 border-white/10 hover:border-white/25'
                                }`}
                              >
                                {sz}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Color Selector */}
                        <div className="space-y-1">
                          <span className="text-[10px] font-semibold text-zinc-400 uppercase">
                            Renk: <strong className="text-zinc-200">{variant.color}</strong>
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {variant.colors.map((clr) => (
                              <button
                                key={clr}
                                type="button"
                                onClick={() => setProductVariant(prod.id, { color: clr }, prod)}
                                className={`h-7 px-2.5 rounded-lg text-[11px] font-semibold border cursor-pointer transition-colors ${
                                  variant.color === clr
                                    ? 'bg-amber-500/20 text-amber-200 border-amber-400/60'
                                    : 'bg-[#0B0C0E] text-zinc-400 border-white/10 hover:border-white/25'
                                }`}
                              >
                                {clr}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Action Buttons: Sepete Ekle + Hemen Satın Al */}
                        <div className="grid grid-cols-2 gap-2 pt-1">
                          <button
                            type="button"
                            disabled={outOfStock}
                            data-testid={`add-to-cart-${prod.id}`}
                            onClick={() => {
                              triggerHaptic('medium');
                              onAddToCart(directoryStore, prod, variant.size, variant.color);
                              setDirectionsBanner(
                                `Sepete Eklendi: ${prod.name} (${variant.size}, ${variant.color}) — Sepetten ödemeye geçebilirsin.`
                              );
                            }}
                            className="min-h-[40px] px-2.5 rounded-xl bg-[#222630] hover:bg-[#2C313F] border border-white/12 text-xs font-bold text-white inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40"
                          >
                            <ShoppingCart className="w-3.5 h-3.5 text-orange-400 shrink-0" />
                            <span>Sepete Ekle</span>
                          </button>
                          <button
                            type="button"
                            disabled={outOfStock}
                            data-testid={`buy-now-${prod.id}`}
                            onClick={() => {
                              triggerHaptic('medium');
                              onBuyNow(directoryStore, prod, variant.size, variant.color);
                            }}
                            className="min-h-[40px] px-2.5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-400 hover:from-orange-400 hover:to-amber-300 text-black text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40"
                          >
                            <Zap className="w-3.5 h-3.5 shrink-0" />
                            <span>Hemen Satın Al</span>
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 4: MERCHANT ORDERS & AUTOMATIC 95% / 5% SPLIT PAYOUT PANEL */}
          {activeTab === 'orders' &&
            (() => {
              const totalGross = marketplaceOrders.reduce(
                (acc, o) => acc + o.splitSummary.subtotalTl,
                0
              );
              const totalMerchant95 = marketplaceOrders.reduce(
                (acc, o) => acc + o.splitSummary.totalMerchantPayoutTl,
                0
              );
              const totalVulq5 = marketplaceOrders.reduce(
                (acc, o) => acc + o.splitSummary.platformCommissionTl,
                0
              );

              return (
                <div data-testid="merchant-orders-panel" className="space-y-4">
                  {/* Live New Order Notification Banner */}
                  {marketplaceOrders.length > 0 && (
                    <div
                      data-testid="merchant-new-order-banner"
                      className="p-3.5 rounded-2xl bg-gradient-to-r from-emerald-500/18 via-orange-500/12 to-[#14171D] border border-emerald-500/45 flex items-start gap-2.5"
                    >
                      <BellRing className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-emerald-300">
                          Yeni Sipariş Bildirimi · Otomatik %95 / %5 Split Aktif
                        </p>
                        <p className="text-[11px] text-zinc-200 mt-0.5 leading-relaxed">
                          Son sipariş{' '}
                          <strong className="font-mono-num text-white">
                            {marketplaceOrders[0].deliveryCode}
                          </strong>{' '}
                          ({marketplaceOrders[0].buyerFullName}) onaylandı. %95 mağaza hakedişi
                          doğrulanmış IBAN hesabına otomatik planlandı.
                        </p>
                      </div>
                    </div>
                  )}

                  {/* 3-Card Split Payout KPI Strip */}
                  <div className="grid grid-cols-3 gap-2">
                    <div className="p-3 rounded-xl bg-[#16191F] border border-white/10">
                      <p className="text-[10px] text-zinc-400">Toplam Ciro</p>
                      <p className="font-mono-num text-sm font-extrabold text-white mt-0.5">
                        {totalGross.toLocaleString('tr-TR')} TL
                      </p>
                    </div>
                    <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/35">
                      <p className="text-[10px] text-emerald-300 font-semibold">Mağaza (%95)</p>
                      <p className="font-mono-num text-sm font-extrabold text-emerald-400 mt-0.5">
                        {totalMerchant95.toLocaleString('tr-TR')} TL
                      </p>
                    </div>
                    <div className="p-3 rounded-xl bg-orange-500/10 border border-orange-500/35">
                      <p className="text-[10px] text-orange-300 font-semibold">VULQ (%5)</p>
                      <p className="font-mono-num text-sm font-extrabold text-orange-400 mt-0.5">
                        {totalVulq5.toLocaleString('tr-TR')} TL
                      </p>
                    </div>
                  </div>

                  {/* Orders List */}
                  {marketplaceOrders.length === 0 ? (
                    <div className="p-8 text-center rounded-2xl bg-[#16191F] border border-white/8 text-xs text-zinc-400">
                      Henüz gelen ekipman siparişi bulunmuyor.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {marketplaceOrders.map((ord) => (
                        <article
                          key={ord.id}
                          data-testid={`merchant-order-card-${ord.orderNumber}`}
                          className="p-3.5 rounded-2xl bg-[#16191F] border border-white/10 space-y-3"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-xs font-extrabold text-white flex items-center gap-1.5 flex-wrap">
                                <span>{ord.buyerFullName}</span>
                                <span className="text-[11px] font-normal text-zinc-400">
                                  @{ord.buyerUsername}
                                </span>
                              </p>
                              <p className="text-[11px] text-zinc-400 mt-0.5">
                                Teslimat Kodu:{' '}
                                <strong className="font-mono-num text-orange-400">
                                  {ord.deliveryCode}
                                </strong>{' '}
                                · {ord.createdAt}
                              </p>
                            </div>
                            <span className="px-2 py-1 rounded-lg bg-amber-500/15 border border-amber-500/35 text-[10px] font-bold text-amber-300 shrink-0">
                              {ord.status}
                            </span>
                          </div>

                          {/* Delivery Detail */}
                          <div className="p-2.5 rounded-xl bg-[#0D0F13] border border-white/8 text-[11px] text-zinc-300 flex items-start gap-2">
                            {ord.deliveryMethod === 'store_pickup' ? (
                              <MapPin className="w-3.5 h-3.5 text-orange-400 shrink-0 mt-0.5" />
                            ) : (
                              <Truck className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                            )}
                            <span className="leading-snug">
                              {ord.deliveryMethod === 'store_pickup'
                                ? `Mağazadan Teslim Al (Sürüş Rotasında Uğra): ${ord.pickupRouteNote ?? ''}`
                                : `Kargo Teslimatı: ${ord.shippingAddress ?? ''}`}
                            </span>
                          </div>

                          {/* Line Items */}
                          <div className="space-y-1 text-xs">
                            {ord.items.map((it) => (
                              <div key={it.id} className="flex justify-between gap-2">
                                <span className="text-zinc-200 truncate">
                                  {it.quantity}× {it.productName} ({it.size} · {it.color})
                                </span>
                                <span className="font-mono-num font-semibold text-white shrink-0">
                                  {(it.unitPriceTl * it.quantity).toLocaleString('tr-TR')} TL
                                </span>
                              </div>
                            ))}
                          </div>

                          {/* Transparent 95% / 5% Commission Split Box */}
                          <div className="p-3 rounded-xl bg-[#0B0C0E] border border-emerald-500/30 space-y-1.5 text-[11px]">
                            <div className="flex justify-between text-zinc-300">
                              <span>Ürün Tutarı:</span>
                              <span className="font-mono-num font-bold text-white">
                                {ord.splitSummary.subtotalTl.toLocaleString('tr-TR')} TL
                              </span>
                            </div>
                            <div className="flex justify-between text-emerald-300">
                              <span>Mağaza Hakedişi (%95 → IBAN):</span>
                              <span className="font-mono-num font-extrabold text-emerald-400">
                                {ord.splitSummary.totalMerchantPayoutTl.toLocaleString('tr-TR')} TL
                              </span>
                            </div>
                            <div className="flex justify-between text-orange-300">
                              <span>VULQ Platform Hizmet Bedeli (%5):</span>
                              <span className="font-mono-num font-extrabold">
                                {ord.splitSummary.platformCommissionTl.toLocaleString('tr-TR')} TL
                              </span>
                            </div>
                            <p className="text-[10px] text-zinc-400 pt-1 border-t border-white/8 font-mono-num">
                              {ord.paymentGateway === 'iyzico' ? 'iyzico Marketplace' : 'PayTR Pazaryeri'} · Ref: {ord.gatewayTransactionRef}
                            </p>
                          </div>

                          {ord.status !== 'Teslim Edildi' && (
                            <button
                              type="button"
                              onClick={() => {
                                triggerHaptic('success');
                                onAdvanceOrderStatus(ord.id);
                              }}
                              className="w-full min-h-[38px] rounded-xl bg-emerald-500/18 hover:bg-emerald-500/28 border border-emerald-500/45 text-emerald-200 text-xs font-bold cursor-pointer"
                            >
                              {ord.status === 'Hazırlanıyor'
                                ? 'Siparişi Hazır / Kargoya Verildi İşaretle'
                                : 'Teslimat Koduyla Teslim Edildi Onayla'}
                            </button>
                          )}
                        </article>
                      ))}
                    </div>
                  )}
                </div>
              );
            })()}
          {/* TAB 5: CORPORATE OEM BRAND PARTNER PORTAL */}
          {activeTab === 'brand_partner' &&
            (() => {
              const oemTheme = getOemThemeClasses(selectedOemPreset.brandName);
              const handleSelectBrand = (brand: string) => {
                const preset = OEM_BRAND_PRESETS.find((p) => p.brandName === brand);
                setOemBrandName(brand);
                if (preset) {
                  setOemDealerName(preset.defaultDealerName);
                  setOemDealerCity(preset.defaultDealerCity);
                  setOemBadgeName(`${preset.brandName} Resmi Fabrika Rozeti`);
                }
              };

              const handlePublishOem = (e: React.FormEvent) => {
                e.preventDefault();
                if (oemTitle.trim().length < 4) {
                  setOemError('Lütfen en az 4 karakterli bir Resmi Marka Sürüşü adı girin.');
                  return;
                }
                if (oemRewardTitle.trim().length < 4) {
                  setOemError('Lütfen ödül havuzu açıklamasını girin.');
                  return;
                }
                setOemError('');
                const regionPreset =
                  ROUTE_REGION_PRESETS.find((r) => r.id === oemRegionId) ??
                  ROUTE_REGION_PRESETS[0];
                const checkpoints = oemCheckpointsText
                  .split(',')
                  .map((s) => s.trim())
                  .filter(Boolean);

                const newCampaign: BrandCampaign = {
                  id: `oem-${selectedOemPreset.brandName.toLowerCase().replace(/[^a-z0-9]/g, '')}-${Date.now()}`,
                  brandName: selectedOemPreset.brandName,
                  distributorName: selectedOemPreset.distributorName,
                  corporateColor: selectedOemPreset.corporateColor,
                  verifiedOem: true,
                  title: oemTitle.trim(),
                  subtitle: oemSubtitle.trim(),
                  campaignType: oemCampaignType,
                  targetBrandFilter:
                    oemCampaignType === 'brand_loyalty' ? selectedOemPreset.brandName : undefined,
                  targetSegmentFilter:
                    oemCampaignType === 'segment_exclusive' ? 'Adventure' : undefined,
                  eligibilityLabel:
                    oemCampaignType === 'brand_loyalty'
                      ? `Sadece ${selectedOemPreset.brandName} Sahiplerine Özel`
                      : oemCampaignType === 'segment_exclusive'
                        ? 'Enduro / Adventure Segmentine Özel'
                        : 'Tüm Markalara Açık',
                  startPoint: oemStartPoint.trim() || 'Merkez Buluşma Noktası',
                  checkpoints: checkpoints.length > 0 ? checkpoints : ['Ara Kontrol Noktası #1'],
                  dealerName: oemDealerName.trim() || selectedOemPreset.defaultDealerName,
                  dealerCity: oemDealerCity.trim() || selectedOemPreset.defaultDealerCity,
                  dealerCoords: selectedOemPreset.defaultDealerCoords,
                  waypoints: [
                    ...regionPreset.waypoints.slice(0, -1),
                    selectedOemPreset.defaultDealerCoords,
                  ],
                  distanceKm: regionPreset.defaultDistanceKm,
                  dateTime: 'Pazar · 09:30',
                  rewardType: oemRewardType,
                  rewardTitle: oemRewardTitle.trim(),
                  factoryBadgeName:
                    oemBadgeName.trim() || `${selectedOemPreset.brandName} Fabrika Rozeti`,
                  factoryBadgeEmblem: oemBadgeEmblem,
                  totalQuota: Math.max(5, oemQuota),
                  remainingQuota: Math.max(5, oemQuota),
                  budgetTl: Math.max(10000, oemBudgetTl),
                  coverImageUrl: selectedOemPreset.coverImageUrl,
                  pushedRidersCount: oemAudiencePreview.matchedUsersCount,
                };

                triggerHaptic('success');
                onPublishBrandCampaign(newCampaign);
                setDirectionsBanner(oemAudiencePreview.notificationPreview);
                onClose();
              };

              return (
                <form onSubmit={handlePublishOem} className="space-y-5">
                  {/* Corporate OEM Account Header */}
                  <div className={`p-4 rounded-2xl border ${oemTheme.badgeBorder} space-y-3`}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className={`text-[11px] font-bold uppercase tracking-wider ${oemTheme.brandText}`}>
                          KURUMSAL MARKA PARTNER PORTALI · OEM & DİSTRİBÜTÖR
                        </p>
                        <h3 className="font-display text-lg font-extrabold text-white mt-0.5 flex items-center gap-1.5">
                          <span>{selectedOemPreset.distributorName}</span>
                          <BadgeCheck className="w-5 h-5 text-emerald-400" aria-hidden="true" />
                        </h3>
                      </div>
                      <span className="text-xs font-mono-num text-zinc-300">
                        Onaylı Distribütör Hesabı
                      </span>
                    </div>

                    {/* Brand Selector */}
                    <div className="flex flex-wrap gap-2">
                      {OEM_BRAND_PRESETS.map((preset) => {
                        const active = preset.brandName === selectedOemPreset.brandName;
                        const pTheme = getOemThemeClasses(preset.brandName);
                        return (
                          <button
                            key={preset.brandName}
                            type="button"
                            onClick={() => {
                              triggerHaptic('light');
                              handleSelectBrand(preset.brandName);
                            }}
                            className={`min-h-[38px] px-3 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                              active
                                ? pTheme.ctaBg + ' border-transparent'
                                : 'bg-[#0D0F13] border-white/10 text-zinc-300 hover:border-white/25'
                            }`}
                          >
                            {preset.brandName}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                    {/* Left Column: Campaign Type, Route + Dealer Pin, Reward Pool */}
                    <div className="lg:col-span-7 space-y-4">
                      {/* 1. Campaign Type */}
                      <div className="space-y-2">
                        <span className="block text-xs font-semibold text-zinc-300">
                          1. Kampanya Hedefleme Tipi
                        </span>
                        <div className="space-y-2">
                          {[
                            {
                              id: 'brand_loyalty' as BrandCampaignType,
                              title: 'Sadece Kendi Marka Sahiplerime Özel (Sadakat)',
                              desc: `Sadece garajında ${selectedOemPreset.brandName} kayıtlı motorcular katılabilir.`,
                            },
                            {
                              id: 'open_showcase' as BrandCampaignType,
                              title: 'Tüm Motorculara Açık (Marka Tanıtım / Test Sürüşü)',
                              desc: 'Rakip marka sürücülerini yetkili bayiye çekip test sürüşüne davet et.',
                            },
                            {
                              id: 'segment_exclusive' as BrandCampaignType,
                              title: 'Segment Özel (Enduro / Adventure)',
                              desc: 'Tüm markaların Adventure/Enduro modellerine özel arazi & geçit etabı.',
                            },
                          ].map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => setOemCampaignType(opt.id)}
                              className={`w-full p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                                oemCampaignType === opt.id
                                  ? `${oemTheme.badgeBorder} text-white`
                                  : 'bg-[#0B0C0E] border-white/10 text-zinc-300 hover:border-white/25'
                              }`}
                            >
                              <p className="text-xs sm:text-sm font-bold">{opt.title}</p>
                              <p className="text-[11px] text-zinc-400 mt-0.5">{opt.desc}</p>
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* 2. Campaign Title, Route & Authorized Dealer Pin */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="sm:col-span-2 space-y-1">
                          <label htmlFor="oem-title" className="text-xs font-semibold text-zinc-300">
                            2. Resmi Sürüş Kampanya Adı
                          </label>
                          <input
                            id="oem-title"
                            type="text"
                            value={oemTitle}
                            onChange={(e) => setOemTitle(e.target.value)}
                            className="w-full h-11 px-3.5 rounded-xl bg-[#0B0C0E] border border-white/12 text-sm text-white"
                          />
                        </div>

                        <div className="space-y-1">
                          <label htmlFor="oem-region" className="text-xs font-medium text-zinc-300">
                            Harita Bölgesi & Güzergah
                          </label>
                          <select
                            id="oem-region"
                            value={oemRegionId}
                            onChange={(e) => setOemRegionId(e.target.value)}
                            className="w-full h-10 px-3 rounded-xl bg-[#0B0C0E] border border-white/12 text-xs text-white cursor-pointer"
                          >
                            {ROUTE_REGION_PRESETS.map((r) => (
                              <option key={r.id} value={r.id}>
                                {r.label}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="space-y-1">
                          <label htmlFor="oem-start" className="text-xs font-medium text-zinc-300">
                            Başlangıç Noktası
                          </label>
                          <input
                            id="oem-start"
                            type="text"
                            value={oemStartPoint}
                            onChange={(e) => setOemStartPoint(e.target.value)}
                            className="w-full h-10 px-3 rounded-xl bg-[#0B0C0E] border border-white/12 text-xs text-white"
                          />
                        </div>

                        <div className="sm:col-span-2 space-y-1">
                          <label htmlFor="oem-checkpoints" className="text-xs font-medium text-zinc-300">
                            Ara Kontrol Noktaları (Virgülle ayır)
                          </label>
                          <input
                            id="oem-checkpoints"
                            type="text"
                            value={oemCheckpointsText}
                            onChange={(e) => setOemCheckpointsText(e.target.value)}
                            className="w-full h-10 px-3 rounded-xl bg-[#0B0C0E] border border-white/12 text-xs text-white"
                          />
                        </div>

                        <div className="space-y-1">
                          <label htmlFor="oem-dealer" className="text-xs font-semibold text-emerald-300 flex items-center gap-1">
                            <Flag className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Yetkili Bayi / Servis Bitiş Pini</span>
                          </label>
                          <input
                            id="oem-dealer"
                            type="text"
                            value={oemDealerName}
                            onChange={(e) => setOemDealerName(e.target.value)}
                            className="w-full h-10 px-3 rounded-xl bg-[#0B0C0E] border border-emerald-500/35 text-xs text-white"
                          />
                        </div>

                        <div className="space-y-1">
                          <label htmlFor="oem-city" className="text-xs font-medium text-zinc-300">
                            Bayi Şehri
                          </label>
                          <input
                            id="oem-city"
                            type="text"
                            value={oemDealerCity}
                            onChange={(e) => setOemDealerCity(e.target.value)}
                            className="w-full h-10 px-3 rounded-xl bg-[#0B0C0E] border border-white/12 text-xs text-white"
                          />
                        </div>
                      </div>

                      {/* 3. Reward Pool & Budget */}
                      <div className="space-y-3 pt-1">
                        <span className="block text-xs font-semibold text-zinc-300">
                          3. Ödül Havuzu & Kota Belirleme
                        </span>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                          {[
                            { id: 'free_service' as BrandRewardType, label: 'Ücretsiz Bakım' },
                            { id: 'oem_gear' as BrandRewardType, label: 'Orijinal Ekipman' },
                            { id: 'track_day' as BrandRewardType, label: 'Pist Günü Bileti' },
                            { id: 'grand_raffle' as BrandRewardType, label: 'Büyük Çekiliş' },
                          ].map((rw) => (
                            <button
                              key={rw.id}
                              type="button"
                              onClick={() => setOemRewardType(rw.id)}
                              className={`min-h-[38px] px-2 rounded-xl text-[11px] font-bold border cursor-pointer ${
                                oemRewardType === rw.id
                                  ? oemTheme.ctaBg + ' border-transparent'
                                  : 'bg-[#0B0C0E] border-white/10 text-zinc-300'
                              }`}
                            >
                              {rw.label}
                            </button>
                          ))}
                        </div>

                        <input
                          type="text"
                          aria-label="Ödül açıklaması"
                          value={oemRewardTitle}
                          onChange={(e) => setOemRewardTitle(e.target.value)}
                          placeholder="Örn. İlk 30 sürücüye Yetkili Serviste %100 Ücretsiz Bakım"
                          className="w-full h-10 px-3 rounded-xl bg-[#0B0C0E] border border-white/12 text-xs text-white"
                        />

                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <label htmlFor="oem-quota" className="text-xs text-zinc-400">
                              Ödül Kotası (Kişi)
                            </label>
                            <input
                              id="oem-quota"
                              type="number"
                              min={5}
                              max={500}
                              value={oemQuota}
                              onChange={(e) => setOemQuota(Number(e.target.value))}
                              className="w-full h-10 px-3 rounded-xl bg-[#0B0C0E] border border-white/12 text-xs font-mono-num text-white"
                            />
                          </div>
                          <div className="space-y-1">
                            <label htmlFor="oem-budget" className="text-xs text-zinc-400">
                              Kampanya Bütçesi (TL)
                            </label>
                            <input
                              id="oem-budget"
                              type="number"
                              min={10000}
                              step={10000}
                              value={oemBudgetTl}
                              onChange={(e) => setOemBudgetTl(Number(e.target.value))}
                              className="w-full h-10 px-3 rounded-xl bg-[#0B0C0E] border border-white/12 text-xs font-mono-num text-amber-300 font-bold"
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Right Column: 3D Metallic Factory Badge Builder & Push Notification Preview */}
                    <aside className="lg:col-span-5 space-y-4">
                      <div className={`p-4 rounded-2xl border space-y-4 ${oemTheme.badgeBorder}`}>
                        <div className="flex items-center justify-between">
                          <h4 className="font-display text-sm font-extrabold text-white">
                            3D Metalik Fabrika Rozeti Oluşturucu
                          </h4>
                          <span className={`text-[11px] font-bold ${oemTheme.brandText}`}>
                            {selectedOemPreset.brandName} OEM
                          </span>
                        </div>

                        <div className="p-4 rounded-2xl bg-[#0B0C0E] border border-white/10 flex items-center gap-4">
                          <BadgeEmblemSvg
                            emblem={oemBadgeEmblem}
                            accentHex={selectedOemPreset.corporateColor}
                            size="lg"
                          />
                          <div className="min-w-0 space-y-1">
                            <p className="text-[11px] font-bold text-zinc-400">
                              Canlı Profil Rozet Önizlemesi
                            </p>
                            <p className="font-display text-sm font-extrabold text-white leading-tight">
                              {oemBadgeName || `${selectedOemPreset.brandName} Fabrika Rozeti`}
                            </p>
                            <p className="text-[11px] text-emerald-400">
                              Bayi QR Check-in ile kalıcı işlenir
                            </p>
                          </div>
                        </div>

                        <div className="space-y-2">
                          <label htmlFor="oem-badge-name" className="text-xs text-zinc-300 font-medium">
                            Özel Fabrika Rozeti Adı
                          </label>
                          <input
                            id="oem-badge-name"
                            type="text"
                            value={oemBadgeName}
                            onChange={(e) => setOemBadgeName(e.target.value)}
                            className="w-full h-10 px-3 rounded-xl bg-[#0B0C0E] border border-white/12 text-xs text-white"
                          />
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {(
                              [
                                { id: 'curves', label: 'Viraj' },
                                { id: 'night', label: 'Gece' },
                                { id: 'alps', label: 'Zirve' },
                                { id: 'aegean', label: 'Anadolu' },
                                { id: 'sile', label: 'Kalkan' },
                              ] as Array<{ id: AchievementEmblem; label: string }>
                            ).map((em) => (
                              <button
                                key={em.id}
                                type="button"
                                onClick={() => setOemBadgeEmblem(em.id)}
                                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border cursor-pointer ${
                                  oemBadgeEmblem === em.id
                                    ? oemTheme.ctaBg + ' border-transparent'
                                    : 'bg-[#0B0C0E] border-white/10 text-zinc-300'
                                }`}
                              >
                                {em.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Targeted Push Notification Preview */}
                        <div className="p-3.5 rounded-xl bg-[#0B0C0E] border border-white/10 space-y-1.5">
                          <p className="text-[11px] font-bold text-orange-400 flex items-center gap-1.5">
                            <BellRing className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Hedefli Anlık Push Bildirimi Hazır</span>
                          </p>
                          <p className="text-xs text-zinc-200 leading-relaxed">
                            {oemAudiencePreview.notificationPreview}
                          </p>
                        </div>

                        {oemError && (
                          <p role="alert" className="text-xs text-red-400 font-medium">
                            {oemError}
                          </p>
                        )}

                        <button
                          type="submit"
                          data-testid="publish-oem-campaign-btn"
                          className={`w-full min-h-[48px] px-4 rounded-xl font-extrabold text-sm inline-flex items-center justify-center gap-2 cursor-pointer transition-colors ${oemTheme.ctaBg}`}
                        >
                          <Trophy className="w-4 h-4" aria-hidden="true" />
                          <span>Resmi Marka Sürüşünü Yayınla & Push Gönder</span>
                        </button>
                      </div>
                    </aside>
                  </div>
                </form>
              );
            })()}
        </div>
      </div>
    </BottomSheet>
  );
}
