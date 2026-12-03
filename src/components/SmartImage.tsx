import React, {useState} from 'react';
import {CupSoda} from 'lucide-react';

interface Props {
  src: string;
  alt: string;
  className?: string;
  fallbackColor?: string;
  priority?: boolean;
}

export const SmartImage: React.FC<Props> = ({
  src,
  alt,
  className = 'w-full h-full object-cover',
  fallbackColor = '#096841',
  priority = false,
}) => {
  const [loaded, setLoaded] = useState(false);
  const [errored, setErrored] = useState(false);

  if (errored || !src) {
    return (
      <div
        className={`flex flex-col items-center justify-center p-4 text-center ${className}`}
        style={{
          background: `radial-gradient(circle at 30% 25%, ${fallbackColor}22, #EFF3F0 75%)`,
        }}
      >
        <CupSoda className="w-8 h-8 mb-2 opacity-60" style={{color: fallbackColor}} />
        <span className="text-xs font-medium text-slate-600 line-clamp-2">{alt}</span>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#EFF3F0]">
      {!loaded && (
        <div className="absolute inset-0 animate-pulse bg-gradient-to-br from-[#EFF3F0] via-[#E4ECE7] to-[#EFF3F0]" />
      )}
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        onLoad={() => setLoaded(true)}
        onError={() => setErrored(true)}
        className={`${className} transition-opacity duration-300 ${loaded ? 'opacity-100' : 'opacity-0'}`}
      />
    </div>
  );
};
