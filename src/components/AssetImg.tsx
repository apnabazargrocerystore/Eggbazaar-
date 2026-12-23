import { useState } from 'react';
import { Sparkles } from 'lucide-react';

interface AssetImgProps {
  src: string;
  alt: string;
  className?: string;
  zoom?: boolean;
  fallbackLabel?: string;
}

export function AssetImg({
  src,
  alt,
  className = '',
  zoom = false,
  fallbackLabel,
}: AssetImgProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-surface-container-lowest via-surface-container-low to-surface-container-high text-primary ${className}`}
      >
        <Sparkles className="w-5 h-5" aria-hidden="true" />
        {fallbackLabel && (
          <span className="text-[11px] font-bold leading-tight mt-0.5 text-center px-1">
            {fallbackLabel}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`object-cover ${zoom ? 'scale-[1.22]' : ''} ${className}`}
    />
  );
}
