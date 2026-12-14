import { Clock, MessageSquare, UserMinus, Users } from 'lucide-react';
import { getBikeById } from '../data/motorcycles';
import { triggerHaptic } from '../lib/nativeDevice';
import type { RiderProfile } from '../types/motorota';
import { AvatarBadge } from './AvatarBadge';
import { BottomSheet } from './BottomSheet';

interface FriendsListModalProps {
  friends: RiderProfile[];
  pendingRiders: RiderProfile[];
  onClose: () => void;
  onStartChat: (rider: RiderProfile) => void;
  onRemoveFriend: (rider: RiderProfile) => void;
  onCancelPendingRequest: (rider: RiderProfile) => void;
  onOpenRiderProfile: (rider: RiderProfile) => void;
}

export function FriendsListModal({
  friends,
  pendingRiders,
  onClose,
  onStartChat,
  onRemoveFriend,
  onCancelPendingRequest,
  onOpenRiderProfile,
}: FriendsListModalProps) {
  return (
    <BottomSheet
      open
      ariaLabel="Arkadaşlarım Listesi"
      title={`Arkadaşlarım (${friends.length})`}
      subtitle="Ekli rota arkadaşlarınla sohbet başlat veya listeni yönet"
      maxWidthClass="max-w-[520px]"
      onClose={onClose}
    >
      <div className="p-4 sm:p-5 space-y-5" data-testid="my-friends-modal">
        {friends.length === 0 ? (
          <div className="py-8 px-4 rounded-2xl bg-[#0E1014] border border-dashed border-white/12 text-center space-y-2">
            <Users className="w-7 h-7 text-zinc-500 mx-auto" aria-hidden="true" />
            <p className="text-sm font-semibold text-white">Henüz ekli arkadaşın yok</p>
            <p className="text-xs text-zinc-400">
              Keşfet veya Sohbet ekranındaki Motorcu Ara çubuğundan sürüş arkadaşlarını ekleyebilirsin.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {friends.map((rider) => {
              const bike = getBikeById(rider.bikeId);
              return (
                <div
                  key={rider.id}
                  data-testid={`my-friend-row-${rider.id}`}
                  className="rounded-2xl bg-[#0E1014] border border-white/8 p-3.5 flex items-center justify-between gap-3"
                >
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenRiderProfile(rider);
                    }}
                    className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer"
                  >
                    <div className="relative shrink-0">
                      <AvatarBadge avatarId={rider.avatarId} name={rider.fullName} size="sm" />
                      {rider.online && (
                        <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-[#0E1014]" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-white truncate">{rider.fullName}</p>
                      <p className="text-xs text-amber-500/90 truncate">
                        {bike.brand} {bike.model}
                      </p>
                      <p className="text-[11px] text-zinc-400 truncate">
                        @{rider.username} · Seviye {rider.level ?? 14}
                      </p>
                    </div>
                  </button>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      data-testid={`friend-chat-btn-${rider.id}`}
                      onClick={() => {
                        triggerHaptic('light');
                        onClose();
                        onStartChat(rider);
                      }}
                      className="min-h-[36px] px-3 rounded-xl bg-amber-700 hover:bg-amber-600 text-black text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Sohbet</span>
                    </button>

                    <button
                      type="button"
                      data-testid={`friend-remove-btn-${rider.id}`}
                      aria-label={`${rider.fullName} arkadaşlıktan çıkar`}
                      title="Arkadaşlıktan Çıkar"
                      onClick={() => {
                        triggerHaptic('medium');
                        onRemoveFriend(rider);
                      }}
                      className="w-9 h-9 rounded-xl bg-[#1A1D24] hover:bg-red-500/20 border border-white/10 hover:border-red-500/40 text-zinc-300 hover:text-red-300 flex items-center justify-center cursor-pointer transition-colors"
                    >
                      <UserMinus className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Sent Friend Requests */}
        {pendingRiders.length > 0 && (
          <div className="space-y-2.5 pt-2 border-t border-white/8">
            <p className="text-xs font-bold text-amber-400/90 inline-flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Gönderilen İstekler ({pendingRiders.length})</span>
            </p>
            {pendingRiders.map((rider) => {
              const bike = getBikeById(rider.bikeId);
              return (
                <div
                  key={rider.id}
                  className="rounded-xl bg-[#111318] border border-amber-500/25 p-3 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <AvatarBadge avatarId={rider.avatarId} name={rider.fullName} size="sm" />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-white truncate">{rider.fullName}</p>
                      <p className="text-[11px] text-zinc-400 truncate">
                        {bike.brand} {bike.model} · İstek bekliyor
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('light');
                      onCancelPendingRequest(rider);
                    }}
                    className="min-h-[32px] px-2.5 rounded-lg bg-white/8 hover:bg-white/14 text-[11px] font-semibold text-zinc-200 cursor-pointer shrink-0"
                  >
                    İptal Et
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </BottomSheet>
  );
}
