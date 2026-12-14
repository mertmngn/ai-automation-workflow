import { useMemo, useState } from 'react';
import { Award, Search, Star, Trophy } from 'lucide-react';
import type { LeaderboardEntry } from '../types/motorota';
import { AvatarBadge } from './AvatarBadge';

interface LeaderboardPanelProps {
  entries: LeaderboardEntry[];
  compact?: boolean;
}

export function LeaderboardPanel({ entries, compact = false }: LeaderboardPanelProps) {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLocaleLowerCase('tr-TR');
    if (!q) return entries;
    return entries.filter((e) =>
      `${e.username} ${e.fullName} ${e.bikeLabel} ${e.rankTitle}`
        .toLocaleLowerCase('tr-TR')
        .includes(q)
    );
  }, [entries, query]);

  const list = compact ? filtered.slice(0, 3) : filtered;

  return (
    <section
      aria-label="En İyiler Liderlik Tablosu"
      className="rounded-2xl bg-[#141619] border border-white/8 p-5 space-y-4"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-lg font-bold text-white flex items-center gap-2">
            <Trophy className="w-5 h-5 text-amber-400" aria-hidden="true" />
            <span>En İyiler (Liderlik Tablosu)</span>
          </h3>
          <p className="text-xs text-zinc-400 mt-0.5">
            Toplanan rozet yıldızları ve sürüş XP puanlarına göre küresel sıralama
          </p>
        </div>

        {!compact && (
          <div className="relative w-full sm:w-64">
            <Search
              className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Sürücü ara"
              placeholder="Sürücü veya motor ara..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full h-10 pl-9 pr-3 rounded-xl bg-[#0D0F12] border border-white/10 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-amber-700/70"
            />
          </div>
        )}
      </div>

      <div className="space-y-2.5">
        {list.map((entry) => {
          const rank = entries.findIndex((e) => e.id === entry.id) + 1;
          const isGold = rank === 1;
          const isSilver = rank === 2;
          const isBronze = rank === 3;

          const rowStyle = isGold
            ? 'bg-gradient-to-r from-[#2D220D] via-[#1B1812] to-[#141619] border-amber-400/55'
            : isSilver
              ? 'bg-gradient-to-r from-[#242830] via-[#181B20] to-[#141619] border-slate-400/45'
              : isBronze
                ? 'bg-gradient-to-r from-[#291910] via-[#1A1512] to-[#141619] border-amber-700/70/50'
                : 'bg-[#0E1013] border-white/8';

          const medalBg = isGold
            ? 'bg-gradient-to-b from-amber-300 to-amber-500 text-black'
            : isSilver
              ? 'bg-gradient-to-b from-slate-200 to-slate-400 text-black'
              : isBronze
                ? 'bg-gradient-to-b from-orange-400 to-amber-700 text-black'
                : 'bg-[#1D2026] text-zinc-300';

          const tierLabel = isGold ? 'Altın' : isSilver ? 'Gümüş' : isBronze ? 'Bronz' : `Seviye ${entry.level}`;

          return (
            <div
              key={entry.id}
              className={`rounded-xl border p-3.5 flex items-center justify-between gap-3 transition-colors ${rowStyle}`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-8 h-8 rounded-full font-mono-num text-xs font-extrabold flex items-center justify-center shrink-0 shadow-md ${medalBg}`}
                >
                  {rank}
                </div>
                <AvatarBadge
                  avatarId={entry.avatarId}
                  name={entry.fullName}
                  size="sm"
                  ring={Boolean(entry.isCurrentUser || isGold)}
                />
                <div className="min-w-0">
                  <p className="text-sm font-bold text-white truncate">
                    {entry.username}
                    {entry.isCurrentUser ? ' (Sen)' : ''}
                  </p>
                  <p className="text-xs text-zinc-400 truncate">
                    {tierLabel} · {entry.bikeLabel}
                  </p>
                </div>
              </div>

              <div className="text-right shrink-0">
                <p className="font-mono-num text-sm font-bold text-amber-400 inline-flex items-center gap-1 justify-end">
                  <span>{entry.stars.toFixed(1)}</span>
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
                </p>
                <p className="font-mono-num text-xs text-zinc-300">
                  {entry.points.toLocaleString('tr-TR')} Puan
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {!compact && (
        <p className="text-xs text-zinc-500 flex items-center gap-1.5">
          <Award className="w-3.5 h-3.5 text-amber-500/90 shrink-0" aria-hidden="true" />
          <span>Yeni rotalar tamamlayarak ve sponsorlu rozetler kazanarak liderlik tablosunda yüksel!</span>
        </p>
      )}
    </section>
  );
}
