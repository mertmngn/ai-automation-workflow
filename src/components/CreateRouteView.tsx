import { useState } from 'react';
import { BrainCircuit, Lock, MapPin, Plus, Sparkles, Trash2 } from 'lucide-react';
import { ROUTE_REGION_PRESETS } from '../data/catalog';
import { getBikeById } from '../data/motorcycles';
import type { TranslationDictionary } from '../i18n/translations';
import type {
  RouteDifficulty,
  RouteItem,
  RouteStop,
  StopCategory,
  UserProfile,
} from '../types/motorota';
import { interpolatePolyline, scanRouteVenuesWithAi } from '../utils/motorotaLogic';

interface CreateRouteViewProps {
  user: UserProfile;
  t: TranslationDictionary;
  onCreateRoute: (route: RouteItem) => void;
}

const DIFFICULTIES: RouteDifficulty[] = ['Virajlı', 'Manzara', 'Otoyol', 'Off-road'];
const STOP_CATEGORIES: StopCategory[] = ['Kafe', 'Manzara Noktası', 'Kahvaltıcı', 'Mola & Yakıt'];

interface DraftStop {
  id: string;
  name: string;
  category: StopCategory;
  note: string;
}

export function CreateRouteView({ user, t, onCreateRoute }: CreateRouteViewProps) {
  const [title, setTitle] = useState('');
  const [isHiddenRoute, setIsHiddenRoute] = useState(true);
  const [presetId, setPresetId] = useState(ROUTE_REGION_PRESETS[0].id);
  const [startPoint, setStartPoint] = useState('');
  const [meetingPoint, setMeetingPoint] = useState('');
  const [dateTime, setDateTime] = useState('Pazar · 10:30');
  const [difficulty, setDifficulty] = useState<RouteDifficulty>('Virajlı');
  const [distanceKm, setDistanceKm] = useState<number>(ROUTE_REGION_PRESETS[0].defaultDistanceKm);
  const [description, setDescription] = useState('');

  const [stops, setStops] = useState<DraftStop[]>([
    {
      id: 'draft-1',
      name: 'Kanyon Taş Kahve',
      category: 'Kafe',
      note: 'Viraj molası ve sıcak filtre kahve.',
    },
  ]);
  const [stopName, setStopName] = useState('');
  const [stopCategory, setStopCategory] = useState<StopCategory>('Kafe');
  const [stopNote, setStopNote] = useState('');
  const [formError, setFormError] = useState('');

  const selectedPreset =
    ROUTE_REGION_PRESETS.find((p) => p.id === presetId) ?? ROUTE_REGION_PRESETS[0];

  function handleAddStop() {
    if (!stopName.trim()) return;
    setStops((prev) => [
      ...prev,
      {
        id: `stop-${Date.now()}`,
        name: stopName.trim(),
        category: stopCategory,
        note: stopNote.trim() || 'Sürücüler için önerilen mola noktası.',
      },
    ]);
    setStopName('');
    setStopNote('');
  }

  function handleRemoveStop(id: string) {
    setStops((prev) => prev.filter((s) => s.id !== id));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (title.trim().length < 4) {
      setFormError('Lütfen en az 4 karakterli bir rota adı girin.');
      return;
    }
    if (!startPoint.trim() || !meetingPoint.trim()) {
      setFormError('Lütfen çıkış noktası ve buluşma noktasını doldurun.');
      return;
    }
    setFormError('');

    const userBike = getBikeById(user.bikeId);
    const waypoints = selectedPreset.waypoints;

    const mappedStops: RouteStop[] =
      stops.length > 0
        ? stops.map((s, idx) => {
            const ratio = (idx + 1) / (stops.length + 1);
            return {
              id: s.id,
              name: s.name,
              category: s.category,
              note: s.note,
              coords: interpolatePolyline(waypoints, ratio),
              rating: 4.6,
              ratingCount: 1,
              isVulqVerifiedStop: true,
            };
          })
        : [
            {
              id: `stop-auto-${Date.now()}`,
              name: 'Manzara Mola Noktası',
              category: 'Manzara Noktası',
              note: 'Rota ortası panoramik mola alanı.',
              coords: interpolatePolyline(waypoints, 0.5),
            },
          ];

    const draftRoute: RouteItem = {
      id: `route-custom-${Date.now()}`,
      title: title.trim(),
      region: selectedPreset.region,
      startPoint: startPoint.trim(),
      meetingPoint: meetingPoint.trim(),
      dateTime: dateTime.trim() || 'Pazar · 10:30',
      difficulty,
      distanceKm: Math.max(15, Number(distanceKm) || selectedPreset.defaultDistanceKm),
      estimatedMinutes: Math.round((Math.max(15, Number(distanceKm) || 100) / 58) * 60),
      isHiddenRoute,
      description:
        description.trim() ||
        `${startPoint.trim()} çıkışlı, ${difficulty.toLowerCase()} karakterli yeni VULQ sürüş etabı.`,
      coverImageUrl: selectedPreset.coverImageUrl,
      creatorId: user.id,
      creatorUsername: user.username,
      waypoints,
      stops: mappedStops,
      participants: [
        {
          id: user.id,
          username: user.username,
          fullName: user.fullName,
          avatarId: user.avatarId,
          customAvatarUrl: user.customAvatarUrl,
          bikeLabel: `${userBike.brand} ${userBike.model}`,
        },
      ],
      flashCoupons: [],
      pendingStopRequests: [],
    };

    // Trigger VULQ AI Route Analysis & <=2km Venue Outreach Scanner immediately
    const aiScan = scanRouteVenuesWithAi(draftRoute);
    draftRoute.scannedVenueCount = aiScan.totalDetectedCount;
    draftRoute.scannedVenues = aiScan.venues;

    onCreateRoute(draftRoute);
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-white">{t.createRouteTitle}</h1>
        <p className="text-sm text-zinc-400 mt-1">{t.createRouteSubtitle}</p>
      </div>

      {/* AI Auto-Scan & Route Owner Lock Info Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-[#1D160E] via-[#14171D] to-[#12151A] border border-amber-500/35 p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        <div className="flex items-start gap-2.5">
          <BrainCircuit className="w-4 h-4 text-amber-500/90 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <p className="font-bold text-white">VULQ AI Otomatik Mekan Tarama (≤ 2 km)</p>
            <p className="text-zinc-400 mt-0.5">
              Rotayı yayınladığında güzergah üzerindeki kafe ve mağazalar taranır; üyelere bildirim,
              üye olmayanlara AI WhatsApp/SMS daveti gönderilir.
            </p>
          </div>
        </div>
        <div className="flex items-start gap-2.5">
          <Lock className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <p className="font-bold text-amber-400/90">Rota Kurucusu Yetki Kilidi Aktif</p>
            <p className="text-zinc-400 mt-0.5">
              Bu rotayı sadece sen (@{user.username}) düzenleyebilirsin. Mekanların durak ekleme
              talepleri senin onayına düşer.
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <section className="rounded-2xl bg-[#141619] border border-white/8 p-5 space-y-5">
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-white/8">
            <div className="flex items-start gap-3">
              <Sparkles className="w-5 h-5 text-amber-500/90 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="text-sm font-semibold text-white">Bilinmeyen Gizli Rota</p>
                <p className="text-xs text-zinc-400">
                  Sadece yerel sürücülerin bildiği sakin asfalt veya keşif rotası olarak öne çıkar.
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={isHiddenRoute}
              aria-label="Bilinmeyen Gizli Rota"
              onClick={() => setIsHiddenRoute((v) => !v)}
              className={`w-12 h-7 rounded-full transition-colors p-1 shrink-0 cursor-pointer ${
                isHiddenRoute ? 'bg-amber-700' : 'bg-white/15'
              }`}
            >
              <span
                className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                  isHiddenRoute ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="route-title" className="block text-sm font-medium text-zinc-200">
              Rota Adı
            </label>
            <input
              id="route-title"
              type="text"
              placeholder="Örn. Davutlar – Dilek Yarımadası Gizli Viraj Hattı"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (formError) setFormError('');
              }}
              className="w-full h-11 px-3.5 rounded-xl bg-[#0D0F12] border border-white/12 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-amber-700/70"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="route-start" className="block text-sm font-medium text-zinc-200">
                Çıkış Noktası
              </label>
              <input
                id="route-start"
                type="text"
                placeholder="Örn. Kuşadası Sahil Marina"
                value={startPoint}
                onChange={(e) => {
                  setStartPoint(e.target.value);
                  if (formError) setFormError('');
                }}
                className="w-full h-11 px-3.5 rounded-xl bg-[#0D0F12] border border-white/12 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-amber-700/70"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="route-meet" className="block text-sm font-medium text-zinc-200">
                Buluşma Noktası
              </label>
              <input
                id="route-meet"
                type="text"
                placeholder="Örn. Davutlar Kavşağı Petrol Ofisi"
                value={meetingPoint}
                onChange={(e) => {
                  setMeetingPoint(e.target.value);
                  if (formError) setFormError('');
                }}
                className="w-full h-11 px-3.5 rounded-xl bg-[#0D0F12] border border-white/12 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-amber-700/70"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="route-datetime" className="block text-sm font-medium text-zinc-200">
                Tarih ve Saat
              </label>
              <input
                id="route-datetime"
                type="text"
                placeholder="Pazar · 10:30"
                value={dateTime}
                onChange={(e) => setDateTime(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl bg-[#0D0F12] border border-white/12 text-sm text-white focus:outline-none focus:border-amber-700/70"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="route-distance" className="block text-sm font-medium text-zinc-200">
                Mesafe (km)
              </label>
              <input
                id="route-distance"
                type="number"
                min={15}
                max={900}
                value={distanceKm}
                onChange={(e) => setDistanceKm(Number(e.target.value))}
                className="w-full h-11 px-3.5 rounded-xl bg-[#0D0F12] border border-white/12 text-sm font-mono-num text-white focus:outline-none focus:border-amber-700/70"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="route-region" className="block text-sm font-medium text-zinc-200">
                Harita Güzergah Bölgesi
              </label>
              <select
                id="route-region"
                value={presetId}
                onChange={(e) => {
                  setPresetId(e.target.value);
                  const found = ROUTE_REGION_PRESETS.find((p) => p.id === e.target.value);
                  if (found) setDistanceKm(found.defaultDistanceKm);
                }}
                className="w-full h-11 px-3 rounded-xl bg-[#0D0F12] border border-white/12 text-sm text-white focus:outline-none focus:border-amber-700/70 cursor-pointer"
              >
                {ROUTE_REGION_PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <span className="block text-sm font-medium text-zinc-200">Sürüş Zorluk Derecesi</span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2" role="group" aria-label="Sürüş zorluk derecesi">
              {DIFFICULTIES.map((diff) => (
                <button
                  key={diff}
                  type="button"
                  onClick={() => setDifficulty(diff)}
                  className={`min-h-[42px] px-3 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                    difficulty === diff
                      ? 'bg-amber-700 text-black border-amber-700/70'
                      : 'bg-[#0D0F12] text-zinc-300 border-white/10 hover:border-white/25'
                  }`}
                >
                  {diff}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="route-desc" className="block text-sm font-medium text-zinc-200">
              Rota Notları & Asfalt Bilgisi
            </label>
            <textarea
              id="route-desc"
              rows={3}
              placeholder="Asfalt kalitesi, önerilen sürüş temposu, dikkat edilmesi gereken virajlar..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full p-3.5 rounded-xl bg-[#0D0F12] border border-white/12 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-amber-700/70 resize-none"
            />
          </div>
        </section>

        <section className="rounded-2xl bg-[#141619] border border-white/8 p-5 space-y-4">
          <div>
            <h2 className="font-display text-lg font-bold text-white">
              Rota Üzerindeki Mekan Önerileri
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Kafe, manzara noktası veya kahvaltıcı ekle; canlı GPS haritasında pin olarak görünsün.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            <input
              type="text"
              aria-label="Mekan adı"
              placeholder="Mekan adı (Örn. Çamlık Seyir Kafe)"
              value={stopName}
              onChange={(e) => setStopName(e.target.value)}
              className="sm:col-span-5 h-11 px-3.5 rounded-xl bg-[#0D0F12] border border-white/12 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-amber-700/70"
            />
            <select
              aria-label="Mekan kategorisi"
              value={stopCategory}
              onChange={(e) => setStopCategory(e.target.value as StopCategory)}
              className="sm:col-span-4 h-11 px-3 rounded-xl bg-[#0D0F12] border border-white/12 text-sm text-white focus:outline-none focus:border-amber-700/70 cursor-pointer"
            >
              {STOP_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleAddStop}
              className="sm:col-span-3 h-11 px-4 rounded-xl bg-[#20242B] hover:bg-[#2A2F38] border border-white/12 text-xs font-semibold text-white inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4 text-amber-500/90" aria-hidden="true" />
              <span>Mekan Ekle</span>
            </button>
          </div>

          <input
            type="text"
            aria-label="Mekan notu"
            placeholder="Kısa öneri notu (Örn. Motorlar için gölgeli taş avlu parkı var)"
            value={stopNote}
            onChange={(e) => setStopNote(e.target.value)}
            className="w-full h-10 px-3.5 rounded-xl bg-[#0D0F12] border border-white/10 text-xs text-white placeholder:text-zinc-600 focus:outline-none focus:border-amber-700/70"
          />

          {stops.length > 0 && (
            <div className="divide-y divide-white/8 rounded-xl bg-[#0D0F12] border border-white/8">
              {stops.map((s) => (
                <div key={s.id} className="p-3 flex items-center justify-between gap-3">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <MapPin className="w-4 h-4 text-amber-500/90 shrink-0 mt-0.5" aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-white truncate">
                        {s.name} <span className="text-xs text-amber-500/90">· {s.category}</span>
                      </p>
                      <p className="text-xs text-zinc-400 truncate">{s.note}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveStop(s.id)}
                    aria-label={`${s.name} mekanını kaldır`}
                    className="w-9 h-9 rounded-lg hover:bg-white/8 flex items-center justify-center text-zinc-500 hover:text-red-400 cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {formError && (
          <p role="alert" className="text-sm text-red-400 font-medium">
            {formError}
          </p>
        )}

        <button
          type="submit"
          className="w-full h-13 rounded-xl bg-amber-700 hover:bg-amber-600 active:scale-[0.99] text-black font-semibold text-sm transition-all cursor-pointer"
        >
          {t.publishRouteBtn}
        </button>
      </form>
    </div>
  );
}
