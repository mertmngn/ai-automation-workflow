import { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Globe,
  Search,
  ShieldCheck,
  Smartphone,
  Upload,
} from 'lucide-react';
import {
  getBikeById,
  MODEL_YEARS,
  MOTORCYCLE_BRANDS,
  MOTORCYCLE_CATALOG,
} from '../data/motorcycles';
import { createDefaultUserProfile, PRESET_AVATARS } from '../data/catalog';
import { captureNativePhoto, triggerHaptic } from '../lib/nativeDevice';
import {
  sendSupabasePhoneOtp,
  toE164Phone,
  uploadImageToSupabaseStorage,
  verifySupabasePhoneOtp,
} from '../services/vulqBackend';
import {
  DIAL_CODES,
  getLanguageMeta,
  getTranslations,
  LANGUAGES,
  type LanguageCode,
} from '../i18n/translations';
import type { UserProfile } from '../types/motorota';
import {
  filterMotorcycles,
  formatInternationalPhone,
  isValidInternationalPhone,
  isValidOtpCode,
} from '../utils/motorotaLogic';
import { AvatarBadge } from './AvatarBadge';
import { SafeImage } from './SafeImage';
import { VulqLogo } from './VulqLogo';

interface OnboardingFlowProps {
  initialLanguage: LanguageCode;
  onLanguageChange: (lang: LanguageCode) => void;
  onComplete: (profile: UserProfile) => void;
  onQuickDemo: (lang: LanguageCode) => void;
}

type Step = 'language' | 'phone' | 'otp' | 'profile' | 'bike';

export function OnboardingFlow({
  initialLanguage,
  onLanguageChange,
  onComplete,
  onQuickDemo,
}: OnboardingFlowProps) {
  const [step, setStep] = useState<Step>('language');
  const [language, setLanguage] = useState<LanguageCode>(initialLanguage);

  const t = getTranslations(language);
  const langMeta = getLanguageMeta(language);

  // Phone & OTP
  const [dialCode, setDialCode] = useState(langMeta.defaultDialCode);
  const [phoneInput, setPhoneInput] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [authError, setAuthError] = useState('');

  // Profile
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [city, setCity] = useState('Kuşadası, Türkiye');
  const [avatarId, setAvatarId] = useState(PRESET_AVATARS[0].id);
  const [customAvatarUrl, setCustomAvatarUrl] = useState<string | undefined>(undefined);
  const [profileError, setProfileError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Bike
  const [bikeSearch, setBikeSearch] = useState('');
  const [selectedBrand, setSelectedBrand] = useState<string | null>(null);
  const [selectedBikeId, setSelectedBikeId] = useState('yamaha-mt-09');
  const [bikeYear, setBikeYear] = useState(2024);

  const filteredBikes = useMemo(
    () => filterMotorcycles(MOTORCYCLE_CATALOG, bikeSearch, selectedBrand),
    [bikeSearch, selectedBrand]
  );

  const selectedBike = getBikeById(selectedBikeId);
  const stepIndex =
    step === 'language' ? 1 : step === 'phone' || step === 'otp' ? 2 : step === 'profile' ? 3 : 4;

  const [verifiedUserId, setVerifiedUserId] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  function handleSelectLanguage(code: LanguageCode) {
    triggerHaptic('light');
    setLanguage(code);
    onLanguageChange(code);
    const meta = getLanguageMeta(code);
    setDialCode(meta.defaultDialCode);
  }

  async function handleSendSms(e: React.FormEvent) {
    e.preventDefault();
    if (!isValidInternationalPhone(phoneInput)) {
      triggerHaptic('warning');
      setAuthError('Lütfen en az 7 haneli geçerli bir telefon numarası girin.');
      return;
    }
    setAuthError('');
    setAuthBusy(true);
    const e164 = toE164Phone(dialCode, phoneInput);
    const res = await sendSupabasePhoneOtp(e164);
    setAuthBusy(false);
    if (!res.ok) {
      triggerHaptic('error');
      setAuthError(res.error || 'SMS gönderilemedi. Lütfen tekrar deneyin.');
      return;
    }
    triggerHaptic('success');
    setStep('otp');
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    if (!isValidOtpCode(otpCode)) {
      triggerHaptic('warning');
      setAuthError('SMS doğrulama kodu 6 haneli rakamlardan oluşmalıdır.');
      return;
    }
    setAuthError('');
    setAuthBusy(true);
    const e164 = toE164Phone(dialCode, phoneInput);
    const res = await verifySupabasePhoneOtp(e164, otpCode);
    setAuthBusy(false);
    if (!res.ok) {
      triggerHaptic('error');
      setAuthError(res.error || 'Kod doğrulanamadı.');
      return;
    }
    triggerHaptic('success');
    setVerifiedUserId(res.userId ?? null);
    setStep('profile');
  }

  async function handleAvatarFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result === 'string') {
        const uploadedUrl = await uploadImageToSupabaseStorage(
          reader.result,
          'avatars',
          verifiedUserId ?? 'onboarding'
        );
        setCustomAvatarUrl(uploadedUrl);
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleNativeAvatarCapture() {
    const dataUrl = await captureNativePhoto('prompt');
    if (dataUrl) {
      const uploadedUrl = await uploadImageToSupabaseStorage(
        dataUrl,
        'avatars',
        verifiedUserId ?? 'onboarding'
      );
      setCustomAvatarUrl(uploadedUrl);
    } else {
      fileInputRef.current?.click();
    }
  }

  function handleProfileNext(e: React.FormEvent) {
    e.preventDefault();
    const cleanUser = username.trim().replace(/^@/, '').replace(/\s+/g, '_');
    if (cleanUser.length < 3) {
      triggerHaptic('warning');
      setProfileError('Kullanıcı adı en az 3 karakter olmalıdır.');
      return;
    }
    if (fullName.trim().length < 2) {
      triggerHaptic('warning');
      setProfileError('Lütfen adınızı ve soyadınızı girin.');
      return;
    }
    triggerHaptic('light');
    setUsername(cleanUser);
    setProfileError('');
    setStep('bike');
  }

  function handleFinishOnboarding() {
    triggerHaptic('success');
    const cleanUser = username.trim().replace(/^@/, '') || 'VULQ_Rider';
    const profile: UserProfile = createDefaultUserProfile(
      {
        id: verifiedUserId ?? `rider-${Date.now()}`,
        language,
        phone: formatInternationalPhone(dialCode, phoneInput) || toE164Phone(dialCode, phoneInput),
        username: cleanUser,
        fullName: fullName.trim() || 'VULQ Sürücüsü',
        city: city.trim() || 'İzmir, TR',
        bio: `${selectedBike.brand} ${selectedBike.model} ile gizli virajlar, ödüllü rozetler ve grup sürüşleri.`,
        avatarId,
        customAvatarUrl,
        bikeId: selectedBikeId,
        bikeYear,
      },
      language
    );
    onComplete(profile);
  }

  return (
    <div
      dir={langMeta.rtl ? 'rtl' : 'ltr'}
      className="fixed inset-0 h-[100dvh] max-h-[100dvh] w-full max-w-md mx-auto overflow-y-auto overflow-x-hidden overscroll-contain bg-[#0A0A0A] text-[#F5F6F8] flex flex-col pt-[max(env(safe-area-inset-top),28px)] pb-[max(env(safe-area-inset-bottom),24px)]"
    >
      {/* Top Native Brand Showcase */}
      <div className="relative bg-[#111317] border-b border-white/8 overflow-hidden flex flex-col justify-between p-5 shrink-0">
        <div className="absolute inset-0 opacity-32 pointer-events-none">
          <SafeImage
            src={selectedBike.imageUrl}
            alt="VULQ 3D Garaj"
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0B0C0E] via-[#0B0C0E]/75 to-[#0B0C0E]/45" />
        </div>

        <div className="relative z-10 flex items-center justify-between gap-3">
          <VulqLogo size="md" />
          <button
            type="button"
            onClick={() => onQuickDemo(language)}
            className="min-h-[40px] px-3 rounded-lg bg-white/6 hover:bg-white/12 text-xs font-medium text-zinc-200 hover:text-amber-500/90 transition-colors cursor-pointer whitespace-nowrap"
          >
            {t.quickDemo}
          </button>
        </div>

        <div className="relative z-10 mt-6 lg:mt-auto space-y-3 max-w-md">
          <p className="text-xs font-medium text-amber-500/90 font-mono-num">
            {stepIndex} / 4 · {langMeta.flag} {langMeta.nativeName}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-white leading-tight">
            {t.heroTitle}
          </h1>
          <p className="text-sm text-zinc-400 leading-relaxed hidden sm:block">
            {t.heroSubtitle}
          </p>
          <div className="pt-2 flex items-center gap-3 text-xs text-zinc-400 font-mono-num flex-wrap">
            <span>12 Dil</span>
            <span aria-hidden="true">·</span>
            <span>85+ Model</span>
            <span aria-hidden="true">·</span>
            <span>Ödüllü Rozetler</span>
            <span aria-hidden="true">·</span>
            <span>Canlı GPS</span>
          </div>
        </div>
      </div>

      {/* Right Interactive Form Area */}
      <div className="lg:col-span-7 flex flex-col justify-center px-5 py-6 sm:px-10 lg:px-14 max-w-3xl w-full mx-auto">
        {/* Progress Indicator */}
        <div className="flex items-center gap-2 mb-6" aria-label="Kayıt adımları">
          {[1, 2, 3, 4].map((idx) => (
            <div
              key={idx}
              className={`h-1 flex-1 rounded-full transition-colors ${
                idx <= stepIndex ? 'bg-amber-700' : 'bg-white/10'
              }`}
            />
          ))}
        </div>

        {/* STEP 1: GLOBAL LANGUAGE SELECTOR */}
        {step === 'language' && (
          <div className="space-y-6">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 text-xs font-medium text-amber-500/90">
                <Globe className="w-4 h-4" aria-hidden="true" />
                <span>Global Language Selector</span>
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
                {t.langTitle}
              </h2>
              <p className="text-sm text-zinc-400">{t.langSubtitle}</p>
            </div>

            <div
              role="radiogroup"
              aria-label="Dil seçimi"
              className="grid grid-cols-2 sm:grid-cols-3 gap-2.5"
            >
              {LANGUAGES.map((lang) => {
                const active = lang.code === language;
                return (
                  <button
                    key={lang.code}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => handleSelectLanguage(lang.code)}
                    className={`min-h-[54px] px-3.5 py-2.5 rounded-xl border text-left flex items-center justify-between gap-2 transition-all cursor-pointer ${
                      active
                        ? 'bg-amber-700/14 border-amber-700/70 text-white shadow-sm shadow-orange-500/10'
                        : 'bg-[#141619] border-white/8 text-zinc-300 hover:border-white/20'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="text-lg leading-none shrink-0" aria-hidden="true">
                        {lang.flag}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-white truncate">
                          {lang.nativeName}
                        </p>
                        <p className="text-[11px] font-mono-num text-zinc-400">
                          {lang.shortCode} · {lang.defaultDialCode}
                        </p>
                      </div>
                    </div>
                    {active && <Check className="w-4 h-4 text-amber-500/90 shrink-0" />}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <button
                type="button"
                onClick={() => setStep('phone')}
                className="flex-1 h-12 px-5 rounded-xl bg-amber-700 hover:bg-amber-600 text-black font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <span>{t.continueBtn}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onQuickDemo(language)}
                className="h-12 px-5 rounded-xl bg-[#181B20] hover:bg-[#22262E] border border-white/10 text-zinc-200 font-medium text-sm transition-colors cursor-pointer whitespace-nowrap"
              >
                {t.quickDemo}
              </button>
            </div>
          </div>
        )}

        {/* STEP 2A: INTERNATIONAL PHONE */}
        {step === 'phone' && (
          <form onSubmit={handleSendSms} className="space-y-6">
            <button
              type="button"
              onClick={() => setStep('language')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-white min-h-[38px] cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>{t.backBtn}</span>
            </button>

            <div className="space-y-1.5">
              <h2 className="font-display text-2xl font-bold text-white">{t.phoneTitle}</h2>
              <p className="text-sm text-zinc-400">{t.phoneSubtitle}</p>
            </div>

            <div className="space-y-2">
              <label htmlFor="phone-input" className="block text-sm font-medium text-zinc-200">
                {t.phoneLabel}
              </label>
              <div className="grid grid-cols-12 gap-2.5">
                <select
                  aria-label="Ülke kodu"
                  value={dialCode}
                  onChange={(e) => setDialCode(e.target.value)}
                  className="col-span-5 sm:col-span-4 h-12 px-3 rounded-xl bg-[#141619] border border-white/12 text-sm font-mono-num text-white focus:outline-none focus:border-amber-700/70 cursor-pointer"
                >
                  {DIAL_CODES.map((d) => (
                    <option key={d.code} value={d.code}>
                      {d.label}
                    </option>
                  ))}
                </select>
                <div className="relative col-span-7 sm:col-span-8">
                  <Smartphone
                    className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="phone-input"
                    type="tel"
                    inputMode="tel"
                    placeholder="532 123 45 67"
                    value={phoneInput}
                    onChange={(e) => {
                      setPhoneInput(e.target.value);
                      if (authError) setAuthError('');
                    }}
                    className="w-full h-12 pl-10 pr-4 rounded-xl bg-[#141619] border border-white/12 text-base font-mono-num text-white placeholder:text-zinc-600 focus:outline-none focus:border-amber-700/70"
                  />
                </div>
              </div>
              {authError && (
                <p role="alert" className="text-xs text-red-400">
                  {authError}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={authBusy}
              className="w-full h-12 px-5 rounded-xl bg-amber-700 hover:bg-amber-600 disabled:opacity-60 text-black font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <span>{authBusy ? 'Gönderiliyor...' : t.sendSmsBtn}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </form>
        )}

        {/* STEP 2B: 6-DIGIT OTP */}
        {step === 'otp' && (
          <form onSubmit={handleVerifyOtp} className="space-y-6">
            <button
              type="button"
              onClick={() => {
                setAuthError('');
                setStep('phone');
              }}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-white min-h-[38px] cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>{t.backBtn}</span>
            </button>

            <div className="space-y-1.5">
              <h2 className="font-display text-2xl font-bold text-white">{t.otpTitle}</h2>
              <p className="text-sm text-zinc-400">
                <span className="text-zinc-200 font-mono-num">
                  {formatInternationalPhone(dialCode, phoneInput)}
                </span>{' '}
                — {t.otpSubtitle}
              </p>
            </div>

            <div className="space-y-2">
              <label htmlFor="otp-input" className="block text-sm font-medium text-zinc-200">
                {t.otpLabel}
              </label>
              <div className="relative">
                <ShieldCheck
                  className="w-4 h-4 text-amber-500/90 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="otp-input"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="123456"
                  value={otpCode}
                  onChange={(e) => {
                    setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6));
                    if (authError) setAuthError('');
                  }}
                  className="w-full h-13 pl-10 pr-4 rounded-xl bg-[#141619] border border-white/12 text-xl font-mono-num tracking-[0.45em] text-white placeholder:text-zinc-600 focus:outline-none focus:border-amber-700/70"
                />
              </div>
              {authError && (
                <p role="alert" className="text-xs text-red-400">
                  {authError}
                </p>
              )}
              <p className="text-xs text-zinc-500">{t.otpHint}</p>
            </div>

            <button
              type="submit"
              disabled={authBusy}
              className="w-full h-12 px-5 rounded-xl bg-amber-700 hover:bg-amber-600 disabled:opacity-60 text-black font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <span>{authBusy ? 'Doğrulanıyor...' : t.verifyOtpBtn}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </form>
        )}

        {/* STEP 3: PROFILE & AVATAR */}
        {step === 'profile' && (
          <form onSubmit={handleProfileNext} className="space-y-6">
            <div className="space-y-1.5">
              <h2 className="font-display text-2xl font-bold text-white">{t.profileTitle}</h2>
              <p className="text-sm text-zinc-400">{t.profileSubtitle}</p>
            </div>

            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 p-4 rounded-2xl bg-[#141619] border border-white/8">
              <AvatarBadge
                avatarId={avatarId}
                customAvatarUrl={customAvatarUrl}
                name={fullName || username || 'Rider'}
                size="xl"
                ring
              />
              <div className="flex-1 space-y-3 w-full">
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarFile}
                    className="hidden"
                    aria-label={t.uploadPhoto}
                  />
                  <button
                    type="button"
                    onClick={handleNativeAvatarCapture}
                    className="min-h-[40px] px-3.5 rounded-lg bg-[#1F232A] hover:bg-[#272C35] border border-white/10 text-xs font-medium text-white inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5 text-amber-500/90" aria-hidden="true" />
                    <span>{t.uploadPhoto}</span>
                  </button>
                </div>

                <div className="flex items-center gap-2.5 flex-wrap">
                  {PRESET_AVATARS.map((av) => {
                    const active = !customAvatarUrl && avatarId === av.id;
                    return (
                      <button
                        key={av.id}
                        type="button"
                        onClick={() => {
                          setCustomAvatarUrl(undefined);
                          setAvatarId(av.id);
                        }}
                        aria-label={`Avatar: ${av.label}`}
                        className={`p-0.5 rounded-full transition-transform cursor-pointer ${
                          active ? 'scale-105 ring-2 ring-orange-500' : 'opacity-75 hover:opacity-100'
                        }`}
                      >
                        <AvatarBadge avatarId={av.id} name={av.initials} size="sm" />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="fullname-input" className="block text-sm font-medium text-zinc-200">
                  {t.fullNameLabel}
                </label>
                <input
                  id="fullname-input"
                  type="text"
                  placeholder="Mert Kaya"
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    if (profileError) setProfileError('');
                  }}
                  className="w-full h-11 px-3.5 rounded-xl bg-[#141619] border border-white/12 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-amber-700/70"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="username-input" className="block text-sm font-medium text-zinc-200">
                  {t.usernameLabel}
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500 text-sm">
                    @
                  </span>
                  <input
                    id="username-input"
                    type="text"
                    placeholder="VULQ_Rider"
                    value={username}
                    onChange={(e) => {
                      setUsername(e.target.value);
                      if (profileError) setProfileError('');
                    }}
                    className="w-full h-11 pl-8 pr-3.5 rounded-xl bg-[#141619] border border-white/12 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-amber-700/70"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="city-input" className="block text-sm font-medium text-zinc-200">
                {t.cityLabel}
              </label>
              <input
                id="city-input"
                type="text"
                placeholder="Kuşadası, Türkiye"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl bg-[#141619] border border-white/12 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-amber-700/70"
              />
            </div>

            {profileError && (
              <p role="alert" className="text-xs text-red-400">
                {profileError}
              </p>
            )}

            <button
              type="submit"
              className="w-full h-12 px-5 rounded-xl bg-amber-700 hover:bg-amber-600 text-black font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <span>{t.selectBikeNext}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </form>
        )}

        {/* STEP 4: MOTORCYCLE CATALOG */}
        {step === 'bike' && (
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-2xl font-bold text-white">{t.bikeTitle}</h2>
                <p className="text-sm text-zinc-400">{t.bikeSubtitle}</p>
              </div>
              <button
                type="button"
                onClick={() => setStep('profile')}
                className="min-h-[40px] px-3 text-xs text-zinc-400 hover:text-white inline-flex items-center gap-1 cursor-pointer shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.backBtn}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <div className="relative sm:col-span-8">
                <Search
                  className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  aria-label="Marka veya model ara"
                  placeholder={t.searchBikePlaceholder}
                  value={bikeSearch}
                  onChange={(e) => setBikeSearch(e.target.value)}
                  className="w-full h-11 pl-10 pr-4 rounded-xl bg-[#141619] border border-white/12 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-amber-700/70"
                />
              </div>
              <div className="sm:col-span-4">
                <select
                  aria-label="Model Yılı"
                  value={bikeYear}
                  onChange={(e) => setBikeYear(Number(e.target.value))}
                  className="w-full h-11 px-3.5 rounded-xl bg-[#141619] border border-white/12 text-sm font-mono-num text-white focus:outline-none focus:border-amber-700/70 cursor-pointer"
                >
                  {MODEL_YEARS.map((y) => (
                    <option key={y} value={y}>
                      {y} Model
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setSelectedBrand(null)}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedBrand === null
                    ? 'bg-amber-700 text-black font-semibold'
                    : 'bg-[#141619] text-zinc-300 border border-white/8'
                }`}
              >
                {t.allBrands}
              </button>
              {MOTORCYCLE_BRANDS.map((brand) => (
                <button
                  key={brand}
                  type="button"
                  onClick={() => setSelectedBrand(brand)}
                  className={`min-h-[36px] px-3 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                    selectedBrand === brand
                      ? 'bg-amber-700 text-black font-semibold'
                      : 'bg-[#141619] text-zinc-300 border border-white/8'
                  }`}
                >
                  {brand}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[260px] overflow-y-auto pr-1">
              {filteredBikes.map((bike) => {
                const isSelected = bike.id === selectedBikeId;
                return (
                  <button
                    key={bike.id}
                    type="button"
                    onClick={() => setSelectedBikeId(bike.id)}
                    className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                      isSelected
                        ? 'bg-amber-700/12 border-amber-700/70 text-white'
                        : 'bg-[#141619] border-white/8 text-zinc-200 hover:border-white/20'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-xs text-zinc-400 truncate">{bike.brand}</p>
                      <p className="font-display font-semibold text-sm text-white truncate">
                        {bike.model}
                      </p>
                      <p className="text-xs text-zinc-400 font-mono-num mt-0.5">
                        {bike.cc} cc · {bike.hp} HP · {bike.segment}
                      </p>
                    </div>
                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${
                        isSelected
                          ? 'bg-amber-700 text-black'
                          : 'border border-white/15 text-transparent'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl bg-[#141619] border border-white/10">
              <div className="min-w-0">
                <p className="text-xs text-amber-500/90 font-medium">3D Garaj Motorun</p>
                <p className="font-display text-base font-bold text-white truncate">
                  {selectedBike.brand} {selectedBike.model} ({bikeYear})
                </p>
                <p className="text-xs text-zinc-400 font-mono-num">
                  {selectedBike.cc} cc · {selectedBike.hp} HP · {selectedBike.torqueNm} Nm
                </p>
              </div>
              <button
                type="button"
                onClick={handleFinishOnboarding}
                className="h-12 px-6 rounded-xl bg-amber-700 hover:bg-amber-600 text-black font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>{t.finishGarageBtn}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
