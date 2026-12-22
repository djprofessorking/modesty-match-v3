import React, { useState } from 'react';
import { X, CreditCard, Sparkles, CheckCircle2, ExternalLink } from 'lucide-react';
import { TermsOfServiceModal } from './TermsOfServiceModal';

interface AddCreditsModalProps {
  open: boolean;
  onClose: () => void;
  currentBalanceDollars: number;
  paypalUrl?: string;
  onAddCredits: (credits: number) => void;
}

const CREDIT_PACKS = [
  { dollars: 5, credits: 5000, label: 'Starter' },
  { dollars: 10, credits: 10000, label: 'Lounge' },
  { dollars: 20, credits: 20000, label: 'Most Popular', featured: true },
  { dollars: 50, credits: 50000, label: 'VIP Stack' },
];

export const AddCreditsModal: React.FC<AddCreditsModalProps> = ({
  open,
  onClose,
  currentBalanceDollars,
  paypalUrl,
  onAddCredits,
}) => {
  const [selectedCredits, setSelectedCredits] = useState<number>(20000);
  const [showTos, setShowTos] = useState(false);
  const [justAdded, setJustAdded] = useState<number | null>(null);

  if (!open) return null;

  const selectedPack = CREDIT_PACKS.find((p) => p.credits === selectedCredits) || CREDIT_PACKS[2];
  const currentCredits = Math.round(currentBalanceDollars * 1000);

  const normalizedPaypalUrl = (() => {
    const raw = (paypalUrl || '').trim();
    if (!raw) return 'https://www.paypal.com/paypalme';
    if (/^https?:\/\//i.test(raw)) return raw;
    if (raw.includes('paypal.me') || raw.includes('paypal.com')) return `https://${raw}`;
    const cleaned = raw.replace(/^@/, '');
    return `https://www.paypal.com/paypalme/${encodeURIComponent(cleaned)}/${selectedPack.dollars}`;
  })();

  const autoReturnHint = (() => {
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('addcredits', String(selectedPack.credits));
      return url.toString();
    } catch {
      return `?addcredits=${selectedPack.credits}`;
    }
  })();

  const handleManualAdd = () => {
    onAddCredits(selectedPack.credits);
    setJustAdded(selectedPack.credits);
    window.setTimeout(() => {
      setJustAdded(null);
      onClose();
    }, 900);
  };

  return (
    <>
      <div
        className="fixed inset-0 z-[110] flex items-center justify-center bg-black/85 backdrop-blur-sm p-4"
        onClick={onClose}
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-credits-title"
      >
        <div
          className="relative w-full max-w-md rounded-2xl border-2 border-[#d4af37]/80 bg-gradient-to-b from-[#172420] via-[#0e1714] to-[#080d0b] text-[#f5ecd7] shadow-[0_0_55px_rgba(16,185,129,0.28)] overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="h-1.5 w-full bg-gradient-to-r from-[#0e7490] via-[#f9df7b] to-[#10b981]" />

          {/* Header */}
          <div className="flex items-center justify-between px-5 py-4 border-b border-[#d4af37]/25 bg-black/35">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-full border border-[#f9df7b]/60 bg-gradient-to-br from-[#0284c7] to-[#0369a1] text-white shadow">
                <CreditCard className="h-5 w-5" />
              </div>
              <div>
                <h2 id="add-credits-title" className="text-base font-black tracking-wide text-[#f9df7b] uppercase">
                  Add Credits
                </h2>
                <p className="text-[11px] text-emerald-300/90 font-semibold">
                  $1.00 = 1,000 Credits • PayPal / Visa Gift Card
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/5 text-[#e8d9b5] hover:bg-white/15 transition"
              aria-label="Close Add Credits"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="px-5 py-4 space-y-4">
            {/* Current Balance */}
            <div className="flex items-center justify-between rounded-xl border border-emerald-400/35 bg-emerald-950/50 px-4 py-2.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-200/80">
                Current Balance
              </span>
              <span className="font-mono text-sm font-black text-emerald-300 tabular-nums">
                {currentCredits.toLocaleString()} Credits (${currentBalanceDollars.toFixed(2)})
              </span>
            </div>

            {/* Credit Pack Tiers */}
            <div className="grid grid-cols-2 gap-2.5">
              {CREDIT_PACKS.map((pack) => {
                const isSelected = pack.credits === selectedCredits;
                return (
                  <button
                    key={pack.credits}
                    type="button"
                    onClick={() => setSelectedCredits(pack.credits)}
                    className={`relative rounded-xl border p-3 text-left transition ${
                      isSelected
                        ? 'border-[#f9df7b] bg-gradient-to-b from-[#d4af37]/25 to-[#d4af37]/10 shadow-[0_0_20px_rgba(249,223,123,0.22)]'
                        : 'border-white/15 bg-white/[0.04] hover:border-[#d4af37]/50'
                    }`}
                  >
                    {pack.featured && (
                      <span className="absolute -top-2 right-2 rounded-full bg-gradient-to-r from-[#f7dc7a] to-[#d4af37] px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-[#1a1204] shadow">
                        Best Value
                      </span>
                    )}
                    <div className="text-lg font-black text-white tabular-nums">
                      ${pack.dollars.toFixed(2)}
                    </div>
                    <div className="text-xs font-extrabold text-[#f9df7b] tabular-nums">
                      {pack.credits.toLocaleString()} Credits
                    </div>
                    <div className="text-[10px] text-[#cbb88b]/75 mt-0.5">{pack.label}</div>
                  </button>
                );
              })}
            </div>

            {/* Primary PayPal Checkout Button */}
            <div className="space-y-2.5">
              <a
                href={normalizedPaypalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#009cde] to-[#005ea6] py-3 px-4 text-sm font-black tracking-wide text-white shadow-[0_4px_20px_rgba(0,112,186,0.45)] hover:brightness-110 active:scale-[0.98] transition"
              >
                <Sparkles className="h-4 w-4 text-[#f9df7b]" />
                <span>
                  Pay ${selectedPack.dollars.toFixed(2)} for {selectedPack.credits.toLocaleString()} Credits (PayPal / Visa)
                </span>
                <ExternalLink className="h-3.5 w-3.5 opacity-80" />
              </a>

              {/* Terms of Service link & exact required notice directly underneath PayPal button */}
              <p className="text-center text-[11px] leading-snug text-[#d6c9ae]/85 px-1">
                All credits are non-redeemable digital entertainment tokens with zero cash value.{' '}
                <button
                  type="button"
                  onClick={() => setShowTos(true)}
                  className="font-bold text-[#f9df7b] underline underline-offset-2 hover:text-white transition"
                >
                  Terms of Service
                </button>
              </p>
            </div>

            {/* Quick Manual Test Top-Up Button */}
            <button
              type="button"
              onClick={handleManualAdd}
              disabled={justAdded !== null}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-400/50 bg-emerald-600/20 py-2.5 px-4 text-xs font-extrabold uppercase tracking-wider text-emerald-200 hover:bg-emerald-600/35 active:scale-[0.98] transition disabled:opacity-75"
            >
              {justAdded !== null ? (
                <>
                  <CheckCircle2 className="h-4 w-4 text-emerald-300" />
                  <span>+{justAdded.toLocaleString()} Credits Added!</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4 text-emerald-300" />
                  <span>Add {selectedPack.credits.toLocaleString()} Credits (Test Top-Up)</span>
                </>
              )}
            </button>

            {/* Auto-Return hint for creator PayPal setup */}
            <div className="rounded-lg border border-white/10 bg-black/35 px-3 py-2 text-[10px] text-[#cbb88b]/75 break-all">
              <span className="font-bold text-[#f9df7b]">Auto-Return Ready:</span>{' '}
              Return shoppers to <span className="font-mono text-emerald-300/90">?addcredits={selectedPack.credits}</span>{' '}
              after PayPal checkout to auto-load Credits ({autoReturnHint.slice(0, 48)}...).
            </div>
          </div>
        </div>
      </div>

      <TermsOfServiceModal open={showTos} onClose={() => setShowTos(false)} />
    </>
  );
};
