import { useRef, useState } from 'react';
import { Award, Building2, Check, Gift, Sparkles, Upload, X } from 'lucide-react';
import type {
  AchievementEmblem,
  SponsoredBadge,
  SponsorPackageTier,
} from '../types/motorota';

interface SponsorBadgePanelModalProps {
  onCreateSponsoredBadge: (badge: SponsoredBadge) => void;
  onClose: () => void;
}

const ROUTE_PRESET_OPTIONS: Array<{
  title: string;
  routeLabel: string;
  emblem: AchievementEmblem;
}> = [
  { title: 'Ege Viraj Fatihi', routeLabel: 'Kuşadası – Şirince – Bafa Gölü', emblem: 'aegean' },
  { title: 'Şile Sahil Ustası', routeLabel: 'İstanbul – Şile – Ağva', emblem: 'sile' },
  { title: 'Gece Kartalı', routeLabel: 'Gece Şehir & Sahil Rotaları', emblem: 'night' },
  { title: 'Toros Zirvesi', routeLabel: 'Muğla – Sakar Geçidi – Toroslar', emblem: 'curves' },
  { title: 'Alpler Stelvio Fatihi', routeLabel: 'İtalya – Stelvio Pass 48 Hairpin', emblem: 'alps' },
];

const REWARD_CATEGORIES: SponsoredBadge['rewardCategory'][] = [
  'Kask',
  'Eldiven',
  'Mont',
  'Hediye Çeki',
  'İnterkom',
  'Vizör',
];

const QUOTA_OPTIONS = [5, 10, 25, 50];

const PACKAGES: Array<{ tier: SponsorPackageTier; price: string; desc: string }> = [
  {
    tier: 'Standart Rozet Sponsorluğu',
    price: '$149',
    desc: 'Sponsorlu Rozetler listesinde marka logosu ve QR kupon dağıtımı',
  },
  {
    tier: 'Öne Çıkan Rozet + Harita Pini',
    price: '$299',
    desc: 'Altın çerçeveli öne çıkan rozet + canlı GPS haritasında sponsorlu mağaza pini',
  },
  {
    tier: 'Global Vitrin + Rota Sponsoru',
    price: '$549',
    desc: 'Keşfet vitrini, rota başlığı sponsorluğu ve tüm sürücülere bildirim',
  },
];

export function SponsorBadgePanelModal({
  onCreateSponsoredBadge,
  onClose,
}: SponsorBadgePanelModalProps) {
  const [selectedPresetIdx, setSelectedPresetIdx] = useState(0);
  const [customBadgeTitle, setCustomBadgeTitle] = useState('');
  const [storeName, setStoreName] = useState('');
  const [logoUrl, setLogoUrl] = useState<string | undefined>(undefined);
  const [rewardCategory, setRewardCategory] =
    useState<SponsoredBadge['rewardCategory']>('Eldiven');
  const [rewardTitle, setRewardTitle] = useState('');
  const [totalQuota, setTotalQuota] = useState(10);
  const [packageTier, setPackageTier] = useState<SponsorPackageTier>(
    'Öne Çıkan Rozet + Harita Pini'
  );
  const [error, setError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const preset = ROUTE_PRESET_OPTIONS[selectedPresetIdx] ?? ROUTE_PRESET_OPTIONS[0];

  function handleLogoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setLogoUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (storeName.trim().length < 2) {
      setError('Lütfen mağaza veya marka adını girin.');
      return;
    }
    if (rewardTitle.trim().length < 4) {
      setError('Lütfen sürücülere verilecek ödül açıklamasını girin.');
      return;
    }
    setError('');

    const initials =
      storeName
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((w) => w[0]?.toUpperCase() ?? '')
        .join('') || 'SP';

    const prefix =
      storeName
        .trim()
        .replace(/[^a-zA-Z0-9]/g, '')
        .toUpperCase()
        .slice(0, 4) || 'SHOP';

    const newBadge: SponsoredBadge = {
      id: `sp-b2b-${Date.now()}`,
      title: customBadgeTitle.trim() || `${preset.title} Özel`,
      routeLabel: preset.routeLabel,
      sponsorName: storeName.trim(),
      sponsorLogoInitials: initials,
      sponsorLogoUrl: logoUrl,
      rewardTitle: rewardTitle.trim(),
      rewardCategory,
      totalQuota,
      remainingQuota: totalQuota,
      packageTier,
      emblem: preset.emblem,
      expiresAt: '31 Aralık 2026',
      codePrefix: prefix,
    };

    onCreateSponsoredBadge(newBadge);
    onClose();
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Mağazalar İçin Rozet Sponsoru Ol Paneli"
      className="fixed inset-0 z-50 bg-black/82 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-2xl max-h-[92dvh] rounded-t-3xl sm:rounded-2xl bg-[#141619] border border-amber-700/70/35 overflow-hidden flex flex-col"
      >
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-white/8 bg-[#111317]">
          <div className="flex items-center gap-2.5">
            <Building2 className="w-5 h-5 text-amber-500/90" aria-hidden="true" />
            <div>
              <h2 className="font-display text-lg font-bold text-white">
                Mağazalar İçin: Rozet Sponsoru Ol (B2B)
              </h2>
              <p className="text-xs text-zinc-400">
                Ekipman ödüllü rota rozeti oluştur, binlerce aktif motorcuyu mağazana çek
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Sponsor panelini kapat"
            className="w-10 h-10 rounded-xl hover:bg-white/8 flex items-center justify-center text-zinc-400 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-5 overflow-y-auto">
          {/* Route / Badge Selection */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="b2b-route" className="text-xs font-medium text-zinc-300">
                Sponsor Olunacak Rota / Rozet
              </label>
              <select
                id="b2b-route"
                value={selectedPresetIdx}
                onChange={(e) => setSelectedPresetIdx(Number(e.target.value))}
                className="w-full h-11 px-3 rounded-xl bg-[#0D0F12] border border-white/12 text-sm text-white focus:outline-none focus:border-amber-700/70 cursor-pointer"
              >
                {ROUTE_PRESET_OPTIONS.map((opt, idx) => (
                  <option key={opt.title} value={idx}>
                    {opt.title} ({opt.routeLabel})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="b2b-custom-title" className="text-xs font-medium text-zinc-300">
                Özel Rozet Adı (Opsiyonel)
              </label>
              <input
                id="b2b-custom-title"
                type="text"
                placeholder={`Örn. ${preset.title} Kupası`}
                value={customBadgeTitle}
                onChange={(e) => setCustomBadgeTitle(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl bg-[#0D0F12] border border-white/12 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-amber-700/70"
              />
            </div>
          </div>

          {/* Store Name & Logo */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-end">
            <div className="sm:col-span-8 space-y-1.5">
              <label htmlFor="b2b-store-name" className="text-xs font-medium text-zinc-300">
                Mağaza / Marka Adı
              </label>
              <input
                id="b2b-store-name"
                type="text"
                placeholder="Örn. SpeedMoto Ekipman"
                value={storeName}
                onChange={(e) => {
                  setStoreName(e.target.value);
                  if (error) setError('');
                }}
                className="w-full h-11 px-3.5 rounded-xl bg-[#0D0F12] border border-white/12 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-amber-700/70"
              />
            </div>

            <div className="sm:col-span-4">
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                onChange={handleLogoUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="w-full h-11 px-3 rounded-xl bg-[#1C2027] hover:bg-[#252A34] border border-white/12 text-xs font-medium text-zinc-200 inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5 text-amber-500/90" aria-hidden="true" />
                <span>{logoUrl ? 'Logo Yüklendi ✓' : 'Mağaza Logosu Yükle'}</span>
              </button>
            </div>
          </div>

          {/* Reward Type & Description */}
          <div className="space-y-3">
            <span className="block text-xs font-medium text-zinc-300">Ödül Kategorisi</span>
            <div className="flex items-center gap-2 flex-wrap">
              {REWARD_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setRewardCategory(cat)}
                  className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                    rewardCategory === cat
                      ? 'bg-amber-700 text-black border-amber-700/70'
                      : 'bg-[#0D0F12] text-zinc-300 border-white/10 hover:border-white/25'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="b2b-reward-title" className="text-xs font-medium text-zinc-300">
                Verilecek Ödül Detayı
              </label>
              <input
                id="b2b-reward-title"
                type="text"
                placeholder="Örn. 4 Mevsim Korumalı Deri Mont veya 3.000 TL Ekipman Çeki"
                value={rewardTitle}
                onChange={(e) => {
                  setRewardTitle(e.target.value);
                  if (error) setError('');
                }}
                className="w-full h-11 px-3.5 rounded-xl bg-[#0D0F12] border border-white/12 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-amber-700/70"
              />
            </div>
          </div>

          {/* Winner Quota */}
          <div className="space-y-2">
            <span className="block text-xs font-medium text-zinc-300">
              Ödül Verilecek İlk Kazanan Kişi Sayısı (Kota)
            </span>
            <div className="grid grid-cols-4 gap-2">
              {QUOTA_OPTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => setTotalQuota(q)}
                  className={`min-h-[42px] rounded-xl text-xs font-mono-num font-semibold border transition-colors cursor-pointer ${
                    totalQuota === q
                      ? 'bg-amber-700/18 border-amber-700/70 text-amber-400/90'
                      : 'bg-[#0D0F12] border-white/10 text-zinc-300 hover:border-white/25'
                  }`}
                >
                  İlk {q} Kişi
                </button>
              ))}
            </div>
          </div>

          {/* Sponsorship Package */}
          <div className="space-y-2">
            <span className="block text-xs font-medium text-zinc-300">Sponsorluk Paketi</span>
            <div className="space-y-2">
              {PACKAGES.map((pkg) => {
                const selected = packageTier === pkg.tier;
                return (
                  <button
                    key={pkg.tier}
                    type="button"
                    onClick={() => setPackageTier(pkg.tier)}
                    className={`w-full p-3.5 rounded-xl border text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                      selected
                        ? 'bg-amber-700/12 border-amber-700/70 text-white'
                        : 'bg-[#0D0F12] border-white/8 text-zinc-300 hover:border-white/20'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-amber-500/90 shrink-0" aria-hidden="true" />
                        <span>{pkg.tier}</span>
                      </p>
                      <p className="text-xs text-zinc-400 mt-0.5">{pkg.desc}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono-num text-sm font-bold text-amber-400/90">
                        {pkg.price}
                      </span>
                      <span
                        className={`w-5 h-5 rounded-full flex items-center justify-center ${
                          selected ? 'bg-amber-700 text-black' : 'border border-white/15'
                        }`}
                      >
                        {selected && <Check className="w-3 h-3" />}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {error && (
            <p role="alert" className="text-xs text-red-400 font-medium">
              {error}
            </p>
          )}
        </div>

        <div className="p-4 border-t border-white/8 bg-[#111317] flex items-center justify-between gap-3">
          <div className="text-xs text-zinc-400 hidden sm:flex items-center gap-1.5">
            <Gift className="w-4 h-4 text-amber-500/90" aria-hidden="true" />
            <span>Simülasyon: Onaylandığında rozet anında yayına alınır.</span>
          </div>
          <button
            type="submit"
            className="w-full sm:w-auto min-h-[46px] px-6 rounded-xl bg-amber-700 hover:bg-amber-600 text-black font-semibold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Award className="w-4 h-4" aria-hidden="true" />
            <span>Sponsorlu Rozeti Yayınla</span>
          </button>
        </div>
      </form>
    </div>
  );
}
