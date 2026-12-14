import { useMemo, useRef, useState } from 'react';
import {
  Camera,
  EyeOff,
  Flame,
  Images,
  MapPin,
  Plus,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { getBikeById } from '../data/motorcycles';
import { captureNativePhoto, triggerHaptic } from '../lib/nativeDevice';
import { uploadImageToSupabaseStorage } from '../services/vulqBackend';
import type {
  RiderProfile,
  SharedRideAlbum,
  UserProfile,
} from '../types/motorota';
import { countVisibleAlbumParticipants } from '../utils/motorotaLogic';
import { AvatarBadge } from './AvatarBadge';
import { BottomSheet } from './BottomSheet';
import { SafeImage } from './SafeImage';

interface SharedAlbumsSectionProps {
  albums: SharedRideAlbum[];
  user: UserProfile;
  riders: RiderProfile[];
  onToggleAlbumPhotoLike: (albumId: string, photoId: string) => void;
  onAddPhotoToAlbum: (albumId: string, caption: string, imageUrl: string) => void;
  onOpenRiderProfile: (riderId: string) => void;
  onOpenRoute?: (routeId: string) => void;
}

export function SharedAlbumsSection({
  albums,
  user,
  riders,
  onToggleAlbumPhotoLike,
  onAddPhotoToAlbum,
  onOpenRiderProfile,
  onOpenRoute,
}: SharedAlbumsSectionProps) {
  const [openAlbumId, setOpenAlbumId] = useState<string | null>(null);
  const [showUploadForm, setShowUploadForm] = useState(false);
  const [captionDraft, setCaptionDraft] = useState('');
  const userBike = getBikeById(user.bikeId);
  const [previewUrl, setPreviewUrl] = useState<string>(userBike.imageUrl);
  const fileRef = useRef<HTMLInputElement>(null);

  const openAlbum = useMemo(
    () => albums.find((a) => a.id === openAlbumId) ?? null,
    [albums, openAlbumId]
  );

  function resolveParticipantLabel(id: string): { name: string; avatarId: string; isMe: boolean } {
    if (id === user.id) {
      return { name: `@${user.username} (Sen)`, avatarId: user.avatarId, isMe: true };
    }
    const found = riders.find((r) => r.id === id);
    if (found) {
      return { name: `@${found.username}`, avatarId: found.avatarId, isMe: false };
    }
    return { name: '@vulq_rider', avatarId: 'av-amber', isMe: false };
  }

  async function handlePickPhoto() {
    triggerHaptic('light');
    const captured = await captureNativePhoto('prompt');
    if (captured) {
      const url = await uploadImageToSupabaseStorage(captured, 'ride-photos', user.id);
      setPreviewUrl(url);
    } else {
      fileRef.current?.click();
    }
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result === 'string') {
        const url = await uploadImageToSupabaseStorage(reader.result, 'ride-photos', user.id);
        setPreviewUrl(url);
      }
    };
    reader.readAsDataURL(file);
  }

  function handleSubmitPhoto(e: React.FormEvent) {
    e.preventDefault();
    if (!openAlbum || !captionDraft.trim()) return;
    triggerHaptic('success');
    onAddPhotoToAlbum(openAlbum.id, captionDraft.trim(), previewUrl);
    setCaptionDraft('');
    setShowUploadForm(false);
  }

  return (
    <div className="space-y-4" data-testid="shared-albums-section">
      {/* Privacy status reminder if tagging is disabled */}
      {!user.privacySettings.allowGroupAlbumTagging && (
        <div
          data-testid="album-tagging-hidden-notice"
          className="rounded-xl bg-[#161920] border border-amber-500/35 px-4 py-3 flex items-center gap-2.5 text-xs text-amber-200"
        >
          <EyeOff className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
          <span>
            Gizlilik Kalkanı aktif: <strong>Ortak Grup Fotoğraflarında Beni Etiketle / Göster</strong>{' '}
            kapalı olduğu için adın ortak albüm etiketlerinde gizleniyor.
          </span>
        </div>
      )}

      {/* Albums Grid */}
      <div className="grid grid-cols-1 gap-4">
        {albums.map((album) => {
          const visibleParticipants = countVisibleAlbumParticipants(
            album,
            user.id,
            user.privacySettings
          );
          const previewPhotos = album.photos.slice(0, 3);

          return (
            <article
              key={album.id}
              data-testid={`shared-album-card-${album.id}`}
              className="rounded-2xl bg-[#141619] border border-white/8 hover:border-amber-700/70/40 overflow-hidden flex flex-col transition-colors"
            >
              {/* Multi-photo Instagram-style collage header */}
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  setOpenAlbumId(album.id);
                  setShowUploadForm(false);
                }}
                className="relative grid grid-cols-3 gap-0.5 h-48 bg-[#0B0C0E] text-left cursor-pointer group"
              >
                <div className="col-span-2 h-full overflow-hidden">
                  <SafeImage
                    src={previewPhotos[0]?.imageUrl ?? album.coverImageUrl}
                    alt={album.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </div>
                <div className="grid grid-rows-2 gap-0.5 h-full">
                  <div className="overflow-hidden">
                    <SafeImage
                      src={previewPhotos[1]?.imageUrl ?? album.coverImageUrl}
                      alt={`${album.title} 2`}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="relative overflow-hidden">
                    <SafeImage
                      src={previewPhotos[2]?.imageUrl ?? album.coverImageUrl}
                      alt={`${album.title} 3`}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                      <span className="font-mono-num text-xs font-extrabold text-amber-400/90">
                        +{Math.max(1, album.totalPhotoCount - 3)}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/90 via-black/45 to-transparent pointer-events-none" />
                <div className="absolute bottom-2.5 left-3 right-3 flex items-end justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold text-amber-400/90 truncate">
                      {album.region} · {album.dateLabel}
                    </p>
                    <h3 className="font-display text-base font-bold text-white leading-snug line-clamp-1">
                      {album.title}
                    </h3>
                  </div>
                </div>
              </button>

              {/* Album Meta & Tagged Participants */}
              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-xs font-mono-num">
                    <span className="inline-flex items-center gap-1.5 text-zinc-200 font-semibold">
                      <Users className="w-3.5 h-3.5 text-amber-500/90" aria-hidden="true" />
                      {album.riderCount} Motorcu
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-amber-400/90 font-semibold">
                      <Images className="w-3.5 h-3.5" aria-hidden="true" />
                      {album.totalPhotoCount} Fotoğraf
                    </span>
                  </div>

                  {/* Participant Tags (Honoring Privacy Shield) */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    {visibleParticipants.slice(0, 4).map((pid) => {
                      const info = resolveParticipantLabel(pid);
                      return (
                        <span
                          key={pid}
                          className={`px-2 py-0.5 rounded-md text-[11px] font-medium border ${
                            info.isMe
                              ? 'bg-amber-700/15 border-amber-700/70/35 text-amber-400/90'
                              : 'bg-[#1A1D24] border-white/8 text-zinc-300'
                          }`}
                        >
                          {info.name}
                        </span>
                      );
                    })}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    setOpenAlbumId(album.id);
                    setShowUploadForm(false);
                  }}
                  className="w-full min-h-[40px] rounded-xl bg-amber-700 hover:bg-amber-600 text-black font-bold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Images className="w-4 h-4" aria-hidden="true" />
                  <span>Ortak Galeriyi Aç ({album.totalPhotoCount} Fotoğraf)</span>
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {/* Shared Album Gallery BottomSheet */}
      {openAlbum && (
        <BottomSheet
          open
          ariaLabel={openAlbum.title}
          title={openAlbum.title}
          subtitle={`${openAlbum.riderCount} Motorcu · ${openAlbum.totalPhotoCount} Fotoğraf · ${openAlbum.dateLabel}`}
          maxWidthClass="max-w-3xl"
          maxHeightClass="max-h-[94dvh]"
          onClose={() => {
            setOpenAlbumId(null);
            setShowUploadForm(false);
          }}
        >
          <div className="p-4 sm:p-5 space-y-5">
            {/* Top Action Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 p-3.5 rounded-2xl bg-[#101216] border border-white/8">
              <div className="flex flex-wrap items-center gap-2">
                {countVisibleAlbumParticipants(openAlbum, user.id, user.privacySettings).map(
                  (pid) => {
                    const info = resolveParticipantLabel(pid);
                    return (
                      <button
                        key={pid}
                        type="button"
                        disabled={info.isMe}
                        onClick={() => {
                          if (!info.isMe) {
                            setOpenAlbumId(null);
                            onOpenRiderProfile(pid);
                          }
                        }}
                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 border ${
                          info.isMe
                            ? 'bg-amber-700/18 border-amber-700/70/40 text-amber-400/90 cursor-default'
                            : 'bg-[#1A1D24] hover:bg-[#232730] border-white/10 text-zinc-200 cursor-pointer'
                        }`}
                      >
                        <span>{info.name}</span>
                      </button>
                    );
                  }
                )}
                {!user.privacySettings.allowGroupAlbumTagging && (
                  <span className="inline-flex items-center gap-1 text-[11px] text-amber-400/90">
                    <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Etiketin gizli</span>
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                {openAlbum.routeId && onOpenRoute && (
                  <button
                    type="button"
                    onClick={() => {
                      const rid = openAlbum.routeId!;
                      setOpenAlbumId(null);
                      onOpenRoute(rid);
                    }}
                    className="min-h-[38px] px-3 rounded-xl bg-[#1D2027] hover:bg-[#272C36] border border-white/10 text-xs font-semibold text-zinc-200 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <MapPin className="w-3.5 h-3.5 text-amber-500/90" aria-hidden="true" />
                    <span>Rotayı Gör</span>
                  </button>
                )}

                <button
                  type="button"
                  data-testid="toggle-album-upload-btn"
                  onClick={() => {
                    setPreviewUrl(userBike.imageUrl);
                    setShowUploadForm((prev) => !prev);
                  }}
                  className="min-h-[38px] px-3.5 rounded-xl bg-amber-700 hover:bg-amber-600 text-black text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>Albüme Fotoğraf Ekle</span>
                </button>
              </div>
            </div>

            {/* Inline Upload Form */}
            {showUploadForm && (
              <form
                onSubmit={handleSubmitPhoto}
                className="rounded-2xl bg-[#111318] border border-amber-700/70/35 p-4 space-y-3"
              >
                <div className="flex flex-col sm:flex-row gap-3">
                  <div className="relative w-full sm:w-44 aspect-[4/3] rounded-xl overflow-hidden bg-black border border-white/10 shrink-0">
                    <SafeImage src={previewUrl} alt="Albüm önizleme" className="w-full h-full object-cover" />
                    <input
                      ref={fileRef}
                      type="file"
                      accept="image/*"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={handlePickPhoto}
                      className="absolute bottom-2 right-2 px-2.5 py-1 rounded-lg bg-black/80 text-[11px] font-semibold text-white border border-white/15 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Camera className="w-3 h-3 text-amber-500/90" aria-hidden="true" />
                      <span>Değiştir</span>
                    </button>
                  </div>

                  <div className="flex-1 flex flex-col justify-between gap-2.5">
                    <textarea
                      rows={2}
                      required
                      value={captionDraft}
                      onChange={(e) => setCaptionDraft(e.target.value)}
                      placeholder="Bu sürüş anına kısa bir not ekle..."
                      className="w-full p-3 rounded-xl bg-[#0B0C0E] border border-white/12 text-xs text-white placeholder:text-zinc-500 resize-none focus:outline-none focus:border-amber-700/70"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setShowUploadForm(false)}
                        className="min-h-[38px] px-3 rounded-xl text-xs font-semibold text-zinc-400 hover:text-white cursor-pointer"
                      >
                        Vazgeç
                      </button>
                      <button
                        type="submit"
                        data-testid="submit-album-photo-btn"
                        className="min-h-[38px] px-4 rounded-xl bg-amber-700 hover:bg-amber-600 text-black text-xs font-bold cursor-pointer"
                      >
                        Ortak Albüme Yükle
                      </button>
                    </div>
                  </div>
                </div>
              </form>
            )}

            {/* Shared Multi-Rider Photo Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {openAlbum.photos.map((photo) => (
                <article
                  key={photo.id}
                  className="rounded-2xl bg-[#101216] border border-white/8 overflow-hidden flex flex-col"
                >
                  <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      disabled={photo.uploaderId === user.id}
                      onClick={() => {
                        if (photo.uploaderId !== user.id) {
                          setOpenAlbumId(null);
                          onOpenRiderProfile(photo.uploaderId);
                        }
                      }}
                      className={`flex items-center gap-2.5 min-w-0 text-left ${
                        photo.uploaderId === user.id ? 'cursor-default' : 'cursor-pointer hover:opacity-85'
                      }`}
                    >
                      <AvatarBadge
                        avatarId={photo.uploaderAvatarId}
                        name={photo.uploaderFullName}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-white truncate">
                          @{photo.uploaderUsername}
                        </p>
                        <p className="text-[11px] text-amber-500/90 truncate">
                          {photo.uploaderBikeLabel}
                        </p>
                      </div>
                    </button>
                    <span className="text-[11px] text-zinc-500 font-mono-num shrink-0">
                      {photo.takenAt}
                    </span>
                  </div>

                  <div className="aspect-[4/3] bg-black">
                    <SafeImage
                      src={photo.imageUrl}
                      alt={photo.caption}
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <div className="p-3.5 flex items-start justify-between gap-3">
                    <p className="text-xs text-zinc-200 leading-relaxed">{photo.caption}</p>
                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic('light');
                        onToggleAlbumPhotoLike(openAlbum.id, photo.id);
                      }}
                      aria-label={photo.likedByMe ? 'Alev beğenisini kaldır' : 'Alevle beğen'}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#1A1D24] hover:bg-[#242832] text-xs font-mono-num text-zinc-200 shrink-0 cursor-pointer"
                    >
                      <Flame
                        className={`w-4 h-4 ${
                          photo.likedByMe ? 'fill-orange-500 text-amber-500/90' : 'text-zinc-400'
                        }`}
                        aria-hidden="true"
                      />
                      <span>{photo.likes}</span>
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </BottomSheet>
      )}
    </div>
  );
}
