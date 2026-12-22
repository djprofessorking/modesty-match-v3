import React, { useEffect, useRef, useState } from 'react';
import { ExternalLink, Heart, Play, RotateCcw, Sparkles, Star } from 'lucide-react';
import {
  getLevelDef,
  normalizeTipUrl,
  parseTaggboxEmbed,
  type CreatorIntegrations,
} from './creatorConfigStore';

interface Level7FinaleFlowProps {
  earnedStars: number;
  totalStars: number;
  integrations: CreatorIntegrations;
  onReplayFromLevel1: () => void;
  onBackToMap: () => void;
  onOpenBackstage: () => void;
}

interface ConfettiPiece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  rot: number;
  vRot: number;
  color: string;
}

const CONFETTI_COLORS = [
  '#F5C56B',
  '#FFF3B0',
  '#EF4444',
  '#10B981',
  '#F472B6',
  '#60A5FA',
  '#FFFFFF',
];

export const Level7FinaleFlow: React.FC<Level7FinaleFlowProps> = ({
  earnedStars,
  totalStars,
  integrations,
  onReplayFromLevel1,
  onBackToMap,
  onOpenBackstage,
}) => {
  const confettiCanvasRef = useRef<HTMLCanvasElement>(null);
  const [stage, setStage] = useState<'confetti' | 'video'>('confetti');
  const [secondsLeft, setSecondsLeft] = useState(60);

  // Auto-open the 60-second Taggbox housecoat video popup right after the CONGRATULATIONS confetti reveal
  useEffect(() => {
    if (stage !== 'confetti') return;
    const t = window.setTimeout(() => {
      setStage('video');
    }, 1800);
    return () => window.clearTimeout(t);
  }, [stage]);

  // 60-second Taggbox video countdown timer
  useEffect(() => {
    if (stage !== 'video') return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [stage]);

  // Live celebratory confetti canvas
  useEffect(() => {
    const canvas = confettiCanvasRef.current;
    if (!canvas) return;
    canvas.width = 720;
    canvas.height = 1280;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const pieces: ConfettiPiece[] = Array.from({ length: 95 }, (_, idx) => ({
      x: Math.random() * 720,
      y: idx < 45 ? 180 + Math.random() * 320 : -Math.random() * 500,
      vx: (Math.random() - 0.5) * 190,
      vy: idx < 45 ? -180 - Math.random() * 220 : 120 + Math.random() * 200,
      w: 8 + Math.random() * 10,
      h: 6 + Math.random() * 7,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 9,
      color: CONFETTI_COLORS[idx % CONFETTI_COLORS.length],
    }));

    let raf = 0;
    let lastTs = performance.now();

    const tick = (ts: number) => {
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      ctx.clearRect(0, 0, 720, 1280);

      for (const p of pieces) {
        p.vy += 260 * dt;
        p.vx *= 0.992;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vRot * dt;

        if (p.y > 1320) {
          p.y = -20 - Math.random() * 140;
          p.x = Math.random() * 720;
          p.vy = 110 + Math.random() * 170;
          p.vx = (Math.random() - 0.5) * 100;
        }

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const parsedEmbed = parseTaggboxEmbed(integrations.taggboxEmbedInput);
  const cashAppUrl = normalizeTipUrl('cashapp', integrations.cashAppInput);
  const venmoUrl = normalizeTipUrl('venmo', integrations.venmoInput);
  const paypalUrl = normalizeTipUrl('paypal', integrations.paypalInput);

  const bedroomDef = getLevelDef(7);
  const housecoatImg = bedroomDef.poses[0]?.defaultImageSrc;
  const pct = (secondsLeft / 60) * 100;

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/75 backdrop-blur-sm p-3 sm:p-4 overflow-hidden">
      {/* Confetti Canvas Layer */}
      <canvas
        ref={confettiCanvasRef}
        className="pointer-events-none absolute inset-0 w-full h-full z-0"
      />

      {stage === 'confetti' ? (
        <div className="relative z-10 w-full max-w-[330px] rounded-2xl border border-[#F5C56B]/60 bg-gradient-to-b from-[#28160E]/95 to-[#150B06]/95 p-6 text-center space-y-4 shadow-[0_24px_70px_rgba(0,0,0,0.88)]">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-[#D4A15A]/20 border border-[#F5C56B]/60 flex items-center justify-center text-[#F5C56B]">
            <Sparkles className="w-7 h-7" />
          </div>

          <div className="space-y-1.5">
            <h2 className="font-editorial text-2xl sm:text-3xl font-bold tracking-tight text-[#FFF3CE]">
              CONGRATULATIONS!
            </h2>
            <p className="text-xs text-[#E5D6C3]">
              You completed all 7 stops and reached Her Bedroom!
            </p>
          </div>

          <div className="flex items-center justify-center gap-2 text-[#F5C56B]">
            {[0, 1, 2].map((idx) => (
              <Star
                key={idx}
                className={`w-6 h-6 ${idx < earnedStars ? 'fill-current' : 'opacity-25'}`}
              />
            ))}
          </div>

          <p className="font-mono text-xs font-semibold tabular-nums text-[#E5BE7A]">
            ★ {totalStars} / 21 Total Stars
          </p>

          <button
            type="button"
            onClick={() => setStage('video')}
            className="w-full h-11 rounded-xl bg-[#D4A15A] hover:bg-[#E2B571] text-[#140C07] text-xs font-bold tracking-wide cursor-pointer transition-transform active:scale-[0.98]"
          >
            Open Her 60s Video
          </button>
        </div>
      ) : (
        <div className="relative z-10 w-full max-w-[356px] max-h-full rounded-2xl border border-[#E5BE7A]/55 bg-[#150E09]/95 text-[#F5EFE6] shadow-[0_24px_65px_rgba(0,0,0,0.9)] flex flex-col overflow-hidden">
          {/* Header with CONGRATULATIONS & 60s Countdown */}
          <div className="px-4 pt-3.5 pb-2.5 border-b border-[#2B1D12] bg-[#1C120B] shrink-0">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[10px] font-bold tracking-wider uppercase text-[#F5C56B]">
                  CONGRATULATIONS · GRAND FINALE
                </p>
                <h3 className="font-editorial text-sm font-bold text-[#F8F1E5] truncate">
                  Her Bedroom · Talking in Her Housecoat
                </h3>
              </div>
              <span className="font-mono text-xs font-semibold tabular-nums text-[#E5BE7A] shrink-0">
                0:{String(secondsLeft).padStart(2, '0')}
              </span>
            </div>

            <div className="mt-2 h-1 w-full rounded-full bg-[#2B1D12] overflow-hidden">
              <div
                className="h-full bg-[#D4A15A] transition-all duration-500"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>

          {/* 60-Second Taggbox Video Container */}
          <div className="p-3.5 space-y-3 overflow-y-auto studio-scroll">
            {parsedEmbed.valid && parsedEmbed.iframeSrc ? (
              <div className="w-full aspect-[4/3] rounded-xl overflow-hidden border border-[#E5BE7A]/35 bg-black">
                <iframe
                  src={parsedEmbed.iframeSrc}
                  title="Taggbox Bedroom Video Reward"
                  className="w-full h-full border-0"
                  sandbox="allow-scripts allow-same-origin allow-popups allow-presentation"
                  allow="autoplay; fullscreen"
                />
              </div>
            ) : (
              <div className="relative w-full aspect-[4/3] rounded-xl overflow-hidden border border-[#E5BE7A]/35 bg-[#1F140D]">
                {housecoatImg && (
                  <img
                    src={housecoatImg}
                    alt="Talking to him in her housecoat"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-top"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent flex flex-col items-center justify-end p-3 text-center">
                  <div className="w-10 h-10 rounded-full bg-[#D4A15A]/95 text-[#140C07] flex items-center justify-center mb-2 shadow-lg">
                    <Play className="w-4 h-4 fill-current ml-0.5" />
                  </div>
                  <p className="text-xs font-semibold text-[#F8F1E5]">
                    60s Bedroom Housecoat Video
                  </p>
                  <p className="text-[11px] text-[#D1C4B2] mt-0.5">
                    Attach your Taggbox embed code in Backstage to stream her live video here.
                  </p>
                  <button
                    type="button"
                    onClick={onOpenBackstage}
                    className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-medium text-[#E5BE7A] hover:underline cursor-pointer"
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>Add Taggbox Embed in Backstage</span>
                  </button>
                </div>
              </div>
            )}

            {/* Direct Tip Buttons Underneath Video */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] text-[#C4B5A2]">
                <span className="inline-flex items-center gap-1 font-medium text-[#F5EFE6]">
                  <Heart className="w-3 h-3 text-[#E5BE7A]" />
                  <span>Send Her a Direct Tip</span>
                </span>
                <span className="font-mono tabular-nums text-[#F5C56B]">
                  ★ {totalStars} / 21
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {cashAppUrl ? (
                  <a
                    href={cashAppUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="h-10 rounded-lg bg-[#00D632] hover:bg-[#00C22D] text-[#051B09] text-xs font-bold flex items-center justify-center gap-1 transition-colors whitespace-nowrap"
                  >
                    <span>Cash App</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={onOpenBackstage}
                    className="h-10 rounded-lg border border-[#2D2016] bg-[#1E140D] hover:bg-[#2A1C13] text-[#C4B5A2] text-[11px] font-medium flex items-center justify-center cursor-pointer whitespace-nowrap"
                    title="Set Cash App link in Backstage"
                  >
                    Cash App
                  </button>
                )}

                {venmoUrl ? (
                  <a
                    href={venmoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="h-10 rounded-lg bg-[#008CFF] hover:bg-[#007BE0] text-white text-xs font-bold flex items-center justify-center gap-1 transition-colors whitespace-nowrap"
                  >
                    <span>Venmo</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={onOpenBackstage}
                    className="h-10 rounded-lg border border-[#2D2016] bg-[#1E140D] hover:bg-[#2A1C13] text-[#C4B5A2] text-[11px] font-medium flex items-center justify-center cursor-pointer whitespace-nowrap"
                    title="Set Venmo link in Backstage"
                  >
                    Venmo
                  </button>
                )}

                {paypalUrl ? (
                  <a
                    href={paypalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="h-10 rounded-lg bg-[#0070BA] hover:bg-[#005EA0] text-white text-xs font-bold flex items-center justify-center gap-1 transition-colors whitespace-nowrap"
                  >
                    <span>PayPal</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={onOpenBackstage}
                    className="h-10 rounded-lg border border-[#2D2016] bg-[#1E140D] hover:bg-[#2A1C13] text-[#C4B5A2] text-[11px] font-medium flex items-center justify-center cursor-pointer whitespace-nowrap"
                    title="Set PayPal link in Backstage"
                  >
                    PayPal
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Footer Navigation */}
          <div className="px-3.5 py-3 border-t border-[#2B1D12] bg-[#1A110A] flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onBackToMap}
              className="px-4 h-10 rounded-xl border border-[#3A2719] bg-[#22160E] hover:bg-[#2E1E13] text-xs font-medium text-[#E5D6C3] cursor-pointer whitespace-nowrap"
            >
              Story Map
            </button>
            <button
              type="button"
              onClick={onReplayFromLevel1}
              className="flex-1 h-10 rounded-xl bg-[#D4A15A] hover:bg-[#E2B571] text-[#140C07] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Play Again</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
