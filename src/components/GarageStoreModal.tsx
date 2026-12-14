import { Award, Check, Sparkles } from 'lucide-react';
import { GARAGE_THEMES, PROFILE_BADGES } from '../data/catalog';
import { triggerHaptic } from '../lib/nativeDevice';
import type { UserProfile } from '../types/motorota';
import { BottomSheet } from './BottomSheet';
import { SafeImage } from './SafeImage';

interface GarageStoreModalProps {
  user: UserProfile;
  onPurchaseOrApplyTheme: (themeId: string) => void;
  onPurchaseOrEquipBadge: (badgeId: string) => void;
  onClose: () => void;
}

export function GarageStoreModal({
  user,
  onPurchaseOrApplyTheme,
  onPurchaseOrEquipBadge,
  onClose,
}: GarageStoreModalProps) {
  return (
    <BottomSheet
      ariaLabel="VULQ 3D Garaj Mağazası"
      title="VULQ 3D Garaj Mağazası"
      subtitle="3D garaj ortamları ve özel profil rozetleri"
      onClose={onClose}
    >
      <div className="p-4 space-y-5">
        {/* 3D Garage Environments */}
        <div className="space-y-3">
          <h3 className="font-display text-sm font-bold text-white flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-500/90" aria-hidden="true" />
            <span>3D Garaj Arka Planları</span>
          </h3>
          <div className="grid grid-cols-1 gap-3">
            {GARAGE_THEMES.map((theme) => {
              const owned = user.ownedThemeIds.includes(theme.id);
              const active = user.activeThemeId === theme.id;
              return (
                <div
                  key={theme.id}
                  className={`rounded-2xl border overflow-hidden flex flex-col ${
                    active ? 'border-amber-700/70 bg-amber-700/8' : 'border-white/10 bg-[#0E1013]'
                  }`}
                >
                  <div className="relative h-24 bg-[#181B21]">
                    {theme.backdropUrl ? (
                      <SafeImage
                        src={theme.backdropUrl}
                        alt={theme.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div
                        className="w-full h-full"
                        style={{
                          background:
                            'radial-gradient(circle at 50% 45%, rgba(249,115,22,0.22), #0D0F12 72%)',
                        }}
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
                    <div className="absolute bottom-2 left-3 right-3 flex items-end justify-between gap-2">
                      <p className="font-display text-sm font-bold text-white">{theme.name}</p>
                      <span className="font-mono-num text-xs font-semibold text-amber-400/90">
                        {owned ? 'Sahipsin' : theme.priceLabel}
                      </span>
                    </div>
                  </div>
                  <div className="p-3 flex items-center justify-between gap-3">
                    <p className="text-xs text-zinc-400 line-clamp-2">{theme.subtitle}</p>
                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic('success');
                        onPurchaseOrApplyTheme(theme.id);
                      }}
                      className={`min-h-[38px] px-3 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                        active
                          ? 'bg-emerald-500/18 text-emerald-300 border border-emerald-500/40'
                          : owned
                            ? 'bg-[#20242C] text-white'
                            : 'bg-amber-700 text-black'
                      }`}
                    >
                      {active ? 'Aktif' : owned ? 'Uygula' : theme.priceLabel}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Profile Badges */}
        <div className="space-y-3">
          <h3 className="font-display text-sm font-bold text-white flex items-center gap-2">
            <Award className="w-4 h-4 text-amber-400" aria-hidden="true" />
            <span>Özel Profil Rozetleri</span>
          </h3>
          <div className="space-y-2.5">
            {PROFILE_BADGES.map((badge) => {
              const owned = user.ownedBadgeIds.includes(badge.id);
              const equipped = user.activeBadgeId === badge.id;
              return (
                <div
                  key={badge.id}
                  className={`p-3 rounded-2xl border flex items-center justify-between gap-3 ${
                    equipped ? 'border-amber-700/70 bg-amber-700/10' : 'border-white/8 bg-[#0E1013]'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white flex items-center gap-1.5">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: badge.accentHex }}
                        aria-hidden="true"
                      />
                      <span className="truncate">{badge.name}</span>
                    </p>
                    <p className="text-xs text-zinc-400 mt-0.5 line-clamp-2">
                      {badge.description}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('medium');
                      onPurchaseOrEquipBadge(badge.id);
                    }}
                    className={`min-h-[38px] px-3 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1 ${
                      equipped
                        ? 'bg-emerald-500/18 text-emerald-300 border border-emerald-500/40'
                        : owned
                          ? 'bg-[#20242C] text-white'
                          : 'bg-amber-700 text-black'
                    }`}
                  >
                    {equipped ? (
                      <>
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Takılı</span>
                      </>
                    ) : owned ? (
                      'Tak'
                    ) : (
                      badge.priceLabel
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </BottomSheet>
  );
}
