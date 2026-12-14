
import { Camera, Lock, MessageSquareLock, ShieldCheck, Users } from 'lucide-react';
import { triggerHaptic } from '../lib/nativeDevice';
import type { PrivacySettings } from '../types/motorota';
import { BottomSheet } from './BottomSheet';

interface PrivacySettingsModalProps {
  settings: PrivacySettings;
  onChange: (next: PrivacySettings) => void;
  onClose: () => void;
}

export function PrivacySettingsModal({
  settings,
  onChange,
  onClose,
}: PrivacySettingsModalProps) {
  function toggle(key: keyof PrivacySettings) {
    triggerHaptic('light');
    onChange({
      ...settings,
      [key]: !settings[key],
    });
  }

  return (
    <BottomSheet
      open
      ariaLabel="Ayarlar ve Gizlilik Kalkanı"
      title="Ayarlar & Gizlilik Kalkanı"
      subtitle="Profil görünürlüğü, ortak albüm etiketleri ve mesaj kontrolleri"
      maxWidthClass="max-w-[520px]"
      onClose={onClose}
    >
      <div className="p-4 sm:p-5 space-y-4" data-testid="privacy-settings-modal">
        {/* Shield Summary Banner */}
        <div className="rounded-2xl bg-gradient-to-r from-amber-700/15 via-[#171920] to-[#111317] border border-amber-700/70/35 p-4 flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-700/20 border border-amber-700/70/40 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5 text-amber-500/90" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <h3 className="font-display text-sm font-bold text-white">Gizlilik Ayarları</h3>
            <p className="text-xs text-zinc-300 leading-relaxed">
              Değişiklikler anında hesabına ve ortak sürüş albümlerine uygulanır.
            </p>
          </div>
        </div>

        {/* 3 Privacy Toggle Switches */}
        <div className="space-y-3">
          {/* Toggle 1 */}
          <div className="rounded-2xl bg-[#0E1014] border border-white/8 p-4 flex items-center justify-between gap-4">
            <div className="flex items-start gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-[#191C24] border border-white/8 flex items-center justify-center shrink-0 mt-0.5">
                <Users className="w-4 h-4 text-amber-500/90" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-bold text-white leading-snug">
                  Arkadaş Listemi Diğer Kullanıcılara Göster
                </p>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Kapalıysa diğer sürücüler profilindeki arkadaş listeni göremez ve{' '}
                  <span className="text-zinc-200">"Bu kullanıcının arkadaş listesi gizli"</span>{' '}
                  uyarısı çıkar.
                </p>
              </div>
            </div>

            <button
              type="button"
              role="switch"
              data-testid="privacy-toggle-show-friends"
              aria-checked={settings.showFriendsList}
              aria-label="Arkadaş Listemi Diğer Kullanıcılara Göster"
              onClick={() => toggle('showFriendsList')}
              className={`relative w-12 h-7 rounded-full transition-colors shrink-0 cursor-pointer ${
                settings.showFriendsList ? 'bg-amber-700' : 'bg-zinc-700'
              }`}
            >
              <span
                className={`absolute top-1 left-1 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                  settings.showFriendsList ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Toggle 2 */}
          <div className="rounded-2xl bg-[#0E1014] border border-white/8 p-4 flex items-center justify-between gap-4">
            <div className="flex items-start gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-[#191C24] border border-white/8 flex items-center justify-center shrink-0 mt-0.5">
                <Camera className="w-4 h-4 text-amber-400" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-bold text-white leading-snug">
                  Ortak Grup Fotoğraflarında Beni Etiketle / Göster
                </p>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Kapattığında birlikte sürülen ortak rota albümlerinde kullanıcı adın etiket
                  olarak gösterilmez.
                </p>
              </div>
            </div>

            <button
              type="button"
              role="switch"
              data-testid="privacy-toggle-album-tagging"
              aria-checked={settings.allowGroupAlbumTagging}
              aria-label="Ortak Grup Fotoğraflarında Beni Etiketle / Göster"
              onClick={() => toggle('allowGroupAlbumTagging')}
              className={`relative w-12 h-7 rounded-full transition-colors shrink-0 cursor-pointer ${
                settings.allowGroupAlbumTagging ? 'bg-amber-700' : 'bg-zinc-700'
              }`}
            >
              <span
                className={`absolute top-1 left-1 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                  settings.allowGroupAlbumTagging ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Toggle 3 */}
          <div className="rounded-2xl bg-[#0E1014] border border-white/8 p-4 flex items-center justify-between gap-4">
            <div className="flex items-start gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-[#191C24] border border-white/8 flex items-center justify-center shrink-0 mt-0.5">
                <MessageSquareLock className="w-4 h-4 text-sky-400" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-bold text-white leading-snug">
                  Sadece Arkadaşlarım Mesaj Gönderebilsin
                </p>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Açık olduğunda arkadaş listende bulunmayan sürücüler sana doğrudan mesaj
                  başlatamaz.
                </p>
              </div>
            </div>

            <button
              type="button"
              role="switch"
              data-testid="privacy-toggle-friends-only-msg"
              aria-checked={settings.friendsOnlyMessages}
              aria-label="Sadece Arkadaşlarım Mesaj Gönderebilsin"
              onClick={() => toggle('friendsOnlyMessages')}
              className={`relative w-12 h-7 rounded-full transition-colors shrink-0 cursor-pointer ${
                settings.friendsOnlyMessages ? 'bg-amber-700' : 'bg-zinc-700'
              }`}
            >
              <span
                className={`absolute top-1 left-1 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                  settings.friendsOnlyMessages ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>

        {/* Live Status Preview */}
        <div className="rounded-xl bg-[#101217] border border-white/8 p-3.5 flex items-center gap-2.5 text-xs text-zinc-300">
          <Lock className="w-4 h-4 text-amber-500/90 shrink-0" aria-hidden="true" />
          <span>
            {settings.showFriendsList
              ? 'Arkadaş listen profil ziyaretçilerine açık.'
              : 'Profilinde "Bu kullanıcının arkadaş listesi gizli" koruması aktif.'}
          </span>
        </div>
      </div>
    </BottomSheet>
  );
}
