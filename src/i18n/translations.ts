
export type LanguageCode =
  | 'tr'
  | 'en'
  | 'es'
  | 'de'
  | 'fr'
  | 'it'
  | 'pt'
  | 'ru'
  | 'ar'
  | 'jp'
  | 'zh'
  | 'hi';

export interface LanguageOption {
  code: LanguageCode;
  shortCode: string;
  flag: string;
  nativeName: string;
  englishName: string;
  defaultDialCode: string;
  rtl?: boolean;
}

export const LANGUAGES: LanguageOption[] = [
  { code: 'tr', shortCode: 'TR', flag: '🇹🇷', nativeName: 'Türkçe', englishName: 'Turkish', defaultDialCode: '+90' },
  { code: 'en', shortCode: 'EN', flag: '🇺🇸', nativeName: 'English', englishName: 'English', defaultDialCode: '+1' },
  { code: 'es', shortCode: 'ES', flag: '🇪🇸', nativeName: 'Español', englishName: 'Spanish', defaultDialCode: '+34' },
  { code: 'de', shortCode: 'DE', flag: '🇩🇪', nativeName: 'Deutsch', englishName: 'German', defaultDialCode: '+49' },
  { code: 'fr', shortCode: 'FR', flag: '🇫🇷', nativeName: 'Français', englishName: 'French', defaultDialCode: '+33' },
  { code: 'it', shortCode: 'IT', flag: '🇮🇹', nativeName: 'Italiano', englishName: 'Italian', defaultDialCode: '+39' },
  { code: 'pt', shortCode: 'PT', flag: '🇧🇷', nativeName: 'Português', englishName: 'Portuguese', defaultDialCode: '+55' },
  { code: 'ru', shortCode: 'RU', flag: '🇷🇺', nativeName: 'Русский', englishName: 'Russian', defaultDialCode: '+7' },
  { code: 'ar', shortCode: 'AR', flag: '🇦🇪', nativeName: 'العربية', englishName: 'Arabic', defaultDialCode: '+971', rtl: true },
  { code: 'jp', shortCode: 'JP', flag: '🇯🇵', nativeName: '日本語', englishName: 'Japanese', defaultDialCode: '+81' },
  { code: 'zh', shortCode: 'ZH', flag: '🇨🇳', nativeName: '中文', englishName: 'Chinese', defaultDialCode: '+86' },
  { code: 'hi', shortCode: 'HI', flag: '🇮🇳', nativeName: 'हिन्दी', englishName: 'Hindi', defaultDialCode: '+91' },
];

export const DIAL_CODES = [
  { code: '+90', label: '🇹🇷 +90 (TR)' },
  { code: '+1', label: '🇺🇸 +1 (US)' },
  { code: '+49', label: '🇩🇪 +49 (DE)' },
  { code: '+34', label: '🇪🇸 +34 (ES)' },
  { code: '+33', label: '🇫🇷 +33 (FR)' },
  { code: '+39', label: '🇮🇹 +39 (IT)' },
  { code: '+44', label: '🇬🇧 +44 (UK)' },
  { code: '+55', label: '🇧🇷 +55 (BR)' },
  { code: '+7', label: '🇷🇺 +7 (RU)' },
  { code: '+971', label: '🇦🇪 +971 (AE)' },
  { code: '+81', label: '🇯🇵 +81 (JP)' },
  { code: '+86', label: '🇨🇳 +86 (CN)' },
  { code: '+91', label: '🇮🇳 +91 (IN)' },
];

export interface TranslationDictionary {
  // Bottom & Top Nav
  navDiscover: string;
  navRoutes: string;
  navCreate: string;
  navChats: string;
  navGarage: string;
  // Common
  vulqPro: string;
  proActive: string;
  vulqStore: string;
  leaderboard: string;
  language: string;
  quickDemo: string;
  continueBtn: string;
  backBtn: string;
  closeBtn: string;
  // Onboarding
  langTitle: string;
  langSubtitle: string;
  heroTitle: string;
  heroSubtitle: string;
  phoneTitle: string;
  phoneSubtitle: string;
  phoneLabel: string;
  sendSmsBtn: string;
  otpTitle: string;
  otpSubtitle: string;
  otpLabel: string;
  otpHint: string;
  verifyOtpBtn: string;
  profileTitle: string;
  profileSubtitle: string;
  fullNameLabel: string;
  usernameLabel: string;
  cityLabel: string;
  uploadPhoto: string;
  selectBikeNext: string;
  bikeTitle: string;
  bikeSubtitle: string;
  searchBikePlaceholder: string;
  allBrands: string;
  finishGarageBtn: string;
  // Discover
  discoverTitle: string;
  discoverSubtitle: string;
  tabFeed: string;
  tabSameBike: string;
  tabGroupRides: string;
  offersBandTitle: string;
  claimCoupon: string;
  couponClaimed: string;
  addFriend: string;
  friendsLabel: string;
  routeBuddyBtn: string;
  routeBuddyActive: string;
  messageRiderBtn: string;
  viewRoute: string;
  rideWithGps: string;
  // Routes & Events
  routesTitle: string;
  routesSubtitle: string;
  routesListTab: string;
  eventsTicketsTab: string;
  sponsoredVenuesTab: string;
  hiddenRoutesBtn: string;
  newRouteBtn: string;
  routeDetailBtn: string;
  startGpsBtn: string;
  joinMeetupBtn: string;
  joinedMeetupBtn: string;
  sponsoredBadge: string;
  offlineMapBtn: string;
  offlineMapReady: string;
  buyTicketBtn: string;
  ticketConfirmed: string;
  // Create Route
  createRouteTitle: string;
  createRouteSubtitle: string;
  publishRouteBtn: string;
  // Chats (WhatsApp style)
  chatsTitle: string;
  chatsSearchPlaceholder: string;
  newChatBtn: string;
  newGroupBtn: string;
  chatsAllTab: string;
  chatsGroupsTab: string;
  chatsDirectTab: string;
  typeMessagePlaceholder: string;
  shareLocationPin: string;
  onlineLabel: string;
  // Garage, Gamification & Store
  garageShowcase: string;
  customizeGarageStore: string;
  changeBike: string;
  shareRidePhoto: string;
  rankAndLevel: string;
  badgesTab: string;
  leaderboardTab: string;
  photosTab: string;
  completedRoutesTab: string;
  totalDistance: string;
  joinedRoutes: string;
  routeBuddies: string;
  telemetryTitle: string;
  unlockWithPro: string;
  // Pro Modal
  proModalTitle: string;
  proModalSubtitle: string;
  monthlyPlan: string;
  yearlyPlan: string;
  activateProTest: string;
  deactivateProTest: string;
  // GPS
  gpsModeTitle: string;
  remainingDist: string;
  etaLabel: string;
  leanAngle: string;
  liveGroup: string;
  pauseBtn: string;
  resumeBtn: string;
  finishRideBtn: string;
  saveAndExit: string;
}

const TR: TranslationDictionary = {
  navDiscover: 'Keşfet',
  navRoutes: 'Rotalar',
  navCreate: '+ Oluştur',
  navChats: 'Sohbetler',
  navGarage: 'Garaj/Profil',
  vulqPro: 'VULQ PRO',
  proActive: 'PRO Aktif',
  vulqStore: 'VULQ Mağaza',
  leaderboard: 'En İyiler',
  language: 'Dil',
  quickDemo: 'Demo ile Hızlı Başla',
  continueBtn: 'Devam Et',
  backBtn: 'Geri',
  closeBtn: 'Kapat',
  langTitle: 'Dilini Seç',
  langSubtitle: 'VULQ global motosiklet topluluğuna kendi dilinde katıl.',
  heroTitle: 'Motorunu 3D garaja al, rozetleri topla ve ekibinle sür.',
  heroSubtitle: '3D garaj mağazası, metalik başarı rozetleri, liderlik tablosu, WhatsApp tarzı rota sohbetleri ve canlı GPS sürüş modu.',
  phoneTitle: 'Telefon numaranla giriş yap',
  phoneSubtitle: 'Uluslararası ülke kodunu seç ve 6 haneli SMS doğrulama kodunu al.',
  phoneLabel: 'Telefon Numarası',
  sendSmsBtn: 'SMS Kodu Gönder',
  otpTitle: 'SMS Doğrulama Kodu',
  otpSubtitle: 'Gönderilen 6 haneli doğrulama kodunu gir.',
  otpLabel: '6 Haneli Kod',
  otpHint: 'Test için herhangi bir 6 haneli kod (örn. 123456) kabul edilir.',
  verifyOtpBtn: 'Doğrula ve Devam Et',
  profileTitle: 'Sürücü Profilini Oluştur',
  profileSubtitle: 'Rota sohbetlerinde ve liderlik tablosunda bu profille görüneceksin.',
  fullNameLabel: 'Ad Soyad',
  usernameLabel: 'Kullanıcı Adı',
  cityLabel: 'Şehir / Ülke',
  uploadPhoto: 'Fotoğraf Yükle',
  selectBikeNext: 'Motorunu Seç',
  bikeTitle: 'Garajındaki Motoru Seç',
  bikeSubtitle: 'Marka ve modelini seçerek 3D garajını ve motoruna özel fırsatları aç.',
  searchBikePlaceholder: 'Marka veya model ara (MT-09, R 1300 GS, Panigale...)',
  allBrands: 'Tüm Markalar',
  finishGarageBtn: 'Garajı Kur ve Başla',
  discoverTitle: 'Keşfet',
  discoverSubtitle: 'Sürüş akışı, aynı motoru sürenler ve motoruna özel servis/ekipman fırsatları.',
  tabFeed: 'Sürüş Akışı',
  tabSameBike: 'Aynı Motoru Sürenler',
  tabGroupRides: 'Grup Sürüşleri',
  offersBandTitle: 'Motoruna Özel Fırsatlar',
  claimCoupon: 'Kuponu Al',
  couponClaimed: 'Kupon Alındı',
  addFriend: 'Arkadaş Ekle',
  friendsLabel: 'Arkadaşsın',
  routeBuddyBtn: 'Rota Arkadaşı Ol',
  routeBuddyActive: 'Rota Arkadaşın',
  messageRiderBtn: 'Mesaj',
  viewRoute: 'Rotayı Gör',
  rideWithGps: 'GPS ile Sür',
  routesTitle: 'Rotalar, Mekanlar & Etkinlikler',
  routesSubtitle: 'Gizli viraj rotaları, VULQ Motorcu Dostu sponsorlu mekanlar ve kamplar.',
  routesListTab: 'Rotalar',
  eventsTicketsTab: 'Kamplar & Biletler',
  sponsoredVenuesTab: 'Sponsorlu Mekanlar',
  hiddenRoutesBtn: 'Gizli Rotalar',
  newRouteBtn: '+ Rota Oluştur',
  routeDetailBtn: 'Rota Detayı',
  startGpsBtn: 'Sürüşü Başlat (GPS)',
  joinMeetupBtn: 'Katıl / Onayla',
  joinedMeetupBtn: 'Katılım Onaylandı',
  sponsoredBadge: 'VULQ Motorcu Dostu Mekan · Sponsorlu',
  offlineMapBtn: 'Çevrimdışı Harita',
  offlineMapReady: 'Çevrimdışı Hazır',
  buyTicketBtn: 'Bilet Al & Yerini Ayırt',
  ticketConfirmed: 'Bilet Onaylandı',
  createRouteTitle: 'Yeni Rota & Gizli Etap Oluştur',
  createRouteSubtitle: 'Buluşma noktası, zorluk seviyesi ve sponsorlu/öneri mekanlar ekle.',
  publishRouteBtn: 'Rotayı Yayınla ve Grup Sohbetini Aç',
  chatsTitle: 'Sohbetler',
  chatsSearchPlaceholder: 'Grup, rota veya sürücü ara...',
  newChatBtn: 'Yeni Sohbet',
  newGroupBtn: 'Yeni Grup',
  chatsAllTab: 'Tümü',
  chatsGroupsTab: 'Rota Grupları',
  chatsDirectTab: 'Kişisel',
  typeMessagePlaceholder: 'Mesaj yaz...',
  shareLocationPin: 'Konum At',
  onlineLabel: 'Çevrimiçi',
  garageShowcase: '3D Garaj Vitrini',
  customizeGarageStore: 'VULQ Mağaza',
  changeBike: 'Motor Değiştir',
  shareRidePhoto: 'Sürüş Paylaş',
  rankAndLevel: 'Gelişim ve Ünvan',
  badgesTab: 'Başarılar & Rozetler',
  leaderboardTab: 'En İyiler',
  photosTab: 'Fotoğraflar',
  completedRoutesTab: 'Rotalar',
  totalDistance: 'Toplam Sürüş',
  joinedRoutes: 'Katıldığı Rota',
  routeBuddies: 'Rota Arkadaşları',
  telemetryTitle: 'Sürüş Telemetrisi (Yatış Açısı & Hız)',
  unlockWithPro: 'VULQ PRO ile Aç',
  proModalTitle: 'VULQ PRO’ya Yükselt',
  proModalSubtitle: 'Çevrimdışı haritalar, canlı yatış açısı telemetrisi, sınırsız gizli rota ve reklamsız deneyim.',
  monthlyPlan: 'Aylık',
  yearlyPlan: 'Yıllık (%37 Tasarruf)',
  activateProTest: "Test Amaçlı Pro'yu Aktif Et",
  deactivateProTest: 'Ücretsiz Plana Dön',
  gpsModeTitle: 'Canlı GPS Sürüş Modu',
  remainingDist: 'Kalan Mesafe',
  etaLabel: 'Tahmini Varış',
  leanAngle: 'Yatış Açısı',
  liveGroup: 'Grup Canlı',
  pauseBtn: 'Duraklat',
  resumeBtn: 'Devam Et',
  finishRideBtn: 'Sürüşü Bitir',
  saveAndExit: 'Kaydet ve Çık',
};

const EN: TranslationDictionary = {
  navDiscover: 'Discover',
  navRoutes: 'Routes',
  navCreate: '+ Create',
  navChats: 'Chats',
  navGarage: 'Garage',
  vulqPro: 'VULQ PRO',
  proActive: 'PRO Active',
  vulqStore: 'VULQ Store',
  leaderboard: 'Top Riders',
  language: 'Language',
  quickDemo: 'Quick Demo Entry',
  continueBtn: 'Continue',
  backBtn: 'Back',
  closeBtn: 'Close',
  langTitle: 'Choose Your Language',
  langSubtitle: 'Join the global VULQ motorcycle community in your preferred language.',
  heroTitle: 'Park in 3D, earn metallic badges, and ride with your crew.',
  heroSubtitle: '3D garage themes, route badges, global star leaderboard, WhatsApp-style route group chats, and live GPS navigation.',
  phoneTitle: 'Sign in with your phone',
  phoneSubtitle: 'Select your country code and receive a 6-digit SMS verification code.',
  phoneLabel: 'Phone Number',
  sendSmsBtn: 'Send SMS Code',
  otpTitle: 'SMS Verification Code',
  otpSubtitle: 'Enter the 6-digit verification code sent to your device.',
  otpLabel: '6-Digit Code',
  otpHint: 'For testing, any 6-digit code (e.g. 123456) is accepted.',
  verifyOtpBtn: 'Verify & Continue',
  profileTitle: 'Build Your Rider Profile',
  profileSubtitle: 'Your crew will see this profile in group chats and leaderboards.',
  fullNameLabel: 'Full Name',
  usernameLabel: 'Username',
  cityLabel: 'City / Country',
  uploadPhoto: 'Upload Photo',
  selectBikeNext: 'Choose Your Bike',
  bikeTitle: 'Select Your Motorcycle',
  bikeSubtitle: 'Pick your make and model to unlock your 3D garage and tailored deals.',
  searchBikePlaceholder: 'Search brand or model (MT-09, R 1300 GS, Panigale...)',
  allBrands: 'All Brands',
  finishGarageBtn: 'Build Garage & Start',
  discoverTitle: 'Discover',
  discoverSubtitle: 'Ride feed, same-bike riders, and gear & service deals tailored to your motorcycle.',
  tabFeed: 'Ride Feed',
  tabSameBike: 'Same Bike Riders',
  tabGroupRides: 'Group Rides',
  offersBandTitle: 'Deals For Your Bike',
  claimCoupon: 'Claim Coupon',
  couponClaimed: 'Claimed',
  addFriend: 'Add Friend',
  friendsLabel: 'Friends',
  routeBuddyBtn: 'Route Buddy',
  routeBuddyActive: 'Route Buddy ✓',
  messageRiderBtn: 'Chat',
  viewRoute: 'View Route',
  rideWithGps: 'Ride GPS',
  routesTitle: 'Routes, Venues & Events',
  routesSubtitle: 'Hidden passes, VULQ Rider-Friendly sponsored cafes, and weekend riding camps.',
  routesListTab: 'Routes',
  eventsTicketsTab: 'Camps & Tickets',
  sponsoredVenuesTab: 'Sponsored Venues',
  hiddenRoutesBtn: 'Hidden Routes',
  newRouteBtn: '+ Create Route',
  routeDetailBtn: 'Route Details',
  startGpsBtn: 'Start Ride (GPS)',
  joinMeetupBtn: 'Join / Confirm',
  joinedMeetupBtn: 'Confirmed ✓',
  sponsoredBadge: 'VULQ Rider-Friendly Venue · Sponsored',
  offlineMapBtn: 'Offline Map',
  offlineMapReady: 'Offline Ready',
  buyTicketBtn: 'Buy Ticket & Reserve',
  ticketConfirmed: 'Ticket Confirmed',
  createRouteTitle: 'Create Route & Hidden Pass',
  createRouteSubtitle: 'Add meeting point, difficulty, and rider stops — opens a route group chat automatically.',
  publishRouteBtn: 'Publish Route & Open Group Chat',
  chatsTitle: 'Chats',
  chatsSearchPlaceholder: 'Search groups, routes, or riders...',
  newChatBtn: 'New Chat',
  newGroupBtn: 'New Group',
  chatsAllTab: 'All',
  chatsGroupsTab: 'Route Groups',
  chatsDirectTab: 'Direct',
  typeMessagePlaceholder: 'Type a message...',
  shareLocationPin: 'Send Pin',
  onlineLabel: 'Online',
  garageShowcase: '3D Garage Showcase',
  customizeGarageStore: 'VULQ Store',
  changeBike: 'Switch Bike',
  shareRidePhoto: 'Share Ride',
  rankAndLevel: 'Rank & Progression',
  badgesTab: 'Badges & Achievements',
  leaderboardTab: 'Leaderboard',
  photosTab: 'Photos',
  completedRoutesTab: 'Routes',
  totalDistance: 'Total Distance',
  joinedRoutes: 'Routes Joined',
  routeBuddies: 'Route Buddies',
  telemetryTitle: 'Ride Telemetry (Lean Angle & Speed)',
  unlockWithPro: 'Unlock with VULQ PRO',
  proModalTitle: 'Upgrade to VULQ PRO',
  proModalSubtitle: 'Offline maps, live lean-angle telemetry, unlimited hidden routes, and ad-free riding.',
  monthlyPlan: 'Monthly',
  yearlyPlan: 'Yearly (Save 37%)',
  activateProTest: 'Activate PRO (Test)',
  deactivateProTest: 'Switch to Free Plan',
  gpsModeTitle: 'Live GPS Ride Mode',
  remainingDist: 'Remaining',
  etaLabel: 'ETA',
  leanAngle: 'Lean Angle',
  liveGroup: 'Live Group',
  pauseBtn: 'Pause',
  resumeBtn: 'Resume',
  finishRideBtn: 'Finish Ride',
  saveAndExit: 'Save & Exit',
};

const OVERRIDES: Partial<Record<LanguageCode, Partial<TranslationDictionary>>> = {
  es: {
    navDiscover: 'Explorar',
    navRoutes: 'Rutas',
    navCreate: '+ Crear',
    navChats: 'Chats',
    navGarage: 'Garaje',
    leaderboard: 'Ranking',
    vulqStore: 'Tienda VULQ',
    langTitle: 'Elige tu idioma',
    heroTitle: 'Tu moto en 3D, insignias metálicas y chats de ruta.',
    phoneTitle: 'Inicia sesión con tu teléfono',
    sendSmsBtn: 'Enviar código SMS',
    verifyOtpBtn: 'Verificar y continuar',
    discoverTitle: 'Explorar',
    tabSameBike: 'Misma Moto',
    offersBandTitle: 'Ofertas para tu Moto',
    routesTitle: 'Rutas, Locales y Eventos',
    chatsTitle: 'Chats',
    badgesTab: 'Insignias',
    leaderboardTab: 'Top Pilotos',
    startGpsBtn: 'Iniciar Ruta (GPS)',
    leanAngle: 'Inclinación',
    quickDemo: 'Demo Rápida',
  },
  de: {
    navDiscover: 'Entdecken',
    navRoutes: 'Routen',
    navCreate: '+ Erstellen',
    navChats: 'Chats',
    navGarage: 'Garage',
    leaderboard: 'Rangliste',
    vulqStore: 'VULQ Shop',
    langTitle: 'Sprache wählen',
    heroTitle: '3D-Garage, Abzeichen, Bestenlisten und Gruppen-Chats.',
    phoneTitle: 'Mit Telefonnummer anmelden',
    sendSmsBtn: 'SMS-Code senden',
    verifyOtpBtn: 'Bestätigen',
    discoverTitle: 'Entdecken',
    tabSameBike: 'Gleiches Modell',
    offersBandTitle: 'Angebote für dein Bike',
    routesTitle: 'Routen, Treffs & Events',
    chatsTitle: 'Chats',
    badgesTab: 'Abzeichen',
    leaderboardTab: 'Bestenliste',
    startGpsBtn: 'Fahrt starten (GPS)',
    leanAngle: 'Schräglage',
    quickDemo: 'Schnelle Demo',
  },
  fr: {
    navDiscover: 'Explorer',
    navRoutes: 'Itinéraires',
    navCreate: '+ Créer',
    navChats: 'Discussions',
    navGarage: 'Garage',
    leaderboard: 'Classement',
    vulqStore: 'Boutique VULQ',
    langTitle: 'Choisissez votre langue',
    heroTitle: 'Garage 3D, badges métalliques et discussions de groupe.',
    phoneTitle: 'Connexion par téléphone',
    sendSmsBtn: 'Envoyer le code SMS',
    verifyOtpBtn: 'Vérifier',
    discoverTitle: 'Explorer',
    tabSameBike: 'Même Moto',
    offersBandTitle: 'Offres pour votre Moto',
    routesTitle: 'Itinéraires & Événements',
    chatsTitle: 'Discussions',
    badgesTab: 'Badges',
    leaderboardTab: 'Classement',
    startGpsBtn: 'Démarrer (GPS)',
    leanAngle: 'Inclinaison',
    quickDemo: 'Démo Rapide',
  },
  it: {
    navDiscover: 'Esplora',
    navRoutes: 'Percorsi',
    navCreate: '+ Crea',
    navChats: 'Chat',
    navGarage: 'Garage',
    leaderboard: 'Classifica',
    vulqStore: 'Negozio VULQ',
    langTitle: 'Scegli la tua lingua',
    heroTitle: 'Garage 3D, badge metallici e chat di gruppo live.',
    phoneTitle: 'Accedi con il telefono',
    sendSmsBtn: 'Invia codice SMS',
    verifyOtpBtn: 'Verifica',
    discoverTitle: 'Esplora',
    tabSameBike: 'Stessa Moto',
    offersBandTitle: 'Offerte per la tua Moto',
    routesTitle: 'Percorsi & Eventi',
    chatsTitle: 'Chat',
    badgesTab: 'Badge',
    leaderboardTab: 'Classifica',
    startGpsBtn: 'Avvia Giro (GPS)',
    leanAngle: 'Piega',
    quickDemo: 'Demo Rapida',
  },
  pt: {
    navDiscover: 'Explorar',
    navRoutes: 'Rotas',
    navCreate: '+ Criar',
    navChats: 'Conversas',
    navGarage: 'Garagem',
    leaderboard: 'Ranking',
    vulqStore: 'Loja VULQ',
    langTitle: 'Escolha seu idioma',
    chatsTitle: 'Conversas',
    badgesTab: 'Conquistas',
    leaderboardTab: 'Ranking',
    startGpsBtn: 'Iniciar (GPS)',
    quickDemo: 'Demo Rápida',
  },
  ru: {
    navDiscover: 'Обзор',
    navRoutes: 'Маршруты',
    navCreate: '+ Создать',
    navChats: 'Чаты',
    navGarage: 'Гараж',
    leaderboard: 'Лидеры',
    vulqStore: 'Магазин VULQ',
    langTitle: 'Выберите язык',
    chatsTitle: 'Чаты',
    badgesTab: 'Значки',
    leaderboardTab: 'Лидеры',
    startGpsBtn: 'Старт (GPS)',
    quickDemo: 'Быстрое Демо',
  },
  ar: {
    navDiscover: 'استكشف',
    navRoutes: 'المسارات',
    navCreate: '+ إنشاء',
    navChats: 'الدردشات',
    navGarage: 'الكراج',
    leaderboard: 'المتصدرون',
    vulqStore: 'متجر VULQ',
    langTitle: 'اختر لغتك',
    chatsTitle: 'الدردشات',
    badgesTab: 'الشارات',
    leaderboardTab: 'المتصدرون',
    startGpsBtn: 'بدء القيادة (GPS)',
    quickDemo: 'دخول تجريبي',
  },
  jp: {
    navDiscover: '発見',
    navRoutes: 'ルート',
    navCreate: '+ 作成',
    navChats: 'チャット',
    navGarage: 'ガレージ',
    leaderboard: 'ランキング',
    vulqStore: 'VULQストア',
    langTitle: '言語を選択',
    chatsTitle: 'チャット',
    badgesTab: 'バッジ',
    leaderboardTab: 'ランキング',
    startGpsBtn: 'ライド開始 (GPS)',
    leanAngle: 'バンク角',
    quickDemo: 'クイックデモ',
  },
  zh: {
    navDiscover: '发现',
    navRoutes: '路线',
    navCreate: '+ 创建',
    navChats: '聊天',
    navGarage: '车库',
    leaderboard: '排行榜',
    vulqStore: 'VULQ商店',
    langTitle: '选择语言',
    chatsTitle: '聊天',
    badgesTab: '勋章与成就',
    leaderboardTab: '排行榜',
    startGpsBtn: '开始骑行 (GPS)',
    leanAngle: '倾角',
    quickDemo: '快速体验',
  },
  hi: {
    navDiscover: 'खोजें',
    navRoutes: 'रूट्स',
    navCreate: '+ बनाएँ',
    navChats: 'चैट्स',
    navGarage: 'गैराज',
    leaderboard: 'लीडरबोर्ड',
    vulqStore: 'VULQ स्टोर',
    langTitle: 'अपनी भाषा चुनें',
    chatsTitle: 'चैट्स',
    badgesTab: 'बैज और उपलब्धियाँ',
    leaderboardTab: 'लीडरबोर्ड',
    startGpsBtn: 'राइड शुरू करें (GPS)',
    quickDemo: 'क्विक डेमो',
  },
};

export function getTranslations(lang: LanguageCode): TranslationDictionary {
  if (lang === 'tr') return TR;
  if (lang === 'en') return EN;
  return { ...EN, ...(OVERRIDES[lang] ?? {}) };
}

export function getLanguageMeta(lang: LanguageCode): LanguageOption {
  return LANGUAGES.find((l) => l.code === lang) ?? LANGUAGES[0];
}
