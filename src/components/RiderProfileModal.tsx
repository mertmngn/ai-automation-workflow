
import { useMemo, useState } from 'react';
import {
  Clock,
  Lock,
  MapPin,
  MessageSquare,
  ShieldAlert,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
} from 'lucide-react';
import { getBikeById } from '../data/motorcycles';
import { triggerHaptic } from '../lib/nativeDevice';
import type { RiderProfile, UserProfile } from '../types/motorota';
import {
  canMessageRider,
  canViewRiderFriendsList,
  getFriendshipStatus,
  getMutualFriends,
} from '../utils/motorotaLogic';
import { AvatarBadge } from './AvatarBadge';
import { BottomSheet } from './BottomSheet';

interface RiderProfileModalProps {
  rider: RiderProfile;
  user: UserProfile;
  allRiders: RiderProfile[];
  onClose: () => void;
  onFriendAction: (
    rider: RiderProfile,
    action: 'send_request' | 'cancel_request' | 'accept_request' | 'remove_friend'
  ) => void;
  onMessageRider: (rider: RiderProfile) => void;
  onOpenOtherRider: (rider: RiderProfile) => void;
}

export function RiderProfileModal({
  rider,
  user,
  allRiders,
  onClose,
  onFriendAction,
  onMessageRider,
  onOpenOtherRider,
}: RiderProfileModalProps) {
  const [showFriendsSection, setShowFriendsSection] = useState(true);

  const bike = getBikeById(rider.bikeId);
  const status = getFriendshipStatus(rider.id, user.friendIds, user.pendingFriendIds);
  const friendsAccess = canViewRiderFriendsList(rider, user.id);
  const messageAccess = canMessageRider(rider, user.friendIds);

  const riderFriends = useMemo(() => {
    const ids = rider.friendIds ?? [];
    return allRiders.filter((r) => ids.includes(r.id));
  }, [allRiders, rider.friendIds]);

  const mutualFriends = useMemo(
    () => getMutualFriends(user.friendIds, rider, allRiders),
    [user.friendIds, rider, allRiders]
  );

  return (
    <BottomSheet
      open
      ariaLabel={`${rider.fullName} sürücü profili`}
      title={rider.fullName}
      subtitle={`@${rider.username} · ${rider.city}`}
      maxWidthClass="max-w-[540px]"
      maxHeightClass="max-h-[92dvh]"
      onClose={onClose}
    >
      <div className="p-5 space-y-5" data-testid={`rider-profile-modal-${rider.id}`}>
        {/* Profile Header */}
        <div className="flex items-start gap-4">
          <div className="relative shrink-0">
            <AvatarBadge avatarId={rider.avatarId} name={rider.fullName} size="lg" ring />
            {rider.online && (
              <span
                aria-label="Çevrimiçi"
                className="absolute bottom-0.5 right-0.5 w-3.5 h-3.5 rounded-full bg-emerald-500 border-2 border-[#141619]"
              />
            )}
          </div>

          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2 py-0.5 rounded-md bg-amber-700/18 border border-amber-700/70/40 text-[11px] font-bold text-amber-400/90 font-mono-num">
                Seviye {rider.level ?? 14}
              </span>
              <span className="text-xs font-semibold text-amber-400/90">
                {rider.rankTitle ?? 'Yol Kaptanı'}
              </span>
            </div>

            <p className="text-sm font-bold text-white">
              {bike.brand} {bike.model}{' '}
              <span className="text-xs font-normal text-zinc-400">
                ({rider.bikeYear} · {bike.cc} cc)
              </span>
            </p>

            <p className="text-xs text-zinc-400 flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-amber-500/90 shrink-0" aria-hidden="true" />
              <span>
                {rider.city} · {rider.ridingStyle}
              </span>
            </p>
          </div>
        </div>

        <p className="text-sm text-zinc-300 leading-relaxed">{rider.bio}</p>

        {/* Stats Row */}
        <div className="grid grid-cols-3 gap-2.5 p-3.5 rounded-2xl bg-[#0E1014] border border-white/8 text-center">
          <div>
            <p className="font-mono-num text-base font-bold text-white">
              {rider.totalKm.toLocaleString('tr-TR')}
            </p>
            <p className="text-[11px] text-zinc-400">Toplam KM</p>
          </div>
          <div>
            <p className="font-mono-num text-base font-bold text-white">{rider.routesCount}</p>
            <p className="text-[11px] text-zinc-400">Rota</p>
          </div>
          <button
            type="button"
            data-testid="rider-profile-friends-toggle"
            onClick={() => setShowFriendsSection((prev) => !prev)}
            className="rounded-xl hover:bg-white/6 transition-colors py-0.5 cursor-pointer"
          >
            <p className="font-mono-num text-base font-bold text-amber-500/90">
              {friendsAccess.allowed ? riderFriends.length : 'Gizli'}
            </p>
            <p className="text-[11px] text-zinc-300 underline decoration-orange-500/50 underline-offset-2">
              Arkadaşları
            </p>
          </button>
        </div>

        {/* Primary Action Buttons */}
        <div className="grid grid-cols-2 gap-2.5">
          {status === 'friends' ? (
            <button
              type="button"
              data-testid="rider-modal-remove-friend-btn"
              onClick={() => {
                triggerHaptic('medium');
                onFriendAction(rider, 'remove_friend');
              }}
              className="min-h-[44px] px-3 rounded-xl bg-emerald-500/15 hover:bg-red-500/15 border border-emerald-500/40 hover:border-red-500/45 text-emerald-300 hover:text-red-300 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <UserCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Arkadaşsın · Çıkar</span>
            </button>
          ) : status === 'pending_sent' ? (
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                data-testid="rider-modal-cancel-request-btn"
                onClick={() => {
                  triggerHaptic('light');
                  onFriendAction(rider, 'cancel_request');
                }}
                className="min-h-[44px] px-2 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-400/90 text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
              >
                <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>İstek Gönderildi</span>
              </button>
              <button
                type="button"
                data-testid="rider-modal-accept-sim-btn"
                onClick={() => {
                  triggerHaptic('success');
                  onFriendAction(rider, 'accept_request');
                }}
                className="min-h-[44px] px-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/45 text-emerald-300 text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
              >
                <UserCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Kabul (Test)</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              data-testid="rider-modal-add-friend-btn"
              onClick={() => {
                triggerHaptic('success');
                onFriendAction(rider, 'send_request');
              }}
              className="min-h-[44px] px-3 rounded-xl bg-amber-700 hover:bg-amber-600 text-black text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <UserPlus className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Arkadaş Ekle</span>
            </button>
          )}

          <button
            type="button"
            data-testid="rider-modal-message-btn"
            disabled={!messageAccess.allowed}
            onClick={() => {
              triggerHaptic('light');
              onMessageRider(rider);
              onClose();
            }}
            className={`min-h-[44px] px-3 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 border transition-colors ${
              messageAccess.allowed
                ? 'bg-[#1D222B] hover:bg-[#272E3B] border-white/12 text-white cursor-pointer'
                : 'bg-[#14161B] border-white/8 text-zinc-500 cursor-not-allowed'
            }`}
          >
            {messageAccess.allowed ? (
              <MessageSquare className="w-4 h-4 text-amber-500/90 shrink-0" aria-hidden="true" />
            ) : (
              <Lock className="w-4 h-4 text-zinc-500 shrink-0" aria-hidden="true" />
            )}
            <span>{messageAccess.allowed ? 'Mesaj Gönder' : 'Sadece Arkadaşlar'}</span>
          </button>
        </div>

        {/* Privacy warning if messages are friends-only */}
        {!messageAccess.allowed && (
          <div
            data-testid="rider-messages-locked-notice"
            className="rounded-xl bg-amber-500/10 border border-amber-500/30 px-3.5 py-2.5 flex items-center gap-2 text-xs text-amber-200"
          >
            <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
            <span>{messageAccess.reason}</span>
          </div>
        )}

        {/* Mutual Friends Strip */}
        {mutualFriends.length > 0 && (
          <div className="rounded-2xl bg-[#101216] border border-amber-700/70/25 p-3.5 space-y-2">
            <p className="text-xs font-bold text-amber-400/90 inline-flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Ortak Arkadaşlarınız ({mutualFriends.length})</span>
            </p>
            <div className="flex flex-wrap gap-2">
              {mutualFriends.map((mf) => (
                <button
                  key={mf.id}
                  type="button"
                  onClick={() => onOpenOtherRider(mf)}
                  className="px-2.5 py-1.5 rounded-xl bg-[#191D24] hover:bg-[#232833] border border-white/8 text-xs font-medium text-zinc-200 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <span>{mf.fullName}</span>
                  <span className="text-[10px] text-zinc-400">@{mf.username}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Target Rider's Friends List OR Privacy Lock */}
        {showFriendsSection && (
          <section
            aria-label="Sürücünün Arkadaşları"
            className="rounded-2xl bg-[#0E1014] border border-white/8 p-4 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-bold text-white flex items-center gap-1.5">
                <Users className="w-4 h-4 text-amber-500/90" aria-hidden="true" />
                <span>{rider.fullName} · Arkadaşları</span>
              </h3>
              {friendsAccess.allowed && (
                <span className="text-xs font-mono-num text-zinc-400">
                  {riderFriends.length} kişi
                </span>
              )}
            </div>

            {!friendsAccess.allowed ? (
              <div
                data-testid="rider-friends-private-notice"
                className="py-5 px-4 rounded-xl bg-[#15181F] border border-dashed border-white/15 text-center space-y-2"
              >
                <div className="w-10 h-10 rounded-full bg-amber-700/12 border border-amber-700/70/35 flex items-center justify-center mx-auto">
                  <Lock className="w-4 h-4 text-amber-500/90" aria-hidden="true" />
                </div>
                <p className="text-sm font-bold text-white">{friendsAccess.reason}</p>
                <p className="text-xs text-zinc-400">
                  Bu sürücü Gizlilik Ayarları üzerinden arkadaş listesini diğer kullanıcılara kapattı.
                </p>
              </div>
            ) : riderFriends.length === 0 ? (
              <p className="text-xs text-zinc-400 py-2">Henüz listelenen arkadaş bulunmuyor.</p>
            ) : (
              <div className="divide-y divide-white/6">
                {riderFriends.map((friend) => {
                  const fBike = getBikeById(friend.bikeId);
                  const isMutual = user.friendIds.includes(friend.id);
                  return (
                    <div
                      key={friend.id}
                      className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                    >
                      <button
                        type="button"
                        onClick={() => onOpenOtherRider(friend)}
                        className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer"
                      >
                        <AvatarBadge
                          avatarId={friend.avatarId}
                          name={friend.fullName}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-white truncate">
                            {friend.fullName}
                          </p>
                          <p className="text-[11px] text-zinc-400 truncate">
                            {fBike.brand} {fBike.model} · {friend.city}
                          </p>
                        </div>
                      </button>

                      {isMutual ? (
                        <span className="px-2 py-0.5 rounded-md bg-amber-700/15 border border-amber-700/70/35 text-[10px] font-bold text-amber-400/90 shrink-0">
                          Ortak Arkadaş
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onOpenOtherRider(friend)}
                          className="text-xs font-semibold text-zinc-300 hover:text-amber-500/90 shrink-0 cursor-pointer"
                        >
                          Profil →
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {status === 'friends' && (
          <p className="text-[11px] text-zinc-500 text-center flex items-center justify-center gap-1">
            <UserMinus className="w-3 h-3" aria-hidden="true" />
            <span>Arkadaş listesinden çıkardığında ortak sürüş geçmişin korunur.</span>
          </p>
        )}
      </div>
    </BottomSheet>
  );
}
