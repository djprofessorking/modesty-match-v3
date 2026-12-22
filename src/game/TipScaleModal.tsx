import React, { useMemo, useRef, useState } from 'react';
import { CheckCircle2, Coins, ExternalLink, Sparkles, X } from 'lucide-react';
import { audioManager } from './audio';
import {
  normalizeTipUrl,
  type CreatorIntegrations,
  type TipActivityItem,
} from './creatorConfigStore';

interface TipScaleModalProps {
  creatorName?: string;
  playerCredits: number;
  integrations: CreatorIntegrations;
  onSendTip: (amount: number, note: string, provider: TipActivityItem['provider']) => void;
  onClose: () => void;
}

const TIP_STOPS = [5, 10, 25, 50, 100, 250, 500, 1000] as const;
const QUICK_PRESETS = [5, 10, 25, 50, 100, 250, 500] as const;
const CREDITS_PER_DOLLAR = 1000;
const GLOSSY_DOLLAR_ICON = '/assets/aistudio/Screenshot_2026-10-29_200545_511560a7.png';

function sliderToAmount(sliderVal: number): number {
  const clamped = Math.max(0, Math.min(100, sliderVal));
  const segments = TIP_STOPS.length - 1;
  const scaled = (clamped / 100) * segments;
  const idx = Math.min(segments - 1, Math.floor(scaled));
  const frac = scaled - idx;
  const low = TIP_STOPS[idx];
  const high = TIP_STOPS[idx + 1];
  const raw = low + (high - low) * frac;
  if (raw < 25) return Math.round(raw);
  if (raw < 100) return Math.round(raw / 5) * 5;
  if (raw < 500) return Math.round(raw / 10) * 10;
  return Math.round(raw / 25) * 25;
}

function amountToSlider(amount: number): number {
  const clamped = Math.max(TIP_STOPS[0], Math.min(TIP_STOPS[TIP_STOPS.length - 1], amount));
  const segments = TIP_STOPS.length - 1;
  for (let i = 0; i < segments; i++) {
    const low = TIP_STOPS[i];
    const high = TIP_STOPS[i + 1];
    if (clamped >= low && clamped <= high) {
      const frac = (clamped - low) / (high - low);
      return ((i + frac) / segments) * 100;
    }
  }
  return 100;
}

export const TipScaleModal: React.FC<TipScaleModalProps> = ({
  creatorName = 'Maya',
  playerCredits,
  integrations,
  onSendTip,
  onClose,
}) => {
  const [sliderPos, setSliderPos] = useState<number>(() => amountToSlider(25));
  const [note, setNote] = useState('');
  const [sentReceipt, setSentReceipt] = useState<{
    amount: number;
    credits: number;
    provider: TipActivityItem['provider'];
  } | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);

  const amount = useMemo(() => sliderToAmount(sliderPos), [sliderPos]);
  const creditValue = amount * CREDITS_PER_DOLLAR;

  const cashAppUrl = normalizeTipUrl('cashapp', integrations.cashAppInput);
  const venmoUrl = normalizeTipUrl('venmo', integrations.venmoInput);
  const paypalUrl = normalizeTipUrl('paypal', integrations.paypalInput);
  const hasExternalLinks = Boolean(cashAppUrl || venmoUrl || paypalUrl);

  const updateFromClientX = (clientX: number) => {
    const track = trackRef.current;
    if (!track) return;
    const rect = track.getBoundingClientRect();
    if (rect.width <= 0) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setSliderPos(Math.max(0, Math.min(100, pct)));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    draggingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateFromClientX(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    updateFromClientX(e.clientX);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    audioManager.playSfx('tap', 0.35);
  };

  const handlePresetClick = (preset: number) => {
    audioManager.playSfx('tap', 0.4);
    setSliderPos(amountToSlider(preset));
  };

  const handleConfirmTip = (provider: TipActivityItem['provider'] = 'Credits') => {
    audioManager.playSfx('match', 0.8);
    onSendTip(amount, note.trim() || `Sent a $${amount} tip during gameplay!`, provider);
    setSentReceipt({ amount, credits: creditValue, provider });
  };

  const amountLabel = amount >= 500 ? `$${amount}${amount === 1000 ? '+' : ''}` : `$${amount}`;

  return (
    <div
      className="absolute inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-3"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[360px] rounded-3xl bg-gradient-to-b from-[#134074] via-[#0B2545] to-[#081C38] border-2 border-[#FFD60A]/75 shadow-[0_24px_70px_rgba(4,12,28,0.92)] p-4 text-white space-y-3.5"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-full overflow-hidden shrink-0 ring-2 ring-[#00D632] shadow-[0_0_16px_rgba(0,214,50,0.55)] bg-[#081C38]">
              <img
                src={GLOSSY_DOLLAR_ICON}
                alt="Tip"
                className="w-full h-full object-cover block"
              />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-black uppercase tracking-wider text-[#FFD60A]">
                SEND A TIP
              </h3>
              <p className="text-[10px] text-white/75 truncate">
                Direct to {creatorName}&apos;s Backstage balance
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close tip panel"
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-[#FFD60A] flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Live Credit Balance Bar */}
        <div className="flex items-center justify-between rounded-xl bg-[#06142A]/80 border border-[#00D632]/45 px-3 py-2">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-white/90">
            <Coins className="w-3.5 h-3.5 text-[#FFD60A]" />
            <span>Credit Balance</span>
          </div>
          <span className="text-xs font-black text-[#00D632] tabular-nums">
            {playerCredits.toLocaleString()} Credits
          </span>
        </div>

        {sentReceipt ? (
          <div className="py-4 text-center space-y-3">
            <div className="w-14 h-14 rounded-full bg-[#10B981]/20 border-2 border-[#4ADE80] flex items-center justify-center mx-auto text-[#4ADE80]">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <div className="space-y-1">
              <p className="text-base font-black uppercase text-white">
                ${sentReceipt.amount} Tip Sent!
              </p>
              <p className="text-xs text-white/75">
                Added to {creatorName}&apos;s Backstage feed ({sentReceipt.credits.toLocaleString()} credits ·{' '}
                {sentReceipt.provider}).
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-full h-11 rounded-xl bg-gradient-to-r from-[#FFC300] via-[#FFD60A] to-[#FFC300] text-[#081C38] text-xs font-black uppercase tracking-wider cursor-pointer"
            >
              Resume Game
            </button>
          </div>
        ) : (
          <>
            {/* Live Dollar & Credit Value Display */}
            <div className="rounded-2xl bg-[radial-gradient(circle_at_50%_0%,rgba(0,214,50,0.22),rgba(6,20,42,0.8)_72%)] border border-[#FFD60A]/45 py-3 px-4 text-center">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#FFD60A]">
                Slide To Scale Tip
              </p>
              <p className="mt-0.5 text-4xl font-black leading-none tabular-nums bg-gradient-to-b from-[#FFFFFF] via-[#A7F3D0] to-[#00D632] bg-clip-text text-transparent drop-shadow-[0_2px_12px_rgba(0,214,50,0.5)]">
                {amountLabel}
              </p>
              <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-[#FFD60A] tabular-nums">
                <Sparkles className="w-3 h-3" />
                <span>{creditValue.toLocaleString()} Credits Value</span>
              </p>
            </div>

            {/* Smooth Finger / Touch Horizontal Drag Slider */}
            <div className="space-y-1.5 px-1">
              <div
                ref={trackRef}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                role="slider"
                tabIndex={0}
                aria-label="Slide to select tip amount"
                aria-valuemin={5}
                aria-valuemax={1000}
                aria-valuenow={amount}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
                    setSliderPos((p) => Math.min(100, p + 6));
                  } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
                    setSliderPos((p) => Math.max(0, p - 6));
                  }
                }}
                className="relative h-11 flex items-center cursor-pointer touch-none select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00D632] rounded-full"
              >
                {/* Background track */}
                <div className="relative w-full h-4 rounded-full bg-[#06142A] border border-[#FFD60A]/50 overflow-hidden shadow-inner">
                  {/* Dynamic Gradient Fill */}
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#00A827] via-[#00D632] to-[#FFD60A]"
                    style={{ width: `${sliderPos}%` }}
                  />
                </div>

                {/* Glossy Green Thumb */}
                <div
                  className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-9 h-9 rounded-full overflow-hidden ring-2 ring-[#FFD60A] shadow-[0_0_20px_rgba(0,214,50,0.85)] pointer-events-none bg-[#081C38]"
                  style={{ left: `${sliderPos}%` }}
                >
                  <img
                    src={GLOSSY_DOLLAR_ICON}
                    alt=""
                    aria-hidden="true"
                    className="w-full h-full object-cover block"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between text-[9px] font-bold text-white/75 tabular-nums px-0.5">
                <span>$5</span>
                <span>$25</span>
                <span>$100</span>
                <span>$250</span>
                <span>$500+</span>
              </div>
            </div>

            {/* Quick-Tap Preset Pills */}
            <div className="grid grid-cols-4 gap-1.5">
              {QUICK_PRESETS.map((preset) => {
                const selected = amount === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => handlePresetClick(preset)}
                    className={`h-8 rounded-lg text-[11px] font-black tabular-nums cursor-pointer transition-colors border ${
                      selected
                        ? 'bg-[#00D632] border-[#86EFAC] text-[#052E16] shadow-[0_0_14px_rgba(0,214,50,0.55)]'
                        : 'bg-[#06142A]/70 border-[#FFD60A]/35 text-[#FFD60A] hover:bg-[#134074]'
                    }`}
                  >
                    ${preset}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => handlePresetClick(1000)}
                className={`h-8 rounded-lg text-[11px] font-black tabular-nums cursor-pointer transition-colors border ${
                  amount >= 1000
                    ? 'bg-[#FFD60A] border-[#FFF3B0] text-[#081C38] shadow-[0_0_14px_rgba(255,214,10,0.55)]'
                    : 'bg-[#06142A]/70 border-[#FFD60A]/35 text-[#FFD60A] hover:bg-[#134074]'
                }`}
              >
                $1K+
              </button>
            </div>

            {/* Optional Note */}
            <input
              type="text"
              maxLength={80}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Add a note for Maya (optional)..."
              className="w-full h-9 px-3 rounded-xl bg-[#06142A]/85 border border-[#FFD60A]/30 text-xs text-white placeholder:text-white/45 focus:outline-none focus:border-[#00D632]"
            />

            {/* Primary Tip Checkout Button */}
            <button
              type="button"
              onClick={() => handleConfirmTip('Credits')}
              className="w-full h-12 rounded-xl bg-gradient-to-b from-[#33EE5E] via-[#00D632] to-[#009E25] hover:brightness-110 border border-[#A7F3D0]/80 text-[#052E16] text-xs sm:text-sm font-black uppercase tracking-wider shadow-[0_8px_24px_rgba(0,214,50,0.5),inset_0_1px_0_rgba(255,255,255,0.45)] cursor-pointer transition-transform active:scale-[0.98]"
            >
              SEND {amountLabel} TIP NOW
            </button>

            {/* Optional External Payment Links configured in Admin Studio */}
            {hasExternalLinks && (
              <div className="pt-1 border-t border-white/10 space-y-1.5">
                <p className="text-[9px] font-bold uppercase tracking-wider text-white/50 text-center">
                  Or tip directly via
                </p>
                <div className="flex items-center justify-center gap-1.5 flex-wrap">
                  {cashAppUrl && (
                    <a
                      href={cashAppUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() =>
                        onSendTip(
                          amount,
                          note.trim() || `Sent $${amount} via Cash App`,
                          'Cash App'
                        )
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#00D632]/15 hover:bg-[#00D632]/25 border border-[#00D632]/50 text-[#4ADE80] text-[10px] font-bold cursor-pointer"
                    >
                      <span>Cash App</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                  {venmoUrl && (
                    <a
                      href={venmoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() =>
                        onSendTip(amount, note.trim() || `Sent $${amount} via Venmo`, 'Venmo')
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#38BDF8]/15 hover:bg-[#38BDF8]/25 border border-[#38BDF8]/50 text-[#7DD3FC] text-[10px] font-bold cursor-pointer"
                    >
                      <span>Venmo</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                  {paypalUrl && (
                    <a
                      href={paypalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() =>
                        onSendTip(amount, note.trim() || `Sent $${amount} via PayPal`, 'PayPal')
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#FFC439]/15 hover:bg-[#FFC439]/25 border border-[#FFC439]/50 text-[#FCD34D] text-[10px] font-bold cursor-pointer"
                    >
                      <span>PayPal</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
