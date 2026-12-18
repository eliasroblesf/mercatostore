import { useState } from 'react';
import { Package } from 'lucide-react';

interface ProductMediaProps {
  src?: string;
  alt: string;
  className?: string;
}

/**
 * Resilient product media component following the Zero-Broken-Image Policy.
 * Renders studio images with referrerPolicy="no-referrer", custom built-in
 * architectural gallery SVG art for builtin slots, and a clean studio fallback.
 */
export function ProductMedia({ src, alt, className = '' }: ProductMediaProps) {
  const [failed, setFailed] = useState(false);

  if (src === 'builtin:swiss-print') {
    return (
      <div
        className={`relative flex items-center justify-center bg-[#F1F1EE] overflow-hidden ${className}`}
        role="img"
        aria-label={alt}
      >
        {/* Minimalist Framed Swiss Geometric Exhibition Print */}
        <svg
          viewBox="0 0 400 300"
          className="w-full h-full object-cover"
          xmlns="http://www.w3.org/2000/svg"
        >
          <rect width="400" height="300" fill="#ECECE8" />
          {/* Soft gallery wall shadow */}
          <rect x="118" y="34" width="174" height="236" rx="2" fill="#000000" fillOpacity="0.08" />
          {/* Solid natural oak outer frame */}
          <rect x="112" y="28" width="176" height="238" rx="1.5" fill="#C49A6C" />
          <rect x="118" y="34" width="164" height="226" fill="#FAF9F5" />
          {/* Inner artwork mat */}
          <rect x="134" y="50" width="132" height="194" fill="#F4F3EE" stroke="#E5E4DE" strokeWidth="1" />
          {/* Swiss modernist composition */}
          <circle cx="192" cy="120" r="42" fill="#1D4ED8" fillOpacity="0.9" />
          <rect x="150" y="120" width="84" height="44" fill="#18181B" />
          <circle cx="216" cy="142" r="20" fill="#ECECE8" />
          <line x1="150" y1="184" x2="250" y2="184" stroke="#18181B" strokeWidth="1.5" />
          <rect x="150" y="194" width="52" height="4" fill="#18181B" />
          <rect x="150" y="204" width="34" height="3" fill="#71717A" />
          <rect x="230" y="194" width="20" height="13" fill="#D4D4D8" />
        </svg>
      </div>
    );
  }

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#F3F4F6] text-neutral-400 p-6 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <Package className="w-8 h-8 stroke-[1.5] mb-2 text-neutral-400" aria-hidden="true" />
        <span className="text-xs font-medium text-neutral-500 line-clamp-2 max-w-[180px]">
          {alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`w-full h-full object-cover ${className}`}
    />
  );
}
