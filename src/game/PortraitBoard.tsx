import React, { useEffect, useRef, useState } from 'react';
import { audioManager } from './audio';
import {
  ASSET_KEY_BG_HIGHER_LEVELS,
  ASSET_KEY_BG_LEVEL_1,
  ASSET_KEY_CARD_BACK,
  getLevelDef,
  makeSlotKey,
  type StoredMediaSlot,
} from './creatorConfigStore';

interface PortraitCardState {
  id: number;
  slotIndex: number;
  flipped: boolean;
  matched: boolean;
  mismatch: boolean;
}

interface PortraitBoardProps {
  level: number;
  runSeed: number;
  undoSignal?: number;
  paused: boolean;
  mediaSlots: Record<string, StoredMediaSlot>;
  onFirstInteract: () => void;
  onRemainingChange: (remainingCards: number) => void;
  onComplete: () => void;
}

function buildShuffledDeck(pairCount: number, level: number, seed: number): PortraitCardState[] {
  const slots: number[] = [];
  for (let i = 0; i < pairCount; i++) {
    slots.push(i, i);
  }
  let s = ((level * 7919 + seed) * 2654435761 + 1013904223) >>> 0;
  for (let i = slots.length - 1; i > 0; i--) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const j = s % (i + 1);
    const tmp = slots[i];
    slots[i] = slots[j];
    slots[j] = tmp;
  }
  return slots.map((slotIndex, idx) => ({
    id: idx,
    slotIndex,
    flipped: false,
    matched: false,
    mismatch: false,
  }));
}

export const PortraitBoard: React.FC<PortraitBoardProps> = ({
  level,
  runSeed,
  undoSignal = 0,
  paused,
  mediaSlots,
  onFirstInteract,
  onRemainingChange,
  onComplete,
}) => {
  const levelDef = getLevelDef(level);
  const pairCount = levelDef.poses.length;

  const [cards, setCards] = useState<PortraitCardState[]>(() =>
    buildShuffledDeck(pairCount, level, runSeed)
  );
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [locked, setLocked] = useState(false);
  const [brokenKeys, setBrokenKeys] = useState<Record<string, boolean>>({});

  const startedRef = useRef(false);
  const completedRef = useRef(false);
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  };

  useEffect(() => {
    clearTimers();
    startedRef.current = false;
    completedRef.current = false;
    setCards(buildShuffledDeck(pairCount, level, runSeed));
    setSelectedIds([]);
    setLocked(false);
    setBrokenKeys({});
    const tInit = window.setTimeout(() => {
      onRemainingChange(pairCount * 2);
    }, 0);
    timersRef.current.push(tInit);
    return () => clearTimers();
  }, [level, pairCount, runSeed, onRemainingChange]);

  useEffect(() => {
    if (undoSignal <= 0) return;
    setCards((prev) =>
      prev.map((c) => (c.matched ? c : { ...c, flipped: false, mismatch: false }))
    );
    setSelectedIds([]);
    setLocked(false);
  }, [undoSignal]);

  const handleCardTap = (cardId: number) => {
    if (paused || locked) return;

    const target = cards.find((c) => c.id === cardId);
    if (!target || target.flipped || target.matched) return;

    audioManager.unlock();
    if (!startedRef.current) {
      startedRef.current = true;
      onFirstInteract();
    }

    // Play tactile flip sound + audio-only voice clip for this level & pose
    audioManager.playSfx('tap', 0.42);
    const poseMeta = levelDef.poses[target.slotIndex];
    const slotKey = makeSlotKey(level, target.slotIndex);
    const customMedia = mediaSlots[slotKey];
    audioManager.playPoseVoice(
      target.slotIndex,
      customMedia?.voiceObjectUrl ?? null,
      poseMeta?.defaultPhrase
    );

    const nextSelected = [...selectedIds, cardId];
    setCards((prev) =>
      prev.map((c) => (c.id === cardId ? { ...c, flipped: true, mismatch: false } : c))
    );
    setSelectedIds(nextSelected);

    if (nextSelected.length < 2) {
      return;
    }

    const [firstId, secondId] = nextSelected;
    const firstCard = cards.find((c) => c.id === firstId);
    const secondCard = target;
    if (!firstCard) return;

    setLocked(true);

    if (firstCard.slotIndex === secondCard.slotIndex) {
      audioManager.playSfx('match', 0.72);
      setCards((prev) => {
        const updated = prev.map((c) =>
          c.id === firstId || c.id === secondId
            ? { ...c, matched: true, flipped: true }
            : c
        );
        const remaining = updated.filter((c) => !c.matched).length;
        const shouldComplete = remaining === 0 && !completedRef.current;
        if (shouldComplete) {
          completedRef.current = true;
        }
        const tUp = window.setTimeout(() => {
          onRemainingChange(remaining);
          if (shouldComplete) {
            onComplete();
          }
        }, 0);
        timersRef.current.push(tUp);
        return updated;
      });
      setSelectedIds([]);
      setLocked(false);
    } else {
      const tShake = window.setTimeout(() => {
        audioManager.playSfx('mismatch', 0.5);
        setCards((prev) =>
          prev.map((c) =>
            c.id === firstId || c.id === secondId ? { ...c, mismatch: true } : c
          )
        );
      }, 200);

      const tFlipBack = window.setTimeout(() => {
        setCards((prev) =>
          prev.map((c) =>
            c.id === firstId || c.id === secondId
              ? { ...c, flipped: false, mismatch: false }
              : c
          )
        );
        setSelectedIds([]);
        setLocked(false);
      }, 720);

      timersRef.current.push(tShake, tFlipBack);
    }
  };

  const customBgKey = level === 1 ? ASSET_KEY_BG_LEVEL_1 : ASSET_KEY_BG_HIGHER_LEVELS;
  const customBgUrl = mediaSlots[customBgKey]?.photoObjectUrl || null;
  const bgBroken = Boolean(customBgUrl && brokenKeys[`${customBgKey}:${customBgUrl}`]);

  const customCardBackUrl = mediaSlots[ASSET_KEY_CARD_BACK]?.photoObjectUrl || null;
  const cardBackBroken = Boolean(
    customCardBackUrl && brokenKeys[`${ASSET_KEY_CARD_BACK}:${customCardBackUrl}`]
  );

  // All 7 story stops use 4 large 3:4 portrait cards in a centered 2x2 grid with 16px gaps
  const gridContainerClass = 'gap-[16px] px-1';
  const cardWidthClass = 'w-[42%]';

  return (
    <div className="relative w-full h-full flex items-center justify-center overflow-hidden select-none bg-radial from-[#134074] via-[#0B2545] to-[#081C38]">
      {customBgUrl && !bgBroken && (
        <img
          src={customBgUrl}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          onError={() =>
            setBrokenKeys((prev) => ({
              ...prev,
              [`${customBgKey}:${customBgUrl}`]: true,
            }))
          }
          className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-80"
        />
      )}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(255,214,10,0.10),rgba(8,28,56,0.48)_68%)]"
      />

      {/* Centered Portrait Card Grid — zero text or speech bubbles on cards */}
      <div className={`relative z-10 w-full flex flex-wrap items-center justify-center ${gridContainerClass}`}>
        {cards.map((card) => {
          const poseMeta = levelDef.poses[card.slotIndex];
          const slotKey = makeSlotKey(level, card.slotIndex);
          const customMedia = mediaSlots[slotKey];
          const imgSrc = customMedia?.photoObjectUrl || poseMeta?.defaultImageSrc || '';
          const isFaceUp = card.flipped || card.matched;
          const imgBroken = Boolean(brokenKeys[`${slotKey}:${imgSrc}`]);

          return (
            <button
              key={card.id}
              type="button"
              onClick={() => handleCardTap(card.id)}
              disabled={paused || isFaceUp}
              aria-label={isFaceUp ? `${poseMeta?.label || 'Portrait'} revealed` : `Flip portrait card ${card.id + 1}`}
              className={`group relative ${cardWidthClass} aspect-[3/4] rounded-2xl cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD60A] perspective-[1000px] transition-transform duration-150 ${
                !isFaceUp && !paused ? 'active:scale-[0.97] hover:scale-[1.015]' : ''
              } ${card.mismatch ? 'animate-[shake_260ms_ease-in-out]' : ''}`}
            >
              <div
                className={`relative w-full h-full rounded-2xl duration-0 transform-3d ${
                  isFaceUp ? 'rotate-y-180' : ''
                }`}
              >
                {/* Card Back (Zero text, zero speech bubbles) */}
                <div className="absolute inset-0 rounded-2xl backface-hidden overflow-hidden border border-[#FFD60A]/65 bg-gradient-to-br from-[#134074] via-[#0B2545] to-[#06142A] shadow-[0_14px_34px_rgba(4,12,28,0.65)] flex items-center justify-center">
                  {customCardBackUrl && !cardBackBroken ? (
                    <img
                      src={customCardBackUrl}
                      alt="Card back"
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setBrokenKeys((prev) => ({
                          ...prev,
                          [`${ASSET_KEY_CARD_BACK}:${customCardBackUrl}`]: true,
                        }))
                      }
                      className="w-full h-full object-cover select-none pointer-events-none"
                    />
                  ) : (
                    <>
                      <div className="absolute inset-2 rounded-xl border border-[#FFD60A]/35 pointer-events-none" />
                      <svg
                        viewBox="0 0 80 110"
                        className="w-[46%] h-auto text-[#FFD60A]/80 pointer-events-none"
                        fill="none"
                        aria-hidden="true"
                      >
                        <rect
                          x="12"
                          y="10"
                          width="56"
                          height="90"
                          rx="28"
                          stroke="currentColor"
                          strokeWidth="2.2"
                        />
                        <rect
                          x="20"
                          y="18"
                          width="40"
                          height="74"
                          rx="20"
                          stroke="currentColor"
                          strokeWidth="1.2"
                          strokeOpacity="0.6"
                        />
                        <path
                          d="M40 36 L49 55 L40 74 L31 55 Z"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          fill="currentColor"
                          fillOpacity="0.14"
                        />
                      </svg>
                    </>
                  )}
                </div>

                {/* Card Front (Full-bleed 3:4 portrait photo, zero text or speech bubbles) */}
                <div
                  className={`absolute inset-0 rounded-2xl backface-hidden rotate-y-180 overflow-hidden shadow-[0_16px_38px_rgba(0,0,0,0.6)] transition-all duration-200 ${
                    card.matched
                      ? 'ring-2 ring-[#00D632] shadow-[0_0_24px_rgba(0,214,50,0.45)]'
                      : card.mismatch
                        ? 'ring-2 ring-[#EF4444]'
                        : 'ring-1 ring-[#FFD60A]/65'
                  }`}
                >
                  {imgSrc && !imgBroken ? (
                    <img
                      src={imgSrc}
                      alt={poseMeta?.outfitTitle || 'Creator portrait'}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setBrokenKeys((prev) => ({
                          ...prev,
                          [`${slotKey}:${imgSrc}`]: true,
                        }))
                      }
                      className="w-full h-full object-cover object-top select-none pointer-events-none"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-[#134074] to-[#081C38] flex items-center justify-center">
                      <svg
                        viewBox="0 0 64 64"
                        className="w-10 h-10 text-[#FFD60A]/80"
                        fill="none"
                        aria-hidden="true"
                      >
                        <circle cx="32" cy="24" r="10" stroke="currentColor" strokeWidth="2.2" />
                        <path
                          d="M16 52c0-8.837 7.163-16 16-16s16 7.163 16 16"
                          stroke="currentColor"
                          strokeWidth="2.2"
                          strokeLinecap="round"
                        />
                      </svg>
                    </div>
                  )}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
