import React from 'react';
import { ShieldCheck, X, Sparkles, Coins, HeartHandshake } from 'lucide-react';

interface TermsOfServiceModalProps {
  open: boolean;
  onClose: () => void;
}

export const TermsOfServiceModal: React.FC<TermsOfServiceModalProps> = ({ open, onClose }) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/85 backdrop-blur-sm p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="tos-modal-title"
    >
      <div
        className="relative w-full max-w-md rounded-2xl border-2 border-[#d4af37]/80 bg-gradient-to-b from-[#1e1218] via-[#130c10] to-[#0b0709] text-[#f5ecd7] shadow-[0_0_50px_rgba(212,175,55,0.3)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top gold bar */}
        <div className="h-1.5 w-full bg-gradient-to-r from-[#8b6914] via-[#f9df7b] to-[#8b6914]" />

        <div className="flex items-center justify-between px-5 py-4 border-b border-[#d4af37]/25 bg-black/30">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-full border border-[#d4af37]/60 bg-[#d4af37]/15 text-[#f9df7b]">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 id="tos-modal-title" className="text-base font-extrabold tracking-wide text-[#f9df7b] uppercase">
                Terms &amp; Entertainment Policy
              </h2>
              <p className="text-[11px] text-[#cbb88b]/80">
                Please read before entering Modesty Match 3
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/5 text-[#e8d9b5] hover:bg-white/15 hover:text-white transition"
            aria-label="Close Terms of Service"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[65vh] overflow-y-auto px-5 py-4 space-y-3.5 text-sm leading-relaxed text-[#ece1c8]">
          <div className="rounded-xl border border-[#d4af37]/30 bg-[#d4af37]/10 p-3 text-xs text-[#f9df7b] font-semibold">
            All credits are non-redeemable digital entertainment tokens with zero cash value.
          </div>

          <div className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3">
            <Sparkles className="h-5 w-5 text-[#f9df7b] shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-white text-xs uppercase tracking-wider mb-1">
                1. Digital Entertainment Only
              </p>
              <p className="text-xs text-[#d6c9ae]">
                Spins on the slot cabinet unlock digital entertainment content only, including creator portraits, stage previews, and level videos. No real-money prizes, wagering, or gambling payouts are offered.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3">
            <Coins className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-white text-xs uppercase tracking-wider mb-1">
                2. Zero Cash Value Credits ($1 = 1,000 Credits)
              </p>
              <p className="text-xs text-[#d6c9ae]">
                Purchased and bonus credits can never be cashed out, withdrawn, transferred to another player, or redeemed for money, goods, or services. All credit purchases are final digital entertainment sales.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3">
            <HeartHandshake className="h-5 w-5 text-sky-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-white text-xs uppercase tracking-wider mb-1">
                3. Voluntary Creator Tips
              </p>
              <p className="text-xs text-[#d6c9ae]">
                All creator tips sent via Cash App, Venmo, or PayPal are voluntary peer-to-peer transfers directly from supporter to creator and are separate from in-app entertainment credits.
              </p>
            </div>
          </div>

          <p className="text-[11px] text-[#cbb88b]/70 pt-1">
            By continuing to use Modesty Match 3, you confirm you are at least 18 years old and agree to use this experience strictly for digital entertainment.
          </p>
        </div>

        <div className="px-5 py-3.5 border-t border-[#d4af37]/25 bg-black/40">
          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-xl bg-gradient-to-b from-[#f7dc7a] via-[#d4af37] to-[#9d7a16] py-2.5 text-sm font-black tracking-wide text-[#1a1204] shadow-[0_4px_16px_rgba(212,175,55,0.35)] hover:brightness-110 active:scale-[0.98] transition"
          >
            I UNDERSTAND
          </button>
        </div>
      </div>
    </div>
  );
};
