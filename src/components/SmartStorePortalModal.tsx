import { useState } from 'react';
import { CheckCircle2, Gift, ShoppingBag, Store, X } from 'lucide-react';

export function SmartStorePortalModal({
  stores, routes, onClose, onCreateStore, onPublishCampaign, onBuyNow,
}: any) {
  const [tab, setTab] = useState<'shop' | 'sell'>('shop');
  const [shopName, setShopName] = useState('');
  const [selectedReward, setSelectedReward] = useState('Ücretsiz Kahve & Tatlı İkramı');
  const [doneMessage, setDoneMessage] = useState('');

  const rewards = [
    { title: 'Ücretsiz Kahve & Tatlı İkramı', sub: 'Dükkanına gelen sürücülere ikram' },
    { title: '500 TL Ekipman İndirim Çeki', sub: 'Kask, eldiven ve mont alışverişinde' },
    { title: 'Ücretsiz Zincir Bakımı', sub: 'Servis noktana gelen sürücülere özel' },
  ];

  function handleQuickPublish() {
    const targetStore = stores[0];
    const targetRoute = routes[0];
    if (shopName.trim()) {
      onCreateStore({
        id: 'store-' + Date.now(),
        name: shopName.trim(),
        city: 'Türkiye',
        address: 'Merkez',
        logoInitials: shopName.trim().slice(0, 2).toUpperCase(),
        taxNumber: '1111111111',
        iban: 'TR00 0000 0000 0000 0000 0000 00',
        subMerchantKey: 'SUB-' + Date.now(),
        verifiedBusiness: true,
        totalGiftContributionTl: 1000,
        escrowBalanceTl: 1000,
        isUserOwned: true,
        products: [],
      });
    }
    if (targetStore && targetRoute) {
      onPublishCampaign(
        targetStore.id,
        {
          id: 'sb-' + Date.now(),
          title: 'Sürücü Ödülü',
          routeId: targetRoute.id,
          routeLabel: targetRoute.title,
          sponsorName: shopName.trim() || targetStore.name,
          sponsorStoreId: targetStore.id,
          sponsorLogoInitials: 'VQ',
          rewardTitle: selectedReward,
          rewardCategory: 'Hediye',
          estimatedValueTl: 1000,
          aiTier: 'Altın',
          prestigeRequirement: 'single_route',
          paymentMethod: 'escrow_pool',
          totalQuota: 20,
          remainingQuota: 20,
          packageTier: 'Hızlı Ödül',
          emblem: 'aegean',
          expiresAt: '31 Aralık 2026',
          codePrefix: 'VULQ',
        },
        1000,
        1000
      );
    }
    setDoneMessage('Harika! Ödülün yayına alındı ve dükkan vitrinin açıldı.');
  }

  return (
    <div className="fixed inset-0 z-50 bg-[#0A0A0A] text-white flex flex-col max-w-md mx-auto pt-[max(env(safe-area-inset-top),24px)] pb-[max(env(safe-area-inset-bottom),20px)]">
      <header className="px-4 py-3 border-b border-white/10 flex items-center justify-between">
        <h1 className="text-base font-bold">VULQ Mağaza</h1>
        <button type="button" onClick={onClose} className="p-2 rounded-full bg-white/10 text-white cursor-pointer">
          <X className="w-5 h-5" />
        </button>
      </header>

      <div className="p-3 grid grid-cols-2 gap-2 border-b border-white/10">
        <button
          type="button"
          onClick={() => { setTab('shop'); setDoneMessage(''); }}
          className={'h-11 rounded-xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer ' + (tab === 'shop' ? 'bg-amber-700 text-black' : 'bg-[#141619] text-zinc-300')}
        >
          <ShoppingBag className="w-4 h-4" />
          <span>Ürün Al</span>
        </button>
        <button
          type="button"
          onClick={() => { setTab('sell'); setDoneMessage(''); }}
          className={'h-11 rounded-xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer ' + (tab === 'sell' ? 'bg-amber-700 text-black' : 'bg-[#141619] text-zinc-300')}
        >
          <Store className="w-4 h-4" />
          <span>Mağaza Aç & Ödül Ver</span>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {tab === 'shop' && stores.flatMap((s: any) => s.products.map((p: any) => (
          <div key={p.id} className="p-4 rounded-2xl bg-[#141619] border border-white/10 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm font-bold text-white truncate">{p.name}</p>
              <p className="text-xs text-zinc-400 mt-0.5">{s.name}</p>
              <p className="text-sm font-bold text-amber-500/90 mt-1">{p.priceTl.toLocaleString('tr-TR')} TL</p>
            </div>
            <button
              type="button"
              onClick={() => onBuyNow(s, p, 'Standart', 'Siyah')}
              className="px-4 py-2.5 rounded-xl bg-amber-700 text-black text-xs font-bold shrink-0 cursor-pointer"
            >
              Satın Al
            </button>
          </div>
        )))}

        {tab === 'sell' && (
          <div className="space-y-4">
            {doneMessage ? (
              <div className="p-5 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-center space-y-3">
                <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto" />
                <p className="text-sm font-bold text-white">{doneMessage}</p>
                <button type="button" onClick={onClose} className="w-full h-11 rounded-xl bg-emerald-500 text-black font-bold text-xs cursor-pointer">
                  Tamam
                </button>
              </div>
            ) : (
              <>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-zinc-300">1. İşletme veya Marka Adın</label>
                  <input
                    type="text"
                    placeholder="Örn: Ege Moto Kafe"
                    value={shopName}
                    onChange={(e) => setShopName(e.target.value)}
                    className="w-full h-12 px-4 rounded-xl bg-[#141619] border border-white/15 text-sm text-white"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-semibold text-zinc-300">2. Sürücülere Vereceğin Hediyeyi Seç</label>
                  {rewards.map((r) => (
                    <button
                      key={r.title}
                      type="button"
                      onClick={() => setSelectedReward(r.title)}
                      className={'w-full p-3.5 rounded-xl border text-left flex items-center gap-3 cursor-pointer ' + (selectedReward === r.title ? 'bg-amber-700/15 border-amber-700/70 text-white' : 'bg-[#141619] border-white/10 text-zinc-300')}
                    >
                      <Gift className="w-5 h-5 text-amber-500/90 shrink-0" />
                      <div>
                        <p className="text-xs font-bold">{r.title}</p>
                        <p className="text-[11px] text-zinc-400">{r.sub}</p>
                      </div>
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={handleQuickPublish}
                  className="w-full h-12 rounded-xl bg-amber-700 text-black font-bold text-sm cursor-pointer"
                >
                  Tek Tuşla Yayınla
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
