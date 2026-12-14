import { useMemo, useState } from 'react';
import {
  BadgeCheck,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  Lock,
  MapPin,
  Minus,
  Package,
  Plus,
  Receipt,
  ShieldCheck,
  ShoppingBag,
  Store,
  Trash2,
  Truck,
} from 'lucide-react';
import { triggerHaptic } from '../lib/nativeDevice';
import type {
  CartItem,
  MarketplaceDeliveryMethod,
  MarketplaceOrder,
  MarketplacePaymentGateway,
  UserProfile,
} from '../types/motorota';
import {
  calculateMarketplaceSplitPayment,
  createMarketplaceOrder,
  formatCardNumber,
  generateQrMatrix,
  MARKETPLACE_FREE_SHIPPING_THRESHOLD_TL,
  validateMarketplaceCheckout,
} from '../utils/motorotaLogic';
import { BottomSheet } from './BottomSheet';
import { SafeImage } from './SafeImage';

export type CartDrawerStep = 'cart' | 'checkout' | 'confirmation' | 'orders';

interface MarketplaceCartModalProps {
  user: UserProfile;
  cart: CartItem[];
  orders: MarketplaceOrder[];
  initialStep?: CartDrawerStep;
  onUpdateQty: (cartItemId: string, delta: number) => void;
  onRemoveItem: (cartItemId: string) => void;
  onPlaceOrder: (order: MarketplaceOrder) => void;
  onBrowseStores: () => void;
  onOpenMerchantOrders: () => void;
  onClose: () => void;
}

export function MarketplaceCartModal({
  user,
  cart,
  orders,
  initialStep = 'cart',
  onUpdateQty,
  onRemoveItem,
  onPlaceOrder,
  onBrowseStores,
  onOpenMerchantOrders,
  onClose,
}: MarketplaceCartModalProps) {
  const [step, setStep] = useState<CartDrawerStep>(
    initialStep === 'checkout' && cart.length > 0 ? 'checkout' : initialStep
  );
  const [deliveryMethod, setDeliveryMethod] = useState<MarketplaceDeliveryMethod>('store_pickup');
  const [shippingAddress, setShippingAddress] = useState(
    `${user.city || 'İzmir'}, Alsancak Mah. Kıbrıs Şehitleri Cad. No:42 D:4`
  );
  const [pickupRouteNote, setPickupRouteNote] = useState(
    'Pazar Şirince sürüşü dönüşü mağazaya uğrayıp teslim alacağım'
  );
  const [paymentGateway, setPaymentGateway] = useState<MarketplacePaymentGateway>('iyzico');
  const [cardHolder, setCardHolder] = useState(user.fullName.toLocaleUpperCase('tr-TR'));
  const [cardNumber, setCardNumber] = useState('4543 6012 8840 8910');
  const [cardExpiry, setCardExpiry] = useState('09/28');
  const [cardCvv, setCardCvv] = useState('482');
  const [checkoutError, setCheckoutError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<MarketplaceOrder | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const splitSummary = useMemo(
    () => calculateMarketplaceSplitPayment(cart, deliveryMethod),
    [cart, deliveryMethod]
  );

  const totalUnits = useMemo(() => cart.reduce((acc, item) => acc + item.quantity, 0), [cart]);

  const uniqueStoresInCart = useMemo(() => {
    const map = new Map<string, { name: string; city: string; address: string }>();
    for (const item of cart) {
      if (!map.has(item.storeId)) {
        map.set(item.storeId, {
          name: item.storeName,
          city: item.storeCity,
          address: item.storeAddress,
        });
      }
    }
    return Array.from(map.entries()).map(([id, info]) => ({ id, ...info }));
  }, [cart]);

  const confirmationQr = useMemo(
    () => (confirmedOrder ? generateQrMatrix(confirmedOrder.deliveryCode, 15) : []),
    [confirmedOrder]
  );

  function handleCopyCode(code: string) {
    triggerHaptic('success');
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedCode(code);
    window.setTimeout(() => setCopiedCode(null), 1800);
  }

  function handleSubmitPayment(e: React.FormEvent) {
    e.preventDefault();
    const check = validateMarketplaceCheckout({
      cart,
      deliveryMethod,
      shippingAddress,
      cardHolder,
      cardNumber,
      cardExpiry,
      cardCvv,
    });
    if (!check.valid) {
      setCheckoutError(check.error ?? 'Ödeme bilgilerini kontrol edin.');
      triggerHaptic('error');
      return;
    }

    setCheckoutError('');
    const order = createMarketplaceOrder({
      buyer: user,
      cart,
      deliveryMethod,
      shippingAddress,
      pickupRouteNote,
      paymentGateway,
      cardNumber,
    });
    triggerHaptic('success');
    onPlaceOrder(order);
    setConfirmedOrder(order);
    setStep('confirmation');
  }

  const sheetTitle =
    step === 'checkout'
      ? 'Split Ödeme POS'
      : step === 'confirmation'
        ? 'Sipariş Onayı & Teslimat Kodu'
        : step === 'orders'
          ? `Siparişlerim (${orders.length})`
          : `Ekipman Sepetim (${totalUnits})`;

  const sheetSubtitle =
    step === 'checkout'
      ? 'iyzico / PayTR Marketplace · Otomatik %95 Mağaza / %5 VULQ Dağıtım'
      : step === 'confirmation'
        ? 'Ödeme onaylandı, mağaza paneline anlık bildirim iletildi'
        : 'Birden fazla mağazadan ekipman ekle, kargo veya rotada teslim al';

  return (
    <BottomSheet
      open
      ariaLabel="VULQ Ekipman Pazaryeri Sepet ve Ödeme"
      title={sheetTitle}
      subtitle={sheetSubtitle}
      onClose={onClose}
      headerRight={
        step !== 'confirmation' && (
          <button
            type="button"
            data-testid="cart-toggle-orders-btn"
            onClick={() => {
              triggerHaptic('light');
              setStep((prev) => (prev === 'orders' ? 'cart' : 'orders'));
            }}
            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border inline-flex items-center gap-1 cursor-pointer ${
              step === 'orders'
                ? 'bg-amber-700 text-black border-amber-700/70'
                : 'bg-[#1A1D24] text-zinc-200 border-white/10 hover:text-white'
            }`}
          >
            <Receipt className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Siparişler ({orders.length})</span>
          </button>
        )
      }
    >
      <div className="p-4 space-y-4">
        {/* STEP 1: CART VIEW */}
        {step === 'cart' && (
          <>
            {cart.length === 0 ? (
              <div className="py-10 px-4 text-center space-y-4 rounded-2xl bg-[#101216] border border-white/8">
                <div className="w-12 h-12 rounded-2xl bg-amber-700/15 border border-amber-700/70/35 mx-auto flex items-center justify-center text-amber-500/90">
                  <ShoppingBag className="w-6 h-6" aria-hidden="true" />
                </div>
                <div className="space-y-1">
                  <h3 className="font-display text-base font-bold text-white">
                    Ekipman Sepetin Boş
                  </h3>
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    Doğrulanmış motorcu mağazalarının vitrininden kask, eldiven, mont veya interkom
                    ekleyip tek seferde güvenli ödeme yapabilirsin.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onBrowseStores();
                  }}
                  className="min-h-[42px] px-4 rounded-xl bg-amber-700 hover:bg-amber-600 text-black text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Store className="w-4 h-4" aria-hidden="true" />
                  <span>Ekipman Mağazalarını Gez</span>
                </button>
              </div>
            ) : (
              <>
                {/* Multi-Store Indicator */}
                <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-200">
                  <span className="inline-flex items-center gap-1.5 font-semibold">
                    <Store className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
                    <span>
                      {uniqueStoresInCart.length} Farklı Mağazadan {totalUnits} Ürün
                    </span>
                  </span>
                  <span className="font-mono-num text-amber-400/90 font-bold">Split %95 / %5</span>
                </div>

                {/* Cart Items List */}
                <div className="space-y-2.5" data-testid="marketplace-cart-items">
                  {cart.map((item) => (
                    <article
                      key={item.id}
                      data-testid={`cart-item-${item.productId}`}
                      className="p-3 rounded-2xl bg-[#101216] border border-white/10 flex gap-3"
                    >
                      <div className="w-16 h-16 rounded-xl bg-[#0A0A0A] overflow-hidden shrink-0 border border-white/8">
                        <SafeImage
                          src={item.imageUrl}
                          alt={item.productName}
                          className="w-full h-full object-cover"
                        />
                      </div>

                      <div className="flex-1 min-w-0 space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-[10px] font-bold text-amber-400/90 flex items-center gap-1 truncate">
                              <Store className="w-3 h-3 shrink-0" aria-hidden="true" />
                              <span className="truncate">{item.storeName}</span>
                              <BadgeCheck className="w-3 h-3 text-emerald-400 shrink-0" />
                            </p>
                            <h4 className="text-xs font-bold text-white leading-snug line-clamp-2 mt-0.5">
                              {item.productName}
                            </h4>
                          </div>
                          <button
                            type="button"
                            aria-label={`${item.productName} sepetten çıkar`}
                            onClick={() => {
                              triggerHaptic('light');
                              onRemoveItem(item.id);
                            }}
                            className="p-1.5 rounded-lg text-zinc-500 hover:text-red-400 hover:bg-red-500/10 cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-zinc-300">
                          <span className="px-2 py-0.5 rounded-md bg-white/6 border border-white/10">
                            Beden: <strong className="text-white">{item.size}</strong>
                          </span>
                          <span className="px-2 py-0.5 rounded-md bg-white/6 border border-white/10">
                            Renk: <strong className="text-white">{item.color}</strong>
                          </span>
                        </div>

                        <div className="flex items-center justify-between pt-1">
                          <span className="font-mono-num text-sm font-extrabold text-amber-500/90">
                            {(item.unitPriceTl * item.quantity).toLocaleString('tr-TR')} TL
                          </span>

                          <div className="inline-flex items-center gap-1 rounded-lg bg-[#1A1D24] border border-white/10 p-0.5">
                            <button
                              type="button"
                              aria-label="Adet azalt"
                              onClick={() => {
                                triggerHaptic('light');
                                onUpdateQty(item.id, -1);
                              }}
                              className="w-7 h-7 rounded-md hover:bg-white/10 flex items-center justify-center text-zinc-200 cursor-pointer"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="w-6 text-center text-xs font-mono-num font-bold text-white">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              aria-label="Adet artır"
                              onClick={() => {
                                triggerHaptic('light');
                                onUpdateQty(item.id, 1);
                              }}
                              className="w-7 h-7 rounded-md hover:bg-white/10 flex items-center justify-center text-zinc-200 cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>

                {/* Delivery Method Selector: Kargo vs Mağazadan Teslim Al (Sürüş Rotasında Uğra) */}
                <section className="space-y-2">
                  <p className="text-xs font-bold text-zinc-200">Teslimat Yöntemi Seç</p>
                  <div className="grid grid-cols-1 gap-2">
                    <button
                      type="button"
                      data-testid="delivery-option-pickup"
                      onClick={() => {
                        triggerHaptic('light');
                        setDeliveryMethod('store_pickup');
                      }}
                      className={`p-3 rounded-xl border text-left transition-colors cursor-pointer flex items-start justify-between gap-2.5 ${
                        deliveryMethod === 'store_pickup'
                          ? 'bg-amber-700/12 border-amber-700/70 text-white'
                          : 'bg-[#101216] border-white/10 text-zinc-300'
                      }`}
                    >
                      <div className="flex items-start gap-2.5 min-w-0">
                        <MapPin className="w-4 h-4 text-amber-500/90 shrink-0 mt-0.5" />
                        <div className="min-w-0">
                          <p className="text-xs font-bold">
                            Mağazadan Teslim Al (Sürüş Rotasında Uğra)
                          </p>
                          <p className="text-[11px] text-zinc-400 mt-0.5">
                            Ücretsiz · Teslimat kodunla mağazaya uğra, beden deneyip anında al.
                          </p>
                        </div>
                      </div>
                      <span className="text-[11px] font-mono-num font-bold text-emerald-400 shrink-0">
                        0 TL
                      </span>
                    </button>

                    <button
                      type="button"
                      data-testid="delivery-option-cargo"
                      onClick={() => {
                        triggerHaptic('light');
                        setDeliveryMethod('cargo');
                      }}
                      className={`p-3 rounded-xl border text-left transition-colors cursor-pointer flex items-start justify-between gap-2.5 ${
                        deliveryMethod === 'cargo'
                          ? 'bg-amber-700/12 border-amber-700/70 text-white'
                          : 'bg-[#101216] border-white/10 text-zinc-300'
                      }`}
                    >
                      <div className="flex items-start gap-2.5 min-w-0">
                        <Truck className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                        <div className="min-w-0">
                          <p className="text-xs font-bold">Kargo ile Adrese Teslim</p>
                          <p className="text-[11px] text-zinc-400 mt-0.5">
                            {MARKETPLACE_FREE_SHIPPING_THRESHOLD_TL.toLocaleString('tr-TR')} TL üzeri
                            ücretsiz sigortalı motorcu kargo.
                          </p>
                        </div>
                      </div>
                      <span className="text-[11px] font-mono-num font-bold text-amber-400/90 shrink-0">
                        {splitSummary.subtotalTl >= MARKETPLACE_FREE_SHIPPING_THRESHOLD_TL
                          ? 'Ücretsiz'
                          : '79 TL'}
                      </span>
                    </button>
                  </div>

                  {deliveryMethod === 'cargo' ? (
                    <div className="space-y-1 pt-1">
                      <label htmlFor="mkt-shipping-addr" className="text-[11px] text-zinc-400">
                        Teslimat Adresi
                      </label>
                      <input
                        id="mkt-shipping-addr"
                        type="text"
                        value={shippingAddress}
                        onChange={(e) => setShippingAddress(e.target.value)}
                        placeholder="İl, ilçe, mahalle ve açık adres"
                        className="w-full h-10 px-3 rounded-xl bg-[#0B0C0E] border border-white/12 text-xs text-white focus:outline-none focus:border-amber-700/70"
                      />
                    </div>
                  ) : (
                    <div className="space-y-1.5 pt-1">
                      <div className="p-2.5 rounded-xl bg-[#0B0C0E] border border-white/8 space-y-1">
                        <p className="text-[10px] font-bold text-amber-400/90">
                          Teslim Alınacak Mağaza Konumları:
                        </p>
                        {uniqueStoresInCart.map((st) => (
                          <p key={st.id} className="text-[11px] text-zinc-300">
                            • <strong className="text-white">{st.name}</strong> — {st.address}
                          </p>
                        ))}
                      </div>
                      <input
                        type="text"
                        aria-label="Sürüş rotası teslimat notu"
                        value={pickupRouteNote}
                        onChange={(e) => setPickupRouteNote(e.target.value)}
                        placeholder="Örn. Pazar sürüşü dönüşü 14:00 civarı uğrayacağım"
                        className="w-full h-10 px-3 rounded-xl bg-[#0B0C0E] border border-white/12 text-xs text-white focus:outline-none focus:border-amber-700/70"
                      />
                    </div>
                  )}
                </section>

                {/* Live Transparent 95% / 5% Split Preview */}
                <section
                  data-testid="cart-split-preview"
                  className="p-3.5 rounded-2xl bg-[#101216] border border-amber-500/30 space-y-2 text-xs"
                >
                  <p className="text-[11px] font-bold text-amber-400/90 flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Şeffaf Pazaryeri Dağıtımı (Otomatik %5 Komisyon)</span>
                  </p>
                  <div className="flex justify-between text-zinc-300">
                    <span>Ürün Tutarı</span>
                    <span className="font-mono-num font-bold text-white">
                      {splitSummary.subtotalTl.toLocaleString('tr-TR')} TL
                    </span>
                  </div>
                  <div className="flex justify-between text-emerald-300">
                    <span>Mağaza Hakedişi (%95 · Otomatik IBAN)</span>
                    <span className="font-mono-num font-bold">
                      {splitSummary.totalMerchantPayoutTl.toLocaleString('tr-TR')} TL
                    </span>
                  </div>
                  <div className="flex justify-between text-amber-400/90">
                    <span>VULQ Platform Hizmet Bedeli (%5)</span>
                    <span className="font-mono-num font-bold">
                      {splitSummary.platformCommissionTl.toLocaleString('tr-TR')} TL
                    </span>
                  </div>
                  <div className="flex justify-between text-zinc-400">
                    <span>Kargo / Teslimat</span>
                    <span className="font-mono-num font-semibold text-emerald-400">
                      {splitSummary.shippingTl === 0
                        ? 'Ücretsiz'
                        : `${splitSummary.shippingTl} TL`}
                    </span>
                  </div>
                  <div className="pt-2 border-t border-white/10 flex items-baseline justify-between">
                    <span className="font-bold text-white">Toplam Ödenecek</span>
                    <span className="font-mono-num text-xl font-extrabold text-amber-500/90">
                      {splitSummary.grandTotalTl.toLocaleString('tr-TR')} TL
                    </span>
                  </div>
                </section>

                <button
                  type="button"
                  data-testid="proceed-marketplace-checkout-btn"
                  onClick={() => {
                    triggerHaptic('medium');
                    setCheckoutError('');
                    setStep('checkout');
                  }}
                  className="w-full min-h-[46px] rounded-xl bg-gradient-to-r from-amber-700 to-amber-400 hover:from-orange-400 hover:to-amber-300 text-black font-extrabold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <CreditCard className="w-4 h-4" aria-hidden="true" />
                  <span>Ödemeye Geç ({splitSummary.grandTotalTl.toLocaleString('tr-TR')} TL)</span>
                </button>
              </>
            )}
          </>
        )}

        {/* STEP 2: IYZICO / PAYTR MARKETPLACE SPLIT PAYMENT CHECKOUT */}
        {step === 'checkout' && (
          <form onSubmit={handleSubmitPayment} className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-zinc-300 flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                <span>256-Bit SSL · 3D Secure Pazaryeri POS</span>
              </span>
              <button
                type="button"
                onClick={() => setStep('cart')}
                className="text-xs font-semibold text-amber-500/90 hover:text-amber-400/90 cursor-pointer"
              >
                ← Sepete Dön
              </button>
            </div>

            {/* Payment Gateway Switcher (iyzico / PayTR Marketplace ready) */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                data-testid="gateway-iyzico-btn"
                onClick={() => {
                  triggerHaptic('light');
                  setPaymentGateway('iyzico');
                }}
                className={`p-3 rounded-xl border text-left cursor-pointer transition-colors ${
                  paymentGateway === 'iyzico'
                    ? 'bg-amber-700/15 border-amber-700/70 text-white'
                    : 'bg-[#101216] border-white/10 text-zinc-400'
                }`}
              >
                <p className="text-xs font-extrabold">iyzico Marketplace</p>
                <p className="text-[10px] text-zinc-400 mt-0.5">Sub-Merchant Split API</p>
              </button>

              <button
                type="button"
                data-testid="gateway-paytr-btn"
                onClick={() => {
                  triggerHaptic('light');
                  setPaymentGateway('paytr');
                }}
                className={`p-3 rounded-xl border text-left cursor-pointer transition-colors ${
                  paymentGateway === 'paytr'
                    ? 'bg-amber-700/15 border-amber-700/70 text-white'
                    : 'bg-[#101216] border-white/10 text-zinc-400'
                }`}
              >
                <p className="text-xs font-extrabold">PayTR Pazaryeri</p>
                <p className="text-[10px] text-zinc-400 mt-0.5">Otomatik IBAN Dağıtım</p>
              </button>
            </div>

            {/* Credit Card Virtual POS Fields */}
            <div className="p-3.5 rounded-2xl bg-[#101216] border border-white/10 space-y-3">
              <div className="space-y-1">
                <label htmlFor="pos-card-holder" className="text-[11px] font-medium text-zinc-400">
                  Kart Üzerindeki Ad Soyad
                </label>
                <input
                  id="pos-card-holder"
                  type="text"
                  value={cardHolder}
                  onChange={(e) => setCardHolder(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-[#0A0A0A] border border-white/12 text-xs font-semibold text-white focus:outline-none focus:border-amber-700/70"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="pos-card-number" className="text-[11px] font-medium text-zinc-400">
                  Kart Numarası
                </label>
                <input
                  id="pos-card-number"
                  type="text"
                  inputMode="numeric"
                  value={cardNumber}
                  onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
                  className="w-full h-10 px-3 rounded-xl bg-[#0A0A0A] border border-white/12 text-xs font-mono-num font-bold text-white focus:outline-none focus:border-amber-700/70"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <label htmlFor="pos-card-exp" className="text-[11px] font-medium text-zinc-400">
                    Son Kullanma (AA/YY)
                  </label>
                  <input
                    id="pos-card-exp"
                    type="text"
                    maxLength={5}
                    value={cardExpiry}
                    onChange={(e) => setCardExpiry(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-[#0A0A0A] border border-white/12 text-xs font-mono-num text-white focus:outline-none focus:border-amber-700/70"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="pos-card-cvv" className="text-[11px] font-medium text-zinc-400">
                    CVV
                  </label>
                  <input
                    id="pos-card-cvv"
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    value={cardCvv}
                    onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    className="w-full h-10 px-3 rounded-xl bg-[#0A0A0A] border border-white/12 text-xs font-mono-num text-white focus:outline-none focus:border-amber-700/70"
                  />
                </div>
              </div>
            </div>

            {/* Transparent Automatic 5% / 95% Split Payment Breakdown */}
            <div
              data-testid="checkout-split-breakdown"
              className="p-4 rounded-2xl bg-gradient-to-b from-[#1B1510] to-[#111318] border border-amber-700/70/40 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <h4 className="font-display text-xs font-extrabold text-amber-400/90 uppercase tracking-wide">
                  Otomatik %5 Komisyon Dağıtımı (Split Payment)
                </h4>
                <span className="text-[10px] font-mono-num text-emerald-400 font-bold whitespace-nowrap shrink-0">
                  {paymentGateway === 'iyzico' ? 'iyzico API' : 'PayTR API'}
                </span>
              </div>

              <div className="space-y-2 text-xs border-y border-white/10 py-3">
                <div className="flex justify-between">
                  <span className="text-zinc-300">Ürün Tutarı:</span>
                  <span
                    data-testid="split-subtotal-tl"
                    className="font-mono-num font-bold text-white"
                  >
                    {splitSummary.subtotalTl.toLocaleString('tr-TR')} TL
                  </span>
                </div>
                <div className="flex justify-between items-start gap-2">
                  <div>
                    <p className="text-emerald-300 font-semibold">Mağaza Hakedişi (%95):</p>
                    <p className="text-[10px] text-zinc-400">Otomatik mağaza IBAN&apos;ına aktarılır</p>
                  </div>
                  <span
                    data-testid="split-merchant-payout-tl"
                    className="font-mono-num font-extrabold text-emerald-400 shrink-0"
                  >
                    {splitSummary.totalMerchantPayoutTl.toLocaleString('tr-TR')} TL
                  </span>
                </div>
                <div className="flex justify-between items-start gap-2">
                  <div>
                    <p className="text-amber-400/90 font-semibold">
                      VULQ Platform Hizmet Bedeli (%5):
                    </p>
                    <p className="text-[10px] text-zinc-400">Otomatik platform hesabına aktarılır</p>
                  </div>
                  <span
                    data-testid="split-platform-fee-tl"
                    className="font-mono-num font-extrabold text-amber-500/90 shrink-0"
                  >
                    {splitSummary.platformCommissionTl.toLocaleString('tr-TR')} TL
                  </span>
                </div>
              </div>

              {/* Per-Store IBAN Split Ledger */}
              <div className="space-y-1.5">
                <p className="text-[10px] font-bold text-zinc-400 uppercase">
                  Alt Üye İşyeri (Sub-Merchant) IBAN Dağıtımı
                </p>
                {splitSummary.perStoreSplits.map((st) => (
                  <div
                    key={st.storeId}
                    className="p-2.5 rounded-xl bg-[#0A0A0A] border border-white/8 text-[11px] space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-white flex items-center gap-1 truncate">
                        <Building2 className="w-3 h-3 text-amber-400 shrink-0" />
                        <span className="truncate">{st.storeName}</span>
                      </span>
                      <span className="font-mono-num font-bold text-emerald-400 shrink-0">
                        {st.merchantPayoutTl.toLocaleString('tr-TR')} TL (%95)
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-zinc-400 font-mono-num">
                      <span className="truncate">{st.storeIban}</span>
                      <span className="text-amber-400/90 shrink-0 ml-2">
                        VULQ: {st.platformFeeTl.toLocaleString('tr-TR')} TL
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {checkoutError && (
              <p role="alert" className="text-xs text-red-400 font-medium">
                {checkoutError}
              </p>
            )}

            <button
              type="submit"
              data-testid="confirm-marketplace-payment-btn"
              className="w-full min-h-[48px] rounded-xl bg-gradient-to-r from-amber-700 to-amber-400 hover:from-orange-400 hover:to-amber-300 text-black font-extrabold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              <span>
                Ödemeyi Onayla ({splitSummary.grandTotalTl.toLocaleString('tr-TR')} TL)
              </span>
            </button>
          </form>
        )}

        {/* STEP 3: ORDER CONFIRMATION & DELIVERY CODE */}
        {step === 'confirmation' && confirmedOrder && (
          <div data-testid="order-confirmation-view" className="space-y-4">
            <div className="p-4 rounded-2xl bg-gradient-to-b from-emerald-500/18 via-[#12161B] to-[#101216] border border-emerald-500/45 text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-emerald-500/20 border border-emerald-400/50 mx-auto flex items-center justify-center text-emerald-300">
                <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <p className="text-[11px] font-bold text-emerald-300">
                  Sipariş Onaylandı · Mağaza Paneline Bildirim Gönderildi
                </p>
                <h3 className="font-display text-xl font-extrabold text-white">
                  Sipariş Onayı & Teslimat Kodu
                </h3>
                <p className="text-xs text-zinc-300">
                  {confirmedOrder.deliveryMethod === 'store_pickup'
                    ? 'Sürüş rotasında mağazaya uğradığında bu kodu/QR ekranını göstermen yeterli.'
                    : 'Siparişin hazırlanıyor; kargo teslimatında bu kodu doğrulama için kullanabilirsin.'}
                </p>
              </div>

              {/* Delivery Code + Crisp QR Matrix */}
              <div className="p-3.5 rounded-2xl bg-[#0A0A0A] border border-amber-700/70/40 flex items-center justify-between gap-3">
                <div className="text-left space-y-1 min-w-0">
                  <p className="text-[10px] font-semibold text-zinc-400 uppercase">
                    Teslimat / Teslim Alma Kodu
                  </p>
                  <p
                    data-testid="confirmed-delivery-code"
                    className="font-mono-num text-lg font-extrabold text-amber-500/90 tracking-wide"
                  >
                    {confirmedOrder.deliveryCode}
                  </p>
                  <button
                    type="button"
                    onClick={() => handleCopyCode(confirmedOrder.deliveryCode)}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-zinc-300 hover:text-white cursor-pointer"
                  >
                    {copiedCode === confirmedOrder.deliveryCode ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-400" />
                        <span className="text-emerald-400">Kopyalandı</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3 text-amber-500/90" />
                        <span>Kodu Kopyala</span>
                      </>
                    )}
                  </button>
                </div>

                {/* SVG QR Code */}
                <div className="p-1.5 rounded-xl bg-white shrink-0">
                  <svg
                    viewBox={`0 0 ${confirmationQr.length} ${confirmationQr.length}`}
                    className="w-16 h-16"
                    aria-label="Sipariş Teslimat QR Kodu"
                  >
                    {confirmationQr.map((row, rIdx) =>
                      row.map((cell, cIdx) =>
                        cell ? (
                          <rect
                            key={`${rIdx}-${cIdx}`}
                            x={cIdx}
                            y={rIdx}
                            width={1}
                            height={1}
                            fill="#0A0A0A"
                          />
                        ) : null
                      )
                    )}
                  </svg>
                </div>
              </div>
            </div>

            {/* Split Receipt Summary */}
            <div className="p-3.5 rounded-2xl bg-[#101216] border border-white/10 space-y-2 text-xs">
              <div className="flex justify-between text-zinc-400">
                <span>Sipariş No / POS Ref</span>
                <span className="font-mono-num text-zinc-200">
                  {confirmedOrder.orderNumber} · {confirmedOrder.gatewayTransactionRef}
                </span>
              </div>
              <div className="flex justify-between text-zinc-300">
                <span>Ürün Tutarı</span>
                <span className="font-mono-num font-bold text-white">
                  {confirmedOrder.splitSummary.subtotalTl.toLocaleString('tr-TR')} TL
                </span>
              </div>
              <div className="flex justify-between text-emerald-300">
                <span>Mağaza Hakedişi (%95 → IBAN)</span>
                <span className="font-mono-num font-bold">
                  {confirmedOrder.splitSummary.totalMerchantPayoutTl.toLocaleString('tr-TR')} TL
                </span>
              </div>
              <div className="flex justify-between text-amber-400/90">
                <span>VULQ Platform Hizmet Bedeli (%5)</span>
                <span className="font-mono-num font-bold">
                  {confirmedOrder.splitSummary.platformCommissionTl.toLocaleString('tr-TR')} TL
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2">
              <button
                type="button"
                data-testid="goto-merchant-orders-from-confirm"
                onClick={() => {
                  triggerHaptic('medium');
                  onClose();
                  onOpenMerchantOrders();
                }}
                className="w-full min-h-[44px] rounded-xl bg-amber-700 hover:bg-amber-600 text-black font-extrabold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Store className="w-4 h-4" aria-hidden="true" />
                <span>Mağaza Panelinde Yeni Sipariş Bildirimini Gör</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="w-full min-h-[40px] rounded-xl bg-[#1A1D24] hover:bg-[#232732] text-zinc-200 font-semibold text-xs cursor-pointer"
              >
                Alışverişe Devam Et
              </button>
            </div>
          </div>
        )}

        {/* STEP 4: RIDER ORDER HISTORY */}
        {step === 'orders' && (
          <div className="space-y-3">
            {orders.length === 0 ? (
              <div className="py-8 text-center rounded-2xl bg-[#101216] border border-white/8 text-xs text-zinc-400">
                Henüz tamamlanmış ekipman siparişin yok.
              </div>
            ) : (
              orders.map((ord) => (
                <article
                  key={ord.id}
                  className="p-3.5 rounded-2xl bg-[#101216] border border-white/10 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="font-mono-num text-xs font-extrabold text-amber-500/90">
                        {ord.deliveryCode}
                      </p>
                      <p className="text-[11px] text-zinc-400">
                        {ord.orderNumber} · {ord.createdAt} ·{' '}
                        {ord.deliveryMethod === 'store_pickup' ? 'Mağazadan Teslim' : 'Kargo'}
                      </p>
                    </div>
                    <span className="px-2 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-[10px] font-bold text-emerald-300">
                      {ord.status}
                    </span>
                  </div>

                  <div className="space-y-1 border-y border-white/8 py-2">
                    {ord.items.map((it) => (
                      <div key={it.id} className="flex justify-between gap-2 text-xs">
                        <span className="text-zinc-200 truncate">
                          {it.quantity}× {it.productName} ({it.size}, {it.color})
                        </span>
                        <span className="font-mono-num text-zinc-300 shrink-0">
                          {(it.unitPriceTl * it.quantity).toLocaleString('tr-TR')} TL
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-zinc-400 inline-flex items-center gap-1">
                      <Package className="w-3.5 h-3.5 text-amber-400" />
                      <span>
                        Mağaza %95:{' '}
                        <strong className="text-emerald-300 font-mono-num">
                          {ord.splitSummary.totalMerchantPayoutTl.toLocaleString('tr-TR')} TL
                        </strong>
                      </span>
                    </span>
                    <span className="font-mono-num text-amber-400/90 font-bold">
                      VULQ %5: {ord.splitSummary.platformCommissionTl.toLocaleString('tr-TR')} TL
                    </span>
                  </div>
                </article>
              ))
            )}
          </div>
        )}
      </div>
    </BottomSheet>
  );
}
