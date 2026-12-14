import { useState } from 'react';
import { Award, Compass, Heart, MapPin, MessageCircle, Navigation, Send, Sparkles, Store } from 'lucide-react';
import { AvatarBadge } from './AvatarBadge';
import { SafeImage } from './SafeImage';

export function DiscoverView({
  riders, posts, routes, brandCampaigns, onToggleLike, onAddComment, onOpenRiderProfile, onOpenRoute, onStartGps, onStartBrandCampaignGps, onOpenStorePortal,
}: any) {
  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({});
  const [openCommentsPostId, setOpenCommentsPostId] = useState<string | null>(null);
  const [activeFilter, setActiveFilter] = useState<'all' | 'routes' | 'brands'>('all');

  function handleSendComment(postId: string) {
    const text = (commentInputs[postId] ?? '').trim();
    if (!text) return;
    onAddComment(postId, text);
    setCommentInputs((prev) => ({ ...prev, [postId]: '' }));
  }

  return (
    <div className="w-full max-w-md mx-auto pb-24 divide-y divide-white/8">
      <section className="px-3 py-3 overflow-x-auto no-scrollbar">
        <div className="flex items-center gap-3.5 min-w-max">
          <button type="button" onClick={() => onOpenStorePortal('directory')} className="flex flex-col items-center gap-1.5 w-16 cursor-pointer">
            <div className="w-15 h-15 rounded-full p-0.5 bg-gradient-to-tr from-amber-500 to-orange-500">
              <div className="w-full h-full rounded-full bg-[#141619] flex items-center justify-center text-amber-400"><Store className="w-6 h-6" /></div>
            </div>
            <span className="text-[11px] font-medium text-zinc-200 truncate w-full text-center">Mağaza</span>
          </button>
          {brandCampaigns.map((camp: any) => (
            <button key={camp.id} type="button" onClick={() => onStartBrandCampaignGps(camp)} className="flex flex-col items-center gap-1.5 w-16 cursor-pointer">
              <div className="w-15 h-15 rounded-full p-0.5 bg-gradient-to-tr from-sky-400 to-orange-500">
                <div className="w-full h-full rounded-full bg-[#141619] flex items-center justify-center text-xs font-extrabold text-white">{camp.brandName.slice(0, 3).toUpperCase()}</div>
              </div>
              <span className="text-[11px] font-medium text-zinc-200 truncate w-full text-center">{camp.brandName}</span>
            </button>
          ))}
          {riders.slice(0, 6).map((rider: any) => (
            <button key={rider.id} type="button" onClick={() => onOpenRiderProfile(rider.id)} className="flex flex-col items-center gap-1.5 w-16 cursor-pointer">
              <div className="w-15 h-15 rounded-full p-0.5 bg-gradient-to-tr from-amber-700 to-pink-500 flex items-center justify-center">
                <div className="w-full h-full rounded-full bg-[#0A0A0A] flex items-center justify-center overflow-hidden">
                  <AvatarBadge avatarId={rider.avatarId} customAvatarUrl={rider.customAvatarUrl} name={rider.fullName} size="md" />
                </div>
              </div>
              <span className="text-[11px] text-zinc-300 truncate w-full text-center">{rider.username}</span>
            </button>
          ))}
        </div>
      </section>

      <div className="px-3 py-2.5 flex items-center gap-2 bg-[#0A0A0A]">
        {[{ id: 'all', label: 'Akış' }, { id: 'routes', label: 'Rotalar (' + routes.length + ')' }, { id: 'brands', label: 'Marka Ödülleri (' + brandCampaigns.length + ')' }].map((tab) => (
          <button key={tab.id} type="button" onClick={() => setActiveFilter(tab.id as any)} className={'px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer ' + (activeFilter === tab.id ? 'bg-amber-700 text-black' : 'bg-[#141619] text-zinc-300')}>{tab.label}</button>
        ))}
      </div>

      {(activeFilter === 'all' || activeFilter === 'routes') && routes[0] && (
        <section className="p-3.5 bg-[#111317] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-bold text-amber-500/90 flex items-center gap-1"><Compass className="w-3.5 h-3.5" /><span>Popüler Rota · {routes[0].distanceKm} km</span></p>
            <p className="text-sm font-bold text-white truncate mt-0.5">{routes[0].title}</p>
            <p className="text-xs text-zinc-400 truncate">{routes[0].dateTime}</p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button type="button" onClick={() => onOpenRoute(routes[0].id)} className="px-3 py-2 rounded-xl bg-white/8 text-xs font-semibold text-white cursor-pointer">İncele</button>
            <button type="button" onClick={() => onStartGps(routes[0].id)} className="px-3 py-2 rounded-xl bg-amber-700 text-black text-xs font-bold inline-flex items-center gap-1 cursor-pointer"><Navigation className="w-3.5 h-3.5" /><span>Sür</span></button>
          </div>
        </section>
      )}

      {activeFilter === 'brands' && brandCampaigns.map((camp: any) => (
        <div key={camp.id} className="p-4 space-y-3">
          <span className="px-2.5 py-1 rounded-full bg-sky-500/15 text-sky-300 text-xs font-bold inline-flex items-center gap-1"><Award className="w-3.5 h-3.5" /><span>{camp.brandName} Resmi Sürüşü</span></span>
          <h3 className="text-base font-bold text-white">{camp.title}</h3>
          <p className="text-xs text-emerald-400 flex items-center gap-1"><Sparkles className="w-3.5 h-3.5" /><span>Ödül: {camp.rewardTitle}</span></p>
          <button type="button" onClick={() => onStartBrandCampaignGps(camp)} className="w-full h-11 rounded-xl bg-amber-700 text-black font-bold text-xs cursor-pointer">Rotaya Katıl & GPS Başlat</button>
        </div>
      ))}

      {activeFilter !== 'brands' && posts.map((post: any) => {
        const isCommentsOpen = openCommentsPostId === post.id;
        return (
          <article key={post.id} className="bg-[#0A0A0A] pb-3">
            <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
              <button type="button" onClick={() => onOpenRiderProfile(post.authorId)} className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer">
                <AvatarBadge avatarId={post.authorAvatarId} name={post.authorFullName} size="sm" />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-white truncate">{post.authorUsername} <span className="font-normal text-zinc-400">· {post.authorBikeLabel}</span></p>
                  <p className="text-[11px] text-zinc-400 flex items-center gap-1 truncate"><MapPin className="w-3 h-3 text-amber-500/90 shrink-0" /><span>{post.location}</span></p>
                </div>
              </button>
              {post.routeId && <button type="button" onClick={() => onStartGps(post.routeId)} className="px-2.5 py-1.5 rounded-lg bg-amber-700/15 border border-amber-700/70/35 text-amber-400/90 text-[11px] font-bold shrink-0 cursor-pointer">Rotayı Sür</button>}
            </div>
            <div className="w-full aspect-[4/3] bg-[#141619] overflow-hidden"><SafeImage src={post.imageUrl} alt={post.caption} className="w-full h-full object-cover" /></div>
            <div className="px-3.5 pt-2.5 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <button type="button" onClick={() => onToggleLike(post.id)} className="inline-flex items-center gap-1.5 text-xs font-semibold text-white cursor-pointer">
                    <Heart className={'w-5 h-5 ' + (post.likedByMe ? 'fill-red-500 text-red-500' : 'text-white')} /><span>{post.likes}</span>
                  </button>
                  <button type="button" onClick={() => setOpenCommentsPostId(isCommentsOpen ? null : post.id)} className="inline-flex items-center gap-1.5 text-xs font-semibold text-white cursor-pointer">
                    <MessageCircle className="w-5 h-5" /><span>{post.comments.length}</span>
                  </button>
                </div>
                <span className="text-[11px] text-zinc-500">{post.timeAgo}</span>
              </div>
              <p className="text-xs text-zinc-200 leading-relaxed"><strong className="text-white mr-1.5">{post.authorUsername}</strong>{post.caption}</p>
              {isCommentsOpen && (
                <div className="pt-2 space-y-2 border-t border-white/8">
                  {post.comments.map((c: any) => (<p key={c.id} className="text-xs text-zinc-300"><strong className="text-white mr-1.5">{c.authorUsername}</strong>{c.text}</p>))}
                  <div className="flex items-center gap-2 pt-1">
                    <input type="text" placeholder="Yorum ekle..." value={commentInputs[post.id] ?? ''} onChange={(e) => setCommentInputs((prev) => ({ ...prev, [post.id]: e.target.value }))} className="flex-1 h-9 px-3 rounded-xl bg-[#141619] border border-white/10 text-xs text-white" />
                    <button type="button" onClick={() => handleSendComment(post.id)} className="h-9 px-3 rounded-xl bg-amber-700 text-black font-bold text-xs inline-flex items-center justify-center cursor-pointer"><Send className="w-3.5 h-3.5" /></button>
                  </div>
                </div>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}