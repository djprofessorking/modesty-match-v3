import React from 'react';
import type { LandmarkId } from './creatorConfigStore';

interface LandmarkIconProps {
  landmarkId: LandmarkId;
  unlocked: boolean;
  className?: string;
}

export const LandmarkIcon: React.FC<LandmarkIconProps> = ({
  landmarkId,
  unlocked,
  className = 'w-12 h-12',
}) => {
  const opacityClass = unlocked ? 'opacity-100' : 'opacity-55 grayscale';

  switch (landmarkId) {
    case 'coffee-shop':
      return (
        <svg viewBox="0 0 64 64" className={`${className} ${opacityClass}`} fill="none" aria-hidden="true">
          <rect x="10" y="24" width="44" height="30" rx="4" fill="#3B2314" stroke="#F2C97D" strokeWidth="2.2" />
          {/* Striped Cafe Awning */}
          <path d="M8 24 L14 14 H50 L56 24 Z" fill="#B91C1C" stroke="#F2C97D" strokeWidth="2" />
          <path d="M20 14 L18 24 M32 14 V24 M44 14 L46 24" stroke="#FFF4D2" strokeWidth="3" />
          {/* Steaming Coffee Cup Icon */}
          <rect x="24" y="32" width="16" height="14" rx="3" fill="#FFF4D2" />
          <path d="M40 35 H43 C45 35 45 41 43 41 H40" stroke="#FFF4D2" strokeWidth="2.2" />
          <path d="M28 29 C28 27 30 27 30 25 M34 29 C34 27 36 27 36 25" stroke="#F2C97D" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );

    case 'luxury-car':
      return (
        <svg viewBox="0 0 64 64" className={`${className} ${opacityClass}`} fill="none" aria-hidden="true">
          {/* City Towers Silhouette */}
          <rect x="10" y="14" width="10" height="22" rx="1.5" fill="#2A2018" stroke="#D4A15A" strokeWidth="1.4" />
          <rect x="24" y="9" width="12" height="27" rx="1.5" fill="#2A2018" stroke="#D4A15A" strokeWidth="1.4" />
          <rect x="40" y="16" width="12" height="20" rx="1.5" fill="#2A2018" stroke="#D4A15A" strokeWidth="1.4" />
          {/* Luxury SUV Body */}
          <path
            d="M11 39 L16 28 C17 26 19 25 22 25 H42 C45 25 47 26 48 28 L53 39 V48 C53 49.5 51.5 51 50 51 H46 V47 H18 V51 H14 C12.5 51 11 49.5 11 48 Z"
            fill="#1F1510"
            stroke="#F2C97D"
            strokeWidth="2.2"
          />
          <path d="M18 35 L21 28 H43 L46 35 Z" fill="#E5BE7A" fillOpacity="0.28" />
          {/* Glowing Headlights */}
          <circle cx="17" cy="41" r="2.8" fill="#FFF4D2" />
          <circle cx="47" cy="41" r="2.8" fill="#FFF4D2" />
          <rect x="25" y="40" width="14" height="3" rx="1.5" fill="#D4A15A" />
        </svg>
      );

    case 'nail-salon':
      return (
        <svg viewBox="0 0 64 64" className={`${className} ${opacityClass}`} fill="none" aria-hidden="true">
          {/* Vanity Arch Mirror */}
          <rect x="28" y="10" width="26" height="36" rx="13" fill="#291A15" stroke="#F2C97D" strokeWidth="2.2" />
          <rect x="33" y="15" width="16" height="26" rx="8" fill="#E5BE7A" fillOpacity="0.18" />
          {/* Nail Polish Bottle */}
          <rect x="19" y="18" width="9" height="12" rx="1.5" fill="#1F1510" stroke="#F2C97D" strokeWidth="1.8" />
          <rect x="13" y="30" width="21" height="22" rx="5" fill="#9F1239" stroke="#F2C97D" strokeWidth="2.2" />
          <rect x="18" y="35" width="11" height="9" rx="2" fill="#FFF4D2" fillOpacity="0.88" />
          {/* Sparkle */}
          <path d="M46 19 L47.5 23 L51.5 24.5 L47.5 26 L46 30 L44.5 26 L40.5 24.5 L44.5 23 Z" fill="#FFF4D2" />
        </svg>
      );

    case 'shopping-mall':
      return (
        <svg viewBox="0 0 64 64" className={`${className} ${opacityClass}`} fill="none" aria-hidden="true">
          {/* Mall Grand Atrium */}
          <path d="M8 22 L32 10 L56 22" stroke="#F2C97D" strokeWidth="2.4" strokeLinecap="round" />
          <rect x="12" y="22" width="40" height="28" rx="3" fill="#251812" stroke="#F2C97D" strokeWidth="2" />
          <path d="M24 50 V34 C24 29.5 27.5 26 32 26 C36.5 26 40 29.5 40 34 V50" fill="#E5BE7A" fillOpacity="0.22" stroke="#F2C97D" strokeWidth="1.8" />
          {/* Boutique Gift Bag */}
          <rect x="36" y="31" width="18" height="21" rx="3" fill="#D4A15A" stroke="#140C07" strokeWidth="1.8" />
          <path d="M41 31 V27 C41 25 43 23.5 45 23.5 C47 23.5 49 25 49 27 V31" stroke="#FFF4D2" strokeWidth="2" />
          <path d="M42 40 L45 43 L48 40" stroke="#140C07" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );

    case 'rooftop-lounge':
      return (
        <svg viewBox="0 0 64 64" className={`${className} ${opacityClass}`} fill="none" aria-hidden="true">
          {/* Twilight String Lights */}
          <path d="M8 15 Q32 24 56 15" stroke="#F2C97D" strokeWidth="1.6" />
          <circle cx="16" cy="17" r="2.2" fill="#FFF4D2" />
          <circle cx="32" cy="19.5" r="2.5" fill="#FFF4D2" />
          <circle cx="48" cy="17" r="2.2" fill="#FFF4D2" />
          {/* Terrace Railing & Skyline */}
          <rect x="10" y="34" width="44" height="16" rx="2" fill="#1F1926" stroke="#F2C97D" strokeWidth="2" />
          <path d="M18 34 V50 M28 34 V50 M38 34 V50 M46 34 V50" stroke="#F2C97D" strokeWidth="1.4" strokeOpacity="0.65" />
          {/* Cocktail / Mocktail Coupe */}
          <path d="M24 23 H40 L32 33 Z" fill="#F5C56B" fillOpacity="0.8" stroke="#FFF4D2" strokeWidth="1.8" />
          <path d="M32 33 V43 M27 43 H37" stroke="#FFF4D2" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'sunset-walk':
      return (
        <svg viewBox="0 0 64 64" className={`${className} ${opacityClass}`} fill="none" aria-hidden="true">
          {/* Setting Sun & Rays */}
          <circle cx="32" cy="27" r="11" fill="#F59E0B" stroke="#FFF4D2" strokeWidth="2" />
          <path d="M32 10 V13 M17 16 L19.5 18.5 M47 16 L44.5 18.5 M12 27 H16 M48 27 H52" stroke="#F2C97D" strokeWidth="2" strokeLinecap="round" />
          {/* Tree Silhouettes */}
          <circle cx="14" cy="31" r="7" fill="#2A3B2C" stroke="#D4A15A" strokeWidth="1.6" />
          <circle cx="50" cy="31" r="7" fill="#2A3B2C" stroke="#D4A15A" strokeWidth="1.6" />
          {/* Golden Cobblestone Avenue */}
          <path d="M10 52 L25 36 H39 L54 52 Z" fill="#3B2314" stroke="#F2C97D" strokeWidth="2" />
          <path d="M32 38 V50" stroke="#F2C97D" strokeWidth="2" strokeDasharray="3 3" />
        </svg>
      );

    case 'her-bedroom':
      return (
        <svg viewBox="0 0 64 64" className={`${className} ${opacityClass}`} fill="none" aria-hidden="true">
          {/* Warm Bedside Lamp */}
          <path d="M46 21 H54 L52 13 H48 Z" fill="#FFF4D2" stroke="#F2C97D" strokeWidth="1.6" />
          <path d="M50 21 V31 M47 31 H53" stroke="#F2C97D" strokeWidth="1.8" strokeLinecap="round" />
          {/* Upholstered Bed & Pillows */}
          <rect x="10" y="20" width="34" height="22" rx="5" fill="#4C1D24" stroke="#F2C97D" strokeWidth="2" />
          <rect x="14" y="26" width="11" height="7" rx="2.5" fill="#FFF4D2" />
          <rect x="29" y="26" width="11" height="7" rx="2.5" fill="#FFF4D2" />
          <rect x="8" y="34" width="44" height="16" rx="4" fill="#7F1D1D" stroke="#F2C97D" strokeWidth="2" />
          <path d="M12 50 V54 M48 50 V54" stroke="#F2C97D" strokeWidth="2.4" strokeLinecap="round" />
          {/* Warm Heart Crest */}
          <path
            d="M27 12 C27 10 29.5 9 31 11 C32.5 9 35 10 35 12 C35 15 31 17.5 31 17.5 C31 17.5 27 15 27 12 Z"
            fill="#F5C56B"
          />
        </svg>
      );
  }
};
