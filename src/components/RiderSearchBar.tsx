
import { useMemo, useState } from 'react';
import {
  Clock,
  MessageSquare,
  Search,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { getBikeById } from '../data/motorcycles';
import { triggerHaptic } from '../lib/nativeDevice';
import type { RiderProfile } from '../types/motorota';
import { getFriendshipStatus, searchRiders } from '../utils/motorotaLogic';
import { AvatarBadge } from './AvatarBadge';

interface RiderSearchBarProps {
  riders: RiderProfile[];
  friendIds: string[];
  pendingFriendIds: string[];
  testIdPrefix?: string;
  onSelectRiderProfile: (rider: RiderProfile) => void;
  onFriendButtonClick: (rider: RiderProfile) => void;
  onMessageRider?: (rider: RiderProfile) => void;
}

export function RiderSearchBar({
  riders,
  friendIds,
  pendingFriendIds,
  testIdPrefix = 'discover',
  onSelectRiderProfile,
  onFriendButtonClick,
  onMessageRider,
}: RiderSearchBarProps) {
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);

  const results = useMemo(() => searchRiders(riders, query), [riders, query]);
  const showResultsPanel = focused || query.trim().length > 0;

  return (
    <div className="relative z-20" data-testid={`${testIdPrefix}-rider-search`}>
      <div className="rounded-2xl bg-[#141619] border border-amber-700/70/30 p-2.5 shadow-[0_8px_28px_rgba(0,0,0,0.35)]">
        <div className="relative flex items-center gap-2">
          <Search
            className="w-4 h-4 text-amber-500/90 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            data-testid={`${testIdPrefix}-rider-search-input`}
            aria-label="Motorcu Ara (Kullanıcı Adı, Şehir veya Motor Modeli)"
            placeholder="Motorcu Ara (Kullanıcı Adı, Şehir veya Motor Modeli)"
            value={query}
            onFocus={() => setFocused(true)}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full h-11 pl-10 pr-10 rounded-xl bg-[#0B0C0E] border border-white/10 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-amber-700/70 transition-colors"
          />
          {showResultsPanel && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setFocused(false);
              }}
              aria-label="Aramayı kapat"
              className="w-8 h-8 rounded-lg bg-white/8 hover:bg-white/14 text-zinc-300 flex items-center justify-center absolute right-1.5 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {showResultsPanel && (
          <div
            data-testid={`${testIdPrefix}-rider-search-results`}
            className="mt-2.5 pt-2.5 border-t border-white/8 space-y-2 max-h-80 overflow-y-auto"
          >
            <div className="flex items-center justify-between px-1 text-[11px] text-zinc-400">
              <span>
                {query.trim()
                  ? `"${query.trim()}" için ${results.length} motorcu bulundu`
                  : `Topluluktan ${results.length} aktif sürücü`}
              </span>
              <span className="text-amber-500/90 font-medium">Profil için sürücüye tıkla</span>
            </div>

            {results.length === 0 ? (
              <div className="py-6 text-center text-xs text-zinc-400">
                Aramanla eşleşen motorcu bulunamadı. Farklı bir şehir, kullanıcı adı veya marka dene.
              </div>
            ) : (
              <div className="space-y-1.5">
                {results.map((rider) => {
                  const bike = getBikeById(rider.bikeId);
                  const status = getFriendshipStatus(rider.id, friendIds, pendingFriendIds);

                  return (
                    <div
                      key={rider.id}
                      data-testid={`search-rider-row-${rider.id}`}
                      className="rounded-xl bg-[#0E1014] border border-white/8 hover:border-amber-700/70/35 px-3 py-2.5 flex items-center justify-between gap-2.5 transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          triggerHaptic('light');
                          onSelectRiderProfile(rider);
                          setFocused(false);
                        }}
                        className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer"
                      >
                        <div className="relative shrink-0">
                          <AvatarBadge avatarId={rider.avatarId} name={rider.fullName} size="sm" />
                          {rider.online && (
                            <span
                              aria-label="Çevrimiçi"
                              className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-[#0E1014]"
                            />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-sm font-bold text-white truncate">
                              {rider.fullName}
                            </span>
                            <span className="text-xs text-zinc-400 truncate">
                              @{rider.username}
                            </span>
                          </div>
                          <p className="text-xs text-amber-500/90 font-medium truncate">
                            {bike.brand} {bike.model} ·{' '}
                            <span className="text-zinc-400 font-normal">{rider.city}</span>
                          </p>
                          <p className="text-[11px] text-amber-400/90/90 font-mono-num truncate">
                            Seviye {rider.level ?? 12} · {rider.rankTitle ?? 'Yol Sürücüsü'}
                          </p>
                        </div>
                      </button>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {onMessageRider && (
                          <button
                            type="button"
                            onClick={() => {
                              triggerHaptic('light');
                              onMessageRider(rider);
                              setFocused(false);
                            }}
                            aria-label={`${rider.fullName} ile mesajlaş`}
                            className="w-9 h-9 rounded-xl bg-[#1A1E26] hover:bg-[#242A35] border border-white/10 text-amber-500/90 flex items-center justify-center cursor-pointer"
                          >
                            <MessageSquare className="w-4 h-4" />
                          </button>
                        )}

                        <button
                          type="button"
                          data-testid={`friend-status-btn-${rider.id}`}
                          onClick={() => {
                            triggerHaptic('light');
                            onFriendButtonClick(rider);
                          }}
                          className={`min-h-[36px] px-3 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                            status === 'friends'
                              ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-500/22'
                              : status === 'pending_sent'
                                ? 'bg-amber-500/15 text-amber-400/90 border border-amber-500/40 hover:bg-amber-500/22'
                                : 'bg-amber-700 hover:bg-amber-600 text-black'
                          }`}
                        >
                          {status === 'friends' ? (
                            <>
                              <UserCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              <span>Arkadaşsın</span>
                            </>
                          ) : status === 'pending_sent' ? (
                            <>
                              <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              <span>İstek Gönderildi</span>
                            </>
                          ) : (
                            <>
                              <UserPlus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              <span>Arkadaş Ekle</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
