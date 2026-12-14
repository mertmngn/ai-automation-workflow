
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Globe,
  Check,
  CheckCheck,
  MapPin,
  MessageSquarePlus,
  Search,
  Send,
  Users,
} from 'lucide-react';
import { getBikeById } from '../data/motorcycles';
import type { TranslationDictionary } from '../i18n/translations';
import { triggerHaptic } from '../lib/nativeDevice';
import { subscribeToChatRoomRealtime } from '../services/vulqBackend';
import type { ChatMessage, ChatThread, RiderProfile } from '../types/motorota';
import { deriveMessageReceiptStatus } from '../utils/motorotaLogic';
import { AvatarBadge } from './AvatarBadge';
import { BottomSheet } from './BottomSheet';
import { RiderSearchBar } from './RiderSearchBar';

interface ChatsViewProps {
  chats: ChatThread[];
  riders: RiderProfile[];
  friendIds: string[];
  pendingFriendIds: string[];
  currentUser: { id: string; username: string };
  t: TranslationDictionary;
  initialActiveChatId?: string | null;
  onSelectChat: (chatId: string) => void;
  onSendMessage: (
    chatId: string,
    text: string,
    locationPin?: { label: string; coordsText: string }
  ) => void;
  onIncomingRealtimeMessage: (chatId: string, msg: ChatMessage) => void;
  onMessageReceiptUpdate: (
    chatId: string,
    patch: { messageId: string; deliveredAt?: string; readAt?: string }
  ) => void;
  onStartDirectChat: (rider: RiderProfile) => void;
  onCreateGroupChat: (groupTitle: string, memberNames: string[]) => void;
  onFriendButtonClick: (rider: RiderProfile) => void;
  onOpenRiderProfile: (riderId: string) => void;
}


function AutoMessageTranslator({
  text,
  targetLang,
  enabled,
}: {
  text: string;
  targetLang: string;
  enabled: boolean;
}) {
  const [translated, setTranslated] = useState<string>('');

  useEffect(() => {
    let active = true;
    if (!enabled || !text || text.trim().length < 2) {
      setTranslated('');
      return;
    }
    const url =
      'https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=' +
      encodeURIComponent(targetLang) +
      '&dt=t&q=' +
      encodeURIComponent(text);

    fetch(url)
      .then((res) => res.json())
      .then((data) => {
        if (!active || !Array.isArray(data) || !Array.isArray(data[0])) return;
        const result = data[0].map((item: any) => item[0]).join('');
        if (result && result.toLowerCase().trim() !== text.toLowerCase().trim()) {
          setTranslated(result);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [text, targetLang, enabled]);

  if (!enabled || !translated) return null;

  return (
    <div className="mt-1.5 pt-1.5 border-t border-white/10 text-xs text-amber-400/90/95 flex items-start gap-1.5">
      <Globe className="w-3.5 h-3.5 text-amber-500/90 shrink-0 mt-0.5" aria-hidden="true" />
      <span className="leading-relaxed">{translated}</span>
    </div>
  );
}

function MessageStatusTicks({ message }: { message: ChatMessage }) {
  const status = deriveMessageReceiptStatus(message);

  if (status === 'sent') {
    return (
      <span
        data-receipt-status="sent"
        aria-label="Gönderildi"
        title="Gönderildi"
        className="inline-flex items-center shrink-0"
      >
        <Check className="w-3.5 h-3.5 text-zinc-400" aria-hidden="true" />
      </span>
    );
  }

  if (status === 'delivered') {
    return (
      <span
        data-receipt-status="delivered"
        aria-label="Teslim edildi"
        title="Teslim edildi"
        className="inline-flex items-center shrink-0"
      >
        <CheckCheck className="w-3.5 h-3.5 text-zinc-400" aria-hidden="true" />
      </span>
    );
  }

  return (
    <span
      data-receipt-status="read"
      aria-label="Okundu"
      title="Okundu"
      className="inline-flex items-center shrink-0"
    >
      <CheckCheck className="w-3.5 h-3.5 text-amber-500/90 drop-shadow-[0_0_6px_rgba(249,115,22,0.55)]" aria-hidden="true" />
    </span>
  );
}

export function ChatsView({
  chats,
  riders,
  friendIds,
  pendingFriendIds,
  currentUser,
  t,
  initialActiveChatId = null,
  onSelectChat,
  onSendMessage,
  onIncomingRealtimeMessage,
  onMessageReceiptUpdate,
  onStartDirectChat,
  onCreateGroupChat,
  onFriendButtonClick,
  onOpenRiderProfile,
}: ChatsViewProps) {
  const [activeChatId, setActiveChatId] = useState<string | null>(
    initialActiveChatId ?? chats[0]?.id ?? null
  );
  const [mobileShowThread, setMobileShowThread] = useState<boolean>(Boolean(initialActiveChatId));
  const [filterType, setFilterType] = useState<'all' | 'group' | 'direct'>('all');
  const [search, setSearch] = useState('');
  const [draft, setDraft] = useState('');
  const [autoTranslateEnabled, setAutoTranslateEnabled] = useState(true);
  const [translateTargetLang, setTranslateTargetLang] = useState('tr');

  const [typingUsers, setTypingUsers] = useState<string[]>([]);
  const setTypingRef = useRef<(isTyping: boolean) => void>(() => {});
  const onIncomingRef = useRef(onIncomingRealtimeMessage);
  onIncomingRef.current = onIncomingRealtimeMessage;
  const onReceiptRef = useRef(onMessageReceiptUpdate);
  onReceiptRef.current = onMessageReceiptUpdate;

  // Sync active chat when navigated directly from a rider profile or search result
  useEffect(() => {
    if (initialActiveChatId) {
      setActiveChatId(initialActiveChatId);
      setMobileShowThread(true);
    }
  }, [initialActiveChatId]);

  // Modals for New Chat / New Group
  const [modalMode, setModalMode] = useState<'direct' | 'group' | null>(null);
  const [groupTitle, setGroupTitle] = useState('');
  const [selectedRiderIds, setSelectedRiderIds] = useState<string[]>(() =>
    riders.slice(0, 2).map((r) => r.id)
  );

  const filteredChats = useMemo(() => {
    const q = search.trim().toLocaleLowerCase('tr-TR');
    return chats.filter((chat) => {
      if (filterType !== 'all' && chat.type !== filterType) return false;
      if (!q) return true;
      const lastMsg = chat.messages[chat.messages.length - 1]?.text ?? '';
      return `${chat.title} ${chat.subtitle} ${lastMsg}`.toLocaleLowerCase('tr-TR').includes(q);
    });
  }, [chats, filterType, search]);

  const activeChat = useMemo(
    () => chats.find((c) => c.id === activeChatId) ?? chats[0] ?? null,
    [chats, activeChatId]
  );

  useEffect(() => {
    if (!activeChat?.id) return;
    const roomId = activeChat.id;
    const sub = subscribeToChatRoomRealtime(
      roomId,
      currentUser,
      (msg) => onIncomingRef.current(roomId, msg),
      (names) => setTypingUsers(names),
      (patch) => onReceiptRef.current(roomId, patch)
    );
    setTypingRef.current = sub.setTyping;
    return () => {
      sub.unsubscribe();
      setTypingUsers([]);
      setTypingRef.current = () => {};
    };
  }, [activeChat?.id, currentUser.id, currentUser.username]);

  function handleOpenThread(chatId: string) {
    triggerHaptic('light');
    setActiveChatId(chatId);
    setMobileShowThread(true);
    onSelectChat(chatId);
  }

  function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!activeChat || !draft.trim()) return;
    triggerHaptic('light');
    onSendMessage(activeChat.id, draft.trim());
    setDraft('');
    setTypingRef.current(false);
  }

  function handleSendQuickLocation() {
    if (!activeChat) return;
    triggerHaptic('medium');
    onSendMessage(activeChat.id, 'Canlı buluşma konumumu paylaştım', {
      label: 'Kuşadası Shell Buluşma Noktası',
      coordsText: '37.8579° N, 27.2610° E',
    });
  }

  function handleCreateGroupSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (groupTitle.trim().length < 2) return;
    const names = riders
      .filter((r) => selectedRiderIds.includes(r.id))
      .map((r) => r.fullName);
    onCreateGroupChat(groupTitle.trim(), names);
    setGroupTitle('');
    setModalMode(null);
  }

  return (
    <div className="space-y-3.5">
      {/* Header Row & Fast Rider Search (shown on thread list; collapsed while chatting so composer fits viewport cleanly) */}
      {!mobileShowThread && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div>
              <h1 className="font-display text-2xl font-bold text-white">{t.chatsTitle}</h1>
              <p className="text-xs text-zinc-400">
                Rota buluşma grupları ve rota arkadaşlarınla anlık haberleşme
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setModalMode('direct')}
                className="min-h-[40px] px-3 rounded-xl bg-[#181B21] hover:bg-[#22262E] border border-white/10 text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer"
              >
                <MessageSquarePlus className="w-3.5 h-3.5 text-amber-500/90" aria-hidden="true" />
                <span>{t.newChatBtn}</span>
              </button>
              <button
                type="button"
                onClick={() => setModalMode('group')}
                className="min-h-[40px] px-3 rounded-xl bg-amber-700 hover:bg-amber-600 text-black text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Users className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.newGroupBtn}</span>
              </button>
            </div>
          </div>

          {/* FAST RIDER SEARCH BAR ABOVE CHATS */}
          <RiderSearchBar
            riders={riders}
            friendIds={friendIds}
            pendingFriendIds={pendingFriendIds}
            testIdPrefix="chats"
            onSelectRiderProfile={(rider) => onOpenRiderProfile(rider.id)}
            onFriendButtonClick={onFriendButtonClick}
            onMessageRider={onStartDirectChat}
          />
        </>
      )}

      {/* WhatsApp-style Mobile Shell (100dvh keyboard-safe sizing) */}
      <div
        className={`rounded-2xl bg-[#141619] border border-white/8 overflow-hidden flex flex-col ${
          mobileShowThread
            ? 'h-[calc(100dvh-185px)] min-h-[420px]'
            : 'h-[calc(100dvh-330px)] min-h-[340px]'
        }`}
      >
        {/* LIST PANE: Thread List */}
        <aside
          className={`flex-1 min-h-0 flex-col bg-[#111317] ${
            mobileShowThread ? 'hidden' : 'flex'
          }`}
        >
          {/* Search + Filter */}
          <div className="p-3.5 space-y-2.5 border-b border-white/8">
            <div className="relative">
              <Search
                className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label={t.chatsSearchPlaceholder}
                placeholder={t.chatsSearchPlaceholder}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full h-10 pl-9 pr-3 rounded-xl bg-[#0B0C0E] border border-white/10 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-amber-700/70"
              />
            </div>

            <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#0B0C0E] border border-white/6">
              {(['all', 'group', 'direct'] as const).map((ft) => (
                <button
                  key={ft}
                  type="button"
                  onClick={() => setFilterType(ft)}
                  className={`min-h-[34px] rounded-lg text-[11px] font-semibold cursor-pointer transition-colors ${
                    filterType === ft
                      ? 'bg-[#20242C] text-amber-500/90'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {ft === 'all'
                    ? t.chatsAllTab
                    : ft === 'group'
                      ? t.chatsGroupsTab
                      : t.chatsDirectTab}
                </button>
              ))}
            </div>
          </div>

          {/* Chat Rows */}
          <div className="flex-1 overflow-y-auto divide-y divide-white/6">
            {filteredChats.map((chat) => {
              const lastMsg = chat.messages[chat.messages.length - 1];
              const isSelected = activeChat?.id === chat.id;
              return (
                <button
                  key={chat.id}
                  type="button"
                  onClick={() => handleOpenThread(chat.id)}
                  className={`w-full px-4 py-3.5 text-left flex items-center gap-3 transition-colors cursor-pointer ${
                    isSelected ? 'bg-amber-700/10' : 'hover:bg-white/4'
                  }`}
                >
                  <div className="relative shrink-0">
                    <AvatarBadge avatarId={chat.avatarId} name={chat.title} size="md" />
                    {chat.online && (
                      <span
                        title={t.onlineLabel}
                        className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 border-2 border-[#111317]"
                      />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-white truncate">
                        {chat.title}
                        {chat.type === 'group' && (
                          <span className="text-[11px] font-normal text-amber-500/90 ml-1">
                            [Grup]
                          </span>
                        )}
                      </p>
                      <span className="text-[11px] font-mono-num text-zinc-400 shrink-0">
                        {chat.lastMessageTime}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 mt-1">
                      <p className="text-xs text-zinc-400 truncate flex items-center gap-1">
                        {lastMsg?.isMe && <MessageStatusTicks message={lastMsg} />}
                        <span className="truncate">
                          {lastMsg
                            ? chat.type === 'group' && !lastMsg.isMe
                              ? `${lastMsg.senderName.split(' ')[0]}: ${lastMsg.text}`
                              : lastMsg.text
                            : chat.subtitle}
                        </span>
                      </p>

                      {chat.unreadCount > 0 && (
                        <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-amber-700 text-black font-mono-num text-[11px] font-bold flex items-center justify-center shrink-0">
                          {chat.unreadCount}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* ACTIVE CONVERSATION PANE */}
        <section
          aria-label="Aktif sohbet penceresi"
          className={`flex-1 min-h-0 flex-col bg-[#0D0F12] ${
            mobileShowThread ? 'flex' : 'hidden'
          }`}
        >
          {activeChat ? (
            <>
              {/* Chat Header */}
              <div className="px-3.5 py-3 border-b border-white/8 bg-[#141619] flex items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => setMobileShowThread(false)}
                    aria-label="Sohbet listesine dön"
                    className="w-9 h-9 rounded-lg hover:bg-white/8 flex items-center justify-center text-zinc-300 cursor-pointer shrink-0"
                  >
                    <ArrowLeft className="w-5 h-5" />
                  </button>
                  <div className="relative shrink-0">
                    <AvatarBadge avatarId={activeChat.avatarId} name={activeChat.title} size="sm" />
                    {activeChat.online && (
                      <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-[#141619]" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-sm sm:text-base font-bold text-white truncate">
                      {activeChat.title}
                    </h2>
                    <p className="text-xs text-zinc-400 truncate">
                      {typingUsers.length > 0 ? (
                        <span className="text-amber-500/90 font-medium">
                          {typingUsers.join(', ')} yazıyor...
                        </span>
                      ) : (
                        activeChat.subtitle
                      )}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <select
                    aria-label="Çeviri dili"
                    value={translateTargetLang}
                    onChange={(e) => setTranslateTargetLang(e.target.value)}
                    className="h-7 px-1.5 rounded-lg bg-[#0B0C0E] border border-white/10 text-[10px] font-bold text-zinc-200 focus:outline-none focus:border-amber-700/70"
                  >
                    <option value="tr">TR</option>
                    <option value="en">EN</option>
                    <option value="de">DE</option>
                    <option value="ru">RU</option>
                    <option value="it">IT</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => setAutoTranslateEnabled((v) => !v)}
                    title="Otomatik Dil Çevirici"
                    className={`h-7 px-2 rounded-lg text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                      autoTranslateEnabled
                        ? 'bg-amber-700/20 text-amber-500/90 border border-amber-700/70/40'
                        : 'bg-zinc-800 text-zinc-400 border border-white/10'
                    }`}
                  >
                    <Globe className="w-3 h-3" />
                    <span>{autoTranslateEnabled ? 'Çeviri Açık' : 'Çeviri Kapalı'}</span>
                  </button>
                </div>
              </div>

              {/* Messages Feed */}
              <div className="flex-1 p-4 space-y-3 overflow-y-auto">
                {activeChat.messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex ${msg.isMe ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[82%] sm:max-w-[70%] rounded-2xl px-3.5 py-2.5 space-y-1.5 ${
                        msg.isMe
                          ? 'bg-amber-700/18 border border-amber-700/70/40 text-white rounded-br-sm'
                          : 'bg-[#181B21] border border-white/8 text-zinc-100 rounded-bl-sm'
                      }`}
                    >
                      {!msg.isMe && activeChat.type === 'group' && (
                        <p className="text-[11px] font-semibold text-amber-500/90">
                          {msg.senderName}
                        </p>
                      )}

                      {msg.locationPin && (
                        <div className="rounded-xl bg-[#0B0C0E] border border-amber-700/70/35 p-2.5 flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-lg bg-amber-700/20 flex items-center justify-center shrink-0">
                            <MapPin className="w-4 h-4 text-amber-500/90" aria-hidden="true" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-white truncate">
                              {msg.locationPin.label}
                            </p>
                            <p className="text-[10px] font-mono-num text-zinc-400">
                              {msg.locationPin.coordsText}
                            </p>
                          </div>
                        </div>
                      )}

                      <p className="text-sm leading-relaxed">{msg.text}</p>
                      {!msg.isMe && (
                        <AutoMessageTranslator
                          text={msg.text}
                          targetLang={translateTargetLang}
                          enabled={autoTranslateEnabled}
                        />
                      )}

                      <div className="flex items-center justify-end gap-1 text-[10px] font-mono-num text-zinc-400">
                        <span>{msg.timestamp}</span>
                        {msg.isMe && <MessageStatusTicks message={msg} />}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Message Composer */}
              <form
                onSubmit={handleSend}
                className="p-3 border-t border-white/8 bg-[#141619] flex items-center gap-2"
              >
                <button
                  type="button"
                  onClick={handleSendQuickLocation}
                  aria-label={t.shareLocationPin}
                  title={t.shareLocationPin}
                  className="min-h-[42px] px-3 rounded-xl bg-[#1D2026] hover:bg-[#262B34] border border-white/10 text-xs font-medium text-amber-500/90 inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  <MapPin className="w-4 h-4" aria-hidden="true" />
                  <span className="hidden sm:inline">{t.shareLocationPin}</span>
                </button>
                <input
                  type="text"
                  aria-label={t.typeMessagePlaceholder}
                  placeholder={t.typeMessagePlaceholder}
                  value={draft}
                  onChange={(e) => {
                    const nextVal = e.target.value;
                    setDraft(nextVal);
                    setTypingRef.current(nextVal.trim().length > 0);
                  }}
                  className="flex-1 h-11 px-3.5 rounded-xl bg-[#0B0C0E] border border-white/10 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-amber-700/70"
                />
                <button
                  type="submit"
                  aria-label="Mesaj gönder"
                  className="w-11 h-11 rounded-xl bg-amber-700 hover:bg-amber-600 text-black flex items-center justify-center cursor-pointer shrink-0"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center p-8 text-sm text-zinc-400">
              Başlamak için soldan bir sohbet seç.
            </div>
          )}
        </section>
      </div>

      {/* New Direct Chat / New Group BottomSheet */}
      {modalMode && (
        <BottomSheet
          open
          ariaLabel={modalMode === 'group' ? 'Yeni Grup Kur' : 'Yeni Sohbet Başlat'}
          title={modalMode === 'group' ? 'Yeni Sürüş Grubu Kur' : 'Yeni Sohbet Başlat'}
          subtitle={
            modalMode === 'group'
              ? 'Rota arkadaşlarınla canlı grup sohbeti başlat'
              : 'Yakındaki sürücülere anlık mesaj gönder'
          }
          onClose={() => setModalMode(null)}
        >
          {modalMode === 'direct' ? (
            <div className="p-4 divide-y divide-white/6">
              {riders.map((rider) => {
                const bike = getBikeById(rider.bikeId);
                return (
                  <button
                    key={rider.id}
                    type="button"
                    onClick={() => {
                      triggerHaptic('light');
                      onStartDirectChat(rider);
                      setModalMode(null);
                      setMobileShowThread(true);
                    }}
                    className="w-full py-3 flex items-center justify-between gap-3 text-left hover:bg-white/4 px-2 rounded-xl cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <AvatarBadge avatarId={rider.avatarId} name={rider.fullName} size="sm" />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-white truncate">
                          {rider.fullName}
                        </p>
                        <p className="text-xs text-zinc-400 truncate">
                          {bike.brand} {bike.model} · {rider.city}
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-amber-500/90 shrink-0">
                      Mesaj At
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <form onSubmit={handleCreateGroupSubmit} className="p-5 space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="new-group-title" className="text-xs font-medium text-zinc-300">
                  Grup Adı
                </label>
                <input
                  id="new-group-title"
                  type="text"
                  required
                  placeholder="Örn. Pazar Sabahı Urla Viraj Ekibi"
                  value={groupTitle}
                  onChange={(e) => setGroupTitle(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl bg-[#0D0F12] border border-white/12 text-sm text-white focus:outline-none focus:border-amber-700/70"
                />
              </div>

              <div className="space-y-1.5">
                <p className="text-xs font-medium text-zinc-300">Üyeleri Seç</p>
                <div className="max-h-44 overflow-y-auto space-y-1.5">
                  {riders.slice(0, 6).map((r) => {
                    const checked = selectedRiderIds.includes(r.id);
                    return (
                      <label
                        key={r.id}
                        className="flex items-center gap-2.5 p-2 rounded-lg bg-[#0D0F12] border border-white/6 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setSelectedRiderIds((prev) =>
                              prev.includes(r.id)
                                ? prev.filter((id) => id !== r.id)
                                : [...prev, r.id]
                            )
                          }
                          className="accent-orange-500"
                        />
                        <span className="text-xs text-white font-medium">{r.fullName}</span>
                        <span className="text-[11px] text-zinc-500">@{r.username}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <button
                type="submit"
                className="w-full h-11 rounded-xl bg-amber-700 hover:bg-amber-600 text-black font-semibold text-sm cursor-pointer"
              >
                Grubu Oluştur
              </button>
            </form>
          )}
        </BottomSheet>
      )}
    </div>
  );
}
