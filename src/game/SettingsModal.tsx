import React, { useState } from 'react';
import { SpriteGraphic } from './SpriteGraphic';
import { audioManager } from './audio';

interface SettingsModalProps {
  musicEnabled: boolean;
  soundEnabled: boolean;
  onToggleMusic: () => void;
  onToggleSound: () => void;
  onResetProgress: () => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  musicEnabled,
  soundEnabled,
  onToggleMusic,
  onToggleSound,
  onResetProgress,
  onClose,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div
      className="absolute inset-0 z-40 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
      onClick={() => {
        audioManager.playSfx('button');
        onClose();
      }}
    >
      <div
        className="relative w-full max-w-[330px] flex flex-col items-center animate-[fadeIn_160ms_ease-out]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative w-full">
          <SpriteGraphic
            sprite="Setting_panel"
            frame={0}
            className="w-full h-auto drop-shadow-[0_18px_36px_rgba(0,0,0,0.65)]"
            alt="Settings panel"
          />

          {/* Hit target aligned over Setting_panel's baked orange (X) close button */}
          <button
            type="button"
            onClick={() => {
              audioManager.playSfx('button');
              onClose();
            }}
            aria-label="Close settings"
            className="absolute top-0 right-1 w-14 h-14 rounded-full cursor-pointer transition-transform active:scale-90"
          />

          {/* Controls overlay positioned cleanly inside Setting_panel */}
          <div className="absolute inset-x-7 top-[16%] bottom-[16%] flex flex-col items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => {
                audioManager.playSfx('button');
                onToggleMusic();
              }}
              aria-label={musicEnabled ? 'Turn music off' : 'Turn music on'}
              className="w-[82%] cursor-pointer transition-transform active:scale-95 hover:scale-[1.03]"
            >
              <SpriteGraphic
                sprite="MUSICOFF"
                frame={musicEnabled ? 0 : 1}
                className="w-full h-auto"
                alt={musicEnabled ? 'Music On' : 'Music Off'}
              />
            </button>

            <button
              type="button"
              onClick={() => {
                audioManager.playSfx('button');
                onToggleSound();
              }}
              aria-label={soundEnabled ? 'Turn sound effects off' : 'Turn sound effects on'}
              className="w-[82%] cursor-pointer transition-transform active:scale-95 hover:scale-[1.03]"
            >
              <SpriteGraphic
                sprite="SOUNDOFF"
                frame={soundEnabled ? 0 : 1}
                className="w-full h-auto"
                alt={soundEnabled ? 'Sound On' : 'Sound Off'}
              />
            </button>

            {!confirmReset ? (
              <button
                type="button"
                onClick={() => {
                  audioManager.playSfx('button');
                  setConfirmReset(true);
                }}
                aria-label="Reset saved progress"
                className="w-[82%] mt-2 cursor-pointer transition-transform active:scale-95 hover:scale-[1.03]"
              >
                <SpriteGraphic
                  sprite="RESETGAME"
                  frame={0}
                  className="w-full h-auto"
                  alt="Reset Game"
                />
              </button>
            ) : (
              <div className="w-[88%] mt-1 rounded-xl bg-[#2A180D]/95 border border-[#D4A15A]/60 p-3 text-center space-y-2">
                <p
                  className="text-xs font-bold text-[#FCE8C3] tracking-wide"
                  style={{ fontFamily: 'LilitaOne, sans-serif' }}
                >
                  Reset all 7 levels &amp; stars?
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="flex-1 py-1.5 rounded-lg bg-[#4A3222] hover:bg-[#5B3E2B] text-xs font-bold text-[#F5DEC0] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      audioManager.playSfx('button');
                      onResetProgress();
                      setConfirmReset(false);
                      onClose();
                    }}
                    className="flex-1 py-1.5 rounded-lg bg-[#B91C1C] hover:bg-[#DC2626] text-xs font-bold text-white cursor-pointer"
                  >
                    Reset
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
