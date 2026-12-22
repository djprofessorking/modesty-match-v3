import React, { useState } from 'react';
import { Clock } from 'lucide-react';
import { TermsOfServiceModal } from './TermsOfServiceModal';

interface CreatorOnboardingSplashProps {
  onStartUpload: () => void;
}

const SPLASH_PORTRAIT_SRC =
  '/assets/aistudio/hf_20260429_054124_e20184f9-43e9-4eb6-829f-9fd26caa7e22_f3d1f620.png';

const SPARKLES = [
  { top: '52%', left: '8%', size: 'w-1.5 h-1.5', opacity: 'opacity-70' },
  { top: '58%', left: '90%', size: 'w-1.5 h-1.5', opacity: 'opacity-65' },
  { top: '67%', left: '14%', size: 'w-1 h-1', opacity: 'opacity-55' },
  { top: '72%', left: '85%', size: 'w-2 h-2', opacity: 'opacity-50' },
  { top: '81%', left: '10%', size: 'w-1.5 h-1.5', opacity: 'opacity-60' },
  { top: '84%', left: '92%', size: 'w-1 h-1', opacity: 'opacity-65' },
];

export const CreatorOnboardingSplash: React.FC<CreatorOnboardingSplashProps> = ({
  onStartUpload,
}) => {
  const [agreedTos, setAgreedTos] = useState(false);
  const [showTos, setShowTos] = useState(false);

  return (
    <>
      <div className="h-full w-full flex items-center justify-center bg-[#06020A] overflow-hidden select-none">
        {/* Full-screen mobile stage on small screens, crisp 9:16 portrait frame on desktop */}
        <div className="relative h-full w-full sm:w-auto sm:aspect-[9/16] max-w-full overflow-hidden bg-[#09030E] sm:border-x sm:border-[#FF2A9D]/25 shadow-[0_24px_80px_rgba(0,0,0,0.9)] flex flex-col justify-between">
          {/* Upper Portrait Photography (top 40% of source asset cropped cleanly above baked-in copy) */}
          <div className="relative w-full h-[43%] shrink-0 overflow-hidden bg-[#12071A]">
            <img
              src={SPLASH_PORTRAIT_SRC}
              alt="Glamorous creator taking a smartphone mirror selfie"
              className="w-full h-[250%] max-w-none object-cover object-top select-none pointer-events-none"
            />
            {/* Seamless dark-plum bottom vignette blending into the neon typography zone */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-[44%] bg-gradient-to-b from-transparent via-[#09030E]/75 to-[#09030E]"
            />
          </div>

          {/* Subtle Magenta Ambient Glow & Sparkles */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[62%] bg-[radial-gradient(circle_at_50%_42%,rgba(255,42,157,0.22),transparent_68%)]"
          />
          {SPARKLES.map((dot, idx) => (
            <span
              key={idx}
              aria-hidden="true"
              style={{ top: dot.top, left: dot.left }}
              className={`pointer-events-none absolute rounded-full bg-[#FF4DB8] blur-[0.5px] shadow-[0_0_8px_#FF2A9D] ${dot.size} ${dot.opacity}`}
            />
          ))}

          {/* Lower Copy & CTA Stack */}
          <div className="relative z-10 flex-1 min-h-0 px-6 pb-5 sm:pb-6 -mt-4 flex flex-col items-center justify-between">
            {/* - STEP 1 - Badge */}
            <div className="flex items-center justify-center gap-3 w-full">
              <span
                aria-hidden="true"
                className="h-[2px] w-7 rounded-full bg-gradient-to-r from-transparent to-[#FF3BA7] shadow-[0_0_8px_#FF2A9D]"
              />
              <span className="px-4 py-1 rounded-lg border-2 border-[#FF3BA7] bg-[#180619]/90 text-xs sm:text-sm font-extrabold tracking-[0.18em] text-white uppercase shadow-[0_0_16px_rgba(255,42,157,0.55)]">
                STEP 1
              </span>
              <span
                aria-hidden="true"
                className="h-[2px] w-7 rounded-full bg-gradient-to-l from-transparent to-[#FF3BA7] shadow-[0_0_8px_#FF2A9D]"
              />
            </div>

            {/* Headline + Hot-Pink Brush POSE */}
            <div className="flex flex-col items-center text-center leading-none my-auto py-1">
              <h1 className="font-condensed text-[clamp(2.5rem,9vh,4rem)] font-extrabold uppercase tracking-tight text-white drop-shadow-[0_4px_14px_rgba(0,0,0,0.85)] leading-[0.88]">
                UPLOAD
              </h1>
              <p className="font-condensed text-[clamp(1.9rem,6.8vh,3rem)] font-extrabold uppercase tracking-tight text-[#F3F4F6] drop-shadow-[0_4px_14px_rgba(0,0,0,0.85)] leading-[0.94] mt-0.5">
                YOUR BEST
              </p>

              <div className="relative mt-0.5 flex flex-col items-center">
                <span className="font-brush text-[clamp(2.8rem,10.5vh,4.5rem)] leading-[0.92] tracking-wide text-[#FF2E93] -rotate-2 drop-shadow-[0_0_22px_rgba(255,46,147,0.65)]">
                  POSE
                </span>
                {/* Brush stroke swoop underline */}
                <svg
                  viewBox="0 0 260 18"
                  className="w-52 sm:w-60 h-3.5 -mt-1 text-[#FF2E93] drop-shadow-[0_0_10px_rgba(255,46,147,0.75)]"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M6 13 C 68 4, 178 3, 254 10"
                    stroke="currentColor"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                  />
                </svg>
              </div>
            </div>

            {/* Timer + Terms Gate + Primary CTA Stack */}
            <div className="w-full flex flex-col items-center gap-2.5">
              <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-white/95">
                <Clock className="w-4 h-4 text-[#FF3BA7] drop-shadow-[0_0_8px_rgba(255,59,167,0.75)]" />
                <span>Takes 60 seconds</span>
              </div>

              <label className="w-full flex items-center justify-center gap-2 px-3 py-1.5 rounded-xl bg-black/50 border border-[#FF4DB8]/35 text-[11px] text-white/90 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={agreedTos}
                  onChange={(e) => setAgreedTos(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-[#FF4DB8] accent-[#FF2E93] cursor-pointer shrink-0"
                />
                <span>
                  I Agree to the{' '}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      setShowTos(true);
                    }}
                    className="font-bold text-[#F9DF7B] underline underline-offset-2 hover:text-white cursor-pointer"
                  >
                    Terms of Service
                  </button>
                </span>
              </label>

              <button
                type="button"
                disabled={!agreedTos}
                onClick={onStartUpload}
                className={`w-full py-3.5 sm:py-4 rounded-2xl border-2 border-[#FF4DB8] bg-gradient-to-b from-[#3A0A2E]/90 to-[#1E0419]/95 text-white font-condensed text-xl sm:text-2xl font-extrabold uppercase tracking-[0.06em] shadow-[0_0_26px_rgba(255,42,157,0.7),inset_0_0_16px_rgba(255,42,157,0.35)] transition-all ${
                  agreedTos
                    ? 'hover:from-[#4C0D3C] hover:to-[#290622] active:scale-[0.98] cursor-pointer'
                    : 'opacity-45 cursor-not-allowed grayscale-[0.35]'
                }`}
              >
                UPLOAD MY POSE
              </button>
            </div>
          </div>
        </div>
      </div>

      <TermsOfServiceModal open={showTos} onClose={() => setShowTos(false)} />
    </>
  );
};
