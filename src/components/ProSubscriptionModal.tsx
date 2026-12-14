import { useMemo, useState } from 'react';
import {
  Check,
  Coffee,
  Copy,
  Crown,
  Gauge,
  Lock,
  Map as MapIcon,
  ShieldOff,
  Sparkles,
  Unlock,
  Users,
} from 'lucide-react';
import type { TranslationDictionary } from '../i18n/translations';
import { triggerHaptic } from '../lib/nativeDevice';
import type { ProPlanId, UserProfile } from '../types/motorota';
import { buildProTeamInviteLink, getProPricingForLanguage } from '../utils/motorotaLogic';
import { BottomSheet } from './BottomSheet';

interface ProSubscriptionModalProps {
  user: UserProfile;
  t: TranslationDictionary;
  onTogglePro: (active: boolean, plan: ProPlanId) => void;
  onClose: () => void;
}

export function ProSubscriptionModal({
  user,
  t,
  onTogglePro,
  onClose,
}: ProSubscriptionModalProps) {
  const [plan, setPlan] = useState<ProPlanId>(user.proPlan ?? 'yearly');
  const [copiedInvite, setCopiedInvite] = useState(false);

  const pricing = useMemo(
    () => getProPricingForLanguage(user.language),
    [user.language]
  );

  const inviteLink = useMemo(
    () => buildProTeamInviteLink(user.username),
    [user.username]
  );

  const features = [
    {
      icon: MapIcon,
      title: 'Çevrimdışı (Offline) Haritalar',
      desc: 'Dağ geçitlerinde internet çekmese bile çalışan kesintisiz çevrimdışı harita ve GPS.',
    },
    {
      icon: Gauge,
      title: 'Canlı Yatış Açısı (Lean Angle) ve Hız Telemetrisi',
      desc: 'Viraj performansı için anlık sağ/sol yatış derecesi ve hız eğrisi kaydı.',
    },
    {
      icon: Sparkles,
      title: 'Gizli Viraj Rotaları ve Sıfır Reklam',
      desc: 'Sadece Pro üyelere açık gizli viraj rotaları, öncelikli kontenjan ve reklamsız sürüş.',
    },
  ];

  async function handleCopyTeamInvite(e: React.MouseEvent) {
    e.stopPropagation();
    triggerHaptic('success');
    try {
      await navigator.clipboard.writeText(inviteLink);
    } catch {
      // Clipboard fallback in restricted iframes
    }
    setCopiedInvite(true);
    window.setTimeout(() => setCopiedInvite(false), 2600);
  }

  const activePlanSummary =
    plan === 'yearly'
      ? `${pricing.yearly.title} (${pricing.yearly.priceDisplay} ${pricing.yearly.periodLabel})`
      : plan === 'team'
        ? `${pricing.team.title} (${pricing.team.priceDisplay} ${pricing.team.periodLabel})`
        : `${pricing.monthly.title} (${pricing.monthly.priceDisplay} ${pricing.monthly.periodLabel})`;

  return (
    <BottomSheet
      ariaLabel="VULQ PRO Abonelik"
      title={pricing.headline}
      subtitle={
        user.isPro
          ? `VULQ PRO Aktif · ${activePlanSummary}`
          : pricing.subheadline
      }
      onClose={onClose}
      maxHeightClass="max-h-[94dvh]"
      maxWidthClass="max-w-[540px]"
      footer={
        user.isPro ? (
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => {
                triggerHaptic('success');
                onTogglePro(true, plan);
                onClose();
              }}
              className="w-full h-11 rounded-2xl bg-gradient-to-r from-amber-700 to-amber-500 text-black font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Check className="w-4 h-4" aria-hidden="true" />
              <span>Seçili Paketi Güncelle ({activePlanSummary})</span>
            </button>
            <button
              type="button"
              onClick={() => {
                triggerHaptic('medium');
                onTogglePro(false, plan);
                onClose();
              }}
              className="w-full h-10 rounded-xl bg-[#1F232B] border border-white/12 text-zinc-300 font-semibold text-xs cursor-pointer"
            >
              {t.deactivateProTest}
            </button>
          </div>
        ) : (
          <button
            type="button"
            data-testid="pro-activate-test-btn"
            onClick={() => {
              triggerHaptic('success');
              onTogglePro(true, plan);
              onClose();
            }}
            className="w-full h-12 rounded-2xl bg-gradient-to-r from-amber-700 to-amber-400 hover:from-orange-400 hover:to-amber-300 text-black font-extrabold text-sm inline-flex items-center justify-center gap-2 shadow-lg shadow-orange-500/20 cursor-pointer"
          >
            <Check className="w-4 h-4" aria-hidden="true" />
            <span>{t.activateProTest}</span>
          </button>
        )
      }
    >
      <div className="p-4 space-y-4">
        {/* Top Conversion Strip */}
        <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-amber-700/15 via-amber-500/10 to-transparent border border-amber-700/70/30">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-amber-400/90">
            <Coffee className="w-4 h-4 text-amber-500/90 shrink-0" aria-hidden="true" />
            <span>Sürümden Kazandıran Erişilebilir Pro</span>
          </div>
          <span
            data-testid="pro-currency-badge"
            className="px-2 py-0.5 rounded-md bg-[#0B0C0E] border border-white/12 font-mono-num text-[11px] font-bold text-amber-400/90 shrink-0"
          >
            {pricing.currencyCode} ({pricing.currencySymbol})
          </span>
        </div>

        {/* 1. MONTHLY & YEARLY (MOST POPULAR) GRID */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Aylık Pro */}
          <button
            type="button"
            data-testid="pro-plan-monthly"
            onClick={() => {
              triggerHaptic('light');
              setPlan('monthly');
            }}
            className={`p-4 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-2 ${
              plan === 'monthly'
                ? 'bg-amber-700/14 border-amber-700/70 text-white shadow-[0_0_24px_rgba(249,115,22,0.16)]'
                : 'bg-[#0E1013] border-white/10 text-zinc-300 hover:border-white/25'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-zinc-300">{pricing.monthly.title}</p>
              <span
                className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                  plan === 'monthly'
                    ? 'bg-amber-700 text-black'
                    : 'border border-white/20'
                }`}
              >
                {plan === 'monthly' && <Check className="w-3 h-3" />}
              </span>
            </div>
            <div>
              <p className="font-mono-num text-2xl font-extrabold text-white tracking-tight">
                {pricing.monthly.priceDisplay}
              </p>
              <p className="text-xs text-zinc-400 mt-0.5">{pricing.monthly.periodLabel}</p>
            </div>
            <p className="text-[11px] text-zinc-500">
              İstediğin zaman tek tıkla iptal et.
            </p>
          </button>

          {/* Yıllık Pro — En Popüler */}
          <button
            type="button"
            data-testid="pro-plan-yearly"
            onClick={() => {
              triggerHaptic('light');
              setPlan('yearly');
            }}
            className={`relative p-4 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-2 ${
              plan === 'yearly'
                ? 'bg-gradient-to-b from-amber-700/20 to-[#14120F] border-amber-400 text-white shadow-[0_0_28px_rgba(245,158,11,0.2)]'
                : 'bg-[#121317] border-amber-500/40 text-zinc-200 hover:border-amber-400/70'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-gradient-to-r from-amber-700 to-amber-400 text-black text-[10px] font-extrabold uppercase tracking-wide">
                <Crown className="w-3 h-3" aria-hidden="true" />
                {pricing.yearly.popularBadge}
              </span>
              <span
                className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                  plan === 'yearly'
                    ? 'bg-amber-400 text-black'
                    : 'border border-amber-400/40'
                }`}
              >
                {plan === 'yearly' && <Check className="w-3 h-3" />}
              </span>
            </div>

            <div>
              <p className="text-xs font-semibold text-amber-400/90">{pricing.yearly.title}</p>
              <p className="font-mono-num text-2xl font-extrabold text-white tracking-tight mt-0.5">
                {pricing.yearly.priceDisplay}{' '}
                <span className="text-xs font-normal text-zinc-400">
                  {pricing.yearly.periodLabel}
                </span>
              </p>
            </div>

            <div className="px-2.5 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-[11px] font-bold text-emerald-300 leading-snug">
              {pricing.yearly.savingsBadge}
            </div>
          </button>
        </div>

        {/* 2. NEW CREW PACK (4 RIDERS) CARD + INVITE LINK COPY */}
        <div
          role="button"
          tabIndex={0}
          data-testid="pro-plan-team"
          onClick={() => {
            triggerHaptic('light');
            setPlan('team');
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              triggerHaptic('light');
              setPlan('team');
            }
          }}
          className={`p-4 rounded-2xl border text-left transition-all cursor-pointer space-y-3 ${
            plan === 'team'
              ? 'bg-gradient-to-r from-sky-500/16 via-[#141922] to-orange-500/12 border-sky-400 text-white shadow-[0_0_24px_rgba(56,189,248,0.16)]'
              : 'bg-[#101319] border-sky-500/35 text-zinc-200 hover:border-sky-400/65'
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-300">
                <Users className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{pricing.team.title}</span>
              </div>
              <p className="text-xs text-zinc-300 leading-relaxed">
                {pricing.team.description}
              </p>
            </div>

            <div className="text-right shrink-0">
              <p className="font-mono-num text-xl font-extrabold text-white">
                {pricing.team.priceDisplay}
              </p>
              <p className="text-[11px] text-zinc-400">{pricing.team.periodLabel}</p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-white/8">
            <span className="font-mono-num text-[11px] text-zinc-400 truncate">
              {inviteLink}
            </span>
            <button
              type="button"
              data-testid="copy-team-invite-btn"
              onClick={handleCopyTeamInvite}
              className={`min-h-[38px] px-3.5 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0 ${
                copiedInvite
                  ? 'bg-emerald-500 text-black'
                  : 'bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/45 text-sky-200'
              }`}
            >
              {copiedInvite ? (
                <>
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{pricing.team.copiedLabel}</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{pricing.team.inviteButtonLabel}</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* 3. PRO ADVANTAGES LIST */}
        <div className="divide-y divide-white/8 rounded-2xl bg-[#0E1013] border border-white/8">
          {features.map((feat) => {
            const Icon = feat.icon;
            return (
              <div key={feat.title} className="p-3.5 flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-[#181B21] flex items-center justify-center shrink-0 mt-0.5">
                    <Icon className="w-4 h-4 text-amber-500/90" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white">{feat.title}</p>
                    <p className="text-xs text-zinc-400 mt-0.5 leading-relaxed">{feat.desc}</p>
                  </div>
                </div>
                <div className="shrink-0 mt-1">
                  {user.isPro ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-400">
                      <Unlock className="w-3.5 h-3.5" aria-hidden="true" />
                      Açık
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-zinc-500">
                      <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                      Kilitli
                    </span>
                  )}
                </div>
              </div>
            );
          })}
          <div className="px-3.5 py-2.5 flex items-center gap-2 text-[11px] text-zinc-400">
            <ShieldOff className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
            <span>%100 reklamsız native sürüş deneyimi · Tüm dillerde anlık kur uyumu</span>
          </div>
        </div>
      </div>
    </BottomSheet>
  );
}
